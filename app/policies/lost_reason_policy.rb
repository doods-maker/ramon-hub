# Motivos de perda (FU-11): a tela de Configurações é só do administrador.
class LostReasonPolicy < ApplicationPolicy
  def index? = @account_user.administrator?
  def create? = @account_user.administrator?
  def update? = @account_user.administrator?
  def destroy? = @account_user.administrator?
  def fundir? = @account_user.administrator?
  def reorder? = @account_user.administrator?
end
