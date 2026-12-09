# Adiar da Esteira e o "Desfazer" do aviso (HJ-12), ao lado do builder que monta a fila.
# O Adiar guarda no from_value da atividade o que o Desfazer precisa, num formato só, com a chave tipo:
#   { 'tipo' => 'moveu', 'task_id', 'due_at' }  a tarefa do item foi para a data escolhida (due_at = a de antes)
#   { 'tipo' => 'criou', 'task_id' }            nasceu o "Retomar contato" (o lead não tinha tarefa aberta)
module Ramon::EsteiraBuilder::Acoes
  SNOOZE = Ramon::EsteiraBuilder::SNOOZE_KIND
  DONE = Ramon::EsteiraBuilder::DONE_KIND

  def self.adiar!(lead, task, volta, user)
    antes = mover_ou_criar(lead, task, volta, user)
    lead.lead_activities.create!(account: lead.account, user: user, kind: SNOOZE, to_value: volta.iso8601, from_value: antes&.to_json)
  end

  # Feito: a atividade sai (o item volta à fila e à meta), só no mesmo dia — a meta de ontem já fechou (ArgumentError).
  # Adiar: a tarefa volta à data de antes, ou o "Retomar contato" que ele criou sai; e o adiamento sai.
  def self.desfazer!(atividade)
    raise ArgumentError, 'FORA_DO_DIA' if atividade.kind == DONE && dia(atividade.created_at) != Ramon::EsteiraBuilder.hoje

    LeadActivity.transaction do
      voltar_task(atividade) if atividade.kind == SNOOZE
      atividade.destroy!
    end
  end

  def self.mover_ou_criar(lead, task, volta, user)
    if task
      antes = { tipo: 'moveu', task_id: task.id, due_at: task.due_at.iso8601(6) }
      task.update!(due_at: no_dia(task.due_at, volta)) # mesma hora, no dia escolhido
      antes
    elsif lead.lead_tasks.open_tasks.none?
      criada = lead.lead_tasks.create!(account: lead.account, user: user, kind: 'follow_up',
                                       title: I18n.t('ramon_esteira.snooze_task_title'), due_at: no_dia(Time.current, volta))
      { tipo: 'criou', task_id: criada.id }
    end
  end

  def self.voltar_task(atividade)
    antes = JSON.parse(atividade.from_value.presence || '{}')
    task = atividade.lead.lead_tasks.open_tasks.find_by(id: antes['task_id'])
    return if task.nil?

    antes['tipo'] == 'criou' ? apagar_criada(task) : task.update!(due_at: antes['due_at'])
  end

  # O "Retomar contato" sai junto com a atividade task_created dele: o histórico do lead não mostra a tarefa que o
  # Desfazer apagou.
  def self.apagar_criada(task)
    task.lead.lead_activities.where(kind: 'task_created', to_value: task.title, created_at: task.created_at..).first&.destroy!
    task.destroy!
  end

  def self.no_dia(hora, dia)
    hora.in_time_zone(Ramon::EsteiraBuilder::TIME_ZONE).change(year: dia.year, month: dia.month, day: dia.day)
  end

  def self.dia(hora) = hora.in_time_zone(Ramon::EsteiraBuilder::TIME_ZONE).to_date
end
