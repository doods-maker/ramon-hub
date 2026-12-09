# Tela Uso e custo (Inteligência): números do período e provedor/modelo em vigor por função. Só administrador.
# O teto diário em US$ do alerta só se muda em Como a IA atende (IA-06: um lugar só, salvo no botão, no Histórico). A troca de modelo por função usa a
# API captain/preferences (mecanismo do upstream) — a trava da assinatura mora no Account.
class Api::V1::Accounts::RamonIaUsoController < Api::V1::Accounts::BaseController
  before_action :check_authorization

  def show
    render json: Ramon::IaUsoResumo.new(Current.account, params[:periodo].to_s).perform
  end

  private

  def check_authorization
    authorize(:ramon_ia, :gerenciar?)
  end
end
