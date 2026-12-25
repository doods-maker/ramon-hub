# Conexões (Configurações): só o gestor (administrador).
class RamonConexoesPolicy < ApplicationPolicy
  def index? = @account_user.administrator?
end
