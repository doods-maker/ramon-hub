require 'rails_helper'

RSpec.describe 'Api::V1::Accounts::Captain::AssistenteDaBanca', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }

  def json_response
    JSON.parse(response.body, symbolize_names: true)
  end

  describe 'POST /api/v1/accounts/{account.id}/captain/assistants/{id}/playground' do
    let(:assistant) { create(:captain_assistant, account: account) }
    let(:valid_params) { { message_content: 'Hello assistant', message_history: [{ role: 'user', content: 'Previous message' }] } }
    let(:agent_runner_service) { instance_double(Captain::Assistant::AgentRunnerService) }

    it 'responde na hora, com a mensagem atual no fim do histórico sem repetir', :aggregate_failures do
      allow(Captain::Assistant::AgentRunnerService).to receive(:new).and_return(agent_runner_service)
      allow(agent_runner_service).to receive(:generate_response).and_return({ 'response' => 'Oi!' })
      esperado = [{ role: 'user', content: 'Previous message' }, { role: 'user', content: 'Hello assistant' }]

      [valid_params, valid_params.merge(message_history: esperado)].each do |params|
        post "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/playground",
             params: params, headers: agent.create_new_auth_token, as: :json
      end

      expect(json_response[:response]).to eq('Oi!')
      expect(agent_runner_service).to have_received(:generate_response).with(message_history: esperado).twice
    end

    it 'exige autenticação' do
      post "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/playground", params: valid_params, as: :json

      expect(response).to have_http_status(:unauthorized)
    end

    it 'devolve as ferramentas que rodaram, com nome e erro (I-PG2)' do
      allow(Captain::Assistant::AgentRunnerService).to receive(:new) do |**args|
        coletor = args[:run_options].callbacks[:on_tool_complete]
        coletor.call('captain-tools-mover_etapa', 'movido', nil)
        coletor.call('captain-tools-checar_prescricao', Captain::Tools::BasePublicTool::ERRO_NA_TOOL, nil)
        agent_runner_service
      end
      allow(agent_runner_service).to receive(:generate_response).and_return({ 'response' => 'ok' })

      post "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/playground",
           params: valid_params, headers: agent.create_new_auth_token, as: :json

      expect(json_response[:ferramentas].map { |ferramenta| ferramenta.except(:resultado) }).to eq(
        [{ id: 'mover_etapa', title: 'Mover de etapa', nivel: 'sugestao', status: 'ok' },
         { id: 'checar_prescricao', title: 'Checar prescrição', nivel: 'consulta', status: 'erro' }]
      )
    end

    it 'Testar este perfil: o cfg da tela (não salvo) vai ao runner e a decisão do perfil volta com a resposta' do
      tese = create(:thesis, account: account)
      allow(Captain::Assistant::PlaygroundRunnerService).to receive(:new).and_wrap_original do |original, **args|
        original.call(**args).tap do |runner|
          allow(runner).to receive(:generate_response).and_return({ 'response' => 'Fica R$ 3.000', 'tools_usadas' => ['simular_honorario'] })
        end
      end
      perfil = { base: 'acelerada', permissoes: { citar_honorario: 'r', contrato_zapsign: 'n' } }

      post "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/playground",
           params: valid_params.merge(roteiro: { thesis_id: tese.id, perfil: perfil }), headers: agent.create_new_auth_token, as: :json

      expect(json_response[:decisao]).to eq(valor: 'rascunho', motivo: 'acao:citar_honorario')
      expect(json_response[:bloqueadas]).to eq(['preparar_contrato_zapsign'])
      expect(json_response[:roteiro]).to include(thesis_id: tese.id)
    end
  end

  describe 'GET /api/v1/accounts/{account.id}/captain/assistants/{id}/texto_final' do
    it 'junta o texto do assistente e o de cada skill ligada (I-CF6)', :aggregate_failures do
      assistant = create(:captain_assistant, account: account, guardrails: ['Nunca prometa prazo do INSS.'])
      create(:captain_scenario, assistant: assistant, account: account, title: 'Funil hoje')
      create(:captain_scenario, assistant: assistant, account: account, title: 'Desligada', enabled: false)

      get "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/texto_final",
          headers: agent.create_new_auth_token, as: :json

      expect(json_response[:assistente]).to include('Nunca prometa prazo do INSS.')
      expect(json_response[:skills].pluck(:title)).to eq(['Funil hoje'])
    end
  end

  describe 'GET /api/v1/accounts/{account.id}/captain/assistants/stats' do
    it 'devolve um cartao por assistente com skills, FAQs e caixas' do
      atendimento = create(:captain_assistant, account: account, name: 'Atendimento')
      copiloto = create(:captain_assistant, account: account, name: 'Copiloto')
      inbox = create(:inbox, account: account)
      create(:captain_inbox, captain_assistant: atendimento, inbox: inbox)
      create(:captain_scenario, assistant: atendimento, account: account)
      create(:captain_scenario, assistant: atendimento, account: account, enabled: false)
      create(:captain_assistant_response, assistant: atendimento, account: account)
      atendimento.faq_suggestions.create!(question: 'Atendem aos sábados?', answer: 'Não.', language: 'pt_BR')
      create(:conversation, account: account, inbox: inbox, status: :resolved)

      get "/api/v1/accounts/#{account.id}/captain/assistants/stats", headers: agent.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      cartoes = json_response[:payload].index_by { |cartao| cartao[:id] }
      expect(cartoes[atendimento.id]).to include(publico: 'lead', skills_ativas: 1, faqs_aprovadas: 1, faqs_pendentes: 1)
      expect(cartoes[atendimento.id][:caixas].pluck(:id)).to eq([inbox.id])
      expect(cartoes[copiloto.id]).to include(publico: 'equipe', skills_ativas: 0, caixas: [])
    end

    it 'exige autenticacao' do
      get "/api/v1/accounts/#{account.id}/captain/assistants/stats", as: :json

      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'GET /api/v1/accounts/{account.id}/captain/assistants/{id}/buscar_faq' do
    let(:assistant) { create(:captain_assistant, account: account) }
    let(:tese) { create(:thesis, account: account) }

    around { |example| with_modified_env(RAMON_FAQ_BUSCA: 'texto') { example.run } }

    before do
      create(:captain_assistant_response, assistant: assistant, account: account, thesis_ids: [tese.id],
                                          question: 'Posso continuar trabalhando recebendo auxílio-acidente?',
                                          answer: 'Pode, é compatível com o trabalho.')
      create(:captain_assistant_response, assistant: assistant, account: account, question: 'Quanto custa?',
                                          answer: '30% dos atrasados + 3 benefícios.')
      assistant.faq_suggestions.create!(question: 'Posso continuar trabalhando e receber o BPC?', answer: 'Depende da renda.')
    end

    def buscar(pergunta, thesis_id: nil)
      get "/api/v1/accounts/#{account.id}/captain/assistants/#{assistant.id}/buscar_faq",
          params: { q: pergunta, thesis_id: thesis_id }, headers: agent.create_new_auth_token, as: :json
      json_response[:payload]
    end

    it 'devolve as FAQs aprovadas deste assistente que a busca do faq_lookup acharia' do
      faqs = buscar('posso continuar trabalhando')

      expect(response).to have_http_status(:success)
      expect(faqs.pluck(:question)).to eq(['Posso continuar trabalhando recebendo auxílio-acidente?'])
      expect(faqs.first).to include(thesis_ids: [tese.id], geral: false, answer: 'Pode, é compatível com o trabalho.')
    end

    it 'com thesis_id busca como para um lead dessa tese: FAQ de outra tese some' do
      outra = create(:thesis, account: account)
      expect(buscar('posso continuar trabalhando', thesis_id: tese.id).size).to eq(1)
      expect(buscar('posso continuar trabalhando', thesis_id: outra.id)).to eq([])
    end

    it 'pergunta vazia ou sem nada parecido volta lista vazia' do
      expect(buscar('   ')).to eq([])
      expect(buscar('foguete lunar')).to eq([])
    end
  end
end
