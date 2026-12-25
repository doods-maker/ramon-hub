# A Esteira: fila única do dia ordenada por urgência x dinheiro.
# Junta as fontes que já alimentam o Centro de Comando (Ramon::LeadRadar),
# mescla motivos por lead (um lead aparece UMA vez) e pontua cada item.
class Ramon::EsteiraBuilder
  include Fontes

  # Pesos de urgência; lead.value desempata (maior primeiro).
  WEIGHTS = {
    'PRESCRIPTION_BLEEDING' => 100,
    'PRESCRIPTION_LOST' => 100,
    'PRESCRIPTION_SOON' => 85,
    'SLA_BREACH' => 82,
    'CLIENT_WAITING' => 81,
    'TASK_OVERDUE' => 80,
    'TASK_TODAY' => 75,
    'NEW_FROM_LP' => 70,
    'STALLED' => 40
  }.freeze

  # Ação sugerida deriva do motivo mais urgente do item.
  ACTIONS = {
    'PRESCRIPTION_BLEEDING' => 'contact',
    'PRESCRIPTION_LOST' => 'contact',
    'PRESCRIPTION_SOON' => 'contact',
    'SLA_BREACH' => 'reply',
    'CLIENT_WAITING' => 'reply',
    'TASK_OVERDUE' => 'task',
    'TASK_TODAY' => 'task',
    'NEW_FROM_LP' => 'reply',
    'STALLED' => 'follow_up'
  }.freeze

  # Motivos em que alguém espera uma resposta nossa: vêm antes de tudo na fila (grupo 'responder').
  ESPERA = %w[SLA_BREACH CLIENT_WAITING NEW_FROM_LP].freeze

  PRESCRIPTION_SOON_MONTHS = 6
  DONE_KIND = 'esteira_done'.freeze
  # "Adiar": to_value = a data (YYYY-MM-DD, fuso SP) em que o lead volta à fila de quem adiou.
  SNOOZE_KIND = 'esteira_adiado'.freeze
  # "Hoje" no fuso do escritório — o mesmo dia da meta (Ramon::CockpitMetrics).
  TIME_ZONE = 'America/Sao_Paulo'.freeze

  # "Hoje" e a data de volta do Adiar: um lugar só (o controller chama).
  def self.hoje
    Time.current.in_time_zone(TIME_ZONE).to_date
  end

  # A data escolhida (YYYY-MM-DD) se for futura; senão, amanhã.
  def self.volta_em(ate)
    escolhida = Date.iso8601(ate.to_s)
    escolhida > hoje ? escolhida : hoje + 1.day
  rescue Date::Error
    hoje + 1.day
  end

  # leads: os que quem pede vê (LeadPolicy::Scope) — a fila só mostra esses.
  # fila 'minha' (com user): os leads em que ele é SDR/Closer ou tem a tarefa; o Feito e o Adiar dele tiram o item.
  # fila 'time': tudo o que ele vê, inclusive o lead sem dono (decisão 4a de 09/12); o Feito e o Adiar de qualquer
  # pessoa tiram o item, e o placar conta os Feito do time. Quem escolhe a fila padrão é o controller.
  def initialize(account:, leads: account.leads, user: nil, fila: 'time')
    @account = account
    @leads = leads
    @user = user
    @fila = fila == 'minha' && user ? 'minha' : 'time'
    @entries = {} # lead_id => { lead:, reasons: [{key:, params:}], task_id: }
  end

  def perform
    collect_tasks
    collect_prescription
    collect_sla_breach
    collect_client_waiting
    collect_new_from_lp
    collect_stalled
    items = build_items
    { items: items, board: board(items) }
  end

  private

  # ---- Montagem ----------------------------------------------------------

  # Mescla por lead: 1ª ocorrência cria a entrada; motivos repetidos (ex.: duas
  # tasks vencidas) não duplicam; task_id guarda a task mais urgente (p/ Adiar)
  # e task_kind diz se é reunião (essa não se adia: Remarcar no painel).
  def add(lead, key, params = {}, task: nil)
    return if lead.nil?

    entry = @entries[lead.id] ||= { lead: lead, reasons: [], task_id: nil, task_kind: nil }
    guardar_task(entry, task)
    return if entry[:reasons].any? { |r| r[:key] == key }

    entry[:reasons] << { key: key, params: params }
  end

  # A 1ª task que chega é a mais urgente (vencidas vêm antes) — as seguintes não trocam.
  def guardar_task(entry, task)
    return if task.nil? || entry[:task_id]

    entry[:task_id] = task.id
    entry[:task_kind] = task.kind
  end

  def build_items
    entries = @entries.slice(*leads_da_fila.where(id: @entries.keys).pluck(:id)).except(*feitos_ids, *adiados_ids).values
    messages = last_messages_for(entries)
    entries.map { |entry| item_for(entry, messages) }
           .sort_by { |item| [item[:grupo] == 'responder' ? 0 : 1, -item[:score], -item[:value].to_f] }
  end

  def item_for(entry, messages)
    lead = entry[:lead]
    reasons = entry[:reasons].sort_by { |r| -WEIGHTS.fetch(r[:key]) }
    lead_fields(lead).merge(
      task_id: entry[:task_id], task_kind: entry[:task_kind],
      score: WEIGHTS.fetch(reasons.first[:key]),
      suggested_action: ACTIONS.fetch(reasons.first[:key]),
      grupo: grupo_de(entry), esperando_desde: entry[:esperando_desde]&.to_i,
      reasons: reasons
    ).merge(context_fields(lead, messages))
  end

  # O tipo de trabalho do item (a cor na tela Hoje).
  def grupo_de(entry)
    return 'responder' if entry[:reasons].any? { |r| ESPERA.include?(r[:key]) }

    entry[:task_kind] == 'meeting' ? 'reuniao' : 'retomar'
  end

  def lead_fields(lead)
    {
      lead_id: lead.id, name: lead.name,
      stage_name: lead.lead_stage&.name, stage_color: lead.lead_stage&.color,
      value: lead.value&.to_f,
      conversation_id: lead.conversation_id, contact_id: lead.contact_id,
      contact_phone: lead.contact&.phone_number
    }
  end

  # Contexto de trabalho do item: tese e última mensagem.
  def context_fields(lead, messages)
    {
      thesis_name: teses[lead.thesis_id],
      last_message: last_message_payload(messages[lead.conversation_id])
    }
  end

  def teses
    @teses ||= @account.theses.pluck(:id, :name).to_h
  end

  # Última mensagem visível (não-privada) de cada conversa da fila, numa query
  # só (DISTINCT ON) — a fila é pequena, mas sem N+1 mesmo assim.
  def last_messages_for(entries)
    conversation_ids = entries.filter_map { |entry| entry[:lead].conversation_id }
    return {} if conversation_ids.blank?

    # reorder (não order): o default_scope do Message ordena por created_at e o
    # ORDER BY inicial precisa começar pelo conversation_id do DISTINCT ON.
    Message.where(conversation_id: conversation_ids, private: false, message_type: [:incoming, :outgoing])
           .select('DISTINCT ON (conversation_id) messages.*')
           .reorder('conversation_id, created_at DESC')
           .index_by(&:conversation_id)
  end

  def last_message_payload(message)
    return if message.nil?

    { content: message.content.to_s.truncate(200), at: message.created_at.to_i, incoming: message.incoming? }
  end

  # ---- De quem é a fila ----------------------------------------------------

  def leads_da_fila
    return @leads if @fila == 'time'

    tarefas = @account.lead_tasks.open_tasks.where('lead_tasks.user_id = :id OR lead_tasks.agenda_user_id = :id', id: @user.id)
    @leads.where('leads.sdr_id = :id OR leads.closer_id = :id', id: @user.id).or(@leads.where(id: tarefas.select(:lead_id)))
  end

  # Na Minha fila, só as atividades de quem pede; na Fila do time, as de todos.
  def atividades(kind)
    @account.lead_activities.where({ kind: kind, user_id: (@user.id if @fila == 'minha') }.compact).reorder(nil)
  end

  # "Feito" tira o lead da fila do dia, independente da fonte, e conta no placar.
  def feitos_hoje
    atividades(DONE_KIND).where(created_at: Time.current.in_time_zone(TIME_ZONE).all_day)
  end

  # O Feito não esconde quem voltou a falar depois dele: o cliente está esperando de novo.
  def feitos_ids
    feitos_hoje.group(:lead_id).maximum(:created_at).filter_map do |lead_id, feito_em|
      desde = @entries.dig(lead_id, :esperando_desde)
      lead_id unless desde && desde > feito_em
    end
  end

  # "Adiar" tira o lead da fila até a data escolhida (ISO compara como texto).
  def adiados_ids
    atividades(SNOOZE_KIND).where('to_value > ?', self.class.hoje.iso8601).distinct.pluck(:lead_id)
  end

  def days_in_stage(lead)
    return 0 if lead.stage_entered_at.blank?

    ((Time.current - lead.stage_entered_at) / 1.day).floor
  end

  def board(items)
    {
      total: items.size,
      value_sum: items.sum { |item| item[:value].to_f },
      done_today: feitos_hoje.count,
      fila: @fila
    }
  end
end
