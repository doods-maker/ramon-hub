# Quem vê o quê (Configurações): só o gestor (administrador).
class RamonQuemVePolicy < ApplicationPolicy
  def index? = @account_user.administrator?
end
