require 'rails_helper'

RSpec.describe 'Lead Notes API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:lead) { create(:lead, account: account) }

  it 'lists notes chronologically' do
    lead.lead_notes.create!(account: account, body: 'primeira', created_at: 2.days.ago)
    lead.lead_notes.create!(account: account, body: 'segunda', user: admin, created_at: 1.hour.ago)
    get "/api/v1/accounts/#{account.id}/leads/#{lead.id}/notes",
        headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:success)
    payload = response.parsed_body['payload']
    expect(payload.map { |n| n['body'] }).to eq(%w[primeira segunda])
    expect(payload.last['author_name']).to eq(admin.name)
  end

  context 'when the lead has a conversation (CV-10)' do
    let(:conversation) { create(:conversation, account: account) }
    let(:lead) { create(:lead, account: account, conversation: conversation) }

    it 'lists lead notes and the conversation private notes in one timeline, each with its origin', :aggregate_failures do
      lead.lead_notes.create!(account: account, body: 'nota do lead', created_at: 3.hours.ago)
      create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: :outgoing,
                       private: true, sender: admin, content: 'nota da conversa', created_at: 2.hours.ago)
      create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: :outgoing,
                       content: 'mensagem ao cliente', created_at: 1.hour.ago)
      lead.lead_notes.create!(account: account, body: 'outra do lead', created_at: 30.minutes.ago)

      get "/api/v1/accounts/#{account.id}/leads/#{lead.id}/notes", headers: admin.create_new_auth_token, as: :json

      payload = response.parsed_body['payload']
      expect(payload.map { |n| [n['body'], n['origem']] })
        .to eq([['nota do lead', 'lead'], ['nota da conversa', 'conversa'], ['outra do lead', 'lead']])
      expect(payload.second['author_name']).to eq(admin.name)
    end

    it 'deixa de fora as notas-rascunho da IA na conversa' do
      create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: :outgoing,
                       private: true, sender: admin, content: "RASCUNHO (revisar antes de enviar):
Oi!")
      create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: :outgoing,
                       private: true, sender: admin, content: 'nota humana')

      get "/api/v1/accounts/#{account.id}/leads/#{lead.id}/notes", headers: admin.create_new_auth_token, as: :json

      expect(response.parsed_body['payload'].pluck('body')).to eq(['nota humana'])
    end

    it 'quem vê o lead (ganho) mas não vê a conversa não lê as notas privadas dela', :aggregate_failures do
      agent = create(:user, account: account, role: :agent)
      lead.update_column(:won_at, Time.current) # rubocop:disable Rails/SkipsModelValidations -- sem os efeitos do ganho
      lead.lead_notes.create!(account: account, body: 'nota do lead')
      create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: :outgoing,
                       private: true, sender: admin, content: 'senha do gov.br do cliente')

      get "/api/v1/accounts/#{account.id}/leads/#{lead.id}/notes", headers: agent.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      expect(response.parsed_body['payload'].pluck('body')).to eq(['nota do lead'])
    end
  end

  it 'creates a note authored by the current user' do
    expect do
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/notes",
           params: { body: 'nova nota' }, headers: admin.create_new_auth_token, as: :json
    end.to change(lead.lead_notes, :count).by(1)
    expect(response).to have_http_status(:success)
    expect(response.parsed_body['author_name']).to eq(admin.name)
    expect(response.parsed_body['origem']).to eq('lead')
  end
end
