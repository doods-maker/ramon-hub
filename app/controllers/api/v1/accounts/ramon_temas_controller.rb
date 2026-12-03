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
    tema = Ramon::MemoriaTemas.registrar(Current.account, fila_add: [tema_params.to_h], origem: 'hub')[:temas].first
    render json: Ramon::MemoriaTemas.json(tema), status: :created
  rescue Ramon::MemoriaTemas::Erro => e
    render json: { error: e.message }, status: :unprocessable_entity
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
    return render json: { error: Ramon::MemoriaTemas.mensagem_erro(tema) }, status: :unprocessable_entity unless tema.save

    render json: Ramon::MemoriaTemas.json(tema), status: status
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
