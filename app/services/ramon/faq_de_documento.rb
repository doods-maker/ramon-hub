# Documento que mudou (Captain::Documents::ResponseBuilderJob, por prepend no fim do arquivo dele): as respostas que ele já
# tinha ficam; o que mudou vira sugestão com antes e depois e o que é novo vira sugestão de resposta nova.
# A primeira geração segue o caminho de sempre.
module Ramon::FaqDeDocumento
  GERADAS = 'faqs_geradas'.freeze # em metadata: a primeira geração pode ter virado só sugestões, sem resposta ligada

  private

  def reset_previous_responses(_document) = nil

  def create_responses_from_faqs(faqs, document)
    if document.responses.exists? || document.metadata&.key?(GERADAS)
      base = Ramon::FaqNaBase.new(document.assistant)
      return faqs.each { |faq| revisar(faq, document, base) }
    end

    super
    document.update_columns(metadata: (document.metadata || {}).merge(GERADAS => true)) # rubocop:disable Rails/SkipsModelValidations
  end

  def revisar(faq, document, base)
    achado = base.buscar(faq)
    return sugerir(faq, document) if achado.nil?

    base.sugerir_troca(achado.resposta, faq, idioma(document)) if achado.mudou && !achado.recusada
  end
end
