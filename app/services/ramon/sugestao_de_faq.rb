# Sugestões de FAQ das conversas resolvidas (Captain::Llm::ConversationFaqService), por prepend no fim do arquivo dele:
# texto pseudonimizado e prompt do escritório (Ramon::FaqDeConversa), parada no teto de gasto e, no modo de busca por
# texto (Ramon::FaqBusca), "mesma pergunta" no lugar do embedding. A equipe respondeu diferente do que está na base:
# sugestão de atualizar aquela resposta (Ramon::FaqNaBase), em vez de descartar.
module Ramon::SugestaoDeFaq
  # Fica no lugar do Captain::Llm::EmbeddingService no modo texto: aqui não há OpenAI para gerar embedding.
  module SemEmbedding
    def self.get_embedding(_texto) = nil
  end

  def initialize(assistant, conversation)
    super
    @content = Ramon::FaqDeConversa.texto(conversation)
    @model = Ramon::LlmEscolha.para(conversation.account, 'documentos')[:model]
  end

  def generate_suggestions
    return [] if content.blank? || Ramon::FaqDeConversa.pausada?(conversation.account)

    super
  end

  private

  def system_prompt = Ramon::FaqDeConversa::PROMPT

  def route_candidate(faq)
    base = Ramon::FaqNaBase.new(assistant)
    achado = base.buscar(faq) if Ramon::FaqBusca.textual?
    return super if achado.nil?

    troca = base.sugerir_troca(achado.resposta, faq, faq_language) if achado.mudou
    troca ? attach_observation(troca, faq, nil) : discard_observation(faq)
  end

  def embedding_service = Ramon::FaqBusca.textual? ? SemEmbedding : super

  def matching_record(relation, faq, embedding)
    return super unless Ramon::FaqBusca.textual?

    relation.find_by('LOWER(TRIM(question)) = ?', faq.fetch('question').strip.downcase)
  end
end
