# Contadores das filas do topo do Funil (Ramon::FilasDoFunil). A lista de cada fila é o índice de leads com ?fila=.
class Api::V1::Accounts::RamonFilasController < Api::V1::Accounts::BaseController
  def show
    authorize(Lead, :index?)
    leads = policy_scope(Current.account.leads).funil
    render json: Ramon::FilasDoFunil.new(account: Current.account, user: Current.user, leads: leads).resumo
  end
end
