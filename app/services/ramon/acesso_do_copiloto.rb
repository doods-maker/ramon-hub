# As conversas que o Copiloto pode ler, por prepend em Captain::Copilot::ConversationAccess: a conversa da Equipe nunca vai
# para a IA (ADR 0011) e o agente só lê o que é do escopo dele (ADR 0004), pela mesma regra da lista de conversas.
module Ramon::AcessoDoCopiloto
  private

  def accessible_conversations(account:, user:)
    account_user = account.account_users.find_by(user_id: user&.id)
    return account.conversations.none unless account_user

    conversas = Ramon::Equipe.fora_da_caixa(account.conversations)
    # administrador com cargo personalizado: o filtro abaixo só olha o papel e liberaria tudo; vale a regra do Chatwoot
    return super.where(id: conversas.select(:id)) if account_user.administrator? && account_user.custom_role_id.present?

    Conversations::PermissionFilterService.new(conversas, user, account).perform
  end
end
