# frozen_string_literal: true

# Leads e conversas (regra fixa, decisão do Eduardo 08/10): criar lead, origem, sugestão de documento e coach rodam aqui,
# no código, sempre. Só o SLA da 1ª resposta decide entre o código e o fluxo "SLA da 1ª resposta" (Migracao.decidir, com
# reserva). A ordem é a de sempre: o lead nasce ANTES do SLA e dos fluxos comuns de Conversa nova; a origem é gravada
# ANTES dos fluxos comuns de Mensagem recebida (o RamonFluxoListener vem depois deste no AsyncDispatcher).
class RamonLeadListener < BaseListener
  TIPOS_ANEXO = %w[image file].freeze # anexo que a IA tenta casar com o checklist

  def conversation_created(event)
    conversation = event.data[:conversation]
    return unless Ramon::LeadDaConversa.cabe?(conversation)

    Ramon::LeadDaConversa.criar_ou_ligar(conversation)
    # SLA da 1ª resposta (mapa comercial): o vigia dispara N min de expediente depois (SLA da caixa, senão o env; calendário
    # em Ramon::Expediente: seg–sex 07h–21h) e só apita se a conversa
    # seguir aberta e sem resposta. B4.2: com o fluxo "SLA da 1ª resposta" no comando e vigiando a conversa, o job não é agendado.
    Ramon::Fluxos::Migracao.decidir('sla', 'conversa_criada', conversation, 'caixa_id' => conversation.inbox_id) do
      prazo = Ramon::Expediente.prazo_no_expediente(conversation.created_at, Ramon::Cadencia.sla_minutes(conversation.inbox))
      Ramon::FirstResponseSlaJob.set(wait_until: prazo).perform_later(conversation.id)
    end
  end

  # Mensagem do cliente numa conversa com lead: origem → sugestão de documento (anexo) → coach de objeção (texto com 20+
  # caracteres) → vigia da próxima resposta. Colheita NÃO é automática (decisão 20/07).
  def message_created(event)
    message = event.data[:message]
    agendar_observador(message)
    return unless message.incoming?

    Ramon::ConsentimentoMarketing.registrar_opt_out(message) # "parar"/"sair"... revoga o marketing (LGPD)

    lead = message.account.leads.find_by(conversation_id: message.conversation_id) || lead_da_resposta(message)
    return if lead.blank?

    Ramon::LeadDaConversa.origem(lead, message)
    Ramon::EsteiraBuilder::Acoes.respondeu!(lead) # "se não responder, me lembra": respondeu, o lembrete some
    agendar_vigias(message)
  end

  def agendar_vigias(message)
    Ramon::DocMatchJob.perform_later(message.id) if message.attachments.any? { |a| TIPOS_ANEXO.include?(a.file_type) }
    Ramon::CoachObjecaoJob.perform_later(message.id) if message.content.to_s.strip.length >= Ramon::CoachObjecaoService::MIN_CHARS
    agendar_sla_proxima(message)
  end

  # SLA da próxima resposta (GL-17): só a mensagem que abre a espera agenda o vigia (N min de expediente depois dela);
  # as seguintes da mesma espera já estão cobertas por ele — um job por espera, não um por mensagem.
  def agendar_sla_proxima(message)
    Ramon::NextResponseSlaJob.agendar(message.conversation, message.created_at) if Ramon::Cadencia.abre_vigia?(message)
  end

  # Conversa aberta pelo celular da equipe (Ramon::LeadDaConversa.cabe?) não criou lead; ele nasce na 1ª resposta do cliente.
  # Sem SLA: o eco já conta como 1ª resposta.
  def lead_da_resposta(message)
    conversation = message.conversation
    return unless Ramon::LeadDaConversa.eco?(conversation.messages.first) && conversation.messages.incoming.where.not(id: message.id).none?
    return unless Ramon::LeadDaConversa.cabe?(conversation)

    Ramon::LeadDaConversa.criar_ou_ligar(conversation)
  end

  # Funil automático: incoming ou outgoing público de lead aberto agenda o observador (10 min, debounce no job).
  def agendar_observador(message)
    return if message.private? || !message.message_type.in?(%w[incoming outgoing])
    return unless Ramon::FunilObservadorJob.ativo?(message.account)

    lead = message.account.leads.find_by(conversation_id: message.conversation_id, won_at: nil, lost_at: nil)
    return if lead.blank?

    Ramon::FunilObservadorJob.set(wait: Ramon::FunilObservadorJob::ESPERA).perform_later(message.id)
  end

  # Envio da IA (ou sem autor) que falhou — a Meta recusou na hora ou devolveu "failed" depois — com a conversa ainda com a
  # IA: abre para a equipe pelo caminho da tool de handoff (bot_handoff! avisa a caixa). Senão o lead fica sem resposta.
  def message_updated(event)
    message = event.data[:message]
    return unless event.data[:previous_changes]&.dig('status')&.last == 'failed'

    Ramon::ConsentimentoMarketing.registrar_opt_out(message) # 131050: a pessoa parou de receber marketing na Meta
    return unless message.outgoing? && message.sender_type.in?([nil, 'Captain::Assistant'])

    message.conversation.bot_handoff! if message.conversation.pending?
  end

  # Etapa Documentos: a IA passou a conversa → vai para quem conduz (Ramon::Documentos::Handoff decide se é com ele).
  # SLA da próxima resposta: com o cliente falando por último, a espera pela equipe conta do handoff (com ou sem 1ª
  # resposta humana antes: é o caso mais comum, o lead que só a IA atendeu).
  def conversation_bot_handoff(event)
    conversation = event.data[:conversation]
    Ramon::Documentos::Handoff.call(conversation)
    Ramon::NextResponseSlaJob.agendar(conversation, event.timestamp) if Ramon::Cadencia.vigia_no_handoff?(conversation)
  end

  def lead_created(event)
    Ramon::StageLabelSync.apply_to_conversation(event.data[:lead])
    Ramon::TeseLabelSync.apply_to_conversation(event.data[:lead])
  end

  def lead_updated(event)
    Ramon::StageLabelSync.apply_to_conversation(event.data[:lead])
    Ramon::TeseLabelSync.apply_to_conversation(event.data[:lead])
    entrada_em_documentos(event)
    Ramon::Documentos::Cobranca.desligar_fora_de_documentos(event.data[:lead]) if mudou_de_etapa?(event)
  end

  def conversation_updated(event)
    conversation = event.data[:conversation]
    changes = event.data[:changed_attributes]
    return if changes.blank?

    Ramon::Documentos::Cobranca.devolvida(conversation, changes)
    label_change = changes['label_list'] || changes[:label_list]
    return if label_change.blank?

    old_labels, new_labels = label_change
    added = Array(new_labels) - Array(old_labels)
    Ramon::StageLabelSync.apply_to_lead(conversation, added)
  end

  private

  def mudou_de_etapa?(event) = (event.data[:changed_attributes] || {}).key?('lead_stage_id')

  # Etapa Documentos (só com a chave ligada): a etapa do evento, não a de agora (o lead pode ter andado de novo).
  def entrada_em_documentos(event)
    para = (event.data[:changed_attributes] || {})['lead_stage_id']&.last
    Ramon::Documentos::Entrada.call(event.data[:lead]) if para && Ramon::EtapaDeGanho.conduzida?(LeadStage.find_by(id: para))
  end
end
