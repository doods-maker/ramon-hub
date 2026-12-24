# "Virar FAQ" (Inteligência A4 — I-X1): uma resposta enviada ao lead vira SUGESTÃO de FAQ do assistente que
# atende leads, com a pergunta que o lead fez logo antes (Ramon::FaqDeConversa — sem IA, dados mascarados).
# Quem vê a conversa pode criar; só administrador aprova (FaqSuggestionsController).
# Clicar de novo na mesma resposta devolve a mesma sugestão.
class Api::V1::Accounts::Conversations::FaqsController < Api::V1::Accounts::Conversations::BaseController
  def create
    mensagem = @conversation.messages.find(params[:message_id])
    assistente = assistente_de_leads
    return render(json: { erro: 'SEM_ASSISTENTE' }, status: :unprocessable_content) if assistente.nil?

    faq = Ramon::FaqDeConversa.de_mensagem(mensagem)
    existente = assistente.faq_suggestions.joins(:observations)
                          .find_by(answer: faq[:answer], captain_faq_observations: { conversation_id: @conversation.id })
    return render(json: corpo(existente, true)) if existente

    render json: corpo(sugerir(assistente, faq), false), status: :created
  rescue Ramon::FaqDeConversa::Recusa => e
    render json: { erro: e.message }, status: :unprocessable_content
  end

  private

  def sugerir(assistente, faq)
    idioma = Captain::Llm::ConversationFaqService.language_for(@conversation)
    Captain::FaqSuggestion.transaction do
      assistente.faq_suggestions.create!(faq.merge(language: idioma, source_count: 1)).tap do |sugestao|
        sugestao.observations.create!(conversation: @conversation, generated_question: faq[:question], generated_answer: faq[:answer],
                                      language: idioma, status: :attached)
      end
    end
  end

  # O assistente desta conversa (o da etapa do lead, senão o da caixa); se a caixa não tem, o primeiro que atende alguma
  # caixa (o Atendimento).
  def assistente_de_leads
    Captain::AssistenteDaConversa.para(@conversation) ||
      Current.account.captain_assistants.joins(:captain_inboxes).order(:id).first
  end

  def corpo(faq, ja_existia)
    { id: faq.id, assistant_id: faq.assistant_id, ja_existia: ja_existia }
  end
end
