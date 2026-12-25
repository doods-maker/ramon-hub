class Captain::FaqSuggestionPolicy < ApplicationPolicy
  def index?
    true
  end

  def show?
    true
  end

  # FORK(ramon): atendente vê a sugestão; editar, aprovar e dispensar é só do administrador (vira resposta ao cliente)
  def update?
    @account_user.administrator?
  end

  def approve?
    @account_user.administrator?
  end

  def dismiss?
    @account_user.administrator?
  end
end
