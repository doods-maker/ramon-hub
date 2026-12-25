require 'rails_helper'

# O que o escritório acrescenta à execução do agente (Ramon::TurnoDoAgente). O resto é do spec do Chatwoot
# (captain/assistant/agent_runner_service_spec.rb).
RSpec.describe Ramon::TurnoDoAgente do
  let(:account) { create(:account) }
  let(:conversation) { create(:conversation, account: account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:scenario) { create(:captain_scenario, assistant: assistant, enabled: true) }
  let(:agente) { instance_double(Agents::Agent, register_handoffs: nil, tools: []) }
  let(:runner) { instance_double(Agents::AgentRunner) }
  let(:estado) { {} }
  let(:resultado) do
    instance_double(Agents::RunResult, output: { 'response_parts' => [{ 'text' => 'Ok', 'citation_indexes' => [] }] },
                                       context: { state: estado }, error: nil, usage: nil)
  end
  let(:historico) { [{ role: 'user', content: 'Oi' }] }

  before do
    allow(agente).to receive(:clone).and_return(agente)
    allow(assistant).to receive_messages(agent: agente, scenarios: instance_double(Captain::Scenario, enabled: [scenario]))
    allow(scenario).to receive(:agent).and_return(agente)
    allow(Agents::Runner).to receive(:with_agents).and_return(runner)
    allow(runner).to receive_messages(run: resultado, on_tool_complete: runner, on_run_complete: runner, on_agent_handoff: runner,
                                      configure_handoffs: runner)
  end

  def servico(conversa: conversation, source: nil)
    Captain::Assistant::AgentRunnerService.new(
      assistant: assistant, conversation: conversa, run_options: Captain::Assistant::AgentRunnerService::RunOptions.new(source: source)
    )
  end

  def responder(...) = servico(...).generate_response(message_history: historico)

  describe 'uso e custo' do
    it 'grava a execução com os tokens e a origem de quem chamou' do
      uso = Agents::RunContext::Usage.new
      uso.input_tokens = 1200
      uso.output_tokens = 300
      allow(resultado).to receive(:usage).and_return(uso)

      responder(source: 'playground')

      expect(LlmChamada.last).to have_attributes(account_id: account.id, assistant_id: assistant.id, conversation_id: conversation.id,
                                                 funcao: 'atendimento', origem: 'playground', input_tokens: 1200,
                                                 output_tokens: 300, status: 'ok')
    end

    it 'erro do modelo vira linha de erro e a resposta segue sendo a de passar para uma pessoa' do
      allow(runner).to receive(:run).and_raise(StandardError, 'boom')

      expect(responder['response']).to eq('conversation_handoff')
      expect(LlmChamada.last).to have_attributes(funcao: 'atendimento', origem: 'real', status: 'erro')
    end
  end

  describe 'Perfil da IA' do
    it 'com reunião em "nunca", nenhum agente recebe as ferramentas de reunião' do
      cfg = { 'base' => 'equilibrada', 'permissoes' => { 'marcar_reuniao' => 'n' } }
      account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => cfg }))

      responder

      expect([assistant, scenario]).to all(have_received(:agent).with(sem_tools: array_including('agendar_reuniao', 'horarios_livres')))
    end

    it 'Testar sem conversa não bloqueia ferramenta e leva os gatilhos do padrão' do
      responder(conversa: nil)

      expect([assistant, scenario]).to all(have_received(:agent).with(sem_tools: []))
      expect(runner).to have_received(:run) do |_mensagem, context:, **|
        expect(context[:state][:ramon_gatilhos]).to eq(Ramon::PerfilIa.textos_do_turno(nil, account)).and be_present
      end
    end
  end

  describe 'roteiro em aberto' do
    let(:triagem) { instance_double(Agents::Agent, register_handoffs: nil, tools: [], name: scenario.handoff_key) }
    let(:principal) { instance_double(Agents::Agent, register_handoffs: nil, tools: [], name: 'atendimento') }
    let(:historico) do
      [{ role: 'user', content: 'Oi' }, { role: 'assistant', content: 'Olá', agent_name: 'atendimento' }, { role: 'user', content: 'sim' }]
    end

    before do
      thesis = create(:thesis, account: account)
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'sequela', tipo_resposta: 'texto')
      create(:lead, account: account, thesis: thesis, conversation: conversation)
      scenario.update_columns(tools: ['roteiro_registrar']) # rubocop:disable Rails/SkipsModelValidations
      allow(assistant).to receive(:agent).and_return(principal)
      allow(scenario).to receive(:agent).and_return(triagem)
      [principal, triagem].each { |falso| allow(falso).to receive(:clone).and_return(falso) } # o Testar copia o agente
    end

    it 'a triagem começa o turno, continua a conversa e recebe o passo da vez' do
      responder

      expect(Agents::Runner).to have_received(:with_agents).with(triagem, principal)
      expect(runner).to have_received(:run) do |_mensagem, context:, **|
        expect(context[:conversation_history].last[:agent_name]).to eq(scenario.handoff_key)
        expect(context[:state][:ramon_situacao]).to include('chave: sequela')
        expect(context[:state][:ramon_turno]).to include('passo' => 'sequela', 'falas' => %w[Oi sim])
      end
    end

    it 'fora do atendimento ao cliente, nada muda' do
      responder(source: 'playground')

      expect(Agents::Runner).to have_received(:with_agents).with(principal, triagem)
    end
  end

  describe 'resposta em branco' do
    let(:vazia) { instance_double(Agents::RunResult, output: { 'response_parts' => [] }, context: { state: {} }, error: nil, usage: nil) }

    it 'tenta mais uma vez' do
      allow(runner).to receive(:run).and_return(vazia, resultado)
      expect(responder['response']).to eq('Ok')
    end

    it 'não repete o turno que já usou ferramenta' do
      allow(runner).to receive(:run).and_return(vazia)
      servico.tap { |s| s.instance_variable_set(:@tool_executed, true) }.generate_response(message_history: historico)
      expect(runner).to have_received(:run).once
    end
  end

  describe 'o que o turno devolve' do
    let(:estado) { { :ramon_tools_usadas => ['simular_honorario'], Captain::Tools::BasePublicTool::FALHOU => true } }

    it 'ferramentas usadas e falha vão na resposta; o que não aconteceu fica de fora' do
      expect(responder).to include('tools_usadas' => ['simular_honorario'], 'ferramenta_falhou' => true)
      expect(responder).not_to include('roteiro_passo', 'passo_a_passo')
    end
  end

  describe 'promessa de passar para a equipe' do
    def responde(texto, handoff: false)
      allow(resultado).to receive(:output).and_return('response_parts' => [{ 'text' => texto, 'citation_indexes' => [] }], 'handoff' => handoff)
    end

    it 'marcou o campo sem chamar a ferramenta: a conversa passa' do
      responde('Claro, Paulo.', handoff: true)
      expect(responder['handoff_tool_called']).to be(true)
    end

    it 'só escreveu que a equipe continua: a conversa passa' do
      responde('Entendi. Alguém da equipe continua a conversa por aqui.')
      expect(responder['handoff_tool_called']).to be(true)
    end

    it 'falar da equipe sem prometer não passa' do
      responde('Um advogado da equipe confere isso antes de encerrarmos. Quer que alguém da equipe continue a conversa?')
      expect(responder['handoff_tool_called']).to be(false)
    end

    it 'sugestão de resposta para a equipe não passa a conversa' do
      responde('Alguém da equipe continua a conversa por aqui.')
      expect(responder(source: 'copilot')['handoff_tool_called']).to be(false)
    end
  end

  describe 'ferramentas durante o turno' do
    let(:contexto) { Struct.new(:context).new({ state: {} }) }

    def ao_terminar(*ferramentas)
      aviso = nil
      allow(runner).to receive(:on_tool_complete) do |&bloco|
        aviso = bloco
        runner
      end
      servico.tap do |s|
        s.send(:add_usage_metadata_callback, runner)
        ferramentas.each { |nome| aviso.call(nome, 'ok', contexto) }
      end
    end

    it 'anota o id do catálogo de cada uma' do
      ao_terminar('captain-tools-simular_honorario', 'captain-tools-agendar_reuniao')

      expect(contexto.context[:state][:ramon_tools_usadas]).to eq(%w[simular_honorario agendar_reuniao])
    end

    it 'saída "humano" do roteiro conta como passagem concluída' do
      contexto.context[:state][Captain::Tools::RoteiroRegistrarTool::HANDOFF] = true

      expect(ao_terminar('captain-tools-roteiro_registrar')).to be_handoff_completed
      expect(contexto.context[:captain_v2_handoff_tool_called]).to be(true)
    end

    it 'a passagem que o roteiro recusou não conta como passagem' do
      contexto.context[:state][Captain::Tools::BasePublicTool::PASSAGEM_RECUSADA] = true

      expect(ao_terminar('captain-tools-handoff')).not_to be_handoff_completed
      expect(contexto.context[:captain_v2_handoff_tool_called]).to be_nil
    end

    it 'ferramenta comum não conta como passagem' do
      expect(ao_terminar('captain-tools-simular_honorario')).not_to be_handoff_completed
    end
  end
end
