# Aprovar uma sugestão que atualiza uma resposta (Captain::FaqSuggestionApprovalService): troca o texto da que já existe,
# em vez de criar outra com a mesma pergunta.
module Ramon::AprovacaoDeFaq
  def perform
    return super if suggestion.response.nil?

    suggestion.with_lock do
      raise ActiveRecord::RecordNotFound unless suggestion.open?

      suggestion.update!(attributes) if attributes.present?
      suggestion.response.update!(question: suggestion.question, answer: suggestion.answer)
      suggestion.approved!
      suggestion.response
    end
  end
end
