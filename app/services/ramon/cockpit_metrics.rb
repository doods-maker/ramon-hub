# Agregados do Cockpit do SDR (redesign): meta do dia, conversão etapa→etapa,
# time da semana, agenda de hoje, perdas por tese e SLA de 1ª resposta.
# Todas as consultas são agregadas (group/pluck) — nada de N+1 por lead.
class Ramon::CockpitMetrics
  AGENDA_LIMIT = 12
  TIME_ZONE = 'America/Sao_Paulo'.freeze
  # Alvo da meta do dia por papel; sem a variável do papel, vale RAMON_DAILY_GOAL.
  METAS_POR_PAPEL = { Ramon::Papeis::SDR => 'RAMON_DAILY_GOAL_SDR', Ramon::Papeis::CLOSER => 'RAMON_DAILY_GOAL_CLOSER' }.freeze

  # leads: os que quem pede vê (LeadPolicy::Scope) — a agenda de hoje lista só esses.
  def initialize(account, leads: account.leads)
    @account = account
    @leads = leads
  end

  # ---- Meta do dia --------------------------------------------------------

  # Com user: os "Feito" dele hoje, contra a meta do papel dele (METAS_POR_PAPEL). Sem user (gestor, agente do
  # hub): o escritório inteiro contra RAMON_DAILY_GOAL.
  def goal(user: nil)
    feitos = @account.lead_activities.where(kind: Ramon::EsteiraBuilder::DONE_KIND, created_at: today_range)
    feitos = feitos.where(user_id: user.id) if user
    papel = user && Ramon::Papeis.papel_de(@account, user)
    { target: meta_do_papel(papel), done: feitos.count }
  end

  # ---- Conversão etapa→etapa (90d) ----------------------------------------

  # Aproximação documentada: "entrou" = teve stage_changed com to_value da
  # etapa (lead criado direto na etapa fica de fora); "avançou" = qualquer
  # stage_changed posterior para etapa de position maior (won conta, lost não).
  def conversion
    stages = @account.lead_stages.to_a # default_scope já ordena por position
    activities_by_lead = stage_changes_by_lead
    position_by_name = stages.reject(&:is_lost).to_h { |s| [s.name, s.position] }
    stages.reject { |s| s.is_won || s.is_lost }.map do |stage|
      conversion_row(stage, position_by_name, activities_by_lead)
    end
  end

  # ---- Time da semana (7d) ------------------------------------------------

  # Só entra quem teve ganho ou atividade no período; ordenado por valor ganho.
  def team_week
    wins = week_wins_by_user
    activities = @account.lead_activities.where(created_at: 7.days.ago..)
                         .where.not(user_id: nil).reorder(nil).group(:user_id).count
    users = User.where(id: wins.keys | activities.keys).index_by(&:id)
    users.map { |user_id, user| team_week_row(user_id, user, wins, activities) }
         .sort_by { |row| -row[:won_value] }
  end

  # ---- Agenda de hoje -----------------------------------------------------

  # Reuniões de hoje, abertas ou não (o Cockpit mostra o dia inteiro; feita
  # vem apagada), + as vencidas ainda abertas da última semana, fixadas no
  # topo. Quem aparece é o dono da reunião: Closer, senão SDR, senão quem
  # criou a tarefa (a do legado Cal.com nasce sem criador).
  # ponytail: vencida só de 7 dias — backlog antigo não come o limite de hoje.
  def agenda_today
    meetings = @account.lead_tasks.where(kind: 'meeting', lead_id: @leads.select(:id))
    vencidas = meetings.open_tasks.where(due_at: (today_range.first - 7.days)...today_range.first)
    meetings.where(due_at: today_range).or(vencidas)
            .includes(:user, lead: [:closer, :sdr]).order(:due_at).limit(AGENDA_LIMIT).map { |task| agenda_row(task) }
  end

  def agenda_row(task)
    { id: task.id, lead_id: task.lead_id, lead_name: task.lead&.name, title: task.title, due_at: task.due_at,
      user_name: dono_da_reuniao(task), source: task.lead&.source, completed_at: task.completed_at,
      vencida: task.completed_at.nil? && task.due_at < today_range.first }
  end

  def dono_da_reuniao(task)
    lead = task.lead
    dono = lead && (lead.closer || lead.sdr)
    dono&.name || task.user&.name
  end

  # ---- Perdas por tese (90d + trimestre anterior p/ o delta ↑/↓) ----------

  def losses_by_thesis
    totals = lost_leads_90d.group(:thesis_id).count
    reasons = lost_leads_90d.group(:thesis_id, :lost_reason).count
    prev_totals = leads_funil.where(lost_at: 180.days.ago...90.days.ago).reorder(nil).group(:thesis_id).count
    { window_days: 90, theses: losses_theses(totals, prev_totals, reasons) }
  end

  # ---- SLA de 1ª resposta (hoje) ------------------------------------------

  # Mesmo critério do RamonLeadListener: conversas nascidas em inbox com
  # auto_create_lead (é a coluna booleana da inbox que marca inbox de lead).
  def sla_today
    replied = sla_conversations.where.not(first_reply_created_at: nil)
    { breached: sla_breached_count(replied), avg_first_response_minutes: sla_average_minutes(replied) }
  end

  private

  def meta_do_papel(papel)
    padrao = ENV.fetch('RAMON_DAILY_GOAL', '12')
    variavel = METAS_POR_PAPEL[papel]
    (variavel ? ENV.fetch(variavel, padrao) : padrao).to_i
  end

  # Placar comercial não conta caso de cálculo (tela Cálculos ← AdvBox).
  def leads_funil
    @account.leads.funil
  end

  # "Hoje" sempre no fuso do escritório.
  def today_range
    Time.current.in_time_zone(TIME_ZONE).all_day
  end

  # 1 pluck; agregação por lead em memória (volume de 90d é pequeno).
  def stage_changes_by_lead
    @account.lead_activities
            .where(kind: 'stage_changed', created_at: 90.days.ago..)
            .reorder(nil).pluck(:lead_id, :created_at, :to_value)
            .group_by(&:first)
  end

  def conversion_row(stage, position_by_name, activities_by_lead)
    entered = 0
    advanced = 0
    activities_by_lead.each_value do |acts|
      entry = first_entry_into(acts, stage)
      next if entry.nil?

      entered += 1
      advanced += 1 if advanced_after?(acts, entry, stage, position_by_name)
    end
    { stage_id: stage.id, name: stage.name, entered: entered, advanced: advanced,
      rate: entered.zero? ? 0 : (advanced * 100.0 / entered).round }
  end

  # 1º stage_changed que entrou NESTA etapa (o mais antigo).
  def first_entry_into(acts, stage)
    acts.select { |(_id, _at, to)| to == stage.name }.min_by { |(_id, at, _to)| at }
  end

  # Algum stage_changed posterior à entrada foi para etapa de position maior?
  def advanced_after?(acts, entry, stage, position_by_name)
    acts.any? { |(_id, at, to)| at > entry[1] && position_by_name.fetch(to, -1) > stage.position }
  end

  # won atribuído ao closer; sem closer, cai pro SDR.
  def week_wins_by_user
    rows = leads_funil.where(won_at: 7.days.ago..).reorder(nil).pluck(:closer_id, :sdr_id, :value)
    rows.each_with_object({}) do |(closer_id, sdr_id, value), acc|
      user_id = closer_id || sdr_id
      next if user_id.nil?

      win = (acc[user_id] ||= { won_count: 0, won_value: 0.0 })
      win[:won_count] += 1
      win[:won_value] += value.to_f
    end
  end

  def team_week_row(user_id, user, wins, activities)
    win = wins[user_id] || { won_count: 0, won_value: 0.0 }
    { user_id: user_id, name: user.name, avatar_url: user.avatar_url,
      won_count: win[:won_count], won_value: win[:won_value], activities_count: activities[user_id].to_i }
  end

  def lost_leads_90d
    leads_funil.where(lost_at: 90.days.ago..).reorder(nil)
  end

  def losses_theses(totals, prev_totals, reasons)
    thesis_ids = totals.keys | prev_totals.keys
    names = @account.theses.where(id: thesis_ids.compact).pluck(:id, :name).to_h
    thesis_ids.map { |thesis_id| losses_row(thesis_id, names, totals, prev_totals, reasons) }
              .sort_by { |row| -row[:total] }
  end

  def losses_row(thesis_id, names, totals, prev_totals, reasons)
    {
      thesis_id: thesis_id,
      name: names[thesis_id] || 'Sem tese',
      total: totals[thesis_id].to_i,
      prev_total: prev_totals[thesis_id].to_i,
      reasons: reasons.select { |(tid, _reason), _count| tid == thesis_id }
                      .map { |(_tid, reason), count| { reason: reason.presence || '—', count: count } }
                      .sort_by { |row| -row[:count] }
    }
  end

  def sla_conversations
    Ramon::Cadencia.sla_conversations(@account, today_range)
  end

  # Estourou = mesma regra do digest — vive em Ramon::Cadencia.
  def sla_breached_count(replied)
    Ramon::Cadencia.sla_breached_count(sla_conversations, replied: replied)
  end

  def sla_average_minutes(replied)
    avg = replied.average(Arel.sql('EXTRACT(EPOCH FROM (first_reply_created_at - conversations.created_at)) / 60.0'))
    avg&.to_f&.round(1)
  end
end
