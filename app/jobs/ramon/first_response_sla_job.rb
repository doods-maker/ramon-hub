# SLA de 1ª resposta (mapa comercial 23/07; playbook operacional §2): agendado
# pelo RamonLeadListener quando a conversa nasce em inbox de lead. No fire, só
# apita se a conversa seguir aberta e sem primeira resposta.
# Minutos contados no expediente (Ramon::Expediente: seg–sex, 07h–21h; o relógio volta a correr na abertura seguinte).
# 1º disparo (N min): sino do SDR do lead (sem SDR → gestores) + ntfy.
# Escalada (60 min da criação, "nunca > 1h"; caixa de 45 min ou mais: SLA + 15, Ramon::Cadencia.escalada_minutes —
# nunca pulada): sino dos gestores.
class Ramon::FirstResponseSlaJob < ApplicationJob
  queue_as :low

  def perform(conversation_id, escalada = false) # rubocop:disable Style/OptionalBooleanParameter
    conversation = Conversation.find_by(id: conversation_id)
    return if conversation.blank? || conversation.first_reply_created_at.present? || !conversation.open?

    lead = conversation.account.leads.find_by(conversation_id: conversation.id)
    return if lead.blank?

    schedule_escalation(conversation) unless escalada
    avisar(lead, conversation, escalada) if Ramon::Expediente.no_expediente? # calendário: Ramon::Expediente
  end

  private

  def avisar(lead, conversation, escalada)
    minutos = Ramon::Cadencia.sla_minutes(conversation.inbox)
    escalada ? escalate(lead, Ramon::Cadencia.escalada_minutes(minutos)) : alert(lead, minutos)
  end

  def alert(lead, minutes)
    destinatarios = lead.sdr_id ? [lead.sdr_id] : Ramon::Papeis.gestor_ids(lead.account)
    notify(lead, destinatarios, minutes)
    Ramon::NtfyPushJob.perform_now(lead.id, title: 'Lead aguardando 1a resposta',
                                            body: "Lead aguardando 1ª resposta há #{minutes}min: #{Ramon::NtfyPushJob.rotulo(lead)}")
  end

  def escalate(lead, minutes)
    notify(lead, Ramon::Papeis.gestor_ids(lead.account), minutes)
  end

  def notify(lead, user_ids, minutes)
    Ramon::LeadNotificationBuilder.new(lead: lead, notification_type: 'ramon_sla_breach',
                                       meta: { 'minutos' => minutes.to_s }, user_ids: user_ids).perform
  end

  # Sem `future?`: aviso atrasado (fila parada) ou caixa longa não pulam a escalada; ela sai na hora.
  def schedule_escalation(conversation)
    minutos = Ramon::Cadencia.escalada_minutes(Ramon::Cadencia.sla_minutes(conversation.inbox))
    self.class.set(wait_until: Ramon::Expediente.prazo_no_expediente(conversation.created_at, minutos)).perform_later(conversation.id, true)
  end
end
