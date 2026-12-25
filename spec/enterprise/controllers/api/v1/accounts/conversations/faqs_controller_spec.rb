require 'rails_helper'

RSpec.describe 'Api::V1::Accounts::Conversations::Faqs', if: ChatwootApp.enterprise?, type: :request do
  let(:account) { create(:account) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:inbox) { create(:inbox, account: account) }
  let(:assistente) { create(:captain_assistant, account: account) }
  let(:conversa) { create(:conversation, account: account, inbox: inbox) }
  let(:url) { "/api/v1/accounts/#{account.id}/conversations/#{conversa.display_id}/faqs" }

  before do
    create(:inbox_member, user: agente, inbox: inbox)
    create(:captain_inbox, captain_assistant: assistente, inbox: inbox)
    create(:message, account: account, conversation: conversa, inbox: inbox, message_type: :incoming, content: 'A perícia é paga?')
  end

  def resposta(texto = 'Não, é gratuita.', privada: false)
    create(:message, account: account, conversation: conversa, inbox: inbox, message_type: :outgoing, content: texto, private: privada)
  end

  def virar(mensagem, usuario = agente)
    post url, params: { message_id: mensagem.id }, headers: usuario.create_new_auth_token, as: :json
  end

  it 'cria a SUGESTÃO ligada à conversa e o 2º clique devolve a mesma', :aggregate_failures do
    mensagem = resposta
    virar(mensagem)

    expect(response).to have_http_status(:created)
    faq = assistente.faq_suggestions.last
    expect(faq).to have_attributes(question: 'A perícia é paga?', answer: 'Não, é gratuita.', status: 'open', source_count: 1)
    expect(faq.observations.pluck(:conversation_id)).to eq([conversa.id])
    expect(assistente.responses.count).to eq(0)

    virar(mensagem)
    expect(response.parsed_body).to include('id' => faq.id, 'assistant_id' => assistente.id, 'ja_existia' => true)
    expect(assistente.faq_suggestions.count).to eq(1)
  end

  it 'a base já responde: a sugestão atualiza aquela resposta, sem duplicar', :aggregate_failures do
    atual = create(:captain_assistant_response, assistant: assistente, account: account, question: 'A perícia é paga?', answer: 'Sim.')
    resultado = Ramon::LlmClient::Result.new(content: { id: atual.id, mudou: true }.to_json, input_tokens: 1, output_tokens: 1)
    allow(Ramon::LlmClient).to receive(:complete).and_return(resultado)
    virar(resposta)

    expect(response).to have_http_status(:created)
    expect(assistente.faq_suggestions.sole).to have_attributes(response_id: atual.id, answer: 'Não, é gratuita.', source_count: 1)
  end

  it 'IA fora do ar: cria a sugestão mesmo assim' do
    create(:captain_assistant_response, assistant: assistente, account: account, question: 'A perícia é paga?', answer: 'Sim.')
    allow(Ramon::LlmClient).to receive(:complete).and_raise(StandardError, 'fora do ar')
    virar(resposta)

    expect(assistente.faq_suggestions.sole).to have_attributes(response_id: nil, source_count: 1)
  end

  it 'nota privada não vira FAQ (422 SEM_RESPOSTA)', :aggregate_failures do
    virar(resposta('nota', privada: true))

    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body).to eq('erro' => 'SEM_RESPOSTA')
  end

  it 'caixa sem assistente usa o assistente que atende alguma caixa; sem nenhum, 422 SEM_ASSISTENTE', :aggregate_failures do
    outra = create(:inbox, account: account)
    create(:inbox_member, user: agente, inbox: outra)
    conversa_outra = create(:conversation, account: account, inbox: outra)
    create(:message, account: account, conversation: conversa_outra, inbox: outra, message_type: :incoming, content: 'Oi?')
    mensagem = create(:message, account: account, conversation: conversa_outra, inbox: outra, message_type: :outgoing, content: 'Olá!')
    post "/api/v1/accounts/#{account.id}/conversations/#{conversa_outra.display_id}/faqs",
         params: { message_id: mensagem.id }, headers: agente.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('assistant_id' => assistente.id)

    CaptainInbox.delete_all
    virar(resposta('Outra resposta.'))
    expect(response.parsed_body).to eq('erro' => 'SEM_ASSISTENTE')
  end

  it 'quem não vê a conversa não cria' do
    de_fora = create(:user, account: account, role: :agent)
    virar(resposta, de_fora)

    expect(response).to have_http_status(:unauthorized)
  end
end
