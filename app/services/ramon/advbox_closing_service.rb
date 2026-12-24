# Item 21 (metade AdvBox): lead marcado como GANHO no hub → cliente + caso +
# tarefa 1º CONTATO (menos para quem vai à etapa Documentos) criados no AdvBox via API, com os mesmos dados do lead. A metade
# ZapSign entra quando houver conta/modelos (gate do Eduardo).
class Ramon::AdvboxClosingService
  # IDs da conta AdvBox da banca (GET /settings; escolhas do Eduardo 15/07/2026).
  # ponytail: fork single-tenant — IDs em constantes; virar config se um dia houver 2ª conta.
  USERS_ID = 266_778     # Eduardo Schlata
  STAGE_ID = 3_736_299   # CONTRATO FECHADO (Marketing)
  TASK_ID = 8_745_394    # 1º CONTATO COM O LEAD
  ANALISE_TASK_ID = 8_745_386 # ANÁLISE DO CASO (checklist completo na etapa Documentos: Ramon::AdvboxDocsTaskService)

  # Tese do hub → tipo de processo no AdvBox. Fora do mapa cai no default (a
  # tese-foco) com aviso [CONFERIR tipo] nas notas do caso.
  TYPE_BY_THESIS = {
    /acréscimo de 25%/i => 2_418_672,        # ACRÉSCIMO DE 25% (antes de "invalidez", que também está no nome)
    /planejamento/i => 3_044_291,            # PLANEJAMENTO PREVIDENCIÁRIO
    /\Aaposentadoria \(/i => 2_408_551,      # APOSENTADORIA POR IDADE - URBANA (B41): a espécie certa sai da análise
    /auxílio-acidente/i => 2_408_556,        # AUXÍLIO-ACIDENTE - COMUM (B36)
    /temporária|auxílio-doença/i => 2_351_928, # AUXÍLIO-DOENÇA - COMUM (B31)
    /permanente|invalidez/i => 2_351_777     # APOSENTADORIA POR INVALIDEZ (B32)
  }.freeze
  # Tese que cobre várias espécies: o tipo é provisório e o caso leva o aviso [CONFERIR tipo].
  TYPES_A_CONFERIR = [2_408_551].freeze
  TYPE_DEFAULT = 2_408_556

  # source/channel do lead → origem no AdvBox (fallback = ANÚNCIO, de onde vem
  # o grosso da captação).
  ORIGINS = {
    /instagram/i => 596_178, /facebook|meta/i => 596_176, /google/i => 596_177,
    /indica/i => 596_179, /\blp\b|site|landing/i => 596_180
  }.freeze
  ORIGIN_DEFAULT = 596_175 # ANÚNCIO

  def initialize(lead)
    @lead = lead
    @contact = lead.contact
  end

  def perform
    return if @lead.won_at.blank?

    sincronizar unless synced?
    retomar_analise
  rescue Ramon::AdvboxClient::UnavailableError
    raise # retry no job (rede/5xx)
  rescue StandardError => e
    mark_error(e)
  end

  private

  # Etapa Documentos: o lead passou ao Jurídico antes de o caso existir aqui → a ANÁLISE DO CASO que ficou para trás. Fora do
  # "unless synced?": o retry do job (ADVBOX fora do ar) já encontra o caso sincronizado. Falha dela não é erro de abrir o caso
  # (advbox.erro): vai ao histórico do lead.
  def retomar_analise
    Ramon::Documentos::Passagem.retomar(@lead)
  rescue Ramon::AdvboxClient::UnavailableError
    raise
  rescue StandardError => e
    Rails.logger.error("AdvboxClosing: ANÁLISE DO CASO do lead #{@lead.id} falhou: #{e.class}: #{e.message}")
    Ramon::Documentos::Entrada.registrar(@lead, "Jurídico: a tarefa ANÁLISE DO CASO não foi criada no ADVBOX (#{e.class}): criar à mão")
  end

  def sincronizar
    customer_id = step('customers_id') { find_or_create_customer }
    lawsuit_id = step('lawsuits_id') { Ramon::AdvboxClient.create_lawsuit(lawsuit_payload(customer_id))['lawsuits_id'] }
    # Etapa Documentos (spec §9): lá o 1º contato é do agente; a única tarefa do caso é a ANÁLISE DO CASO, no completo. Vale nos
    # dois caminhos do Ganho (código e fluxo "Lead ganho": a rotina abrir_caso_advbox chama aqui).
    unless Ramon::EtapaDeGanho.pelo_agente_de_documentos?(@lead)
      step('posts_id') { Ramon::AdvboxClient.create_post(post_payload(lawsuit_id))['posts_id'] }
    end
    merge_advbox('sincronizado_em' => Time.zone.now.iso8601, 'erro' => nil, 'em' => nil)
  end

  def synced?
    advbox['sincronizado_em'].present?
  end

  # Persiste cada id assim que o recurso nasce no AdvBox: se o passo seguinte
  # falhar (5xx/timeout), o retry do job retoma daqui e não duplica cliente/caso/
  # tarefa lá. ponytail: 2 jobs simultâneos do MESMO lead ainda podem correr no
  # intervalo de um passo; lock por job (sidekiq-unique/Redis) se acontecer.
  def step(key)
    existing = advbox[key]
    return existing if existing.present?

    yield.tap { |value| merge_advbox(key => value) }
  end

  def advbox
    @lead.custom_attributes&.dig('advbox') || {}
  end

  # 422 de CPF duplicado não traz o id — buscar por identification resolve.
  def find_or_create_customer
    Ramon::AdvboxClient.create_customer(customer_payload)['customers_id']
  rescue Ramon::AdvboxClient::RequestError => e
    raise unless e.duplicate? && cpf.present?

    existing = customer_list(Ramon::AdvboxClient.customers(identification: cpf)).first
    raise e if existing.blank?

    existing['id']
  end

  def customer_list(response)
    return response if response.is_a?(Array)

    response.is_a?(Hash) ? Array(response['data']) : []
  end

  def cpf
    @contact&.cpf.presence
  end

  def customer_payload
    {
      users_id: USERS_ID,
      customers_origins_id: origin_id,
      name: customer_name,
      identification: cpf,
      cellphone: cellphone,
      birthdate: birthdate,
      notes: "Lead ##{@lead.id} do ramon-hub · tese: #{@lead.thesis&.name || '—'}"
    }.compact
  end

  def customer_name
    @contact&.name.presence || @lead.name
  end

  def cellphone
    @contact&.phone_number&.delete('^0-9')
  end

  def birthdate
    @contact&.data_nascimento&.iso8601
  end

  def lawsuit_payload(customer_id)
    {
      users_id: USERS_ID,
      customers_id: [customer_id],
      stages_id: STAGE_ID,
      type_lawsuits_id: type_id,
      date: Time.zone.today.iso8601,
      fees_expec: @lead.value&.to_f,
      notes: lawsuit_notes
    }.compact
  end

  def post_payload(lawsuit_id)
    {
      from: USERS_ID.to_s,
      guests: [USERS_ID],
      tasks_id: TASK_ID.to_s,
      lawsuits_id: lawsuit_id.to_s,
      start_date: Time.zone.today.iso8601,
      comments: "Fechado no hub — fazer o 1º contato do jurídico (lead ##{@lead.id})."
    }
  end

  def type_id
    tipo_do_mapa || TYPE_DEFAULT
  end

  def type_mapped?
    tipo_do_mapa.present? && TYPES_A_CONFERIR.exclude?(tipo_do_mapa)
  end

  def tipo_do_mapa
    TYPE_BY_THESIS.find { |pattern, _| @lead.thesis&.name.to_s.match?(pattern) }&.last
  end

  # Plano B do upload (a API não sobe documentos): link da ficha do cliente nas
  # notas — lá estão o dossiê de passagem completo, a conversa e os documentos.
  def lawsuit_notes
    parts = ["Caso criado automaticamente pelo ramon-hub no fechamento do lead ##{@lead.id}."]
    parts << '[CONFERIR tipo de processo — a tese não define o tipo sozinha]' unless type_mapped?
    parts << "Dossiê (ficha do cliente): #{Ramon::DossiePassagem.ficha_url(@lead)}"
    parts.join("\n")
  end

  def origin_id
    haystack = "#{@lead.source} #{@lead.channel}"
    ORIGINS.find { |pattern, _| haystack.match?(pattern) }&.last || ORIGIN_DEFAULT
  end

  def mark_error(error)
    Rails.logger.error("AdvboxClosing: falha no lead #{@lead.id}: #{error.message}")
    merge_advbox('erro' => error.message.truncate(300), 'em' => Time.zone.now.iso8601)
  end

  # Merge sobre estado FRESCO e só na chave advbox: o painel/outros jobs gravam
  # custom_attributes em paralelo e um snapshot velho reverteria essas gravações.
  def merge_advbox(payload)
    @lead.reload
    attrs = @lead.custom_attributes || {}
    @lead.update!(custom_attributes: attrs.merge('advbox' => (attrs['advbox'] || {}).merge(payload).compact))
  end
end
