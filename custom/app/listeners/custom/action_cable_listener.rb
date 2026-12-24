# Tempo real do hub: destinatários pela regra de acesso do escritório, leads e "IA digitando".
module Custom::ActionCableListener
  include Events::Types

  # "IA digitando" só para a equipe — sem o contato e sem dispatcher (webhooks/canal não recebem). Ramon::IaDigitando.
  def ia_digitando(conversation, assistant, ligado)
    broadcast(conversation.account, inbox_user_tokens(conversation), ligado ? CONVERSATION_TYPING_ON : CONVERSATION_TYPING_OFF,
              { conversation: conversation.push_event_data, user: assistant.push_event_data, is_private: false })
  end

  def lead_created(event)
    lead = event.data[:lead]
    broadcast(lead.account, lead_tokens(lead), LEAD_CREATED, lead.push_event_data)
  end

  def lead_updated(event)
    lead = event.data[:lead]
    broadcast(lead.account, lead_tokens(lead), LEAD_UPDATED, lead.push_event_data)
  end

  private

  # O lead só vai pra quem o vê (LeadPolicy::Scope: admin, visão total ou conversa/contato visível).
  def lead_tokens(lead)
    LeadPolicy.quem_ve(lead).map(&:pubsub_token)
  end

  # Quem tem acesso por atribuição ou por time, fora da caixa, também recebe o tempo real (ADR 0004).
  def inbox_user_tokens(conversation)
    user_tokens(conversation.account, conversation_agents(conversation))
  end

  def conversation_agents(conversation)
    # Na caixa Equipe só quem participa recebe; os admins entram em user_tokens (ADR 0011).
    return User.where(id: conversation.conversation_participants.select(:user_id)) if conversation.inbox.equipe?

    User.where(id: conversation.inbox.members.select(:id))
        .or(User.where(id: [conversation.assignee_id, *conversation.team&.members&.ids].compact))
  end
end
