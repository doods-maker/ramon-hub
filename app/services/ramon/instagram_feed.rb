# Grid do Planner: últimos posts reais do @ramonantonioadvogados com capa, data e números.
# Sem token = não conectado; qualquer erro vira motivo na tela (nunca quebra o Grid).
# ponytail: uma chave de cache para a conta única do IG; trocar o token mostra o feed antigo por até 15 min.
class Ramon::InstagramFeed
  LIMITE = 30
  CACHE = 'ramon/instagram_feed'.freeze

  def self.recentes(token: GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil))
    return { conectado: false, posts: [] } if token.blank?

    cliente = Ramon::InstagramPublisher.new(nil, token: token)
    { conectado: true, posts: Rails.cache.fetch(CACHE, expires_in: 15.minutes) { buscar(cliente) } }
  rescue StandardError => e
    Rails.logger.warn("InstagramFeed: #{e.class.name} #{e.message}")
    { conectado: true, erro: e.message, posts: [] }
  end

  # Insights em paralelo: 30 chamadas em fila estourariam o tempo da requisição com o cache frio.
  def self.buscar(cliente)
    medias = cliente.recentes(LIMITE)
    numeros = medias.map { |m| Concurrent::Promises.future { numeros(cliente, m['id']) } }.map(&:value)
    medias.zip(numeros).map { |m, n| post_hash(m, n || {}) }
  end

  # 6 h de cache, inclusive da falha: post sem insights fica sem números e não é perguntado de novo a cada leitura.
  def self.numeros(cliente, id)
    Rails.cache.fetch("#{CACHE}/numeros/#{id}", expires_in: 6.hours) do
      cliente.metricas(id).slice(:alcance, :salvamentos)
    rescue StandardError => e
      Rails.logger.info("InstagramFeed: insights de #{id}: #{e.class.name} #{e.message}")
      {}
    end
  end

  def self.post_hash(media, numeros)
    { id: media['id'], permalink: media['permalink'], capa: media['thumbnail_url'] || media['media_url'],
      tipo: media['media_type'], quando: media['timestamp'] && Time.zone.parse(media['timestamp']).utc.iso8601,
      curtidas: media['like_count'], comentarios: media['comments_count'],
      alcance: numeros[:alcance], salvamentos: numeros[:salvamentos] }
  end

  private_class_method :buscar, :numeros, :post_hash
end
