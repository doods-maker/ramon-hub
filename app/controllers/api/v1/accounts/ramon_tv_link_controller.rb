# Link só de leitura da TV (Resultados → TV): o admin vê se há link, gera um novo (o anterior morre) ou revoga.
# O link inteiro só volta no create; depois disso a conta guarda só o digest (Ramon::TvLink).
class Api::V1::Accounts::RamonTvLinkController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :check_admin_authorization?

  def show
    render json: { desde: Ramon::TvLink.desde(Current.account) }
  end

  def create
    url = Ramon::TvLink.gerar(Current.account)
    render json: { url: url, desde: Ramon::TvLink.desde(Current.account) }
  end

  def destroy
    Ramon::TvLink.revogar(Current.account)
    head :no_content
  end
end
