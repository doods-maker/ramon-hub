# SLA da próxima resposta (GL-17, decisão 12 do Eduardo, 09/12/2026): o cliente respondeu e ficou esperando a equipe.
# Agendado pelo RamonLeadListener para N min de expediente depois da mensagem (N = SLA da caixa, senão o env; regras em
# Ramon::Cadencia). Só apita se a conversa seguir com a equipe (aberta: com a IA atendendo quem responde é ela), já com a
# 1ª resposta dada, e se a mensagem ainda abre a espera — nenhuma resposta humana depois dela (IA e bot não contam).
# 1º disparo: sino de quem atende (atendente da conversa → Closer → SDR do lead; ninguém → gestores).
# Escalada (60 min de expediente desde a mensagem, o "nunca > 1h" do playbook): sino dos gestores.
class Ramon::NextResponseSlaJob < ApplicationJob
  queue_as :low

  ESCALADA = Ramon::FirstResponseSlaJob::ESCALADA

  def perform(message_id, escalada = false) # rubocop:disable Style/OptionalBooleanParameter
    message = Message.find_by(id: message_id)
    lead = message && esperando?(message) && message.account.leads.find_by(conversation_id: message.conversation_id)
    return if lead.blank?

    schedule_escalation(message) unless escalada
    avisar(message, lead, escalada) if Ramon::Cadencia.no_expediente?(Time.current)
  end

  private

  def esperando?(message)
    Ramon::Cadencia.vigia_proxima?(message.conversation) && Ramon::Cadencia.abre_espera?(message)
  end

  def avisar(message, lead, escalada)
    if escalada
      notify(lead, Ramon::Papeis.gestor_ids(lead.account), ESCALADA.in_minutes.to_i)
    else
      notify(lead, quem_atende(message.conversation, lead), Ramon::Cadencia.proxima_minutes(message.conversation.inbox))
    end
  end

  def quem_atende(conversation, lead)
    [conversation.assignee_id || lead.closer_id || lead.sdr_id].compact.presence || Ramon::Papeis.gestor_ids(lead.account)
  end

  def notify(lead, user_ids, minutes)
    Ramon::LeadNotificationBuilder.new(lead: lead, notification_type: 'ramon_sla_proxima',
                                       meta: { 'minutos' => minutes.to_s }, user_ids: user_ids).perform
  end

  def schedule_escalation(message)
    at = Ramon::Cadencia.prazo_no_expediente(message.created_at, ESCALADA.in_minutes)
    self.class.set(wait_until: at).perform_later(message.id, true) if at.future?
  end
end
