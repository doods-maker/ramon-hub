require 'rails_helper'

# As regras do escritório para a FAQ gerada de documento; o resto é do spec do Chatwoot (response_builder_job_spec.rb).
RSpec.describe Captain::Documents::ResponseBuilderJob, type: :job do
  let(:document) { create(:captain_document, assistant: create(:captain_assistant)) }

  def comparacao(json)
    allow(Ramon::LlmClient).to receive(:complete).and_return(Ramon::LlmClient::Result.new(content: json, input_tokens: 1, output_tokens: 1))
  end

  def gerar(faqs)
    allow(Captain::Llm::FaqGeneratorService).to receive(:new)
      .and_return(instance_double(Captain::Llm::FaqGeneratorService, generate: faqs))
    described_class.new.perform(document)
  end

  it 'IA fora do ar: não apaga as FAQs que já existiam' do
    antiga = create(:captain_assistant_response, documentable: document)

    gerar([])

    expect(antiga.reload).to be_present
  end

  it 'documento que mudou: a resposta fica como está e a mudança vira sugestão com o texto novo', :aggregate_failures do
    antiga = create(:captain_assistant_response, documentable: document, assistant: document.assistant, account: document.account,
                                                 question: 'Atendem Joinville?', answer: 'Não.')
    comparacao({ id: antiga.id, mudou: true }.to_json)

    gerar([{ 'question' => 'Atendem em Joinville?', 'answer' => 'Sim, online.' }, { 'question' => 'Abrem sábado?', 'answer' => 'Não abrimos.' }])

    expect(document.responses.reload.pluck(:answer)).to eq(['Não.'])
    expect(document.assistant.faq_suggestions.open.pluck(:question, :answer, :response_id))
      .to contain_exactly(['Atendem Joinville?', 'Sim, online.', antiga.id], ['Abrem sábado?', 'Não abrimos.', nil])
  end

  it 'documento que mudou: sugestão nova já recusada não volta' do
    create(:captain_assistant_response, documentable: document, assistant: document.assistant, account: document.account)
    document.assistant.faq_suggestions.create!(question: 'Atendem aos sábados?', answer: 'Não.', status: :dismissed)
    comparacao('{"id": null, "mudou": false, "antiga": "a1", "antiga_diz": "igual"}')

    gerar([{ 'question' => 'Abrem sábado?', 'answer' => 'Não abrimos.' }])

    expect(document.assistant.faq_suggestions.open).to be_empty
  end

  it 'primeira geração só com sugestões: a mudança seguinte também passa pela revisão', :aggregate_failures do
    gerar([{ 'question' => 'Quanto custa?', 'answer' => 'São 30% de honorários.' }])
    gerar([{ 'question' => 'Quanto custa?', 'answer' => 'São 25% de honorários.' }, { 'question' => 'Abrem sábado?', 'answer' => 'Não abrimos.' }])

    expect(document.assistant.responses.count).to eq(0)
    expect(document.assistant.faq_suggestions.open.pluck(:answer)).to contain_exactly('São 25% de honorários.', 'Não abrimos.')
  end

  it 'FAQ de valor vira sugestão, a comum entra direto, e repetir não duplica a sugestão' do
    faqs = [{ 'question' => 'Quanto custa?', 'answer' => 'São 30% de honorários.' },
            { 'question' => 'Atendem Joinville?', 'answer' => 'Sim, online.' }]

    gerar(faqs)
    comparacao({ id: document.responses.sole.id, mudou: false }.to_json)
    gerar(faqs)

    expect(document.responses.reload.pluck(:question)).to eq(['Atendem Joinville?'])
    expect(document.assistant.faq_suggestions.open.pluck(:question)).to eq(['Quanto custa?'])
  end
end
