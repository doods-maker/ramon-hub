# Relatório de SLA (Resultados → SLA): só o gestor (administrador) — mostra quem atendia cada espera estourada.
class RamonSlaPolicy < ApplicationPolicy
  def show? = @account_user.administrator?
end
