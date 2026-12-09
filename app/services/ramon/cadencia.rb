# Dono único das regras de tempo do funil — "parado na etapa", SLA de 1ª
# resposta e SLA da próxima resposta. As variantes Ruby (por lead) e SQL (por
# escopo) da MESMA regra vivem lado a lado aqui de propósito: quem mudar uma
# enxerga a outra.
module Ramon::Cadencia
  module_function

  # ---- Parado na etapa (threshold por etapa: lead_stages.stalled_after_days) --

  # Variante SQL — filtra um escopo de leads pelos parados. `agora` vai como bind (e não NOW()) para
  # o relógio dos fluxos e o travel_to dos specs valerem; o bind fica do lado da coluna timestamp
  # (bind menos interval o PG tentaria ler como interval).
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
  # Teto dos minutos de SLA da caixa (1º contato e próxima resposta; validação do Inbox e campo da tela SLA).
  SLA_TETO_MINUTOS = 240

  def sla_minutes(inbox)
    inbox.first_response_sla_minutes || sla_padrao
  end

  def sla_padrao
    ENV.fetch('RAMON_SLA_FIRST_RESPONSE_MINUTES', SLA_PADRAO_MINUTOS).to_i
  end

  # Conversas que contam pro SLA: nascidas em inbox de lead dentro do período.
  def sla_conversations(account, range)
    account.conversations.joins(:inbox)
           .where(inboxes: { auto_create_lead: true })
           .where(conversations: { created_at: range })
  end

  # Estourou = mais de N minutos de expediente (Ramon::Expediente: seg–sex, 07h–21h) entre a criação e a 1ª resposta
  # — ou agora, se segue aberta com a equipe e sem resposta. N = SLA da própria inbox, senão o env. Conversa sem
  # resposta que não está aberta (a IA atendendo, resolvida) não estoura: ninguém da equipe estava devendo (CV-04).
  # Em Ruby (não SQL) porque o calendário não cabe numa conta de epoch; o volume é o de um dia/mês de leads.
  def sla_estourados(scope, agora = Time.current)
    sla_cobradas(scope).includes(:inbox).select do |c|
      Ramon::Expediente.minutos_no_expediente(c.created_at, c.first_reply_created_at || agora) > sla_minutes(c.inbox)
    end
  end

  def sla_breached_count(scope)
    sla_estourados(scope).size
  end

  # As que contam no % do 1º contato: respondidas, ou ainda abertas com a equipe (mesmo corte do estouro).
  def sla_cobradas(scope)
    scope.where.not(first_reply_created_at: nil).or(scope.where(status: :open))
  end

  # ---- SLA da próxima resposta (por inbox, fallback no env; minutos de Ramon::Expediente) ----

  # Playbook operacional §2: "lead sem resposta humana, nunca > 1h"; o aviso sai antes, aos N min.
  PROXIMA_PADRAO_MINUTOS = '30'.freeze
  # Escalada aos gestores (1º contato e próxima resposta): 60 min, ou o SLA da caixa + 15 se a caixa der mais que 45 —
  # sempre depois do aviso a quem atende, nunca pulada (o teto de 240 do SLA da caixa limita a espera).
  ESCALADA_MINUTOS = 60
  FOLGA_ESCALADA = 15

  def escalada_minutes(sla_minutos)
    [ESCALADA_MINUTOS, sla_minutos + FOLGA_ESCALADA].max
  end

  def proxima_minutes(inbox)
    inbox.next_response_sla_minutes || proxima_padrao
  end

  def proxima_padrao
    ENV.fetch('RAMON_SLA_NEXT_RESPONSE_MINUTES', PROXIMA_PADRAO_MINUTOS).to_i
  end

  def proxima_escalada_minutes(inbox)
    escalada_minutes(proxima_minutes(inbox))
  end

  # Mensagem do cliente que abre a vigia: caixa de lead, conversa com a equipe (aberta; pendente = a IA responde), já
  # respondida uma vez (antes disso é o SLA da 1ª resposta) e 1ª do cliente desde a última resposta humana — as
  # seguintes da mesma espera já têm o job da primeira, então não agendam outro.
  def abre_vigia?(message)
    conversation = message.conversation
    conversation.open? && conversation.first_reply_created_at.present? && conversation.inbox.auto_create_lead? && abre_espera?(message)
  end

  # A IA passou a conversa para a equipe com o cliente falando por último: a espera conta do handoff.
  def vigia_no_handoff?(conversation)
    return false unless conversation.open? && conversation.inbox.auto_create_lead?

    conversation.messages.where(private: false, message_type: %i[incoming outgoing]).reorder(id: :desc).first&.incoming? || false
  end

  # O cliente segue esperando a equipe desde `desde`: conversa aberta de caixa de lead, sem resposta humana depois.
  def esperando_desde?(conversation, desde)
    conversation.open? && conversation.inbox.auto_create_lead? &&
      !respostas_humanas(conversation).exists?(['messages.created_at >= ?', desde])
  end

  # Resposta humana: a regra de Message#human_response? em SQL (IA, bot, automação e campanha não contam). As duas
  # versões são conferidas lado a lado no spec (cadencia_resposta_humana_spec.rb) — mudar uma é mudar a outra.
  # content_attributes é coluna json gravada pelo `store` (coder JSON): o valor é uma STRING JSON dentro do json, por isso
  # o `#>> '{}'` antes de ler a chave (o mesmo de Ramon::PerfilIa::Numeros).
  CONTENT_ATTRS = "(messages.content_attributes #>> '{}')::jsonb".freeze

  def respostas_humanas(conversation)
    conversation.messages.outgoing.where(private: false)
                .where("messages.sender_type = 'User' OR (#{CONTENT_ATTRS} ->> 'external_echo') IS NOT NULL")
                .where("(#{CONTENT_ATTRS} ->> 'automation_rule_id') IS NULL")
                .where("(messages.additional_attributes ->> 'campaign_id') IS NULL")
  end

  def abre_espera?(message)
    abertura_da_espera(message.conversation) == message.id
  end

  # A mensagem do cliente que abriu a espera de agora: a 1ª dele depois da última resposta humana (nil = ninguém esperando).
  def abertura_da_espera(conversation)
    ultima = respostas_humanas(conversation).maximum(:id) || 0
    conversation.messages.incoming.where('messages.id > ?', ultima).minimum(:id)
  end
end
