require 'rails_helper'

RSpec.describe Captain::Conversation::ResponseBuilderJob, type: :job do
  let(:account) { create(:account, custom_attributes: { plan_name: 'startups' }) }
  let(:inbox) { create(:inbox, account: account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:captain_inbox_association) { create(:captain_inbox, captain_assistant: assistant, inbox: inbox) }

  # ramon: Perfil da IA do escritório (Ramon::PerfilIa). Acelerada = tudo sai sozinho (Marcador '_fim').
  def perfil!(cfg)
    account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => cfg }))
  end

  describe '#perform' do
    let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
    let(:mock_llm_chat_service) { instance_double(Captain::Llm::AssistantChatService) }
    let(:mock_agent_runner_service) { instance_double(Captain::Assistant::AgentRunnerService) }
    let(:mock_action_classifier_service) { instance_double(Captain::Llm::AssistantActionClassifierService) }

    before do
      create(:message, conversation: conversation, content: 'Hello', message_type: :incoming)

      allow(inbox).to receive(:captain_active?).and_return(true)
      allow(Captain::Llm::AssistantChatService).to receive(:new).and_return(mock_llm_chat_service)
      allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'Hey, welcome to Captain Specs' })
      allow(Captain::Assistant::AgentRunnerService).to receive(:new).and_return(mock_agent_runner_service)
      allow(mock_agent_runner_service).to receive(:generate_response).and_return({ 'response' => 'Hey, welcome to Captain V2' })
      allow(Captain::Llm::AssistantActionClassifierService).to receive(:new).and_return(mock_action_classifier_service)
      allow(mock_action_classifier_service).to receive(:classify).and_return({ 'action' => 'continue' })
      # o classificador de logística é LLM: nunca de verdade no spec
      allow(Ramon::PilotoLogisticaService).to receive(:logistica?).and_return(false)
      # o envio que sai sozinho espera o atraso aleatório (RespostaIaAtrasadaJob); aqui ele roda na hora
      allow(Ramon::RespostaIaAtrasadaJob).to receive(:set).and_return(Ramon::RespostaIaAtrasadaJob)
      allow(Ramon::RespostaIaAtrasadaJob).to receive(:perform_later) { |*args, **kw| Ramon::RespostaIaAtrasadaJob.perform_now(*args, **kw) }
    end

    context 'when captain_v2 is disabled' do
      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(false)
        # exemplos legados testam o caminho de envio público — perfil que manda tudo sozinho (o INICIAL segura)
        perfil!('base' => 'acelerada')
      end

      it 'uses Captain::Llm::AssistantChatService' do
        expect(Captain::Llm::AssistantChatService).to receive(:new).with(assistant: assistant, conversation: conversation)
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)

        described_class.perform_now(conversation, assistant)
        expect(conversation.messages.last.content).to eq('Hey, welcome to Captain Specs')
      end

      it 'generates and processes response' do
        described_class.perform_now(conversation, assistant)
        expect(conversation.messages.count).to eq(2)
        expect(conversation.messages.outgoing.count).to eq(1)
        expect(conversation.messages.last.content).to eq('Hey, welcome to Captain Specs')
      end

      it 'não responde quando o cliente mandou outra mensagem durante o atraso' do
        primeira = conversation.messages.incoming.last
        create(:message, conversation: conversation, content: 'Oi?', message_type: :incoming)

        described_class.perform_now(conversation, assistant, primeira.id)

        expect(conversation.messages.outgoing.count).to eq(0)
      end

      it 'increments usage response' do
        described_class.perform_now(conversation, assistant)
        account.reload
        expect(account.usage_limits[:captain][:responses][:consumed]).to eq(1)
      end

      it 'não responde de novo quando o assistente já respondeu depois da mensagem (retry/deploy)' do
        primeira = conversation.messages.incoming.last
        described_class.perform_now(conversation, assistant, primeira.id)
        expect(conversation.messages.outgoing.count).to eq(1)

        described_class.perform_now(conversation, assistant, primeira.id)

        expect(conversation.messages.outgoing.count).to eq(1)
      end

      it 'does not run the action classifier when the classifier feature is disabled' do
        expect(Captain::Llm::AssistantActionClassifierService).not_to receive(:new)

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.last.content).to eq('Hey, welcome to Captain Specs')
      end

      context 'when V1 action classifier is enabled' do
        before do
          allow(account).to receive(:feature_enabled?).and_return(false)
          allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(false)
          allow(account).to receive(:feature_enabled?).with('captain_v1_action_classifier').and_return(true)
        end

        it 'keeps the conversation pending when the classifier returns continue' do
          expect(Captain::Llm::AssistantActionClassifierService).to receive(:new).with(
            assistant: assistant,
            conversation: conversation
          ).and_return(mock_action_classifier_service)
          expect(mock_action_classifier_service).to receive(:classify).with(
            message_history: [{ content: 'Hello', role: 'user' }],
            assistant_response: 'Hey, welcome to Captain Specs'
          ).and_return({
                         'action' => 'continue',
                         'action_reason' => 'general_product_question',
                         'model' => 'gpt-4.1'
                       })

          described_class.perform_now(conversation, assistant)

          expect(conversation.reload.status).to eq('pending')
          expect(conversation.messages.outgoing.last.content).to eq('Hey, welcome to Captain Specs')
          expect(account.reload.usage_limits[:captain][:responses][:consumed]).to eq(1)
        end

        it 'hands off without incrementing response usage when the classifier returns handoff' do
          allow(mock_action_classifier_service).to receive(:classify).and_return({
                                                                                   'action' => 'handoff',
                                                                                   'action_reason' => 'explicit_human_request',
                                                                                   'model' => 'gpt-4.1'
                                                                                 })

          described_class.perform_now(conversation, assistant)

          expect(conversation.reload.status).to eq('open')
          expect(conversation.messages.outgoing.last.content).to eq(I18n.t('conversations.captain.handoff'))
          expect(account.reload.usage_limits[:captain][:responses][:consumed]).to eq(0)
        end

        it 'skips the classifier when the legacy handoff token is returned' do
          allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff' })
          expect(Captain::Llm::AssistantActionClassifierService).not_to receive(:new)

          described_class.perform_now(conversation, assistant)

          expect(conversation.reload.status).to eq('open')
          expect(conversation.messages.outgoing.last.content).to eq(I18n.t('conversations.captain.handoff'))
        end

        it 'falls back to the assistant response when the classifier fails' do
          error = StandardError.new('classifier unavailable')
          allow(mock_action_classifier_service).to receive(:classify).and_raise(error)
          allow(ChatwootExceptionTracker).to receive(:new).and_call_original

          described_class.perform_now(conversation, assistant)

          expect(ChatwootExceptionTracker).to have_received(:new).with(error, account: account)
          expect(conversation.reload.status).to eq('pending')
          expect(conversation.messages.outgoing.last.content).to eq('Hey, welcome to Captain Specs')
          expect(account.reload.usage_limits[:captain][:responses][:consumed]).to eq(1)
        end

        it 'falls back to the assistant response when the classifier returns an invalid action' do
          allow(mock_action_classifier_service).to receive(:classify).and_return({
                                                                                   'action' => nil,
                                                                                   'error' => 'invalid_classifier_response'
                                                                                 })

          described_class.perform_now(conversation, assistant)

          expect(conversation.reload.status).to eq('pending')
          expect(conversation.messages.outgoing.last.content).to eq('Hey, welcome to Captain Specs')
          expect(account.reload.usage_limits[:captain][:responses][:consumed]).to eq(1)
        end

        it 'skips the classifier when the conversation is no longer pending after response generation' do
          allow(mock_llm_chat_service).to receive(:generate_response) do
            conversation.open!
            { 'response' => 'Hey, welcome to Captain Specs' }
          end

          expect(Captain::Llm::AssistantActionClassifierService).not_to receive(:new)

          described_class.perform_now(conversation, assistant)

          expect(conversation.messages.outgoing.count).to eq(0)
          expect(account.reload.usage_limits[:captain][:responses][:consumed]).to eq(0)
        end
      end

      it 'does not send a response when the conversation is no longer pending' do
        conversation.open!

        expect(mock_llm_chat_service).not_to receive(:generate_response)
        expect do
          described_class.perform_now(conversation, assistant)
        end.not_to(change { conversation.messages.outgoing.count })
      end
    end

    context 'when captain_v2 is enabled' do
      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(true)
        # exemplos legados testam o caminho de envio público — perfil que manda tudo sozinho (o INICIAL segura)
        perfil!('base' => 'acelerada')
      end

      it 'uses Captain::Assistant::AgentRunnerService' do
        expect(Captain::Assistant::AgentRunnerService).to receive(:new).with(
          assistant: assistant,
          conversation: conversation
        )
        expect(Captain::Llm::AssistantChatService).not_to receive(:new)

        described_class.perform_now(conversation, assistant)
        expect(conversation.messages.last.content).to eq('Hey, welcome to Captain V2')
      end

      # ramon (Etapa Documentos): uma mensagem por resposta — a imagem preparada pela tool vai com o texto, de legenda
      it 'com imagem do passo a passo no turno, manda uma mensagem só: o texto com a imagem', :aggregate_failures do
        imagem = ActiveStorage::Blob.create_and_upload!(io: Rails.root.join('spec/assets/avatar.png').open,
                                                        filename: 'meu_inss_cnis.png', content_type: 'image/png')
        allow(mock_agent_runner_service).to receive(:generate_response)
          .and_return({ 'response' => 'Olha o caminho na imagem', 'passo_a_passo' => imagem.id })

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.outgoing.count).to eq(1)
        expect(conversation.messages.outgoing.last.attachments.size).to eq(1)
      end

      it 'passes message history to agent runner service' do
        expected_messages = [
          { content: 'Hello', role: 'user' }
        ]

        expect(mock_agent_runner_service).to receive(:generate_response).with(
          message_history: expected_messages
        )

        described_class.perform_now(conversation, assistant)
      end

      it 'generates and processes response' do
        described_class.perform_now(conversation, assistant)
        expect(conversation.messages.count).to eq(2)
        expect(conversation.messages.outgoing.count).to eq(1)
        expect(conversation.messages.last.content).to eq('Hey, welcome to Captain V2')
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
        described_class.perform_now(conversation, assistant)
        expect(historico.size).to eq(40)
        expect(historico.first[:content]).to eq('m6')
        expect(historico.last[:content]).to eq('Hello')
      end

      it 'increments usage response' do
        described_class.perform_now(conversation, assistant)
        account.reload
        expect(account.usage_limits[:captain][:responses][:consumed]).to eq(1)
      end

      # ramon (P17): content_attributes é json duplamente codificado, o ->> do SQL dá NULL; filtro em Ruby
      it 'na caixa do escritório, IA leu a mensagem antes da resposta' do
        inbox.update!(portaria_enabled: true)

        described_class.perform_now(conversation, assistant)

        leu = conversation.messages.activity.find { |m| m.content_attributes['ramon_event'] == 'tool_lida' }
        expect(leu.id).to be < conversation.messages.outgoing.last.id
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
          described_class.perform_now(conversation, assistant)

          expect(ordem).to eq(%i[on leu runner off])
          expect(ActionCableListener.instance).to have_received(:ia_digitando).with(conversation, assistant, true)
        end

        it 'runner falhou: ainda desliga e a conversa vai para a pessoa (handle_error)' do
          allow(mock_agent_runner_service).to receive(:generate_response) do
            ordem << :runner
            raise StandardError, 'LLM fora'
          end

          described_class.perform_now(conversation, assistant)

          expect(ordem).to eq(%i[on leu runner off])
          expect(conversation.reload.status).to eq('open')
        end

        it 'o typing não passa pelo dispatcher (webhooks, n8n e pontes de canal não recebem)' do
          allow(ActionCableListener.instance).to receive(:ia_digitando).and_call_original
          allow(Rails.configuration.dispatcher).to receive(:dispatch).and_call_original
          expect(Rails.configuration.dispatcher).not_to receive(:dispatch).with(Events::Types::CONVERSATION_TYPING_ON, any_args)

          described_class.perform_now(conversation, assistant)
        end
      end
    end

    # ramon: agente de atendimento com humano no meio (Fatia 2 da area de IA)
    # ramon: o rascunho vem do Perfil da IA (Ramon::PerfilIa; INICIAL = só logística sai) — não de marca no assistente
    context 'when the conversation uses the default draft mode' do
      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(true)
      end

      it 'keeps the answer as a private draft note instead of replying to the customer' do
        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.outgoing.where(private: false).count).to eq(0)
        draft = conversation.messages.where(private: true).last
        expect(draft.content).to include('RASCUNHO').and include('Hey, welcome to Captain V2')
      end
    end

    describe 'Perfil da IA' do
      let(:etapa) { ->(label) { account.lead_stages.find_by(label: label) } }

      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(true)
      end

      def lead_em(label)
        create(:lead, account: account, conversation: conversation, lead_stage: etapa[label])
      end

      it 'Pausa "pausada": não chama o LLM nem responde, e a conversa vai para a fila humana' do
        conversation.update!(custom_attributes: conversation.custom_attributes.to_h.merge('ia_pausa' => 'pausada'))
        # Este contexto roda com captain_integration_v2 habilitado (before acima),
        # então o serviço em jogo é o AgentRunnerService, não o AssistantChatService.
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
        expect { described_class.perform_now(conversation, assistant) }
          .not_to change(conversation.messages.outgoing, :count)
        expect(conversation.reload.status).to eq('open')
      end

      it 'lead em Perdido: não chama o LLM nem responde, e a conversa vai para a fila humana' do
        perfil!('base' => 'acelerada')
        lead_em('fase-perdido')
        expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
        expect { described_class.perform_now(conversation, assistant) }
          .not_to change(conversation.messages.outgoing, :count)
        expect(conversation.reload.status).to eq('open')
      end

      describe 'conversa atribuída' do
        let(:pessoa) { create(:user, account: account, role: :agent) }

        it 'a uma pessoa da equipe: não chama o LLM nem responde, e a conversa vai para a fila humana' do
          conversation.update!(assignee: pessoa)
          expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
          expect { described_class.perform_now(conversation, assistant) }
            .not_to change(conversation.messages.outgoing, :count)
          expect(conversation.reload.status).to eq('open')
        end

        it 'ao SDR do lead (atribuição automática do lead novo): a IA segue respondendo' do
          perfil!('base' => 'acelerada')
          create(:lead, account: account, conversation: conversation, lead_stage: etapa['fase-qualificacao'], sdr: pessoa)
          expect(conversation.reload.assignee_id).to eq(pessoa.id)
          described_class.perform_now(conversation, assistant)
          expect(conversation.messages.last).to have_attributes(message_type: 'outgoing', private: false)
        end
      end

      describe 'freio de custo' do
        before { perfil!('base' => 'acelerada') }

        it 'gasto do dia no teto da conta: não chama o LLM e a conversa vai para a fila humana' do
          account.update!(settings: account.settings.to_h.merge(Ramon::IaGastoAlerta::CHAVE_TETO => '1.00'))
          LlmChamada.create!(account: account, funcao: 'copiloto', custo_usd: 2, created_at: Time.current)
          expect(Captain::Assistant::AgentRunnerService).not_to receive(:new)
          described_class.perform_now(conversation, assistant)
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
          described_class.perform_now(conversation, assistant)
          expect(conversation.reload.status).to eq('open')
        end

        it '15 respostas na última hora ainda deixam a IA responder' do
          agora = Time.current
          linhas = Array.new(Ramon::IaFreio::RESPOSTAS_POR_HORA) do
            { account_id: account.id, inbox_id: inbox.id, conversation_id: conversation.id, message_type: 1, content: 'oi',
              sender_type: 'Captain::Assistant', sender_id: assistant.id, created_at: agora, updated_at: agora }
          end
          Message.insert_all(linhas) # rubocop:disable Rails/SkipsModelValidations -- só a contagem importa
          described_class.perform_now(conversation, assistant)
          expect(conversation.messages.last).to have_attributes(content: 'Hey, welcome to Captain V2', private: false)
        end
      end

      it 'Equilibrada, lead em Qualificação, sem Tool: sai pública com o carimbo do perfil' do
        perfil!('base' => 'equilibrada')
        lead_em('fase-qualificacao')
        described_class.perform_now(conversation, assistant)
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
        described_class.perform_now(conversation, assistant)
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
        described_class.perform_now(conversation, assistant)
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
        described_class.perform_now(conversation, assistant)
        msg = conversation.messages.last
        expect(msg).to have_attributes(private: false, content: 'Combinado, até a reunião!')
        expect(msg.content_attributes.dig('ramon_piloto', 'etapa')).to eq('fase-negociacao')
      end

      it 'INICIAL (nada gravado): resposta que não é só logística vira rascunho' do
        described_class.perform_now(conversation, assistant)
        expect(Ramon::PilotoLogisticaService).to have_received(:logistica?)
        expect(conversation.messages.last.private).to be(true)
      end

      it 'INICIAL: logística sai outgoing pública com carimbo ramon_piloto' do
        allow(Ramon::PilotoLogisticaService).to receive(:logistica?).and_return(true)
        described_class.perform_now(conversation, assistant)
        msg = conversation.messages.last
        expect(msg).to have_attributes(message_type: 'outgoing', private: false)
        expect(msg.content_attributes['ramon_piloto']).to include('alvo' => 'padrao', 'handoff' => false)
      end

      it 'antes do Marcador não chama o classificador de logística (custo)' do
        perfil!('base' => 'equilibrada')
        expect(Ramon::PilotoLogisticaService).not_to receive(:logistica?)
        described_class.perform_now(conversation, assistant)
        expect(conversation.messages.last.private).to be(false)
      end
    end

    context 'when captain_v2 handoff tool fires during agent execution' do
      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(true)
        # exemplos legados testam o caminho de envio público — perfil que manda tudo sozinho (o INICIAL segura)
        perfil!('base' => 'acelerada')
      end

      it 'creates a public handoff message visible to the customer' do
        allow(mock_agent_runner_service).to receive(:generate_response) do
          conversation.update!(status: :open)
          { 'response' => 'Let me connect you', 'handoff_tool_called' => true }
        end

        described_class.perform_now(conversation, assistant)

        public_messages = conversation.messages.outgoing.where(private: false)
        expect(public_messages.count).to eq(1)
        expect(public_messages.last.content).to eq(I18n.t('conversations.captain.handoff'))
      end

      it 'does not call bot_handoff! again when conversation is already open' do
        allow(mock_agent_runner_service).to receive(:generate_response) do
          conversation.update!(status: :open)
          { 'response' => 'Let me connect you', 'handoff_tool_called' => true }
        end

        expect(conversation).not_to receive(:bot_handoff!)

        described_class.perform_now(conversation, assistant)
      end

      it 'does not create a duplicate out of office message' do
        allow(mock_agent_runner_service).to receive(:generate_response) do
          conversation.update!(status: :open)
          { 'response' => 'Let me connect you', 'handoff_tool_called' => true }
        end

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.template.count).to eq(0)
      end

      it 'preserves waiting_since when HandoffTool already called bot_handoff!' do
        original_waiting_since = 5.minutes.ago
        conversation.update!(waiting_since: original_waiting_since)

        allow(mock_agent_runner_service).to receive(:generate_response) do
          conversation.update!(status: :open, waiting_since: original_waiting_since)
          { 'response' => 'Let me connect you', 'handoff_tool_called' => true }
        end

        described_class.perform_now(conversation, assistant)

        expect(conversation.reload.waiting_since).to be_within(1.second).of(original_waiting_since)
      end

      it 'does not hand off when handoff_tool_called is false' do
        allow(mock_agent_runner_service).to receive(:generate_response).and_return({
                                                                                     'response' => 'Hi! How can I help you?',
                                                                                     'handoff_tool_called' => false
                                                                                   })

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.outgoing.count).to eq(1)
        expect(conversation.messages.last.content).to eq('Hi! How can I help you?')
        expect(conversation.reload.status).to eq('pending')
      end

      it 'falls back to a full V1 handoff when HandoffTool fired but failed to commit' do
        allow(mock_agent_runner_service).to receive(:generate_response).and_return({
                                                                                     'response' => 'I tried to hand off',
                                                                                     'handoff_tool_called' => true
                                                                                   })

        described_class.perform_now(conversation, assistant)

        conversation.reload
        expect(conversation.status).to eq('open')
        public_messages = conversation.messages.outgoing.where(private: false)
        expect(public_messages.count).to eq(1)
        expect(public_messages.last.content).to eq(I18n.t('conversations.captain.handoff'))
      end
    end

    # Regression (PR #13417): wrapping create_handoff_message and bot_handoff! in the
    # same transaction defers the message's after_create_commit until commit, at which
    # point it clears waiting_since (bot_response). The handoff path must stay outside
    # the transaction so the callback fires before bot_handoff! sets waiting_since.
    context 'when handoff is requested' do
      let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
      let(:agent) { create(:user, account: account, role: :agent) }

      before do
        allow(account).to receive(:feature_enabled?).and_return(false)
        allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(false)
        allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff' })
        # exemplos legados testam o caminho de envio público — perfil que manda tudo sozinho (o INICIAL segura)
        perfil!('base' => 'acelerada')
      end

      it 'sets waiting_since to approximately the handoff time' do
        # Don't use freeze_time here: we need a real gap between the seeded waiting_since
        # and Time.current, otherwise "preserved" and "reset" both look identical.
        conversation.update!(waiting_since: 10.minutes.ago)

        described_class.perform_now(conversation, assistant)

        conversation.reload
        expect(conversation.status).to eq('open')
        expect(conversation.waiting_since).to be_within(5.seconds).of(Time.current)
      end

      it 'preserves waiting_since so a human reply consumes it for reply_time tracking' do
        described_class.perform_now(conversation, assistant)

        conversation.reload
        expect(conversation.waiting_since).to be_present

        # A human reply clears waiting_since (consumed by dispatch_create_events
        # to emit FIRST_REPLY_CREATED or REPLY_CREATED for reply_time tracking).
        create(:message, conversation: conversation, message_type: :outgoing,
                         sender: agent, account: account, inbox: inbox)
        expect(conversation.reload.waiting_since).to be_nil
      end
    end

    context 'when message contains an image' do
      let(:message_with_image) { create(:message, conversation: conversation, message_type: :incoming, content: 'Can you help with this error?') }
      let(:image_attachment) { message_with_image.attachments.create!(account: account, file_type: :image, external_url: 'https://example.com/error.jpg') }

      before do
        image_attachment
      end

      it 'includes image URL directly in the message content for OpenAI vision analysis' do
        # Expect the generate_response to receive multimodal content with image URL
        expect(mock_llm_chat_service).to receive(:generate_response) do |**kwargs|
          history = kwargs[:message_history]
          last_entry = history.last
          expect(last_entry[:content]).to be_an(Array)
          expect(last_entry[:content].any? { |part| part[:type] == 'text' && part[:text] == 'Can you help with this error?' }).to be true
          expect(last_entry[:content].any? do |part|
            part[:type] == 'image_url' && part[:image_url][:url] == 'https://example.com/error.jpg'
          end).to be true
          { 'response' => 'I can see the error in your image. It appears to be a database connection issue.' }
        end

        described_class.perform_now(conversation, assistant)
      end
    end
  end

  describe 'retry mechanisms for image processing' do
    let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
    let(:mock_llm_chat_service) { instance_double(Captain::Llm::AssistantChatService) }
    let(:mock_message_builder) { instance_double(Captain::OpenAiMessageBuilderService) }

    before do
      create(:message, conversation: conversation, content: 'Hello with image', message_type: :incoming)
      allow(Captain::Llm::AssistantChatService).to receive(:new).and_return(mock_llm_chat_service)
      allow(Captain::OpenAiMessageBuilderService).to receive(:new).with(message: anything).and_return(mock_message_builder)
      allow(mock_message_builder).to receive(:generate_content).and_return('Hello with image')
      allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'Test response' })
      # o envio que sai sozinho espera o atraso aleatório; aqui ele roda na hora
      allow(Ramon::RespostaIaAtrasadaJob).to receive(:set).and_return(Ramon::RespostaIaAtrasadaJob)
      allow(Ramon::RespostaIaAtrasadaJob).to receive(:perform_later) { |*args, **kw| Ramon::RespostaIaAtrasadaJob.perform_now(*args, **kw) }
      # exemplos legados testam o caminho de envio público — perfil que manda tudo sozinho (o INICIAL segura)
      perfil!('base' => 'acelerada')
    end

    context 'when ActiveStorage::FileNotFoundError occurs' do
      it 'handles file errors and triggers handoff' do
        allow(mock_message_builder).to receive(:generate_content)
          .and_raise(ActiveStorage::FileNotFoundError, 'Image file not found')

        # For retryable errors, the job should handle them and proceed with handoff
        described_class.perform_now(conversation, assistant)

        # Verify handoff occurred due to repeated failures
        expect(conversation.reload.status).to eq('open')
      end

      it 'succeeds when no error occurs' do
        # Don't raise any error, should succeed normally
        allow(mock_message_builder).to receive(:generate_content)
          .and_return('Image content processed successfully')

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.outgoing.count).to eq(1)
        expect(conversation.messages.outgoing.last.content).to eq('Test response')
      end
    end

    context 'when Faraday::BadRequestError occurs' do
      it 'handles API errors and triggers handoff' do
        allow(mock_llm_chat_service).to receive(:generate_response)
          .and_raise(Faraday::BadRequestError, 'Bad request to image service')
        allow(Rails.logger).to receive(:info).and_call_original

        described_class.perform_now(conversation, assistant)
        expect(conversation.reload.status).to eq('open')
        expect(Rails.logger).to have_received(:info).with(include('source=error reason=faraday_bad_request_error'))
      end

      it 'succeeds when no error occurs' do
        # Don't raise any error, should succeed normally
        allow(mock_llm_chat_service).to receive(:generate_response)
          .and_return({ 'response' => 'Response after retry' })

        described_class.perform_now(conversation, assistant)

        expect(conversation.messages.outgoing.last.content).to eq('Response after retry')
      end
    end

    context 'when image processing fails permanently' do
      before do
        allow(mock_message_builder).to receive(:generate_content)
          .and_raise(ActiveStorage::FileNotFoundError, 'Image permanently unavailable')
      end

      it 'triggers handoff after max retries' do
        # Since perform_now re-raises retryable errors, simulate the final failure after retries
        allow(mock_message_builder).to receive(:generate_content)
          .and_raise(StandardError, 'Max retries exceeded')

        expect(ChatwootExceptionTracker).to receive(:new).and_call_original

        described_class.perform_now(conversation, assistant)

        expect(conversation.reload.status).to eq('open')
      end
    end

    context 'when non-retryable error occurs' do
      let(:standard_error) { StandardError.new('Generic error') }

      before do
        allow(mock_llm_chat_service).to receive(:generate_response).and_raise(standard_error)
      end

      it 'handles error and triggers handoff' do
        expect(ChatwootExceptionTracker).to receive(:new)
          .with(standard_error, account: account)
          .and_call_original

        described_class.perform_now(conversation, assistant)

        expect(conversation.reload.status).to eq('open')
      end

      it 'ensures Current.executed_by is reset' do
        expect(Current).to receive(:executed_by=).with(assistant)
        expect(Current).to receive(:executed_by=).with(nil)

        described_class.perform_now(conversation, assistant)
      end
    end
  end

  describe 'job configuration' do
    it 'has retry_on configuration for retryable errors' do
      expect(described_class).to respond_to(:retry_on)
    end

    it 'defines MAX_MESSAGE_LENGTH constant' do
      expect(described_class::MAX_MESSAGE_LENGTH).to eq(10_000)
    end
  end

  describe 'out of office message after handoff' do
    let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
    let(:mock_llm_chat_service) { instance_double(Captain::Llm::AssistantChatService) }

    before do
      create(:message, conversation: conversation, content: 'Hello', message_type: :incoming)
      allow(Captain::Llm::AssistantChatService).to receive(:new).and_return(mock_llm_chat_service)
      allow(account).to receive(:feature_enabled?).and_return(false)
      allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(false)
    end

    context 'when handoff occurs outside business hours' do
      before do
        inbox.update!(
          working_hours_enabled: true,
          out_of_office_message: 'We are currently closed. Please leave your email.'
        )
        inbox.working_hours.find_by(day_of_week: Time.current.in_time_zone(inbox.timezone).wday).update!(
          closed_all_day: true,
          open_all_day: false
        )
        allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff' })
      end

      it 'sends out of office message after handoff' do
        expect do
          described_class.perform_now(conversation, assistant)
        end.to change { conversation.messages.template.count }.by(1)

        expect(conversation.reload.status).to eq('open')
        ooo_message = conversation.messages.template.last
        expect(ooo_message.content).to eq('We are currently closed. Please leave your email.')
      end
    end

    context 'when handoff occurs within business hours' do
      before do
        inbox.update!(
          working_hours_enabled: true,
          out_of_office_message: 'We are currently closed.'
        )
        inbox.working_hours.find_by(day_of_week: Time.current.in_time_zone(inbox.timezone).wday).update!(
          open_all_day: true,
          closed_all_day: false
        )
        allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff' })
      end

      it 'does not send out of office message after handoff' do
        expect do
          described_class.perform_now(conversation, assistant)
        end.not_to(change { conversation.messages.template.count })

        expect(conversation.reload.status).to eq('open')
      end
    end

    context 'when handoff occurs due to error outside business hours' do
      before do
        inbox.update!(
          working_hours_enabled: true,
          out_of_office_message: 'We are currently closed.'
        )
        inbox.working_hours.find_by(day_of_week: Time.current.in_time_zone(inbox.timezone).wday).update!(
          closed_all_day: true,
          open_all_day: false
        )
        allow(mock_llm_chat_service).to receive(:generate_response).and_raise(StandardError, 'API error')
      end

      it 'sends out of office message after error-triggered handoff' do
        expect do
          described_class.perform_now(conversation, assistant)
        end.to change { conversation.messages.template.count }.by(1)

        expect(conversation.reload.status).to eq('open')
        ooo_message = conversation.messages.template.last
        expect(ooo_message.content).to eq('We are currently closed.')
      end
    end

    context 'when no out of office message is configured' do
      before do
        inbox.update!(
          working_hours_enabled: true,
          out_of_office_message: nil
        )
        inbox.working_hours.find_by(day_of_week: Time.current.in_time_zone(inbox.timezone).wday).update!(
          closed_all_day: true,
          open_all_day: false
        )
        allow(mock_llm_chat_service).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff' })
      end

      it 'does not send out of office message' do
        expect do
          described_class.perform_now(conversation, assistant)
        end.not_to(change { conversation.messages.template.count })
      end
    end
  end
end
