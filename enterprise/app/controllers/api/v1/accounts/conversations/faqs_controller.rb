# "Virar FAQ" (Inteligência A4 — I-X1): uma resposta enviada ao lead vira SUGESTÃO de FAQ do assistente que
# atende leads, com a pergunta que o lead fez logo antes (Ramon::FaqDeConversa, dados mascarados). Se a base já responde a
# essa pergunta, a sugestão é de atualizar aquela resposta (Ramon::FaqNaBase).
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
    atual = resposta_na_base(assistente, faq)
    Captain::FaqSuggestion.transaction do
      sugestao = if atual
                   Ramon::FaqNaBase.new(assistente).sugerir_troca(atual, faq.stringify_keys, idioma)
                 else
                   assistente.faq_suggestions.create!(faq.merge(language: idioma))
                 end
      sugestao.observations.find_or_create_by!(conversation: @conversation) do |origem|
        origem.assign_attributes(generated_question: faq[:question], generated_answer: faq[:answer], language: idioma, status: :attached)
      end
      sugestao.update!(source_count: sugestao.observations.count)
      sugestao
    end
  end

  # IA fora do ar ou no teto: segue como resposta nova, quem aprova decide.
  def resposta_na_base(assistente, faq)
    return if Ramon::FaqDeConversa.pausada?(Current.account)

    Ramon::FaqNaBase.new(assistente).buscar(faq.stringify_keys)&.resposta
  rescue StandardError => e
    Rails.logger.warn("virar FAQ sem comparar com a base: #{e.message}")
    nil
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
