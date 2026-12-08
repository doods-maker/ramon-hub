# Tela "Planner" do Marketing: período (horários + peças + sem data + ideias + fila), vincular peça a horário e datas comemorativas.
class Api::V1::Accounts::RamonPlannerController < Api::V1::Accounts::BaseController
  MAX_DIAS = 92
  LEAD_POST_SQL = "custom_attributes->'instagram_post'->>'media_id'".freeze

  before_action :current_account
  before_action :check_authorization
  before_action :fetch_evento, only: %i[atualizar_evento apagar_evento]

  rescue_from Ramon::Planner::Ocupado do |e|
    render json: { error: e.message }, status: :conflict
  end
  rescue_from Ramon::Planner::Invalido do |e|
    render json: { error: e.message }, status: :unprocessable_entity
  end

  def index
    de, ate = intervalo
    return render json: { error: 'Período inválido.' }, status: :unprocessable_entity unless de

    render json: Ramon::Planner.periodo(Current.account, de: de, ate: ate)
                               .merge(pode_editar: policy(:planner).vincular?, formatos: ConteudoSlot::FORMATOS)
  end

  # Grid: últimos posts reais do Instagram (Ramon::InstagramFeed).
  def instagram
    feed = Ramon::InstagramFeed.recentes
    render json: feed.merge(posts: com_seguidores(com_leads(feed[:posts])))
  end

  def vincular
    Ramon::Planner.vincular!(Current.account.pecas.find(params[:peca_id]), Current.account.conteudo_slots.find(params[:slot_id]))
    render json: { ok: true }
  end

  def desvincular
    Ramon::Planner.desvincular!(Current.account.pecas.find(params[:peca_id]))
    render json: { ok: true }
  end

  def criar_evento
    salvar(ConteudoEvento.new(account: Current.account))
  end

  def atualizar_evento
    salvar(@evento)
  end

  def apagar_evento
    @evento.destroy!
    head :no_content
  end

  private

  # Leads que cada post trouxe (Ramon::OrigemPostInstagram): fora do cache de 15 min do feed, numa consulta só.
  def com_leads(posts)
    return posts if posts.blank?

    # unscope(:order): o default_scope de Lead ordena e quebraria o GROUP BY.
    contagem = Current.account.leads.unscope(:order).where("#{LEAD_POST_SQL} IN (?)", posts.map { |p| p[:id].to_s })
                      .group(Arel.sql(LEAD_POST_SQL)).count
    posts.map { |p| p.merge(leads: contagem.fetch(p[:id].to_s, 0)) }
  end

  # Saldo de seguidores do dia (SP) em que cada post saiu (Ramon::IgSeguidoresJob), numa consulta só; nil = sem dado.
  def com_seguidores(posts)
    return posts if posts.blank?

    dia = ->(p) { p[:quando].present? ? Time.zone.parse(p[:quando].to_s).in_time_zone(Ramon::GradeConteudo::FUSO).to_date : nil }
    saldos = Current.account.ig_seguidores_dia.where(data: posts.filter_map(&dia).uniq).to_h { |s| [s.data, s.seguiram - s.deixaram] }
    posts.map { |p| p.merge(seguidores_dia: saldos[dia.call(p)]) }
  end

  def check_authorization
    authorize(:planner, :"#{action_name}?")
  end

  def fetch_evento
    @evento = Current.account.conteudo_eventos.find(params[:evento_id])
  end

  def salvar(evento)
    evento.assign_attributes(params.permit(:data, :titulo, :nota).to_h.merge(editado_em: Time.current))
    return render json: { error: evento.errors.full_messages.to_sentence }, status: :unprocessable_entity unless evento.save

    render json: { id: evento.id, data: evento.data, titulo: evento.titulo, nota: evento.nota }
  end

  # [de, ate] (padrão: semana atual em São Paulo); nil se inválido, invertido ou maior que MAX_DIAS.
  def intervalo
    hoje = ActiveSupport::TimeZone[Ramon::GradeConteudo::FUSO].today
    de = params[:de].present? ? Date.iso8601(params[:de].to_s) : hoje.beginning_of_week
    ate = params[:ate].present? ? Date.iso8601(params[:ate].to_s) : de.end_of_week
    [de, ate] if ate >= de && (ate - de) < MAX_DIAS
  rescue Date::Error
    nil
  end
end
