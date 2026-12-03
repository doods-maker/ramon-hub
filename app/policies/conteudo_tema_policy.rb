# Memória de temas: só administrador edita a fila; o jurídico (time advogados) só lê.
class ConteudoTemaPolicy < ApplicationPolicy
  def index?
    @account_user.administrator? || Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::JURIDICO)
  end

  %i[create? update? destroy?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
