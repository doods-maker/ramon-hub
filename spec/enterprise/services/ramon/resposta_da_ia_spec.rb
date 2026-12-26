require 'rails_helper'

# O que o escritório acrescenta à resposta da IA (Ramon::RespostaDaIa e Ramon::IaDigitando), pela porta de verdade: o job.
RSpec.describe Ramon::RespostaDaIa do
  let(:job) { Captain::Conversation::ResponseBuilderJob }
  let(:account) { create(:account, custom_attributes: { plan_name: 'startups' }) }
  let(:inbox) { create(:inbox, account: account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
  let(:mock_agent_runner_service) do
    instance_double(Captain::Assistant::AgentRunnerService, last_run_result: nil, response_discarded?: false, handoff_completed?: false)
  end

  # Perfil da IA do escritório (Ramon::PerfilIa). Acelerada = tudo sai sozinho (Marcador '_fim').
  def perfil!(cfg)
    account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => cfg }))
  end

  before do
    create(:message, conversation: conversation, content: 'Hello', message_type: :incoming)
    allow(Captain::Assistant::AgentRunnerService).to receive(:new).and_return(mock_agent_runner_service)
    allow(mock_agent_runner_service).to receive(:generate_response).and_return({ 'response' => 'Hey, welcome to Captain V2' })
    # o classificador de logística é LLM: nunca de verdade no spec
    allow(Ramon::PilotoLogisticaService).to receive(:logistica?).and_return(false)
    # o envio que sai sozinho espera o atraso aleatório (RespostaIaAtrasadaJob); aqui ele roda na hora
    allow(Ramon::RespostaIaAtrasadaJob).to receive(:set).and_return(Ramon::RespostaIaAtrasadaJob)
    allow(Ramon::RespostaIaAtrasadaJob).to receive(:perform_later) { |*args, **kw| Ramon::RespostaIaAtrasadaJob.perform_now(*args, **kw) }
  end

  describe 'perfil que manda tudo sozinho' do
    before { perfil!('base' => 'acelerada') }

    it 'não responde quando o cliente mandou outra mensagem durante o atraso' do
      primeira = conversation.messages.incoming.last
      create(:message, conversation: conversation, content: 'Oi?', message_type: :incoming)

      job.perform_now(conversation, assistant, primeira.id)

      expect(conversation.messages.outgoing.count).to eq(0)
    end

    it 'não responde de novo quando o assistente já respondeu depois da mensagem (retry/deploy)' do
      primeira = conversation.messages.incoming.last
      job.perform_now(conversation, assistant, primeira.id)
      expect(conversation.messages.outgoing.count).to eq(1)

      job.perform_now(conversation, assistant, primeira.id)

      expect(conversation.messages.outgoing.count).to eq(1)
    end

    it 'com imagem do passo a passo no turno, manda uma mensagem só: o texto com a imagem', :aggregate_failures do
      imagem = ActiveStorage::Blob.create_and_upload!(io: Rails.root.join('spec/assets/avatar.png').open,
                                                      filename: 'meu_inss_cnis.png', content_type: 'image/png')
      allow(mock_agent_runner_service).to receive(:generate_response)
        .and_return({ 'response' => 'Olha o caminho na imagem', 'passo_a_passo' => imagem.id })

      job.perform_now(conversation, assistant)

      expect(conversation.messages.outgoing.count).to eq(1)
      expect(conversation.messages.outgoing.last.attachments.size).to eq(1)
    end

    it 'manda ao LLM só as últimas 40 mensagens, em ordem' do
      base = 1.hour.ago
      linhas = Array.new(45) do |idx|
        { account_id: account.id, inbox_id: inbox.id, conversation_id: conversation.id, message_type: 0, content: "m#{idx}",
          created_at: base + idx.seconds, updated_at: base + idx.seconds }
      end
      Message.insert_all(linhas) # rubocop:disable Rails/SkipsModelValidations -- só o histórico importa
      historico = nil
      allow(mock_agent_runner_service).to receive(:generate_response) do |message_history:|
        historico = message_history
        { 'response' => 'ok' }
      end
      job.perform_now(conversation, assistant)
      expect(historico.size).to eq(40)
      expect(historico.first[:content]).to eq('m6')
      expect(historico.last[:content]).to eq('Hello')
    end

    it 'na caixa do escritório, IA leu a mensagem antes da resposta' do
      inbox.update!(portaria_enabled: true)

      job.perform_now(conversation, assistant)

      leu = conversation.messages.activity.find { |m| m.content_attributes['ramon_event'] == 'tool_lida' }
      expect(leu.id).to be < conversation.messages.outgoing.last.id
    end

    it 'a resposta que sai com atraso conta como respondida só no envio' do
      allow(Ramon::RespostaIaAtrasadaJob).to receive(:perform_later)
      expect(Captain::ConversationEvents).not_to receive(:response_completed)

      job.perform_now(conversation, assistant)

      expect(Ramon::RespostaIaAtrasadaJob).to have_received(:perform_later)
    end

    describe 'a IA disse que a equipe continua, sem chamar a ferramenta' do
      before { assistant.update!(config: assistant.config.merge('handoff_message' => 'Já chamei alguém.')) }

      def responde(texto, **extra)
        allow(mock_agent_runner_service).to receive(:generate_response).and_return({ 'response' => texto, **extra.stringify_keys })
        job.perform_now(conversation, assistant)
        [conversation.messages.outgoing.where(private: false).pluck(:content), conversation.reload.status]
      end

      it 'o texto dela chega inteiro, uma vez, e a conversa passa' do
        texto = 'Esse caso não dá direito ao benefício. Alguém da equipe continua a conversa por aqui.'
        expect(responde(texto)).to eq([[texto], 'open'])
      end

      it 'só marcou o campo: o texto sai com o aviso de passagem' do
        expect(responde('Claro, Paulo.', handoff: true)).to eq([["Claro, Paulo.\n\nJá chamei alguém."], 'open'])
      end

      it 'o roteiro recusou a passagem: o campo sozinho não passa' do
        expect(responde('Qual é a sua função?', handoff: true, passagem_recusada: true)).to eq([['Qual é a sua função?'], 'pending'])
      end

      ['Se preferir, alguém da equipe continua por aqui.', 'Alguém da equipe continua a conversa, tudo bem?',
       'Reunião marcada: um advogado da equipe vai te atender às 14h.'].each do |texto|
        it("não é promessa: #{texto}") { expect(responde(texto)).to eq([[texto], 'pending']) }
      end
    end

    # ramon (R8): "IA digitando" só para a equipe, do começo ao fim do turno v2
    describe 'IA digitando' do
      let(:ordem) { [] }

      before do
        allow(ActionCableListener.instance).to receive(:ia_digitando) { |_c, _a, ligado| ordem << (ligado ? :on : :off) }
        allow(Ramon::RastroIa).to receive(:leu) { ordem << :leu }
        allow(mock_agent_runner_service).to receive(:generate_response) do
          ordem << :runner
          { 'response' => 'Hey, welcome to Captain V2' }
        end
      end

      it 'liga antes do rastro e do runner e desliga depois, com o assistente' do
        job.perform_now(conversation, assistant)

        expect(ordem).to eq(%i[on leu runner off])
        expect(ActionCableListener.instance).to have_received(:ia_digitando).with(conversation, assistant, true)
      end

      it 'runner falhou: ainda desliga e a conversa vai para a pessoa (handle_error)' do
        allow(mock_agent_runner_service).to receive(:generate_response) do
          ordem << :runner
          raise StandardError, 'LLM fora'
        end

        job.perform_now(conversation, assistant)

        expect(ordem).to eq(%i[on leu runner off])
        expect(conversation.reload.status).to eq('open')
      end

      it 'o typing não passa pelo dispatcher (webhooks, n8n e pontes de canal não recebem)' do
        allow(ActionCableListener.instance).to receive(:ia_digitando).and_call_original
        allow(Rails.configuration.dispatcher).to receive(:dispatch).and_call_original
        expect(Rails.configuration.dispatcher).not_to receive(:dispatch).with(Events::Types::CONVERSATION_TYPING_ON, any_args)

        job.perform_now(conversation, assistant)
      end
    end
  end

  it 'rascunho não conta como resposta ao cliente' do
    expect(Captain::ConversationEvents).not_to receive(:response_completed)

    job.perform_now(conversation, assistant)

    expect(conversation.messages.where(private: true).last.content).to include('RASCUNHO').and include('Hey, welcome to Captain V2')
    expect(conversation.messages.outgoing.where(private: false).count).to eq(0)
  end

  it 'promessa de passar em rascunho não passa a conversa: o cliente ainda não leu' do
    allow(mock_agent_runner_service).to receive(:generate_response)
      .and_return({ 'response' => 'Alguém da equipe continua a conversa por aqui.', 'handoff' => true })

    job.perform_now(conversation, assistant)

    expect(conversation.messages.where(private: true).last.content).to include('RASCUNHO')
    expect(conversation.reload.status).to eq('pending')
  end

  describe 'Perfil da IA' do
    let(:etapa) { ->(label) { account.lead_stages.find_by(label: label) } }

    def lead_em(label)
      create(:lead, account: account, conversation: conversation, lead_stage: etapa[label])
    end

    it 'Pausa "pausada": não chama o LLM nem responde, e a conversa vai para a fila humana' do
      conversation.update!(custom_attributes: conversation.custom_attributes.to_h.merge('ia_pausa' => 'pausada'))
      expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
      expect { job.perform_now(conversation, assistant) }
        .not_to change(conversation.messages.outgoing, :count)
      expect(conversation.reload.status).to eq('open')
    end

    it 'lead em Perdido: não chama o LLM nem responde, e a conversa vai para a fila humana' do
      perfil!('base' => 'acelerada')
      lead_em('fase-perdido')
      expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
      expect { job.perform_now(conversation, assistant) }
        .not_to change(conversation.messages.outgoing, :count)
      expect(conversation.reload.status).to eq('open')
    end

    describe 'conversa atribuída' do
      let(:pessoa) { create(:user, account: account, role: :agent) }

      it 'a uma pessoa da equipe: não chama o LLM nem responde, e a conversa vai para a fila humana' do
        conversation.update!(assignee: pessoa)
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
        expect { job.perform_now(conversation, assistant) }
          .not_to change(conversation.messages.outgoing, :count)
        expect(conversation.reload.status).to eq('open')
      end

      it 'ao SDR do lead (atribuição automática do lead novo): a IA segue respondendo' do
        perfil!('base' => 'acelerada')
        create(:lead, account: account, conversation: conversation, lead_stage: etapa['fase-qualificacao'], sdr: pessoa)
        expect(conversation.reload.assignee_id).to eq(pessoa.id)
        job.perform_now(conversation, assistant)
        expect(conversation.messages.last).to have_attributes(message_type: 'outgoing', private: false)
      end
    end

    describe 'freio de custo' do
      before { perfil!('base' => 'acelerada') }

      it 'gasto do dia no teto da conta: não chama o LLM e a conversa vai para a fila humana' do
        account.update!(settings: account.settings.to_h.merge(Ramon::IaGastoAlerta::CHAVE_TETO => '1.00'))
        LlmChamada.create!(account: account, funcao: 'copiloto', custo_usd: 2, created_at: Time.current)
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
        job.perform_now(conversation, assistant)
        expect(conversation.reload.status).to eq('open')
      end

      it 'a IA já respondeu mais de 15 vezes na conversa na última hora: não chama o LLM' do
        agora = Time.current
        linhas = Array.new(Ramon::IaFreio::RESPOSTAS_POR_HORA + 1) do
          { account_id: account.id, inbox_id: inbox.id, conversation_id: conversation.id, message_type: 1, content: 'oi',
            sender_type: 'Captain::Assistant', sender_id: assistant.id, created_at: agora, updated_at: agora }
        end
        Message.insert_all(linhas) # rubocop:disable Rails/SkipsModelValidations -- só a contagem importa
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
        job.perform_now(conversation, assistant)
        expect(conversation.reload.status).to eq('open')
      end

      it '15 respostas na última hora ainda deixam a IA responder' do
        agora = Time.current
        linhas = Array.new(Ramon::IaFreio::RESPOSTAS_POR_HORA) do
          { account_id: account.id, inbox_id: inbox.id, conversation_id: conversation.id, message_type: 1, content: 'oi',
            sender_type: 'Captain::Assistant', sender_id: assistant.id, created_at: agora, updated_at: agora }
        end
        Message.insert_all(linhas) # rubocop:disable Rails/SkipsModelValidations -- só a contagem importa
        job.perform_now(conversation, assistant)
        expect(conversation.messages.last).to have_attributes(content: 'Hey, welcome to Captain V2', private: false)
      end
    end

    it 'Equilibrada, lead em Qualificação, sem Tool: sai pública com o carimbo do perfil' do
      perfil!('base' => 'equilibrada')
      lead_em('fase-qualificacao')
      job.perform_now(conversation, assistant)
      msg = conversation.messages.last
      expect(msg).to have_attributes(message_type: 'outgoing', private: false)
      expect(msg.content_attributes['ramon_piloto']).to include('perfil' => 'Equilibrada', 'alvo' => 'padrao',
                                                                'etapa' => 'fase-qualificacao', 'handoff' => false)
    end

    it 'Equilibrada com a Tool de honorário no turno: vira nota RASCUNHO com o motivo' do
      perfil!('base' => 'equilibrada')
      lead_em('fase-qualificacao')
      allow(mock_agent_runner_service).to receive(:generate_response)
        .and_return({ 'response' => 'Pela simulação, o honorário fica em 30%.', 'tools_usadas' => ['simular_honorario'] })
      job.perform_now(conversation, assistant)
      nota = conversation.messages.last
      expect(nota).to have_attributes(private: true)
      expect(nota.content).to start_with('RASCUNHO')
      expect(nota.content_attributes['ramon_ia_rascunho']).to include('motivo' => 'acao:citar_honorario', 'alvo' => 'padrao',
                                                                      'etapa' => 'fase-qualificacao', 'handoff' => false)
    end

    it 'rascunho avisa o responsável do lead (a nota privada sozinha não notifica)' do
      perfil!('base' => 'equilibrada')
      lead = lead_em('fase-qualificacao')
      allow(Ramon::AvisoDaIa).to receive(:rascunho)
      allow(mock_agent_runner_service).to receive(:generate_response)
        .and_return({ 'response' => 'Pela simulação, o honorário fica em 30%.', 'tools_usadas' => ['simular_honorario'] })
      job.perform_now(conversation, assistant)
      expect(conversation.messages.last.private).to be(true)
      expect(Ramon::AvisoDaIa).to have_received(:rascunho).with(lead)
    end

    it 'turno que cruza o Marcador: vale a Etapa do início do turno e a resposta sai pública' do
      perfil!('base' => 'equilibrada') # Marcador = Proposta
      lead = lead_em('fase-negociacao')
      allow(mock_agent_runner_service).to receive(:generate_response) do
        lead.update!(lead_stage: etapa['fase-assinatura'])
        { 'response' => 'Combinado, até a reunião!' }
      end
      job.perform_now(conversation, assistant)
      msg = conversation.messages.last
      expect(msg).to have_attributes(private: false, content: 'Combinado, até a reunião!')
      expect(msg.content_attributes.dig('ramon_piloto', 'etapa')).to eq('fase-negociacao')
    end

    it 'INICIAL (nada gravado): resposta que não é só logística vira rascunho' do
      job.perform_now(conversation, assistant)
      expect(Ramon::PilotoLogisticaService).to have_received(:logistica?)
      expect(conversation.messages.last.private).to be(true)
    end

    it 'INICIAL: logística sai outgoing pública com carimbo ramon_piloto' do
      allow(Ramon::PilotoLogisticaService).to receive(:logistica?).and_return(true)
      job.perform_now(conversation, assistant)
      msg = conversation.messages.last
      expect(msg).to have_attributes(message_type: 'outgoing', private: false)
      expect(msg.content_attributes['ramon_piloto']).to include('alvo' => 'padrao', 'handoff' => false)
    end

    it 'antes do Marcador não chama o classificador de logística (custo)' do
      perfil!('base' => 'equilibrada')
      expect(Ramon::PilotoLogisticaService).not_to receive(:logistica?)
      job.perform_now(conversation, assistant)
      expect(conversation.messages.last.private).to be(false)
    end
  end
end
