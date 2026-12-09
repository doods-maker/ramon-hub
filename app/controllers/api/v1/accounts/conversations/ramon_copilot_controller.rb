class Api::V1::Accounts::Conversations::RamonCopilotController < Api::V1::Accounts::Conversations::BaseController
  def create
    mode = params[:mode].to_s
    return render_could_not_create_error('Modo inválido') unless Ramon::ConversationCopilotService::MODES.include?(mode)

    content = Ramon::ConversationCopilotService.new(@conversation, mode).perform
    gravar_resumo(content) if mode == 'summary'
    render json: { content: content }
  rescue Ramon::ConversationCopilotService::EmptyConversationError,
         Ramon::LlmClient::MissingApiKeyError,
         Ramon::LlmClient::TransientError => e
    render_could_not_create_error(e.message)
  end

  private

  # CV-15: o último resumo fica no lead, para quem abrir depois (LeadResumoIa).
  def gravar_resumo(content)
    Current.account.leads.find_by(conversation_id: @conversation.id)&.gravar_resumo_ia!(content, autor: Current.user&.name)
  end
end
