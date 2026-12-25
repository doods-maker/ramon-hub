# Resumo, sugestão de resposta e "Perguntar ao AdvBox" pela IA da banca.
module Custom::Api::V1::Accounts::Captain::TasksController
  extend ActiveSupport::Concern

  prepended do
    before_action :recusar_equipe # nada na caixa Equipe aciona IA (ADR 0011)
  end

  # Resumo e sugestão de resposta saem pelo copiloto da banca (Ramon::ConversationCopilotService: modelo do copiloto +
  # pseudonimização LGPD), sem super: a config "OpenAI" desta instalação aponta pro Whisper local (só transcrição),
  # então o caminho do Chatwoot sempre devolvia "API server error".
  def summarize
    render_ramon_copilot('summary', evento: 'summarize')
  end

  def reply_suggestion
    render_ramon_copilot('draft', evento: 'reply_suggestion')
  end

  # "Perguntar ao AdvBox": processos, andamentos e publicações do cliente vindos da API do AdvBox + modelo do copiloto.
  # O contexto volta no follow_up_context para as perguntas seguintes (follow_up abaixo).
  def advbox
    render_advbox(pergunta: params[:message])
  end

  def follow_up
    ctx = params[:follow_up_context]&.to_unsafe_h
    return super unless ctx.present? && ctx['advbox']

    render_advbox(pergunta: params[:message], contexto: ctx['contexto'], historico: ctx['historico'])
  end

  private

  # método (não constante congelada): em ambiente com reload as classes são
  # recriadas e um Array congelado no load guardaria as versões antigas —
  # o rescue nunca casaria (specs viravam 500)
  def erros_ramon
    [Ramon::ConversationCopilotService::EmptyConversationError,
     Ramon::AdvboxPerguntaService::SemClienteError,
     Ramon::AdvboxPerguntaService::SemProcessoError,
     Ramon::AdvboxClient::UnavailableError,
     Ramon::LlmClient::MissingApiKeyError,
     Ramon::LlmClient::TransientError]
  end

  def recusar_equipe
    head :forbidden if conversa&.inbox&.equipe?
  end

  def conversa
    Current.account.conversations.find_by(display_id: params[:conversation_display_id])
  end

  def render_ramon_copilot(mode, evento:)
    conversation = conversa
    return render json: { error: 'Conversa não encontrada' }, status: :unprocessable_content if conversation.nil?

    content = Ramon::ConversationCopilotService.new(conversation, mode).perform
    render json: { message: content, follow_up_context: contexto_de_refino(conversation, evento, content) }
  rescue *erros_ramon => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  # Sem isto o "refinar" da tela não faz nada depois do resumo e da sugestão.
  def contexto_de_refino(conversation, evento, resposta)
    transcricao = conversation.to_llm_text(include_contact_details: false)
    { event_name: evento, last_response: resposta, conversation_history: [], channel_type: conversation.inbox.channel_type,
      original_context: Ramon::Pseudonymizer.mask(transcricao, names: [conversation.contact&.name]) }
  end

  def render_advbox(pergunta:, contexto: nil, historico: [])
    conversation = conversa
    return render json: { error: 'Conversa não encontrada' }, status: :unprocessable_content if conversation.nil?

    resultado = Ramon::AdvboxPerguntaService.new(
      conversation, pergunta: pergunta, contexto: contexto, historico: historico
    ).perform
    render json: { message: resultado[:message], follow_up_context: resultado[:follow_up_context] }
  rescue *erros_ramon => e
    render json: { error: e.message }, status: :unprocessable_content
  end
end
