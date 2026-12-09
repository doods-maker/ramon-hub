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

  # CV-15: o último "Resumo da IA" fica no lead (texto, hora e autor). O Closer vê o que o SDR gerou e o F5 não apaga.
  def gravar_resumo(content)
    lead = Current.account.leads.find_by(conversation_id: @conversation.id)
    return if lead.blank?

    lead.update!(custom_attributes: (lead.custom_attributes || {}).merge(
      'resumo_ia' => { 'texto' => content, 'em' => Time.current.iso8601, 'autor' => Current.user&.name }
    ))
  end
end
