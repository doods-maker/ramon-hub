# As conversas que o Copiloto pode ler, por prepend em Captain::Copilot::ConversationAccess: a conversa da Equipe nunca vai
# para a IA (ADR 0011) e o agente só lê o que é do escopo dele (ADR 0004), pela mesma regra da lista de conversas.
module Ramon::AcessoDoCopiloto
  private

  def accessible_conversations(account:, user:)
    return account.conversations.none unless user && account.account_users.exists?(user_id: user.id)

    Conversations::PermissionFilterService.new(Ramon::Equipe.fora_da_caixa(account.conversations), user, account).perform
  end
end
