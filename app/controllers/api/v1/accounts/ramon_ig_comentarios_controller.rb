# Marketing › Comentários: comentários do Instagram (sem resposta / todos) + responder, Direct e esconder. Só admin.
class Api::V1::Accounts::RamonIgComentariosController < Api::V1::Accounts::BaseController
  LIMITE = 200

  before_action :current_account
  before_action :check_authorization
  before_action :fetch_comentario, except: :index

  rescue_from Ramon::IgComentarios::Invalido, Ramon::InstagramPublisher::Erro do |e|
    render json: { error: e.message }, status: :unprocessable_entity
  end

  def index
    todos = Current.account.ig_comentarios
    lista = params[:filtro] == 'todos' ? todos : todos.sem_resposta
    render json: {
      comentarios: lista.recentes.limit(LIMITE).map(&:json),
      sem_resposta: todos.sem_resposta.count,
      dm_auto: Ramon::IgComentarios.dm_auto?,
      conectado: Ramon::IgComentarios.token.present?,
      regras: Current.account.ig_regras_dm.order(:id).map(&:json)
    }
  end

  # Não se chama `responder`: o gem responders já usa esse nome no ActionController.
  def responder_comentario
    render json: Ramon::IgComentarios.responder(@comentario, params[:texto], Current.user).json
  end

  def direct
    render json: Ramon::IgComentarios.direct(@comentario, params[:texto]).json
  end

  def esconder
    render json: Ramon::IgComentarios.esconder(@comentario, ActiveModel::Type::Boolean.new.cast(params[:escondido]) || false).json
  end

  private

  def fetch_comentario
    @comentario = Current.account.ig_comentarios.find(params[:id])
  end

  def check_authorization
    authorize(:ig_comentario, :"#{action_name}?")
  end
end
