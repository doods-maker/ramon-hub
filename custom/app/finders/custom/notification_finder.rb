# Avisos de conversa pela mesma regra de acesso do resto do hub.
module Custom::NotificationFinder
  private

  # O oficial olha só caixa e time, e no escritório também vale a atribuição (ADR 0004) e, na Equipe, só quem participa
  # (ADR 0011). Quem tem cargo personalizado (custom role) segue a regra do enterprise.
  def accessible_conversations
    return super if account_user&.custom_role_id.present?

    Conversations::PermissionFilterService.new(current_account.conversations, current_user, current_account).perform
  end
end
