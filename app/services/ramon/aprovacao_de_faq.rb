# Aprovar uma sugestão que atualiza uma resposta (Captain::FaqSuggestionApprovalService): troca o texto da que já existe,
# em vez de criar outra com a mesma pergunta. Resposta apagada no meio do caminho: vira resposta nova.
module Ramon::AprovacaoDeFaq
  def perform
    suggestion.with_lock do
      resposta = suggestion.response
      next super() if resposta.nil?
      raise ActiveRecord::RecordNotFound unless suggestion.open?

      suggestion.update!(attributes) if attributes.present?
      resposta.update!(question: suggestion.question, answer: suggestion.answer)
      suggestion.approved!
      resposta
    end
  end
end
