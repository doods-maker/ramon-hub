class Captain::Documents::ResponseBuilderJob < ApplicationJob
  queue_as :low

  def perform(document, options = {})
    # ramon: gera antes de apagar; geração vazia (IA fora do ar) não deixa o documento sem FAQ
    faqs = generate_faqs(document, options)
    return if faqs.blank?

    reset_previous_responses(document)
    create_responses_from_faqs(faqs, document)
  end

  private

  def generate_faqs(document, options)
    if should_use_pagination?(document)
      generate_paginated_faqs(document, options)
    else
      generate_standard_faqs(document)
    end
  end

  def generate_paginated_faqs(document, options)
    service = build_paginated_service(document, options)
    faqs = service.generate
    store_paginated_metadata(document, service)
    faqs
  end

  def generate_standard_faqs(document)
    Captain::Llm::FaqGeneratorService.new(document: document).generate
  end

  def build_paginated_service(document, options)
    Captain::Llm::PaginatedFaqGeneratorService.new(
      document,
      pages_per_chunk: options[:pages_per_chunk],
      max_pages: options[:max_pages],
      language: document.account.locale_english_name
    )
  end

  def store_paginated_metadata(document, service)
    document.update!(
      metadata: (document.metadata || {}).merge(
        'faq_generation' => {
          'method' => 'paginated',
          'pages_processed' => service.total_pages_processed,
          'iterations' => service.iterations_completed,
          'timestamp' => Time.current.iso8601
        }
      )
    )
  end

  def create_responses_from_faqs(faqs, document)
    faqs.each { |faq| create_response(faq, document) }
  end

  def should_use_pagination?(document)
    # Auto-detect when to use pagination
    # For now, use pagination for PDFs with OpenAI file ID
    document.pdf_document? && document.openai_file_id.present?
  end

  def reset_previous_responses(response_document)
    response_document.responses.where(edited: false).destroy_all
  end

  # ramon: valor, prazo, promessa ou dado pessoal passa pela aprovação (Ramon::FaqParaRevisar); o resto entra direto
  def sugerir(faq, document)
    document.assistant.faq_suggestions.find_or_create_by!(question: faq['question'], status: :open) do |sugestao|
      sugestao.answer = faq['answer']
      sugestao.language = idioma(document)
    end
  end

  def idioma(document) = document.account.locale.to_s.tr('-', '_').split('_').first.presence || 'pt'

  def create_response(faq, document)
    return sugerir(faq, document) if Ramon::FaqParaRevisar.motivo(faq['question'], faq['answer'])

    document.responses.create!(
      question: faq['question'],
      answer: faq['answer'],
      assistant: document.assistant,
      documentable: document
    )
  rescue ActiveRecord::RecordInvalid => e
    Rails.logger.error I18n.t('captain.documents.response_creation_error', error: e.message)
  end
end
Captain::Documents::ResponseBuilderJob.prepend(Ramon::FaqDeDocumento) # FORK(ramon): documento que mudou passa pela revisão
