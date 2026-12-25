# Documento que mudou (Captain::Documents::ResponseBuilderJob, por prepend no fim do arquivo dele): as respostas que ele já
# tinha ficam; o que mudou vira sugestão com antes e depois e o que é novo vira sugestão de resposta nova.
# Documento novo segue o caminho de sempre.
module Ramon::FaqDeDocumento
  private

  def reset_previous_responses(_document) = nil

  def create_responses_from_faqs(faqs, document)
    return super unless document.responses.exists?

    base = Ramon::FaqNaBase.new(document.assistant)
    faqs.each { |faq| revisar(faq, document, base) }
  end

  def revisar(faq, document, base)
    achado = base.buscar(faq)
    return base.sugerir_troca(achado.resposta, faq, idioma(document)) if achado&.mudou
    return if achado || document.assistant.faq_suggestions.dismissed.exists?(question: faq['question'])

    sugerir(faq, document)
  end
end
