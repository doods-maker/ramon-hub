# frozen_string_literal: true

# Dossiê de 30 segundos (Sala de Fechamento): agrega em UMA resposta tudo que se
# sabe do lead — pessoa, atribuição, triagem, tese/honorário/objeções, timeline
# e pendências — pro closer ler antes/durante a reunião de fechamento.
class Ramon::DossieService
  # user = quem pede (só decide se ele pode validar o apto); sem ele, ninguém valida.
  def initialize(lead:, user: nil)
    @lead = lead
    @user = user
    @contact = lead.contact
    @thesis = lead.thesis
  end

  def perform
    passagem = Ramon::DossiePassagem.new(lead: @lead).perform
    {
      pessoa: pessoa_block,
      passagem: passagem,
      passagem_texto: Ramon::DossiePassagemTexto.new(lead: @lead, passagem: passagem).perform,
      origem: origem_block,
      triagem: triagem_block,
      tese: tese_block,
      esteira: esteira_block,
      docs: docs_block,
      calculos: calculos_block,
      reunioes: reunioes_block,
      apto: apto_block,
      timeline: timeline_block,
      pendencias: { tasks: open_tasks, docs_missing: docs_missing }
    }
  end

  private

  def pessoa_block
    {
      lead_id: @lead.id,
      lead_name: @lead.name,
      stage_name: @lead.lead_stage&.name,
      stage_color: @lead.lead_stage&.color,
      value: @lead.value&.to_f,
      conversation_id: @lead.conversation_id,
      probability: @lead.lead_stage&.probability,
      stage_entered_at: @lead.stage_entered_at,
      valor_estimado_origem: @lead.custom_attributes&.dig('valor_estimado', 'origem'),
      thesis_name: @thesis&.name
    }.merge(contact_fields)
  end

  def contact_fields
    return %i[contact_id contact_name phone_number idade cidade consent_marketing].index_with { nil } if @contact.blank?

    {
      contact_id: @contact.id,
      contact_name: @contact.name,
      phone_number: @contact.phone_number,
      idade: idade,
      cidade: @contact.additional_attributes&.dig('city'),
      consent_marketing: @contact.custom_attributes&.dig('consent_marketing')
    }
  end

  def idade
    born = @contact&.data_nascimento
    return nil if born.blank?

    today = Time.zone.today
    age = today.year - born.year
    age -= 1 if ([today.month, today.day] <=> [born.month, born.day]).negative?
    age
  end

  def origem_block
    {
      source: @lead.source,
      channel: @lead.channel,
      channel_label: Ramon::SourceCatalog.labels[@lead.channel],
      utm: @lead.custom_attributes&.dig('utm') || {},
      indicacao: @lead.channel == 'indicacao'
    }
  end

  # Triagem por IA aposentada (16/08): só o registro histórico de uma triagem
  # concluída com viabilidade; em andamento/erro/sem conclusão some da ficha.
  def triagem_block
    triage = @lead.latest_triage
    return nil if triage.blank? || triage.status != 'done' || triage.viability.blank?

    {
      id: triage.id,
      status: triage.status,
      viability: triage.viability,
      result: triage.result,
      error_message: triage.error_message,
      finished_at: triage.finished_at,
      created_at: triage.created_at
    }
  end

  def tese_block
    return nil if @thesis.blank?

    {
      id: @thesis.id,
      name: @thesis.name,
      honorario_text: honorario_text,
      objecoes: thesis_items_by_section('objecao').map { |i| { title: i.title, content: i.content } }
    }
  end

  # Texto único do honorário da tese (POP JUR-02) — o mesmo que o agente lê.
  def honorario_text
    Ramon::Honorario.descricao(@thesis)
  end

  def thesis_items_by_section(section)
    @thesis.thesis_items.select { |item| item.section == section }
  end

  # Esteira: todas as etapas da conta, com a atual marcada e a data de entrada
  # conhecida (atual = stage_entered_at; passadas = último stage_changed cujo
  # to_value bate com o nome — rename de etapa perde a data, aceitável).
  def esteira_block
    entered = @lead.lead_activities.where(kind: 'stage_changed')
                   .order(:created_at).pluck(:to_value, :created_at).to_h
    @lead.account.lead_stages.order(:position).map do |stage|
      current = stage.id == @lead.lead_stage_id
      {
        id: stage.id, name: stage.name, color: stage.color, position: stage.position,
        is_won: stage.is_won, is_lost: stage.is_lost, current: current,
        entered_at: current ? @lead.stage_entered_at : entered[stage.name]
      }
    end
  end

  # Checklist completo (o docs_missing das pendências segue só com faltantes).
  def docs_block
    counts = @lead.docs_counts
    { received: counts[:received], total: counts[:total], itens: @lead.doc_checklist }
  end

  def calculos_block
    @lead.calculos.reorder(created_at: :desc).limit(5).map do |c|
      { id: c.id, tipo: c.tipo, segurado_nome: c.segurado_nome, created_at: c.created_at }
    end
  end

  # Contrato apto (CL-10): o Dossiê valida e devolve com a mesma peça do painel do lead (LeadApto.vue).
  def apto_block
    Ramon::ContratoApto.dados(@lead).merge(id: @lead.id, closer_id: @lead.closer_id,
                                           apto_pode_validar: Ramon::ContratoApto.pode_validar?(@lead, @user))
  end

  def reunioes_block
    @lead.reunioes.reorder(created_at: :desc).limit(5).map do |r|
      { id: r.id, titulo: r.titulo_exibicao, status: r.status, created_at: r.created_at,
        ata_resumo: Ramon::DossiePassagem.ata_resumo(r.ata) }
    end
  end

  # Histórico completo (atividades + notas), mais recente primeiro; a ficha
  # pagina no cliente ("ver mais").
  def timeline_block
    activities = @lead.lead_activities.includes(:user).map { |a| activity_item(a) }
    notes = @lead.lead_notes.includes(:user).map { |n| note_item(n) }
    (activities + notes).sort_by { |item| item[:created_at] }.reverse
  end

  def activity_item(activity)
    {
      type: 'activity',
      kind: activity.kind,
      from_value: activity.from_value,
      to_value: activity.to_value,
      author_name: activity.user&.name,
      created_at: activity.created_at
    }
  end

  def note_item(note)
    { type: 'note', body: note.body, author_name: note.user&.name, created_at: note.created_at }
  end

  def open_tasks
    @lead.lead_tasks.open_tasks.order(:due_at).map do |task|
      { id: task.id, title: task.title, kind: task.kind, due_at: task.due_at }
    end
  end

  # Mesmo checklist do DocChecklist, só o que ainda não chegou.
  def docs_missing
    @lead.docs_pendentes.map { |doc| doc.slice(:title, :status) }
  end
end
