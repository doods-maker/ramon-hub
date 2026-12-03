# Calendário de conteúdo: só administrador edita, aprova roteiro e sobe o plano; o jurídico (time advogados) só lê.
class ConteudoSlotPolicy < ApplicationPolicy
  def index?
    @account_user.administrator? || Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::JURIDICO)
  end

  %i[update? aprovar_roteiro? marcar_gravado? importar?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
