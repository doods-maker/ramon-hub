# Seguidores por dia (spec 2026-12-08): relê os últimos 3 dias fechados (a Meta atrasa até 48 h) e sobrescreve.
# Sem token ou sem RAMON_CONTEUDO_ACCOUNT_ID, não faz nada. Dia sem dado (conta < 100 seguidores) não é gravado.
class Ramon::IgSeguidoresJob < ApplicationJob
  queue_as :scheduled_jobs

  DIAS = 3

  def perform
    token = GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil)
    return if token.blank?

    conta = Account.find_by(id: ENV.fetch('RAMON_CONTEUDO_ACCOUNT_ID', nil))
    return if conta.nil?

    cliente = Ramon::InstagramPublisher.new(nil, token: token)
    fuso = ActiveSupport::TimeZone[Ramon::GradeConteudo::FUSO]
    (1..DIAS).each { |n| gravar(conta, cliente, fuso, fuso.today - n) }
  end

  private

  def gravar(conta, cliente, fuso, data)
    inicio = fuso.local(data.year, data.month, data.day)
    numeros = cliente.seguidores_do_dia(inicio, inicio + 1.day)
    conta.ig_seguidores_dia.find_or_initialize_by(data: data).update!(numeros) if numeros
  rescue StandardError => e # erro num dia não para os outros
    Rails.logger.warn("IgSeguidoresJob: #{data}: #{e.class.name} #{e.message}")
  end
end
