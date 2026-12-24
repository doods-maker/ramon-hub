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

  # Com a tabela no nome: aqui já houve join de etiqueta e de source_id.
  def filter_by_status
    return if @status_por_ultimo || params[:status] == 'all'

    @conversations = @conversations.where('conversations.status': params[:status] || ::ConversationFinder::DEFAULT_STATUS)
  end

  # A caixa do escritório abre para quem tem conversa atribuída; o PermissionFilterService recorta (ADR 0004).
  # Conversa da Equipe só aparece dentro da caixa Equipe, não em "Todas" (ADR 0011).
  def find_conversation_by_inbox
    @conversations = if params[:inbox_id]
                       current_account.conversations.where(inbox_id: caixas_da_pessoa.where(id: params[:inbox_id]))
                     else
                       current_account.conversations.where.not(inbox_id: current_account.inboxes.where(equipe: true).select(:id))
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
