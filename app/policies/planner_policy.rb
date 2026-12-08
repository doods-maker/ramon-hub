# Planner do Marketing: o jurídico (time advogados) só lê; só administrador vincula peça e mexe em data comemorativa.
class PlannerPolicy < ApplicationPolicy
  def index?
    @account_user.administrator? || Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::JURIDICO)
  end

  def instagram? = index?

  %i[vincular? desvincular? criar_evento? atualizar_evento? apagar_evento?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
