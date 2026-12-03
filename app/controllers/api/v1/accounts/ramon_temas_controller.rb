# Tela "Memória de temas" do Conteúdo: o que já saiu + fila de sugestões. Admin edita a fila; advogada só lê.
class Api::V1::Accounts::RamonTemasController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :fetch_tema, only: %i[update destroy]
  before_action :check_authorization

  def index
    dias = params[:dias].presence&.to_i || 120
    render json: Ramon::MemoriaTemas.consulta(Current.account, dias: dias).merge(pode_editar: policy(:conteudo_tema).update?)
  end

  def create
    tema = Current.account.conteudo_temas.new(tema_params.merge(tipo: 'fila', origem: 'hub'))
    tema.status = 'aguardando-fato' if tema.status.blank?
    salvar(tema, :created)
  end

  def update
    @tema.assign_attributes(tema_params)
    salvar(@tema, :ok)
  end

  def destroy
    @tema.destroy!
    head :no_content
  end

  private

  def salvar(tema, status)
    return render json: { error: tema.errors.full_messages.to_sentence }, status: :unprocessable_entity unless tema.save

    render json: tema.slice(:id, :tipo, :data, :formato, :tese, :texto, :status, :origem), status: status
  end

  def fetch_tema
    @tema = Current.account.conteudo_temas.fila.find(params[:id])
  end

  def tema_params
    params.permit(:texto, :tese, :status)
  end

  def check_authorization
    authorize(:conteudo_tema, :"#{action_name}?")
  end
end
