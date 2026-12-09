# "Quem vê o quê" (Intranet → Configurações): o que cada pessoa vê, só leitura. Só administrador.
class Api::V1::Accounts::RamonQuemVeController < Api::V1::Accounts::BaseController
  before_action { head :unauthorized unless Current.account_user.administrator? }

  def show
    render json: { pessoas: Ramon::QuemVe.new(Current.account).pessoas }
  end
end
