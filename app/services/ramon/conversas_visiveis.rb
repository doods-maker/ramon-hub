# As conversas que a pessoa da requisição vê (Conversations::PermissionFilterService; admin vê todas), como
# subconsulta SQL para os números e listas da Inteligência que leem views (bi_ia_*): filtra ANTES do LIMIT e das
# contagens, para o chip não dizer 12 e a lista mostrar "nenhum".
module Ramon::ConversasVisiveis
  module_function

  def sql(user = Current.user, account = Current.account)
    Conversations::PermissionFilterService.new(account.conversations, user, account).perform.select(:id).to_sql
  end
end
