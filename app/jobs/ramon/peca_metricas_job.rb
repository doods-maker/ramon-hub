# Lê do Instagram o desempenho das peças publicadas nos últimos JANELA dias (alcance, salvamentos...).
# Desligado até o Tech Provider (RAMON_IG_INSIGHTS=on); erro numa peça não para as outras.
class Ramon::PecaMetricasJob < ApplicationJob
  queue_as :low

  JANELA = 60.days

  def perform
    return if ENV.fetch('RAMON_IG_INSIGHTS', 'off') != 'on'

    candidatas.find_each do |peca|
      publisher = Ramon::InstagramPublisher.new(peca)
      id = peca.ig_media_id.presence || descobrir_id(peca, publisher)
      next Rails.logger.info("PecaMetricasJob: peça #{peca.id}: link não achado entre os últimos posts") if id.blank?

      metricas = publisher.metricas(id)
      peca.update_columns(metricas.merge(metricas_em: Time.current)) # rubocop:disable Rails/SkipsModelValidations
    rescue StandardError => e # Meta recusou, rede, timeout: loga e segue para a próxima peça
      Rails.logger.warn("PecaMetricasJob: peça #{peca.id}: #{e.class.name} #{e.message}")
    end
  end

  private

  # Story não tem métrica aqui; peça postada à mão só tem o link (id descoberto na hora).
  def candidatas
    Peca.where(status: 'publicado', tipo: Peca::TIPOS - ['story'])
        .where('ig_media_id IS NOT NULL OR (publicado_fora AND permalink IS NOT NULL)')
        .where('COALESCE(agendado_para, updated_at) >= ?', JANELA.ago)
  end

  def descobrir_id(peca, publisher)
    id = publisher.media_id_do_link(peca.permalink)
    peca.update_columns(ig_media_id: id) if id # rubocop:disable Rails/SkipsModelValidations
    id
  end
end
