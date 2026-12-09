# "Quem vê o quê" (Intranet → Configurações): o que cada pessoa vê, só leitura. Só administrador.
class Api::V1::Accounts::RamonQuemVeController < Api::V1::Accounts::BaseController
  before_action { authorize(:ramon_quem_ve, :index?) }

  def show
    render json: { pessoas: Ramon::QuemVe.new(Current.account).pessoas }
  end
end
