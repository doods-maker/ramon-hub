# SLA da próxima resposta (GL-17, decisão 12 do Eduardo, 09/12/2026): o cliente ficou esperando a equipe.
# A espera começa (`desde`) na mensagem do cliente que a abriu (RamonLeadListener#message_created) ou no handoff da IA
# com o cliente falando por último (RamonLeadListener#conversation_bot_handoff). Regras de tempo em Ramon::Cadencia,
# calendário em Ramon::Expediente. Só apita se a conversa seguir aberta com a equipe e sem resposta humana desde
# `desde` (IA e bot não contam; com a IA atendendo — pendente — quem responde é ela).
# Aviso (N min de expediente, N = SLA da caixa): sino de quem atende (atendente → Closer → SDR; ninguém → gestores).
# Escalada (60 min, ou N + 15 se passar disso; nunca pulada): sino dos gestores + push ntfy.
class Ramon::NextResponseSlaJob < ApplicationJob
  queue_as :low

  def self.agendar(conversation, desde)
    minutos = Ramon::Cadencia.proxima_minutes(conversation.inbox)
    set(wait_until: Ramon::Expediente.prazo_no_expediente(desde, minutos)).perform_later(conversation.id, desde)
  end

  def perform(conversation_id, desde, escalada = false) # rubocop:disable Style/OptionalBooleanParameter
    conversation = Conversation.find_by(id: conversation_id)
    lead = conversation && Ramon::Cadencia.esperando_desde?(conversation, desde) &&
           conversation.account.leads.find_by(conversation_id: conversation.id)
    return if lead.blank?

    schedule_escalation(conversation, desde) unless escalada
    return unless Ramon::Expediente.no_expediente?

    escalada ? escalate(lead, conversation.inbox) : notify(lead, quem_atende(conversation, lead), Ramon::Cadencia.proxima_minutes(conversation.inbox))
  end

  private

  def quem_atende(conversation, lead)
    [conversation.assignee_id || lead.closer_id || lead.sdr_id].compact.presence || Ramon::Papeis.gestor_ids(lead.account)
  end

  def escalate(lead, inbox)
    minutos = Ramon::Cadencia.proxima_escalada_minutes(inbox)
    notify(lead, Ramon::Papeis.gestor_ids(lead.account), minutos)
    Ramon::NtfyPushJob.perform_now(lead.id, title: 'Lead aguardando resposta',
                                            body: "Lead aguardando resposta há #{minutos}min: #{Ramon::NtfyPushJob.rotulo(lead)}")
  end

  def notify(lead, user_ids, minutes)
    Ramon::LeadNotificationBuilder.new(lead: lead, notification_type: 'ramon_sla_proxima',
                                       meta: { 'minutos' => minutes.to_s }, user_ids: user_ids).perform
  end

  # Sem `future?`: se o aviso rodou atrasado, a escalada sai na hora em vez de ser pulada.
  def schedule_escalation(conversation, desde)
    at = Ramon::Expediente.prazo_no_expediente(desde, Ramon::Cadencia.proxima_escalada_minutes(conversation.inbox))
    self.class.set(wait_until: at).perform_later(conversation.id, desde, true)
  end
end
