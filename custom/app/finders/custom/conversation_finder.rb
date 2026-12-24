# Lista de conversas do hub: caixa do escritório para quem não é membro, Equipe fora de "Todas" e chips de status.
module Custom::ConversationFinder
  def perform
    super.merge(status_counts: contagem_por_status)
  end

  def perform_meta_only
    super.merge(status_counts: contagem_por_status)
  end

  private

  # O status entra por último, para os chips contarem o mesmo recorte sem ele (D14).
  def set_up
    @status_por_ultimo = true
    super
    @status_por_ultimo = false
    @recorte_sem_status = @conversations
    filter_by_status unless params[:q]
  end

  def filter_by_status
    super unless @status_por_ultimo
  end

  # A caixa do escritório abre para quem tem conversa atribuída; o PermissionFilterService recorta (ADR 0004).
  # Conversa da Equipe só aparece dentro da caixa Equipe, não em "Todas" (ADR 0011).
  # Sem super de propósito: o set_inboxes em que o oficial se apoia no 4.15.1 não existe no 4.21.0.
  def find_conversation_by_inbox
    @conversations = if params[:inbox_id]
                       current_account.conversations.where(inbox_id: caixas_da_pessoa.where(id: params[:inbox_id]))
                     else
                       Ramon::Equipe.fora_da_caixa(current_account.conversations)
                     end
  end

  def caixas_da_pessoa
    InboxPolicy::Scope.new({ user: current_user, account: current_account }, current_account.inboxes).resolve
  end

  # Com busca (q) não há contagem.
  def contagem_por_status
    Ramon::ContagemPorStatus.call(@recorte_sem_status) unless params[:q]
  end

  # Linha do lead no cartão.
  def conversations_base_query
    super.includes(ramon_lead: [:lead_stage, :thesis, :sdr, :closer])
  end
end
