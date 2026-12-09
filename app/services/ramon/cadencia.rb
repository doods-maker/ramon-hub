# Dono único das regras de tempo do funil — "parado na etapa", SLA de 1ª
# resposta e SLA da próxima resposta. As variantes Ruby (por lead) e SQL (por
# escopo) da MESMA regra vivem lado a lado aqui de propósito: quem mudar uma
# enxerga a outra.
module Ramon::Cadencia
  module_function

  # ---- Parado na etapa (threshold por etapa: lead_stages.stalled_after_days) --

  # Variante SQL — filtra um escopo de leads pelos parados. `agora` vai como bind (e não NOW()) para
  # o relógio dos fluxos e o travel_to dos specs valerem; o bind fica do lado da coluna timestamp
  # (bind menos interval o PG tentaria ler como interval — ver sla_breached_count).
  def parados(leads, agora = Time.current)
    leads.joins(:lead_stage)
         .where.not(lead_stages: { stalled_after_days: nil })
         .where("leads.stage_entered_at + (lead_stages.stalled_after_days || ' days')::interval < ?", agora)
  end

  # Variante Ruby — o booleano do jbuilder/broadcast (Lead#stalled?).
  def parado?(lead)
    limite = lead.lead_stage&.stalled_after_days
    return false if limite.blank? || lead.stage_entered_at.blank?

    lead.stage_entered_at < limite.days.ago
  end

  # ---- SLA de 1ª resposta (por inbox, fallback no env) ------------------------

  # Meta do SDR (playbook operacional §2): 1ª resposta em até 5 min.
  SLA_PADRAO_MINUTOS = '5'.freeze

  def sla_minutes(inbox)
    inbox.first_response_sla_minutes || sla_padrao
  end

  def sla_padrao
    ENV.fetch('RAMON_SLA_FIRST_RESPONSE_MINUTES', SLA_PADRAO_MINUTOS).to_i
  end

  # Interpolação segura: só o inteiro do env entra na string.
  def sla_threshold_sql
    "COALESCE(inboxes.first_response_sla_minutes, #{sla_padrao})"
  end

  # Conversas que contam pro SLA: nascidas em inbox de lead dentro do período.
  def sla_conversations(account, range)
    account.conversations.joins(:inbox)
           .where(inboxes: { auto_create_lead: true })
           .where(conversations: { created_at: range })
  end

  # Estourou = respondida além de N min, OU ainda aberta com a equipe, sem resposta, criada há mais de N.
  # N por conversa: SLA da própria inbox, com fallback no env (COALESCE por linha). Conversa sem resposta que
  # não está aberta (a IA atendendo, resolvida) não estoura: ninguém da equipe estava devendo (CV-04).
  # Epoch em vez de aritmética de interval: o bind de Time entrava como literal de tipo desconhecido e o PG
  # tentava resolvê-lo como interval; dentro do COALESCE ele vira timestamp, como a coluna.
  def sla_estourados(scope, agora = Time.current)
    scope.where(<<~SQL.squish, agora)
      EXTRACT(EPOCH FROM (COALESCE(conversations.first_reply_created_at, ?) - conversations.created_at)) / 60.0 > (#{sla_threshold_sql})
      AND (conversations.first_reply_created_at IS NOT NULL OR conversations.status = #{Conversation.statuses[:open]})
    SQL
  end

  def sla_breached_count(scope)
    sla_estourados(scope).count
  end

  # As que contam no % do 1º contato: respondidas, ou ainda abertas com a equipe (mesmo corte do estouro).
  def sla_cobradas(scope)
    scope.where.not(first_reply_created_at: nil).or(scope.where(status: :open))
  end

  # ---- SLA da próxima resposta (por inbox, fallback no env) -------------------

  # Playbook operacional §2: "lead sem resposta humana, nunca > 1h"; o aviso sai antes, aos N min.
  PROXIMA_PADRAO_MINUTOS = '30'.freeze

  def proxima_minutes(inbox)
    inbox.next_response_sla_minutes || proxima_padrao
  end

  def proxima_padrao
    ENV.fetch('RAMON_SLA_NEXT_RESPONSE_MINUTES', PROXIMA_PADRAO_MINUTOS).to_i
  end

  # Vigia a próxima resposta: caixa de lead, conversa com a equipe (aberta; pendente = a IA responde) e já
  # respondida uma vez (antes disso é o SLA da 1ª resposta).
  def vigia_proxima?(conversation)
    conversation.open? && conversation.first_reply_created_at.present? && conversation.inbox.auto_create_lead?
  end

  # Resposta humana: a regra de Message#human_response? em SQL (IA, bot, automação e campanha não contam).
  def respostas_humanas(conversation)
    conversation.messages.outgoing.where(private: false)
                .where("messages.sender_type = 'User' OR (messages.content_attributes ->> 'external_echo') IS NOT NULL")
                .where("(messages.content_attributes ->> 'automation_rule_id') IS NULL")
                .where("(messages.additional_attributes ->> 'campaign_id') IS NULL")
  end

  # A mensagem abriu a espera de agora: é a 1ª do cliente depois da última resposta humana (e nenhuma veio
  # depois dela). As seguintes da mesma espera não reabrem o prazo.
  def abre_espera?(message)
    ultima = respostas_humanas(message.conversation).maximum(:id) || 0
    message.conversation.messages.incoming.where('messages.id > ?', ultima).minimum(:id) == message.id
  end

  # ---- Expediente dos avisos ao time (Ramon::FirstResponseSlaJob::EXPEDIENTE: 07h00–20h59 de SP, todo dia) --

  def no_expediente?(momento)
    Ramon::FirstResponseSlaJob::EXPEDIENTE.cover?(momento.in_time_zone(Ramon::FirstResponseSlaJob::TIME_ZONE).hour)
  end

  # `inicio` + `minutos` contados só dentro do expediente (o que sobra da noite passa para as 07h).
  def prazo_no_expediente(inicio, minutos)
    momento = inicio.in_time_zone(Ramon::FirstResponseSlaJob::TIME_ZONE)
    restante = minutos * 60.0
    loop do
      abre, fecha = janela_do_expediente(momento.to_date)
      momento = [momento, abre].max
      livre = fecha - momento
      return momento + restante if restante < livre

      restante -= [livre, 0].max
      momento = janela_do_expediente(momento.to_date + 1).first
    end
  end

  # Minutos (Float) de [inicio, fim] que caem no expediente.
  def minutos_no_expediente(inicio, fim)
    return 0.0 if fim <= inicio

    zona = Ramon::FirstResponseSlaJob::TIME_ZONE
    (inicio.in_time_zone(zona).to_date..fim.in_time_zone(zona).to_date).sum do |dia|
      abre, fecha = janela_do_expediente(dia)
      [[fecha, fim].min - [abre, inicio].max, 0].max / 60.0
    end
  end

  def janela_do_expediente(dia)
    zona = ActiveSupport::TimeZone[Ramon::FirstResponseSlaJob::TIME_ZONE]
    horas = Ramon::FirstResponseSlaJob::EXPEDIENTE
    [zona.local(dia.year, dia.month, dia.day, horas.first), zona.local(dia.year, dia.month, dia.day, horas.last + 1)]
  end
end
