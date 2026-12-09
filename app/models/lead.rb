class Lead < ApplicationRecord
  include LeadCadence
  include LeadDocs
  include LeadComercial
  include LeadComissao
  include LeadPortal
  include LeadCasoCalculo
  include LeadRoteiro

  PRESCRIPTION_WINDOW_MONTHS = 60

  belongs_to :account
  belongs_to :lead_stage
  belongs_to :contact, optional: true
  belongs_to :conversation, optional: true
  belongs_to :lead_priority, optional: true
  belongs_to :thesis, optional: true
  belongs_to :sdr, class_name: 'User', optional: true
  belongs_to :closer, class_name: 'User', optional: true
  # delete_all nas tabelas com FK sem cascade: com destroy_async o DELETE do lead
  # estourava a FK antes do job apagar os filhos (todo lead tem a atividade
  # 'created'). Nenhum filho tem callback de destroy nem é auditado; as linhas
  # de audits do lead (somente-inclusão) ficam — só ganham a do destroy.
  has_many :lead_activities, dependent: :delete_all
  has_many :calculos, dependent: :delete_all
  has_many :lead_notes, dependent: :delete_all
  has_many :funil_acoes, class_name: 'FunilAcao', dependent: :delete_all
  has_many :lead_tasks, dependent: :destroy_async, inverse_of: :lead
  has_many :lead_triages, dependent: :destroy_async
  has_many :copilot_suggestions, dependent: :delete_all
  has_many :reunioes, class_name: 'Reuniao', dependent: :nullify

  validates :lead_stage, presence: true
  default_scope { order(:lead_stage_id, :position, :id) }

  # Caso de cálculo (tela Cálculos ← AdvBox): vive fora do funil comercial.
  FONTE_CALCULO = 'calculo-advbox'.freeze

  # NULL-safe: where.not(source:) excluiria os leads com source NULL junto.
  scope :funil, -> { where('leads.source IS DISTINCT FROM ?', FONTE_CALCULO) }

  # Lead "vivo" no funil — nem ganho nem perdido, e nunca caso de cálculo
  # (senão lead real de entrada seria adotado por um caso invisível no Kanban).
  # É o critério de reengajamento (pessoa ≠ caso): aberto reengaja, fechado
  # não trava lead novo.
  scope :open, -> { funil.joins(:lead_stage).where(lead_stages: { is_won: false, is_lost: false }) }

  # Busca do Ctrl+K: quem começa com o termo primeiro, depois o resto pelo nome, até 20.
  # Sem limite, não mexe (a busca do Funil segue igual).
  def self.por_relevancia(termo, limite)
    return all if limite.blank?

    comeca = sanitize_sql_array(['leads.name ILIKE ? DESC NULLS LAST', "#{sanitize_sql_like(termo.to_s)}%"])
    reorder(Arel.sql(comeca), :name, :id).limit(limite.to_i.clamp(1, 20))
  end

  before_save :track_stage_cycle
  before_save :assign_channel
  # Depois de track_stage_cycle de propósito (comentário no concern): precisa
  # do won_at fresco do mesmo save.
  include LeadValorEstimado

  after_create_commit :dispatch_create_event
  # Declarado antes dos demais de propósito: after_commit roda na ordem inversa e o update! do reabrir sobrescreveria
  # saved_changes (etapa) para dispatch_update_event/record_change_activities, que rodariam depois.
  # Limite: os after_commit dos concerns (lead_comercial) rodam depois e veem o saved_changes do update aninhado; só
  # importa no save raro que tira do Perdido e troca tese/contato/sdr/conversa.
  after_update_commit :reabrir_roteiro, if: -> { saved_change_to_lost_at? && lost_at.nil? && won_at.nil? }
  after_update_commit :dispatch_update_event
  after_create_commit :record_created_activity
  after_update_commit :record_change_activities
  after_update_commit :ganhou, if: :saved_change_to_won_at?
  # Passou do Marcador do Perfil da IA: etapa ou conversa mudou. Mudança só do roteiro NÃO entra: ele confere no fim dos
  # efeitos (Efeitos.aplicar), senão o rascunho entraria antes da etapa/Perdido.
  after_update_commit -> { Ramon::CopilotoLimite.verificar(self) },
                      if: -> { saved_change_to_lead_stage_id? || saved_change_to_conversation_id? }
  # Aqui e não em concern: after_commit roda na ordem inversa e o update! aninhado do ganhou mexeria no saved_changes.
  after_update_commit -> { Ramon::MetaConversoes.registrar(self) }, if: -> { saved_change_to_lead_stage_id? || saved_change_to_won_at? }
  after_update_commit :enqueue_drive_export, if: -> { saved_change_to_won_at? || saved_change_to_custom_attributes? }
  # Depois dos callbacks acima: o after_commit roda na ordem inversa, então o da prioridade roda antes do update! aninhado
  # do ganhou/reabrir_roteiro e vê o saved_changes deste save.
  include LeadPrioridade

  # rubocop:disable Metrics/CyclomaticComplexity, Metrics/MethodLength, Metrics/AbcSize, Metrics/PerceivedComplexity
  def push_event_data
    docs = docs_counts
    {
      id: id,
      name: name,
      lead_stage_id: lead_stage_id,
      priority: priority,
      thesis_id: thesis_id,
      contact_id: contact_id,
      conversation_id: conversation_id,
      position: position,
      # BigDecimal não é JSON nativo — Sidekiq strict_args rejeita no broadcast
      value: value&.to_f,
      source: source,
      channel: channel,
      stage_name: lead_stage&.name,
      stage_color: lead_stage&.color,
      thesis_name: thesis&.name,
      sdr_name: sdr&.name,
      closer_name: closer&.name,
      contact_name: contact&.name,
      latest_triage: latest_triage&.slice(:id, :status, :viability, :kit_status),
      # espelho do jbuilder — inteiros, JSON-nativos (Sidekiq strict_args rejeita BigDecimal)
      docs_received: docs[:received],
      docs_total: docs[:total],
      pendencias_docs: Array(custom_attributes&.dig('pendencias_docs')),
      temperatura: custom_attributes&.dig('temperatura', 'nivel'),
      funil_acao: (FunilAcao.chip(self) if Ramon::FunilAutomatico.algum_ligado?(account))
    }.merge(cadence_event_data).merge(comercial_event_data)
  end
  # rubocop:enable Metrics/CyclomaticComplexity, Metrics/MethodLength, Metrics/AbcSize, Metrics/PerceivedComplexity

  def stalled?
    Ramon::Cadencia.parado?(self)
  end

  def dispatch_task_update
    dispatch_update_event
  end

  def latest_triage
    # Pré-carregado (índice do Kanban via includes): resolve na coleção em
    # memória — o jbuilder chama isto 4x/lead sem novas queries (mata o N+1).
    # Solto: ORDER+LIMIT 1, fresco a cada chamada. SEM memoização por instância:
    # `reload` limpa a associação mas não limparia um ivar, servindo triagem velha.
    lead_triages.loaded? ? lead_triages.max_by(&:id) : lead_triages.order(:id).last
  end

  # Resumo do CNIS anexado ao caso (Onda 3b) — só JSON nativo (vai no broadcast).
  def cnis_resumo
    return nil if cnis.blank?

    {
      filename: cnis['filename'],
      uploaded_at: cnis['uploaded_at'],
      nascimento: cnis.dig('entrada', 'segurado', 'nascimento'),
      # sexo escolhido no upload (vai pro segurado do motor; trocável sem reanexar)
      sexo: cnis.dig('entrada', 'segurado', 'sexo'),
      competencias: cnis.dig('entrada', 'competencias')&.size || 0,
      vinculos: cnis['vinculos']&.size || 0,
      avisos: cnis['avisos'] || []
    }
  end

  # Detalhe do CNIS que o Simulador consome (resumo + vínculos + ajustes) —
  # mesmo formato no upload, no GET /cnis e ao reabrir um cálculo do histórico.
  def cnis_detalhe
    return nil if cnis.blank?

    cnis_resumo.merge(
      vinculos_detalhe: cnis['vinculos'],
      parametros: cnis['parametros'] || {}
    )
  end

  def prescription
    return nil if dcb_em.blank?

    today = Time.zone.today
    months = ((today.year - dcb_em.year) * 12) + (today.month - dcb_em.month)
    months -= 1 if today.day < dcb_em.day
    months = 0 if months.negative?
    lost = [months - PRESCRIPTION_WINDOW_MONTHS, 0].max
    {
      months_since_dcb: months,
      lost_installments: lost,
      lost_value: benefit_monthly_value.present? ? benefit_monthly_value * lost : nil
    }
  end

  private

  def assign_channel
    return if channel.present?

    self.channel = Ramon::SourceCatalog.derive(source) || 'outro'
  end

  def track_stage_cycle
    return unless will_save_change_to_lead_stage_id? || new_record?

    self.stage_entered_at = Time.current
    apply_stage_timestamps(LeadStage.find_by(id: lead_stage_id))
  end

  def apply_stage_timestamps(stage)
    won = stage&.is_won
    lost = stage&.is_lost
    self.won_at = won ? existing_or_now(won_at) : nil
    self.lost_at = lost ? existing_or_now(lost_at) : nil
    self.lost_reason = nil unless lost
  end

  def existing_or_now(current)
    current || Time.current
  end

  # Lead ganho (dossiê, caso no ADVBOX, NPS): pelo código ou pelo fluxo "Lead ganho" — decide Ramon::Fluxos::LeadGanho (B4.4).
  def ganhou
    Ramon::Fluxos::LeadGanho.ganhou(self) if won_at.present?
  end

  # Tirar do Perdido no Kanban reabre o roteiro da tese desqualificado (decisão 13/10).
  def reabrir_roteiro
    Ramon::Roteiro.reabrir(self, se: Ramon::Roteiro::DESQUALIFICADO)
  end

  # Ponte Drive (ADR-0002): export incremental dos docs conferidos de lead ganho.
  def enqueue_drive_export
    return if won_at.blank? || !Ramon::DriveClient.configured?

    # Job barato e idempotente: o service filtra o que já subiu; disparar em todo
    # update de custom_attributes de lead ganho é aceitável e cobre o backlog
    # (docs recebidos antes do ganho sobem no 1º update pós-ganho). Loop: o job
    # atualiza custom_attributes → re-dispara este callback → 1 job extra que
    # não acha mais nada pendente e não escreve nada → converge.
    Ramon::DriveExportJob.perform_later(id)
  end

  def dispatch_create_event
    return if Current.suppress_import_events

    Rails.configuration.dispatcher.dispatch(Events::Types::LEAD_CREATED, Time.zone.now, lead: self)
  end

  def dispatch_update_event
    return if Current.suppress_import_events

    # changed_attributes/performed_by: gatilhos de fluxo (etapa mudou; cadeia entre fluxos)
    Rails.configuration.dispatcher.dispatch(Events::Types::LEAD_UPDATED, Time.zone.now,
                                            lead: self, changed_attributes: saved_changes.slice('lead_stage_id'), performed_by: Current.executed_by)
  end

  def record_created_activity
    lead_activities.create!(account: account, user: Current.user, kind: 'created', to_value: source)
  end

  def record_change_activities
    record_change('lead_stage_id', 'stage_changed') { |id| LeadStage.find_by(id: id)&.name }
    record_change('sdr_id', 'sdr_changed') { |id| User.find_by(id: id)&.name }
    record_change('closer_id', 'closer_changed') { |id| User.find_by(id: id)&.name }
    record_change('priority', 'priority_changed') { |p| Ramon::PrioridadeUnica.rotulo(p) }
    record_change('thesis_id', 'thesis_changed') { |id| Thesis.find_by(id: id)&.name }
    record_change('value', 'value_changed') { |v| v&.to_s }
  end

  def record_change(attribute, kind)
    return unless saved_changes.key?(attribute)

    old_raw, new_raw = saved_changes[attribute]
    lead_activities.create!(
      account: account, user: Current.user, kind: kind,
      from_value: yield(old_raw), to_value: yield(new_raw)
    )
  end
end
