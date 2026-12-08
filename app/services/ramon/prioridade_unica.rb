# Prioridade única: lead e conversa guardam o mesmo valor, na escala da conversa (low/medium/high/urgent; vazio = Sem
# prioridade). Cada tabela tem a sua coluna e este módulo mantém as duas iguais: conversa sem lead e lead sem conversa se
# bastam. Regra de conflito ao ligar conversa a lead: vale a do lead; lead sem prioridade herda a da conversa.
# Quem chama: LeadPrioridade (before_save e after_commit do lead) e RamonConversa (after_update_commit da conversa).
# O alinhamento dos dados antigos (rake) mora em Ramon::PrioridadeUnica::Alinhamento.
module Ramon::PrioridadeUnica
  module_function

  # Rótulo gravado (dado, não texto de tela): histórico e condições de fluxo comparam com ele, então não segue o idioma.
  ROTULO = { 'urgent' => 'Urgente', 'high' => 'Alta', 'medium' => 'Média', 'low' => 'Baixa' }.freeze

  def rotulo(priority)
    ROTULO[priority]
  end

  # before_save do lead: ganhou conversa e está sem prioridade → herda a da conversa no mesmo save (sem update! aninhado).
  def herdar_da_conversa(lead)
    return unless lead.will_save_change_to_conversation_id? && lead.priority.nil?

    lead.priority = lead.conversation&.priority
  end

  # after_commit do lead (mudou a prioridade ou a conversa): a conversa passa a ter a do lead. O lead vence.
  # Erro aqui não sobe: o save do lead já está gravado, e uma exceção pularia os after_commit seguintes do lead (ganhou,
  # Meta, Drive, histórico, evento). O lado desalinhado se corrige na próxima troca.
  def do_lead(lead)
    conversa = lead.conversation
    return if conversa.nil? || conversa.priority == lead.priority

    conversa.update!(priority: lead.priority)
  rescue StandardError => e
    ChatwootExceptionTracker.new(e, account: lead.account).capture_exception
  end

  # after_update_commit da conversa (mudou a prioridade): todos os leads dela acompanham.
  # ponytail: o laço termina por igualdade; nenhum lado grava valor igual.
  # Erro num lead não para os outros nem sobe (mesmo motivo do do_lead).
  def da_conversa(conversation)
    Lead.where(conversation_id: conversation.id).unscope(:order).find_each do |lead|
      next if lead.priority == conversation.priority

      begin
        lead.update!(priority: conversation.priority)
      rescue StandardError => e
        ChatwootExceptionTracker.new(e, account: conversation.account).capture_exception
      end
    end
  end
end
