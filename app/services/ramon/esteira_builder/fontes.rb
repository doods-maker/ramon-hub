# De onde vêm os itens da fila do dia: cada fonte chama `add` do builder com o lead e o motivo. Item de quem espera
# resposta guarda também `esperando_desde` (a hora em que a espera começou).
module Ramon::EsteiraBuilder::Fontes
  PRESCRIPTION_SOON_MONTHS = 6

  private

  def collect_tasks
    @account.lead_tasks.overdue.order(:due_at).includes(lead: [:lead_stage, :contact]).each do |task|
      add(task.lead, 'TASK_OVERDUE', { title: task.title }, task: task)
    end
    @account.lead_tasks.due_today.order(:due_at).includes(lead: [:lead_stage, :contact]).each do |task|
      add(task.lead, 'TASK_TODAY', { title: task.title }, task: task)
    end
  end

  def collect_prescription
    Ramon::LeadRadar.active_leads(@account).where.not(dcb_em: nil).find_each do |lead|
      add_prescription_reason(lead, lead.prescription)
    end
  end

  def add_prescription_reason(lead, info)
    return if info.blank?

    if info[:lost_installments].positive?
      return add(lead, 'PRESCRIPTION_BLEEDING', { monthly: lead.benefit_monthly_value.to_f }) if lead.benefit_monthly_value.present?

      add(lead, 'PRESCRIPTION_LOST', { count: info[:lost_installments] })
    else
      months_to_cliff = Lead::PRESCRIPTION_WINDOW_MONTHS - info[:months_since_dcb]
      add(lead, 'PRESCRIPTION_SOON', { months: months_to_cliff }) if months_to_cliff <= PRESCRIPTION_SOON_MONTHS
    end
  end

  # SLA de 1º contato estourado (mock 3a): conversa aberta, sem 1ª resposta,
  # além do SLA da inbox (ou do padrão do env) — o lead sobe na Esteira.
  def collect_sla_breach
    com_conversa_aberta.where(conversations: { first_reply_created_at: nil }).find_each do |lead|
      sla = lead.sla_info
      next unless sla.present? && sla[:due_at] < Time.current

      add(lead, 'SLA_BREACH', { minutes: sla[:minutes] })
      @entries[lead.id][:esperando_desde] = lead.conversation.waiting_since || lead.conversation.created_at
    end
  end

  # Já respondido uma vez e o cliente falou por último: espera a equipe (na conversa pendente quem responde é a IA).
  def collect_client_waiting
    com_conversa_aberta.where.not(conversations: { first_reply_created_at: nil })
                       .where.not(conversations: { waiting_since: nil }).find_each do |lead|
      add(lead, 'CLIENT_WAITING')
      @entries[lead.id][:esperando_desde] = lead.conversation.waiting_since
    end
  end

  def com_conversa_aberta
    Ramon::LeadRadar.active_leads(@account).joins(:conversation).includes(conversation: :inbox)
                    .where(conversations: { status: Conversation.statuses[:open] })
  end

  def collect_new_from_lp
    Ramon::LeadRadar.new_from_lp_leads(@account).each do |lead|
      add(lead, 'NEW_FROM_LP', { source: lead.source })
      @entries[lead.id][:esperando_desde] ||= lead.created_at
    end
  end

  def collect_stalled
    Ramon::LeadRadar.stalled_leads(@account).each do |lead|
      add(lead, 'STALLED', { days: days_in_stage(lead) })
    end
  end
end
