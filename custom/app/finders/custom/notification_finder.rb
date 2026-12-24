# Avisos de conversa pela mesma regra de acesso do resto do hub.
module Custom::NotificationFinder
  private

  # Sem super de propósito: o oficial olha só caixa e time, e no escritório também vale a atribuição (ADR 0004) e, na
  # Equipe, só quem participa (ADR 0011). O PermissionFilterService já cobre o perfil personalizado do enterprise.
  def accessible_conversations
    Conversations::PermissionFilterService.new(current_account.conversations, current_user, current_account).perform
  end
end
