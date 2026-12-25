# O que o escritório acrescenta à execução do agente (Captain::Assistant::AgentRunnerService), por prepend no fim do
# arquivo dele: custo de cada execução, gatilhos e ações do Perfil da IA e o que o turno devolve para quem decide o envio.
module Ramon::TurnoDoAgente
  # A frase com que as nossas skills passam a conversa ("alguém da equipe continua a conversa por aqui").
  PROMESSA = /algu[eé]m da (nossa )?equipe (j[aá] )?(continua|segue|assume|vai continuar)/i
  private_constant :PROMESSA

  private

  # Tela Uso e custo: uma linha por execução, inclusive a que falhou e a repetida por vazamento de ferramenta.
  def run_agents(message_history)
    inicio = Ramon::LlmUso.agora_ms
    @last_run_result = nil
    @falas = message_history.select { |msg| msg[:role].to_s == 'user' }.map { |msg| extract_text_from_content(msg[:content]).to_s }
    super
  ensure
    Ramon::LlmUso.registrar_agente(assistant: @assistant, result: @last_run_result, inicio: inicio, source: @source, conversation: @conversation)
  end

  # O Haiku 5.5 às vezes devolve a resposta em branco (6 vezes nos testes de 25/12, nenhuma com ferramenta): sem a segunda
  # tentativa, a conversa iria para a equipe. Com ferramenta já executada não se repete o turno.
  def run_agents_with_leak_retry(message_history)
    super
    run_agents(message_history) if em_branco? && !@tool_executed && !response_discarded?
  end

  def em_branco? = Captain::Assistant::ResponseParts.from_response(@last_run_result.output).plain_text.blank?

  # Gatilhos da Etapa (Ramon::PerfilIa) e a situação do roteiro no prompt. Sem ramon_turno, nenhuma trava do roteiro vale.
  def build_state
    estado = super.merge(ramon_gatilhos: gatilhos_do_turno)
    return estado unless @turno

    estado.merge(ramon_situacao: @turno[:situacao],
                 ramon_turno: { 'id' => SecureRandom.hex(4), 'passo' => @turno[:passo], 'junto' => @turno[:junto],
                                'bloqueadas' => tools_bloqueadas, 'falas' => @falas })
  end

  def gatilhos_do_turno = Ramon::PerfilIa.textos_do_turno(@conversation, @assistant.account)

  # O sistema escolhe a skill do turno pelo ponto do roteiro: ela vira a primeira da lista (quem começa a conversa) e a
  # dona da última resposta da IA (quem continua). Sem roteiro, nada muda.
  def build_context(message_history)
    ultimo = message_history.reverse.pluck(:agent_name).find(&:present?)
    conduzir { |lead| @turno = Ramon::Roteiro::Conducao.new(lead, bloqueadas: tools_bloqueadas).turno(@assistant, ultimo, Array(@falas).last) }
    @skill_da_vez = @turno&.dig(:skill)&.handoff_key
    super.tap do |contexto|
      resposta = contexto[:conversation_history].reverse.find { |msg| msg[:agent_name].present? }
      resposta[:agent_name] = @skill_da_vez if resposta && @skill_da_vez
    end
  end

  def build_and_wire_agents
    agentes = super
    @principal = agentes.first
    return agentes unless @skill_da_vez

    agentes.partition { |agente| agente.name == @skill_da_vez }.flatten
  end

  # A trava contra vaivém do Chatwoot olha quem sai do assistente principal, que com a skill na frente não é o primeiro.
  def configure_runner_handoffs(runner, primeiro) = super(runner, @principal || primeiro)

  # Só no atendimento ao cliente (e no Testar com roteiro, PlaygroundRunnerService): Copiloto e fluxos não são conduzidos.
  def conduzir
    return if @source.present? || @conversation.nil?

    lead = @assistant.account.leads.find_by(conversation_id: @conversation.id)
    yield lead if lead
  end

  # Permissão "nunca" no Perfil da IA = a Tool nem é oferecida ao modelo.
  def default_agent_graph
    skills = @assistant.scenarios.enabled.map { |skill| skill.agent(sem_tools: tools_bloqueadas) }
    wire_agents(@assistant.agent(sem_tools: tools_bloqueadas), skills)
  end

  # Testar sem conversa: nada bloqueado; Testar com roteiro: o perfil do teste (PlaygroundRunnerService).
  def tools_bloqueadas = @tools_bloqueadas ||= @conversation ? Ramon::PerfilIa.de(@conversation).tools_bloqueadas : []

  # A saída "humano" do roteiro já fez bot_handoff! (Ramon::Roteiro::Efeitos.humano) e marca o state: conta como
  # passagem concluída pelo sinal, nunca pelo texto da Tool.
  def track_handoff_usage(tool_name, handoff_tool_name, context_wrapper)
    anotar_tool_usada(tool_name, context_wrapper)
    # a passagem que o roteiro recusou não aconteceu: a conversa segue com a IA
    state = Hash(context_wrapper&.context)[:state] || {}
    return if state.delete(Captain::Tools::BasePublicTool::PASSAGEM_RECUSADA)

    pelo_roteiro = state[Captain::Tools::RoteiroRegistrarTool::HANDOFF]
    super(pelo_roteiro ? handoff_tool_name : tool_name, handoff_tool_name, context_wrapper)
    @handoff_tool_completed = true if pelo_roteiro
  end

  # Ids do catálogo ("captain-tools-<id>") das Tools do turno; o Ramon::PerfilIa.decidir segura a resposta de Tool de texto.
  def anotar_tool_usada(tool_name, context_wrapper)
    state = context_wrapper&.context&.dig(:state)
    (state[:ramon_tools_usadas] ||= []) << tool_name.to_s.split('-').last if state
  end

  # roteiro_passo: o passo mostrado à IA neste turno (só a pergunta dele ganha botões, Ramon::Roteiro::Opcoes).
  # passo_a_passo: a imagem que vai com a resposta. Só entra o que aconteceu no turno.
  def process_agent_result(run_result)
    estado = Hash(run_result.context.to_h[:state])
    cumprir_promessa(super).merge({ 'ferramenta_falhou' => estado[Captain::Tools::BasePublicTool::FALHOU],
                                    'roteiro_passo' => estado[Captain::Tools::RoteiroPassoAtualTool::MOSTRADO],
                                    'tools_usadas' => estado[:ramon_tools_usadas],
                                    'passo_a_passo' => estado[Ramon::Documentos::PassoAPasso::ESTADO] }.compact_blank)
  end

  # A IA dizia que a equipe continua (e marcava o campo handoff) sem chamar a ferramenta: ninguém era avisado (25/12/2026).
  # Sem passagem concluída, quem passa é o ResponseBuilderJob (process_failure_handoff). Só no atendimento ao cliente.
  def cumprir_promessa(resposta)
    return resposta if @source.present? && @source != 'playground'

    prometeu = resposta['handoff'] == true || resposta['response'].to_s.match?(PROMESSA)
    prometeu ? resposta.merge('handoff_tool_called' => true) : resposta
  end
end
