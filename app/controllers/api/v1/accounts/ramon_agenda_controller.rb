# Tela Agenda. google: compromissos do comercial, só para admin ou membro de sdr/closer (ids fora do comercial são ignorados).
# feriados: qualquer pessoa da conta.
class Api::V1::Accounts::RamonAgendaController < Api::V1::Accounts::BaseController
  CACHE_TTL = 2.minutes
  MAX_DIAS = 70

  before_action :check_acesso, only: :google
  before_action :parse_periodo

  def google
    pedidos = params[:user_ids].present? ? Array(params[:user_ids]).map(&:to_i) & membro_ids : membro_ids
    payload, erros = coletar(GoogleAgendaConta.conectadas.where(user_id: pedidos))
    render json: { payload: payload.sort_by { |e| e[:inicio] }, erros: erros, membros: membros }
  end

  def feriados
    fuso = 'America/Sao_Paulo'
    render json: { feriados: Ramon::Agenda::Feriados.do_periodo(@from.in_time_zone(fuso).to_date, @to.in_time_zone(fuso).to_date) }
  end

  private

  def coletar(contas)
    payload = []
    erros = []
    contas.find_each do |conta|
      payload.concat(eventos_de(conta))
    rescue StandardError => e
      # LGPD: só a classe e os ids, nunca título nem mensagem. StandardError: uma pessoa nunca derruba as outras.
      Rails.logger.warn "Ramon agenda: google falhou (#{e.class}) user=#{conta.user_id}"
      erros << conta.user_id
    end
    [payload, erros]
  end

  def eventos_de(conta)
    Rails.cache.fetch("ramon_agenda_google:#{conta.user_id}:#{@from.iso8601}:#{@to.iso8601}", expires_in: CACHE_TTL) do
      Ramon::GoogleAgenda::Cliente.new(conta).eventos(de: @from, ate: @to)
                                  .reject { |e| e[:cancelado] || e[:hub_task_id].present? }
                                  .map { |e| { user_id: conta.user_id, inicio: e[:inicio], fim: e[:fim], titulo: e[:titulo], link: e[:link] } }
    end
  end

  def membro_ids
    @membro_ids ||= [Ramon::Papeis::SDR, Ramon::Papeis::CLOSER].flat_map { |p| Ramon::Papeis.membro_ids(Current.account, p) }.uniq
  end

  def membros
    User.where(id: membro_ids).order(:name).map { |u| { id: u.id, name: u.name } }
  end

  def check_acesso
    return if Current.account_user.administrator? || membro_ids.include?(Current.user.id)

    head :forbidden
  end

  def parse_periodo
    @from = Time.zone.parse(params[:from].to_s)
    @to = Time.zone.parse(params[:to].to_s)
    return if @from && @to && @to > @from && (@to - @from) <= MAX_DIAS.days

    head :unprocessable_entity
  rescue ArgumentError
    head :unprocessable_entity
  end
end
