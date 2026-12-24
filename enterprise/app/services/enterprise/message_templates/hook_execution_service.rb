module Enterprise::MessageTemplates::HookExecutionService
  def trigger_templates
    super
    return unless captain_conversation_message?

    # Eligibility is demand-level: every inbound customer message in a
    # Captain-connected inbox counts, including conversations a human grabbed
    # first or that arrive while the account is over its usage limit —
    # otherwise the coverage denominator only ever contains conversations
    # Captain was already about to answer.
    track_captain_eligibility
    return unless conversation.pending?
    return perform_handoff unless ia_disponivel?

    Captain::Conversation::ResponseSchedulerService.new(message: message).perform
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

  def track_captain_eligibility
    Captain::ConversationOutcomeTracker.new(
      conversation: conversation,
      assistant: assistente
    ).record_eligibility(at: message.created_at)
  end

  def captain_conversation_message?
    message.captain_response_triggering? && captain_assistant_configured? && !inbox.external_bot_active?
  end

  def perform_handoff
    Rails.logger.info("Captain limit exceeded, performing handoff mid-conversation for conversation: #{conversation.id}")
    agendar_aviso_de_handoff if Ramon::PerfilIa.de(conversation).logistica_sai_agora?(handoff: true)
    conversation.bot_handoff!
    Captain::ConversationEvents.handed_off(
      conversation: conversation,
      assistant: assistente,
      source: Captain::ConversationEvents::Sources::USAGE_LIMIT,
      reason_category: :usage_limit,
      at: Time.current
    )
    send_out_of_office_message_after_handoff
  end

  def send_out_of_office_message_after_handoff
    # Campaign conversations should never receive OOO templates — the campaign itself
    # serves as the initial outreach, and OOO would be confusing in that context.
    return if conversation.campaign.present?

    ::MessageTemplates::Template::OutOfOffice.perform_if_applicable(conversation)
  end

  def captain_handling_conversation?
    conversation.pending? && captain_assistant_configured?
  end

  def captain_assistant_configured?
    assistente.present?
  end

  # ramon (Etapa Documentos): o da etapa do lead, senão o da caixa; caixa sem IA = nil.
  def assistente = @assistente ||= Captain::AssistenteDaConversa.para(conversation)

  # ramon: no lugar de `inbox.captain_active?`, que seria falso na caixa do escritório (o assistente de andamento vem da
  # conversa, não da caixa) e passaria a conversa à equipe na hora.
  def ia_disponivel?
    account = conversation.account
    assistente.present? && account.feature_enabled?('captain_integration') &&
      account.usage_limits[:captain][:responses][:current_available].positive?
  end

  # ramon: limite de respostas da IA estourado → o texto do handoff normal, com o mesmo atraso sorteado.
  # O id da mensagem vai junto: se uma pessoa responder durante a espera, o aviso não sai.
  def agendar_aviso_de_handoff
    content = assistente.config['handoff_message'].presence ||
              I18n.with_locale(conversation.account.locale) { I18n.t('conversations.captain.handoff') }
    params = { message_type: :outgoing, account_id: conversation.account_id, inbox_id: conversation.inbox_id, content: content }
    atraso = rand(Ramon::IaLimites.de(conversation.account)[:atraso]).seconds
    Conversations::ActivityMessageJob.set(wait: atraso).perform_later(conversation, params, message.id)
  end
end
