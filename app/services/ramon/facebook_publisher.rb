# Publica uma peça (carrossel/estático/reel/story) na Página do Facebook do escritório pela Graph API.
# Falha aqui nunca derruba o Instagram: quem chama (Ramon::PublicarFacebookJob) cuida do estado.
class Ramon::FacebookPublisher
  GRAPH = 'https://graph.facebook.com/v26.0'.freeze
  RUPLOAD = 'https://rupload.facebook.com/video-upload/v26.0'.freeze
  PRAZO_VIDEO = 900 # s, relógio de parede, pro Reel terminar de processar
  ABRIR = 10 # s
  LER = 30 # s

  class Erro < StandardError; end

  def self.conectado?
    GlobalConfigService.load('RAMON_FB_PAGE_ID', nil).present? && GlobalConfigService.load('RAMON_FB_PAGE_TOKEN', nil).present?
  end

  def initialize(peca, token: GlobalConfigService.load('RAMON_FB_PAGE_TOKEN', nil),
                 page_id: GlobalConfigService.load('RAMON_FB_PAGE_ID', nil), espera: 5)
    @peca = peca
    @token = token
    @page = page_id
    @espera = espera
  end

  # Devolve o id do post (Reel/vídeo: o video_id).
  def publicar
    raise Erro, 'Facebook não configurado (super admin → Facebook → RAMON_FB_PAGE_ID e RAMON_FB_PAGE_TOKEN)' if @token.blank? || @page.blank?

    id = case @peca.tipo
         when 'carrossel' then carrossel
         when 'reel' then reel
         when 'story' then story
         else estatico
         end
    raise Erro, 'resposta sem id' if id.blank?

    id
  end

  # O link pode vir relativo (/reel/123).
  def permalink(id)
    link = get(id, fields: 'permalink_url')['permalink_url']
    link.to_s.start_with?('/') ? "https://www.facebook.com#{link}" : link.presence
  rescue StandardError
    nil
  end

  private

  def estatico
    resposta = post("#{@page}/photos", url: @peca.imagens.first, message: @peca.legenda)
    resposta['post_id'] || resposta['id']
  end

  def carrossel
    fotos = @peca.imagens.map { |url| foto_oculta(url) }
    anexos = fotos.each_with_index.to_h { |id, i| ["attached_media[#{i}]", { media_fbid: id }.to_json] }
    post("#{@page}/feed", { message: @peca.legenda }.merge(anexos))['id']
  end

  # Story não leva legenda; a foto vira story pelo id dela.
  def story
    resposta = post("#{@page}/photo_stories", photo_id: foto_oculta(@peca.imagens.first))
    resposta['post_id'] || resposta['id']
  end

  def foto_oculta(url) = post("#{@page}/photos", url: url, published: 'false')['id']

  def reel
    video_id = post("#{@page}/video_reels", upload_phase: 'start')['video_id']
    raise Erro, 'resposta sem id' if video_id.blank?

    rupload(video_id)
    post("#{@page}/video_reels", video_id: video_id, upload_phase: 'finish', video_state: 'PUBLISHED', description: @peca.legenda)
    aguardar(video_id) || video_comum
  end

  # Vídeo comum: a Meta processa depois, sem espera aqui.
  # ponytail: qualquer erro de processamento do Reel cai pra cá (uma vez); se o motivo não for a duração (3–90 s), falha de novo.
  def video_comum
    post("#{@page}/videos", file_url: @peca.video_url, description: @peca.legenda)['id']
  end

  def rupload(video_id)
    uri = URI("#{RUPLOAD}/#{video_id}")
    req = Net::HTTP::Post.new(uri)
    req['Authorization'] = "OAuth #{@token}"
    req['file_url'] = @peca.video_url
    enviar(uri, req)
  end

  # video_id quando publicou; nil quando o processamento falhou (cai pro vídeo comum).
  def aguardar(video_id)
    limite = Process.clock_gettime(Process::CLOCK_MONOTONIC) + PRAZO_VIDEO
    loop do
      status = get(video_id, fields: 'status')['status'] || {}
      return video_id if status.dig('publishing_phase', 'status') == 'complete'
      return if falhou?(status)
      raise Erro, "Vídeo #{video_id} não ficou pronto a tempo" if Process.clock_gettime(Process::CLOCK_MONOTONIC) >= limite

      sleep @espera
    end
  end

  def falhou?(status)
    # Só o processamento autoriza o fallback: erro em outra fase pode ser de vídeo já publicado (postaria em dobro).
    processamento = status['processing_phase'] || {}
    status['video_status'] == 'error' || processamento['error'].present? || processamento['status'] == 'error'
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

  # Prazo explícito: sem ele um travamento de rede deixa o destino "publicando" sem saber se foi ao ar.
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
