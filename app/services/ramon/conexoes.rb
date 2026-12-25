# Estado das conexões do hub com outros sistemas (Configurações → Conexões): o que está ligado e um teste por conexão.
# Todo teste só lê: nada é criado, enviado nem cobrado. A mensagem do erro pode trazer senha ou dado de cliente, então
# só o motivo sai daqui.
class Ramon::Conexoes
  Conexao = Data.define(:chave, :grupo, :ligada, :teste, :nome, :inbox_id) do
    def initialize(nome: nil, inbox_id: nil, **) = super
  end

  class HttpError < StandardError
    attr_reader :code

    def initialize(code)
      @code = code
      super("HTTP #{code}")
    end
  end

  TEMPO = { open_timeout: 5, read_timeout: 10 }.freeze
  MODELOS_DE_IA = {
    'anthropic' => ['ANTHROPIC_API_KEY', 'https://api.anthropic.com/v1/models',
                    ->(chave) { { 'x-api-key' => chave, 'anthropic-version' => '2023-06-01' } }],
    'deepseek' => ['DEEPSEEK_API_KEY', 'https://api.deepseek.com/models', ->(chave) { { 'Authorization' => "Bearer #{chave}" } }]
  }.freeze

  def initialize(account)
    @account = account
  end

  def lista = todas.map { |c| { chave: c.chave, grupo: c.grupo, nome: c.nome, ligada: c.ligada, inbox_id: c.inbox_id } }

  # nil = chave que não existe.
  def testar(chave)
    conexao = todas.find { |c| c.chave == chave }
    return if conexao.nil?
    return { estado: 'desligada' } unless conexao.ligada

    conexao.teste.call
    { estado: 'ok' }
  rescue StandardError => e
    Rails.logger.warn("[Ramon::Conexoes] #{chave}: #{e.class}")
    { estado: 'falhou', motivo: motivo(e) }
  end

  private

  def todas = caixas + escritorio + marketing + inteligencia

  def caixas
    @account.inboxes.includes(:channel).order(:name).select { |i| i.channel.respond_to?(:reauthorization_required?) }.map do |caixa|
      Conexao.new(chave: "caixa_#{caixa.id}", grupo: 'caixas', nome: caixa.name, inbox_id: caixa.id, ligada: true,
                  teste: -> { testar_caixa(caixa.channel) })
    end
  end

  def testar_caixa(canal)
    raise HttpError, 401 if canal.reauthorization_required?

    Whatsapp::HealthService.new(canal).fetch_health_status if canal.is_a?(Channel::Whatsapp) && canal.provider == 'whatsapp_cloud'
  end

  def escritorio
    [
      conexao('advbox', 'escritorio', env?('ADVBOX_API_TOKEN')) { Ramon::AdvboxClient.customers(limit: 1) },
      conexao('zapsign', 'escritorio', env?('ZAPSIGN_API_TOKEN')) { Ramon::ZapsignClient.docs(page: 1) },
      conexao('drive', 'escritorio', Ramon::DriveClient.configured?) { Ramon::DriveClient.pasta?(Ramon::DriveClient.root_id) },
      conexao('calculos', 'escritorio', env?('MOTOR_CALCULOS_URL')) { ler(URI.join(ENV.fetch('MOTOR_CALCULOS_URL'), '/health')) }
    ]
  end

  def marketing
    instagram = GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil)
    anuncios = ENV.fetch('RAMON_META_AD_ACCOUNT_ID', nil)
    [
      conexao('instagram', 'marketing', instagram.present?) { ler("#{Ramon::InstagramPublisher::GRAPH}/me?fields=id", bearer(instagram)) },
      conexao('facebook', 'marketing', Ramon::FacebookPublisher.conectado?) do
        ler("#{Ramon::FacebookPublisher::GRAPH}/#{GlobalConfigService.load('RAMON_FB_PAGE_ID', nil)}?fields=id",
            bearer(GlobalConfigService.load('RAMON_FB_PAGE_TOKEN', nil)))
      end,
      conexao('anuncios', 'marketing', anuncios.present? && env?('RAMON_META_ADS_TOKEN')) do
        ler("#{Ramon::MetaCapi.base}/act_#{anuncios}?fields=id", bearer(ENV.fetch('RAMON_META_ADS_TOKEN')))
      end
    ]
  end

  def inteligencia
    provedores = MODELOS_DE_IA.map do |nome, (env, url, cabecalho)|
      conexao(nome, 'inteligencia', env?(env)) { ler(url, cabecalho.call(ENV.fetch(env))) }
    end
    audio = ENV.fetch('RAMON_WHISPER_ENDPOINT', nil).presence || Ramon::ReuniaoAtaService::WHISPER_ENDPOINT
    provedores + [
      conexao('transcricao', 'inteligencia', true) { ler(URI.join(audio, '/health')) },
      conexao('agente', 'inteligencia', env?('RAMON_AGENTE_RUNNER_URL')) { ler(URI.join(ENV.fetch('RAMON_AGENTE_RUNNER_URL'), '/saude')) }
    ]
  end

  def conexao(chave, grupo, ligada, &teste) = Conexao.new(chave: chave, grupo: grupo, ligada: ligada, teste: teste)

  def env?(nome) = ENV.fetch(nome, nil).present?

  def bearer(token) = { 'Authorization' => "Bearer #{token}" }

  def ler(url, headers = {})
    resposta = HTTParty.get(url.to_s, headers: headers, **TEMPO)
    raise HttpError, resposta.code unless resposta.success?
  end

  # autorizacao: a senha/token não vale mais; fora_do_ar: rede, demora ou 5xx; recusou: respondeu, mas com erro.
  def motivo(erro)
    codigo = codigo_de(erro)
    return 'fora_do_ar' if codigo.zero? || codigo >= 500
    return 'autorizacao' if [401, 403].include?(codigo) || (erro.respond_to?(:authorization_error?) && erro.authorization_error?)

    'recusou'
  end

  # O cliente do ADVBOX só traz o código na mensagem; o do Google, em status_code; o do WhatsApp, em http_status.
  def codigo_de(erro)
    return 401 if erro.is_a?(Google::Apis::AuthorizationError) || erro.is_a?(Signet::AuthorizationError)

    metodo = %i[http_status status_code code].find { |m| erro.respond_to?(m) }
    (metodo ? erro.public_send(metodo) : erro.message[/HTTP (\d{3})/, 1]).to_i
  end
end
