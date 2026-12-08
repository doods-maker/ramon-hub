# Grid do Planner: últimos posts reais do @ramonantonioadvogados com capa, data e números.
# Sem token = não conectado; erro da Meta vira motivo na tela (nunca quebra o Grid).
class Ramon::InstagramFeed
  LIMITE = 30
  CACHE = 'ramon/instagram_feed'.freeze

  def self.recentes(token: GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil))
    return { conectado: false, posts: [] } if token.blank?

    cliente = Ramon::InstagramPublisher.new(nil, token: token)
    { conectado: true, posts: Rails.cache.fetch(CACHE, expires_in: 15.minutes) { buscar(cliente) } }
  rescue Ramon::InstagramPublisher::Erro, Net::OpenTimeout, Net::ReadTimeout, SocketError => e
    { conectado: true, erro: e.message, posts: [] }
  end

  def self.buscar(cliente)
    cliente.recentes(LIMITE).map { |m| post_hash(m, numeros(cliente, m['id'])) }
  end

  # Insights por post (6 h de cache): post sem insights fica sem números, a lista segue.
  def self.numeros(cliente, id)
    Rails.cache.fetch("#{CACHE}/numeros/#{id}", expires_in: 6.hours) { cliente.metricas(id).slice(:alcance, :salvamentos) }
  rescue StandardError => e
    Rails.logger.info("InstagramFeed: insights de #{id}: #{e.class.name} #{e.message}")
    {}
  end

  def self.post_hash(media, numeros)
    { id: media['id'], permalink: media['permalink'], capa: media['thumbnail_url'] || media['media_url'],
      tipo: media['media_type'], quando: media['timestamp'], curtidas: media['like_count'],
      comentarios: media['comments_count'], alcance: numeros[:alcance], salvamentos: numeros[:salvamentos] }
  end

  private_class_method :buscar, :numeros, :post_hash
end
