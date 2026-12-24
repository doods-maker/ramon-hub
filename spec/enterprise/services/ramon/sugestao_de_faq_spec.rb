require 'rails_helper'

# Sugestões de FAQ das conversas (Captain::Llm::ConversationFaqService) com as regras do escritório. O spec do Chatwoot
# para esse serviço testa o prompt, o modelo e a comparação por embedding que o Ramon::SugestaoDeFaq troca, por isso saiu.
RSpec.describe Ramon::SugestaoDeFaq do
  let(:assistente) { create(:captain_assistant) }
  let(:conversa) { create(:conversation, account: assistente.account, first_reply_created_at: Time.zone.now) }
  let(:chat) { instance_double(RubyLLM::Chat) }
  let(:resposta) do
    faqs = [{ question: 'Atendem Joinville?', answer: 'Sim, online.' }, { question: 'Precisa ir aí?', answer: 'Não precisa.' }]
    instance_double(RubyLLM::Message, content: { faqs: faqs }.to_json)
  end

  def gerar = Captain::Llm::ConversationFaqService.new(assistente, conversa).generate_suggestions

  before do
    InstallationConfig.find_or_initialize_by(name: 'CAPTAIN_OPEN_AI_API_KEY').update!(value: 'test-key')
    create(:message, conversation: conversa, account: conversa.account, inbox: conversa.inbox, message_type: :incoming, content: 'Atendem Joinville?')
    allow(Captain::Llm::EmbeddingService).to receive(:new).and_return(instance_double(Captain::Llm::EmbeddingService))
    allow(Ramon::FaqBusca).to receive(:textual?).and_return(true)
    allow(RubyLLM).to receive(:chat).and_return(chat)
    allow(chat).to receive_messages(with_temperature: chat, with_thinking: chat, with_provider_options: chat, with_instructions: chat,
                                    add_message: chat, ask: resposta)
  end

  it 'cria sugestões para aprovar, sem embedding e sem mexer na base', :aggregate_failures do
    gerar

    expect(assistente.faq_suggestions.open.pluck(:question)).to contain_exactly('Atendem Joinville?', 'Precisa ir aí?')
    expect(assistente.responses.count).to eq(0)
  end

  it 'pergunta que já está na base não vira sugestão, sem diferenciar maiúscula', :aggregate_failures do
    create(:captain_assistant_response, assistant: assistente, account: assistente.account, question: 'ATENDEM JOINVILLE?', answer: 'x')

    gerar

    expect(assistente.faq_suggestions.pluck(:question)).to eq(['Precisa ir aí?'])
  end

  it 'a mesma pergunta em outra conversa soma na sugestão que já existe' do
    gerar
    outra = create(:conversation, account: assistente.account, first_reply_created_at: Time.zone.now)
    create(:message, conversation: outra, account: outra.account, inbox: outra.inbox, message_type: :incoming, content: 'Oi')

    Captain::Llm::ConversationFaqService.new(assistente, outra).generate_suggestions

    expect(assistente.faq_suggestions.pluck(:source_count)).to eq([2, 2])
  end

  it 'manda a conversa pseudonimizada com o prompt do escritório', :aggregate_failures do
    allow(Ramon::FaqDeConversa).to receive(:texto).and_return('conversa mascarada')

    gerar

    expect(chat).to have_received(:with_instructions).with(Ramon::FaqDeConversa::PROMPT)
    expect(chat).to have_received(:ask).with('conversa mascarada')
  end

  it 'não chama a IA sem mensagem pública nem no dia em que o gasto chegou ao teto', :aggregate_failures do
    allow(Ramon::FaqDeConversa).to receive(:pausada?).and_return(true)
    expect(gerar).to eq([])

    allow(Ramon::FaqDeConversa).to receive(:pausada?).and_return(false)
    conversa.messages.destroy_all
    expect(gerar).to eq([])
    expect(RubyLLM).not_to have_received(:chat)
  end
end
