class Captain::Tools::FaqLookupTool < Captain::Tools::BasePublicTool
  description 'Search FAQ responses using semantic similarity to find relevant answers'
  parameter :query, type: 'string', description: 'The question or topic to search for in the FAQ database'

  def perform(tool_context, query:)
    log_tool_usage('searching', { query: query })

    # ramon: só as FAQs da tese do lead do turno + Gerais + sem tese (lead sem tese = todas) — Ramon::FaqTeses.
    tese = ::Ramon::FaqTeses.tese_do_turno(@assistant.account_id, tool_context&.state)
    responses = ::Ramon::FaqTeses.para_tese(@assistant.responses.approved, tese).search(query).includes(:documentable).to_a
    record_retrieved_sources(tool_context, responses)

    if responses.empty?
      log_tool_usage('no_results', { query: query })
      "No relevant FAQs found for: #{query}"
    else
      contar_uso(tool_context, responses)
      log_tool_usage('found_results', { query: query, count: responses.size })
      format_responses(tool_context, responses)
    end
  end

  def read_only?
    true
  end

  private

  # ramon (I-FQ6): "usada X vezes" — conta só o atendimento de verdade (Testar e Casos de teste ficam de fora).
  # update_all: não mexe em updated_at nem marca a FAQ como editada.
  # ponytail: a regra "uso real = não Testar/caso de teste" também vive em SQL na consulta de uso de skills
  # (Task 4); duplicada de propósito para não tocar BasePublicTool — se mudar aqui, mude lá.
  def contar_uso(tool_context, responses)
    return if %w[playground teste].include?(tool_context&.state&.dig(:source).to_s)

    ::Captain::AssistantResponse.where(id: responses.map(&:id))
                                .update_all(['usos = usos + 1, usada_em = ?', Time.current]) # rubocop:disable Rails/SkipsModelValidations
  rescue StandardError => e
    # contador é estatística: nunca derruba a resposta da FAQ ao cliente
    Rails.logger.warn("faq_lookup contar_uso falhou: #{e.message}")
  end

  def record_retrieved_sources(tool_context, responses)
    return if responses.empty?

    metadata = tool_context.state[:cw_metadata] ||= {}
    metadata[:faq_ids] = Array(metadata[:faq_ids]) | responses.map(&:id)

    responses_by_type = responses.group_by(&:documentable_type)
    document_ids = Array(responses_by_type['Captain::Document']).map(&:documentable_id)
    metadata[:document_ids] = Array(metadata[:document_ids]) | document_ids

    used_faq_ids = Array(responses_by_type['User']).map(&:id)
    metadata[:used_faq_ids] = Array(metadata[:used_faq_ids]) | used_faq_ids
  end

  def format_responses(tool_context, responses)
    responses.map { |response| format_response(tool_context, response) }.join
  end

  def format_response(tool_context, response)
    formatted_response = "
        FAQ result:
        "
    if @assistant.citations_enabled? && response.customer_visible_source_url.present?
      formatted_response += "
          Citation index: #{citation_index(tool_context, response)}
          "
    end
    formatted_response += "
        Question: #{response.question}
        Answer: #{response.answer}
        "

    formatted_response
  end

  def citation_index(tool_context, response)
    citation_document_ids = tool_context.state[Captain::Assistant::CITATION_SOURCES_STATE_KEY] ||= {}
    existing_index = citation_document_ids.find { |_index, document_id| document_id == response.documentable_id }&.first
    return existing_index if existing_index.present?

    next_citation_index = citation_document_ids.size + 1
    citation_document_ids[next_citation_index] = response.documentable_id
    next_citation_index
  end
end
