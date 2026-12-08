# Teses do conteúdo (Temas): admin edita a lista; advogada só lê.
class Api::V1::Accounts::RamonConteudoTesesController < Api::V1::Accounts::BaseController
  # Reusa a ConteudoTemaPolicy de propósito: mesmas regras (admin edita, jurídico lê).
  before_action :current_account
  before_action :fetch_tese, only: %i[update destroy]
  before_action :check_authorization

  def index
    teses = Current.account.conteudo_teses.ordenadas
    render json: { payload: teses.map(&:json), pode_editar: policy(:conteudo_tema).update? }
  end

  def create
    tese = Current.account.conteudo_teses.new(tese_params)
    tese.position = (Current.account.conteudo_teses.maximum(:position) || 0) + 1 if params[:position].blank?
    salvar(tese, :created)
  end

  def update
    @tese.assign_attributes(tese_params)
    salvar(@tese, :ok)
  end

  def destroy
    @tese.destroy!
    head :no_content
  end

  private

  def salvar(tese, status)
    return render json: { error: tese.errors.full_messages.to_sentence }, status: :unprocessable_entity unless tese.save

    render json: tese.json, status: status
  end

  def fetch_tese
    @tese = Current.account.conteudo_teses.find(params[:id])
  end

  def tese_params
    params.permit(:nome, :foco, :peso, :ativa, :position)
  end

  def check_authorization
    authorize(:conteudo_tema, :"#{action_name}?")
  end
end
