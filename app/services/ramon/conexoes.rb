# Estado das conexões do hub com outros sistemas (Configurações → Conexões): o que está ligado e um teste por conexão.
# Todo teste só lê: nada é criado, enviado nem cobrado. A mensagem do erro pode trazer senha ou dado de cliente, então
# só o motivo sai daqui. Conexão nova = um item aqui e o texto em RAMON.CONEXOES.ITEM
# e a cor e o ícone em MARCAS (Conexoes.vue).
class Ramon::Conexoes
  Conexao = Data.define(:chave, :grupo, :ligada, :teste, :nome, :inbox_id, :canal, :caiu) do
    def initialize(nome: nil, inbox_id: nil, canal: nil, caiu: false, **) = super
  end

  # O teste respondeu, mas não serve: já sai com o motivo.
  class Falha < StandardError
    attr_reader :motivo

    def initialize(motivo)
      @motivo = motivo
      super
    end
  end

  # O rack-timeout corta o pedido em 15 s; o teste para antes, para a tela dizer o motivo certo.
  LIMITE = 12
  VALIDADE_DO_ULTIMO = 30.days.to_i
  FORA_DO_AR = [Timeout::Error, SocketError, EOFError, OpenSSL::SSL::SSLError, Errno::ECONNREFUSED, Errno::EHOSTUNREACH,
                Errno::ECONNRESET, Errno::ETIMEDOUT, Faraday::Error, Google::Apis::ServerError, Google::Apis::TransmissionError].freeze
  TOKEN_VENCIDO = 190 # error.code da Meta, que vem com HTTP 400
  ANTHROPIC = 'https://api.anthropic.com/v1/models'.freeze
  DEEPSEEK = 'https://api.deepseek.com/models'.freeze

  def initialize(account)
    @account = account
  end

  def lista
    todas.map do |c|
      { chave: c.chave, grupo: c.grupo, nome: c.nome, ligada: c.ligada, inbox_id: c.inbox_id, canal: c.canal, ultimo: ultimo(c) }
    end
  end

  # nil = chave que não existe.
  def testar(chave)
    conexao = todas.find { |c| c.chave == chave }
    return if conexao.nil?
    return { estado: 'desligada' } unless conexao.ligada

    resultado = resultado_do_teste(conexao).merge(testada_em: Time.current.iso8601)
    # caixa caída já avisa sozinha; guardada, a falha continuaria na tela depois de reconectar
    Redis::Alfred.set(chave_do_ultimo(chave), resultado.to_json, ex: VALIDADE_DO_ULTIMO) unless conexao.caiu
    resultado
  end

  private

  def resultado_do_teste(conexao)
    resultado = Timeout.timeout(LIMITE) { conexao.teste.call }
    { estado: resultado == :sem_teste ? 'sem_teste' : 'ok' }
  rescue StandardError => e
    Rails.logger.warn("[Ramon::Conexoes] #{conexao.chave}: #{e.class}")
    { estado: 'falhou', motivo: motivo(e) }
  end

  # Último teste, com a data. A caixa que o hub já sabe que caiu não espera um teste para avisar.
  def ultimo(conexao)
    return unless conexao.ligada
    return { estado: 'falhou', motivo: 'autorizacao' } if conexao.caiu

    guardado = Redis::Alfred.get(chave_do_ultimo(conexao.chave))
    JSON.parse(guardado) if guardado
  end

  def chave_do_ultimo(chave)
    "ramon:conexoes:#{@account.id}:#{chave}"
  end

  def todas = caixas + escritorio + marketing + inteligencia

  def caixas
    @account.inboxes.includes(:channel).order(:name).select { |i| i.channel.respond_to?(:reauthorization_required?) }.map do |caixa|
      Conexao.new(chave: "caixa_#{caixa.id}", grupo: 'caixas', nome: caixa.name, inbox_id: caixa.id, ligada: true,
                  canal: caixa.channel_type, caiu: caixa.channel.reauthorization_required?,
                  teste: -> { testar_caixa(caixa.channel) })
    end
  end

  # Canal sem consulta própria aqui (e-mail, TikTok, 360dialog): só dá para dizer que não há aviso de erro.
  def testar_caixa(canal)
    raise Falha, 'autorizacao' if canal.reauthorization_required?

    case canal
    when Channel::Whatsapp then testar_whatsapp(canal)
    # canal[...]: o getter do Instagram renova o token (grava)
    when Channel::Instagram then ler("#{Ramon::InstagramPublisher::GRAPH}/me?fields=id", bearer(canal[:access_token]))
    when Channel::FacebookPage then ler("#{Ramon::FacebookPublisher::GRAPH}/me?fields=id", bearer(canal.page_access_token))
    else :sem_teste
    end
  end

  # Token no cabeçalho: o Whatsapp::HealthService manda na URL e grava a mensagem da Meta no log.
  def testar_whatsapp(canal)
    return :sem_teste unless canal.provider == 'whatsapp_cloud'

    config = canal.provider_config
    raise Falha, 'configuracao' if config['phone_number_id'].blank? || config['api_key'].blank?

    numero = ler("#{Ramon::MetaCapi.base}/#{config['phone_number_id']}?fields=status", bearer(config['api_key']))
    raise Falha, 'restrito' if Whatsapp::HealthService::RISKY_STATUSES.include?(numero['status'])
  end

  def escritorio
    [
      conexao('advbox', 'escritorio', env?('ADVBOX_API_TOKEN')) { Ramon::AdvboxClient.customers(limit: 1) },
      conexao('zapsign', 'escritorio', env?('ZAPSIGN_API_TOKEN')) { Ramon::ZapsignClient.docs(page: 1) },
      conexao('drive', 'escritorio', Ramon::DriveClient.configured?) do
        # pasta? devolve false também quando o Google recusa
        Ramon::DriveClient.pasta?(Ramon::DriveClient.root_id) || raise(Falha, 'recusou')
      end,
      conexao('calculos', 'escritorio', env?('MOTOR_CALCULOS_URL')) { ler(URI.join(ENV.fetch('MOTOR_CALCULOS_URL'), '/health')) }
    ]
  end

  def marketing
    instagram = GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil)
    conta_de_anuncios = ENV.fetch('RAMON_META_AD_ACCOUNT_ID', nil)
    token_de_anuncios = Ramon::MetaGastoJob.token_de(@account)
    [
      conexao('instagram', 'marketing', instagram.present?) { ler("#{Ramon::InstagramPublisher::GRAPH}/me?fields=id", bearer(instagram)) },
      conexao('facebook', 'marketing', Ramon::FacebookPublisher.conectado?) do
        ler("#{Ramon::FacebookPublisher::GRAPH}/#{GlobalConfigService.load('RAMON_FB_PAGE_ID', nil)}?fields=id",
            bearer(GlobalConfigService.load('RAMON_FB_PAGE_TOKEN', nil)))
      end,
      conexao('anuncios', 'marketing', conta_de_anuncios.present? && token_de_anuncios.present?) do
        ler("#{Ramon::MetaCapi.base}/act_#{conta_de_anuncios}?fields=id", bearer(token_de_anuncios))
      end
    ]
  end

  def inteligencia
    audio = ENV.fetch('RAMON_WHISPER_ENDPOINT', nil).presence || Ramon::ReuniaoAtaService::WHISPER_ENDPOINT
    [
      conexao('anthropic', 'inteligencia', env?('ANTHROPIC_API_KEY')) do
        ler(ANTHROPIC, { 'x-api-key' => ENV.fetch('ANTHROPIC_API_KEY'), 'anthropic-version' => '2023-06-01' })
      end,
      conexao('deepseek', 'inteligencia', Ramon::LlmEscolha.chave?('deepseek')) { ler(DEEPSEEK, bearer(ENV.fetch('DEEPSEEK_API_KEY'))) },
      conexao('transcricao', 'inteligencia', true) { ler(URI.join(audio, '/health')) },
      conexao('agente', 'inteligencia', env?('RAMON_AGENTE_RUNNER_URL')) do
        raise Falha, 'pausado' if ler(URI.join(ENV.fetch('RAMON_AGENTE_RUNNER_URL'), '/saude'))['pausado']
      end
    ]
  end

  def conexao(chave, grupo, ligada, &teste) = Conexao.new(chave: chave, grupo: grupo, ligada: ligada, teste: teste)

  def env?(nome) = ENV.fetch(nome, nil).present?

  def bearer(token) = { 'Authorization' => "Bearer #{token}" }

  def ler(url, headers = {})
    resposta = HTTParty.get(url.to_s, headers: headers, open_timeout: 5, read_timeout: 10)
    corpo = resposta.parsed_response.is_a?(Hash) ? resposta.parsed_response : {}
    return corpo if resposta.success?

    erro = corpo['error']
    raise Falha, 'autorizacao' if erro.is_a?(Hash) && erro['code'] == TOKEN_VENCIDO

    raise Falha, motivo_do_codigo(resposta.code)
  end

  # autorizacao: o acesso não vale mais; fora_do_ar: rede, demora ou erro passageiro; recusou: respondeu com erro;
  # configuracao: falta algo no hub (esperar não resolve).
  def motivo(erro)
    case erro
    when Falha then erro.motivo
    when Google::Apis::AuthorizationError, Signet::AuthorizationError then 'autorizacao'
    when *FORA_DO_AR then 'fora_do_ar'
    when Ramon::AdvboxClient::UnavailableError, Ramon::ZapsignClient::UnavailableError, Ramon::ZapsignClient::RequestError
      motivo_do_codigo(erro.message[/HTTP (\d{3})/, 1].to_i)
    else 'configuracao'
    end
  end

  # 0 = o cliente do ADVBOX ou do ZapSign caiu na rede, sem resposta.
  def motivo_do_codigo(codigo)
    return 'autorizacao' if [401, 403].include?(codigo)
    return 'fora_do_ar' if codigo.zero? || codigo == 429 || codigo >= 500

    'recusou'
  end
end
