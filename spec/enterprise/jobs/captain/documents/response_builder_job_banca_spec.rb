require 'rails_helper'

# As regras do escritório para a FAQ gerada de documento; o resto é do spec do Chatwoot (response_builder_job_spec.rb).
RSpec.describe Captain::Documents::ResponseBuilderJob, type: :job do
  let(:document) { create(:captain_document, assistant: create(:captain_assistant)) }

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

  it 'FAQ de valor vira sugestão, a comum entra direto, e repetir não duplica a sugestão' do
    faqs = [{ 'question' => 'Quanto custa?', 'answer' => 'São 30% de honorários.' },
            { 'question' => 'Atendem Joinville?', 'answer' => 'Sim, online.' }]

    2.times { gerar(faqs) }

    expect(document.responses.reload.pluck(:question)).to eq(['Atendem Joinville?'])
    expect(document.assistant.faq_suggestions.open.pluck(:question)).to eq(['Quanto custa?'])
  end
end
