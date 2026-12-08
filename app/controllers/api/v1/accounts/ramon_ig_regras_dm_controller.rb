# Regras comentário→DM (Marketing › Comentários): palavra + texto + liga/desliga. Só admin (IgComentarioPolicy).
class Api::V1::Accounts::RamonIgRegrasDmController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :check_authorization
  before_action :fetch_regra, only: %i[update destroy]

  def create
    salvar(Current.account.ig_regras_dm.new(regra_params.except(:ativa)), :created) # nasce desligada, sempre
  end

  def update
    @regra.assign_attributes(regra_params)
    salvar(@regra, :ok)
  end

  def destroy
    @regra.destroy!
    head :no_content
  end

  private

  def salvar(regra, status)
    return render json: { error: regra.errors.full_messages.to_sentence }, status: :unprocessable_entity unless regra.save

    render json: regra.json, status: status
  end

  def fetch_regra
    @regra = Current.account.ig_regras_dm.find(params[:id])
  end

  def regra_params
    params.permit(:palavra, :texto, :ativa)
  end

  def check_authorization
    authorize(:ig_comentario, :"#{action_name}?")
  end
end
