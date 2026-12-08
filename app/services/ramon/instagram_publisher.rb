# Publica uma peça (carrossel/estático/reel/story) no @ramonantonioadvogados pela Graph API
# do Instagram — paridade com motor-marketing/lib/publicar-ig.mjs. Story só com arte 9:16
# (4:5 quebra). Colaborador: crédito na legenda → @ (story não leva legenda nem colaborador).
class Ramon::InstagramPublisher
  GRAPH = 'https://graph.instagram.com/v26.0'.freeze
  PRAZO = { imagem: 300, video: 900 }.freeze # s, relógio de parede, pro contêiner ficar pronto
  ABRIR = 10 # s
  LER = 30 # s
  # métrica de insights da Meta → coluna de Peca (#metricas)
  METRICAS = { 'reach' => :alcance, 'saved' => :salvamentos, 'shares' => :compartilhamentos,
               'likes' => :curtidas, 'comments' => :comentarios }.freeze

  # Espelho de motor-marketing packs/marca-ramon-antonio/brand.json → identidades (22/09).
  COLABORADORES = {
    'Dr. Ramon Antonio' => 'ramon_antonio__', 'Eduardo Schlata' => 'eduardoschlata', 'Brenda Antunes' => 'brendantunes',
    'Rafaela Pinter' => 'rafaelabpf', 'Tamires de Farias' => 'tamidefarias', 'Crisleine Antonio' => 'crisleine_antonio'
  }.freeze

  class Erro < StandardError; end

  # Quem a Meta convida como colaborador: nomes citados na legenda (máx. 3).
  def self.colaboradores(legenda)
    COLABORADORES.filter_map { |nome, arroba| arroba if legenda.to_s.include?(nome) }.first(3)
  end

  def initialize(peca, token: GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil), espera: 5)
    @peca = peca
    @token = token
    @espera = espera
  end

  def publicar
    raise Erro, 'Token do Instagram ausente (super admin → Instagram → RAMON_IG_PUBLISH_TOKEN)' if @token.blank?

    container = criar_container
    aguardar(container, PRAZO[@peca.video? ? :video : :imagem])
    publicar_container(container)
  end

  # Desempenho de um post publicado (Ramon::PecaMetricasJob).
  def metricas(media_id)
    dados = get("#{media_id}/insights", metric: METRICAS.keys.join(','))['data']
    Array(dados).each_with_object({}) do |item, acc|
      coluna = METRICAS[item['name']]
      acc[coluna] = (item.dig('total_value', 'value') || item.dig('values', 0, 'value')).to_i if coluna
    end
  end

  # Post feito à mão: acha o id pelo link nos últimos 50 da conta.
  # ponytail: sem paginação, post com mais de 50 publicações de idade não é achado (métrica fica vazia).
  def media_id_do_link(permalink)
    return if permalink.blank?

    alvo = normalizar_link(permalink)
    Array(get('me/media', fields: 'id,permalink', limit: 50)['data']).find { |m| normalizar_link(m['permalink']) == alvo }&.dig('id')
  end

  # Últimos posts do feed (Grid do Planner, Ramon::InstagramFeed).
  def recentes(limite)
    campos = 'id,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count'
    Array(get('me/media', fields: campos, limit: limite)['data'])
  end

  def permalink(media_id)
    get(media_id, fields: 'permalink')['permalink']
  rescue StandardError
    nil
  end

  # --- Comentários (Ramon::IgComentarios) ---

  def midias(limite)
    Array(get('me/media', fields: 'id,permalink,thumbnail_url,media_url,media_type', limit: limite)['data'])
  end

  def comentarios(media_id)
    Array(get("#{media_id}/comments", fields: 'id,text,username,timestamp,hidden,replies{id,username,text,timestamp}', limit: 50)['data'])
  end

  def usuario = get('me', fields: 'username')['username']

  def responder_comentario(id, texto) = post("#{id}/replies", message: texto)

  def esconder_comentario(id, esconder) = post(id, hide: esconder ? 'true' : 'false')

  # Private reply: uma por comentário, até 7 dias depois dele.
  def resposta_privada(comment_id, texto)
    post('me/messages', recipient: { comment_id: comment_id }.to_json, message: { text: texto }.to_json)
  end

  # Seguiram/deixaram de seguir entre inicio e fim (Ramon::IgSeguidoresJob). nil = sem dado (conta < 100 seguidores).
  def seguidores_do_dia(inicio, fim)
    params = { metric: 'follows_and_unfollows', period: 'day', metric_type: 'total_value', breakdown: 'follow_type',
               since: inicio.to_i, until: fim.to_i }
    item = Array(get('me/insights', params)['data']).first
    resultados = Array(item&.dig('total_value', 'breakdowns', 0, 'results'))
    return if resultados.empty?

    valor = ->(tipo) { resultados.find { |r| Array(r['dimension_values']).include?(tipo) }&.dig('value').to_i }
    { seguiram: valor.call('FOLLOWER'), deixaram: valor.call('NON_FOLLOWER') }
  end

  private

  def normalizar_link(link)
    link.to_s.split('?').first.to_s.chomp('/')
  end

  # Falha AQUI é ambígua: a Meta pode ter publicado e só perdemos a resposta.
  def publicar_container(container)
    id = post('me/media_publish', creation_id: container)['id']
    raise Erro, 'resposta sem id' if id.blank?

    id
  rescue StandardError => e
    raise Erro, "Pode ter ido ao ar — conferir no Instagram antes de tentar de novo. (#{e.message})"
  end

  def criar_container
    case @peca.tipo
    when 'carrossel' then carrossel
    when 'reel' then post('me/media', reel)['id']
    when 'story' then post('me/media', story)['id']
    else post('me/media', base.merge(image_url: @peca.imagens.first))['id']
    end
  end

  def reel
    params = base.merge(media_type: 'REELS', video_url: @peca.video_url, cover_url: @peca.imagens.first, share_to_feed: true)
    params[:trial_params] = { graduation_strategy: 'SS_PERFORMANCE' }.to_json if @peca.trial
    params
  end

  # Story: sempre imagem 9:16, sem legenda e sem colaborador (a API não aceita).
  def story = { media_type: 'STORIES', image_url: @peca.imagens.first }

  def carrossel
    filhos = @peca.imagens.map { |url| post('me/media', image_url: url, is_carousel_item: true)['id'] }
    post('me/media', base.merge(media_type: 'CAROUSEL', children: filhos.join(',')))['id']
  end

  def base
    achados = self.class.colaboradores(@peca.legenda)
    { caption: @peca.legenda }.merge(achados.any? ? { collaborators: achados.to_json } : {})
  end

  def aguardar(id, prazo)
    limite = Process.clock_gettime(Process::CLOCK_MONOTONIC) + prazo
    loop do
      codigo = get(id, fields: 'status_code')['status_code']
      return if codigo == 'FINISHED'
      raise Erro, "Contêiner #{id}: #{codigo}" if %w[ERROR EXPIRED].include?(codigo)
      raise Erro, "Contêiner #{id} não ficou pronto a tempo" if Process.clock_gettime(Process::CLOCK_MONOTONIC) >= limite

      sleep @espera
    end
  end

  def post(caminho, params)
    uri = URI("#{GRAPH}/#{caminho}")
    req = Net::HTTP::Post.new(uri)
    req.set_form_data(params.merge(access_token: @token))
    enviar(uri, req)
  end

  def get(caminho, params)
    uri = URI("#{GRAPH}/#{caminho}")
    uri.query = URI.encode_www_form(params.merge(access_token: @token))
    enviar(uri, Net::HTTP::Get.new(uri))
  end

  # Prazo explícito: sem ele um travamento de rede deixa a peça "publicando" sem saber se foi ao ar.
  def enviar(uri, req)
    responder Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: ABRIR, read_timeout: LER) { |http| http.request(req) }
  end

  def responder(res)
    corpo = corpo_json(res)
    unless res.is_a?(Net::HTTPSuccess)
      mensagem = corpo.is_a?(Hash) && corpo['error'].is_a?(Hash) ? corpo['error']['message'] : nil
      raise Erro, mensagem.presence || "HTTP #{res.code}"
    end
    raise Erro, 'Resposta inválida da Meta' unless corpo.is_a?(Hash)

    corpo
  end

  def corpo_json(res)
    JSON.parse(res.body.presence || '{}')
  rescue JSON::ParserError
    nil
  end
end
