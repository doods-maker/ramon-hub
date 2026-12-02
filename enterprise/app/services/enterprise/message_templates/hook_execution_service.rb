module Enterprise::MessageTemplates::HookExecutionService
  ATRASO_ANEXO = 5.seconds # tempo pro anexo terminar de subir antes da IA ler

  def trigger_templates
    super
    return unless should_process_captain_response?
    return perform_handoff unless ia_disponivel?

    schedule_captain_response
  end

  def should_send_greeting?
    return false if captain_handling_conversation?

    super
  end

  def should_send_out_of_office_message?
    return false if captain_handling_conversation?

    super
  end

  def should_send_email_collect?
    return false if captain_handling_conversation?

    super
  end

  private

  # ramon (20/10, decisão Eduardo): a IA responde na hora — rascunho pra equipe nasce na hora; só o que sai sozinho
  # pro cliente espera o atraso aleatório, no envio (Ramon::RespostaIaAtrasadaJob). Anexo: 5s pro arquivo subir.
  # O id da mensagem vai junto: se o cliente mandar outra, só a resposta da mais nova é enviada.
  def schedule_captain_response
    job = Captain::Conversation::ResponseBuilderJob.set(wait: message.attachments.present? ? ATRASO_ANEXO : 0)
    job.perform_later(conversation, assistente, message.id)
  end

  # ramon: no lugar de `inbox.captain_active?`: a caixa do escritório não tem CaptainInbox (o assistente de andamento vem
  # da conversa), então captain_active? seria falso e o hook passaria a conversa à equipe na hora. Vale: há assistente
  # para esta conversa e respostas disponíveis na conta (mesma conta do captain_active?).
  def ia_disponivel?
    assistente.present? && conversation.account.usage_limits[:captain][:responses][:current_available].positive?
  end

  # ramon (Etapa Documentos): o da etapa do lead, senão o da caixa; caixa sem IA = nil.
  def assistente = @assistente ||= Captain::AssistenteDaConversa.para(conversation)

  # ponytail: o perfil é lido no agendamento; mudar perfil/Etapa/Pausa durante a espera não muda o atraso
  def atraso_resposta_ia
    # sorteio em segundos a cada resposta no piloto (faixa: Ramon::IaLimites, tela Como a IA atende)
    return rand(Ramon::IaLimites.de(conversation.account)[:atraso]).seconds if Ramon::PerfilIa.de(conversation).logistica_sai_agora?

    message.attachments.present? ? ATRASO_ANEXO : 0
  end

  def should_process_captain_response?
    conversation.pending? && message.incoming? && assistente.present?
  end

  def perform_handoff
    return unless conversation.pending?

    Rails.logger.info("Captain limit exceeded, performing handoff mid-conversation for conversation: #{conversation.id}")
    agendar_aviso_de_handoff if Ramon::PerfilIa.de(conversation).logistica_sai_agora?(handoff: true)
    conversation.bot_handoff!
    send_out_of_office_message_after_handoff
  end

  # ramon: limite de respostas da IA estourado → mesmo texto do handoff normal (config do assistente,
  # senão i18n na língua da conta) e mesmo atraso. Mesma regra do handoff no job (inclui fora do horário em rascunho).
  # O id da mensagem vai junto: se uma pessoa responder durante a espera, o aviso não sai.
  def agendar_aviso_de_handoff
    content = assistente.config['handoff_message'].presence ||
              I18n.with_locale(conversation.account.locale) { I18n.t('conversations.captain.handoff') }
    params = { message_type: :outgoing, account_id: conversation.account_id, inbox_id: conversation.inbox_id, content: content }
    Conversations::ActivityMessageJob.set(wait: atraso_resposta_ia).perform_later(conversation, params, message.id)
  end

  def send_out_of_office_message_after_handoff
    # Campaign conversations should never receive OOO templates — the campaign itself
    # serves as the initial outreach, and OOO would be confusing in that context.
    return if conversation.campaign.present?

    ::MessageTemplates::Template::OutOfOffice.perform_if_applicable(conversation)
  end

  def captain_handling_conversation?
    conversation.pending? && assistente.present?
  end
end
