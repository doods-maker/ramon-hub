require 'rails_helper'

RSpec.describe 'Api::V1::Accounts::Captain::AssistantResponses', type: :request do
  let(:account) { create(:account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:document) { create(:captain_document, assistant: assistant, account: account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:another_assistant) { create(:captain_assistant, account: account) }
  let(:another_document) { create(:captain_document, account: account, assistant: assistant) }

  def json_response
    JSON.parse(response.body, symbolize_names: true)
  end

  describe 'GET /api/v1/accounts/:account_id/captain/assistant_responses' do
    context 'when no filters are applied' do
      before do
        create_list(:captain_assistant_response, 30,
                    account: account,
                    assistant: assistant,
                    documentable: document)
      end

      it 'returns first page of responses with default pagination' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(25)
      end

      it 'returns second page of responses' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { page: 2 },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(5)
        expect(json_response[:meta]).to eq({ page: 2, total_count: 30 })
      end
    end

    context 'when filtering by assistant_id' do
      before do
        create_list(:captain_assistant_response, 3,
                    account: account,
                    assistant: assistant,
                    documentable: document)
        create_list(:captain_assistant_response, 2,
                    account: account,
                    assistant: another_assistant,
                    documentable: document)
      end

      it 'returns only responses for the specified assistant' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { assistant_id: assistant.id },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(3)
        expect(json_response[:payload][0][:assistant][:id]).to eq(assistant.id)
      end
    end

    context 'when filtering by document_id' do
      before do
        create_list(:captain_assistant_response, 3,
                    account: account,
                    assistant: assistant,
                    documentable: document)
        create_list(:captain_assistant_response, 2,
                    account: account,
                    assistant: assistant,
                    documentable: another_document)
      end

      it 'returns only responses for the specified document' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { document_id: document.id },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(3)
        expect(json_response[:payload][0][:documentable][:id]).to eq(document.id)
      end
    end

    context 'when searching' do
      before do
        create(:captain_assistant_response,
               account: account,
               assistant: assistant,
               question: 'How to reset password?',
               answer: 'Click forgot password')
        create(:captain_assistant_response,
               account: account,
               assistant: assistant,
               question: 'How to change email?',
               answer: 'Go to settings')
      end

      it 'finds responses by question text' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { search: 'password' },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(1)
        expect(json_response[:payload][0][:question]).to include('password')
      end

      it 'finds responses by answer text' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { search: 'settings' },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(1)
        expect(json_response[:payload][0][:answer]).to include('settings')
      end

      it 'returns empty when no matches' do
        get "/api/v1/accounts/#{account.id}/captain/assistant_responses",
            params: { search: 'nonexistent' },
            headers: agent.create_new_auth_token,
            as: :json

        expect(response).to have_http_status(:ok)
        expect(json_response[:payload].length).to eq(0)
      end
    end
  end

  describe 'GET /api/v1/accounts/:account_id/captain/assistant_responses/:id' do
    let!(:response_record) { create(:captain_assistant_response, assistant: assistant, account: account) }

    it 'returns the requested response if the user is agent or admin' do
      get "/api/v1/accounts/#{account.id}/captain/assistant_responses/#{response_record.id}",
          headers: agent.create_new_auth_token,
          as: :json

      expect(response).to have_http_status(:ok)
      expect(json_response[:id]).to eq(response_record.id)
      expect(json_response[:question]).to eq(response_record.question)
      expect(json_response[:answer]).to eq(response_record.answer)
    end
  end

  describe 'POST /api/v1/accounts/:account_id/captain/assistant_responses' do
    let(:valid_params) do
      {
        assistant_response: {
          question: 'Test question?',
          answer: 'Test answer',
          assistant_id: assistant.id
        }
      }
    end

    it 'creates a new response if the user is an admin' do
      expect do
        post "/api/v1/accounts/#{account.id}/captain/assistant_responses",
             params: valid_params,
             headers: admin.create_new_auth_token,
             as: :json
      end.to change(Captain::AssistantResponse, :count).by(1)

      expect(response).to have_http_status(:success)

      expect(json_response[:question]).to eq('Test question?')
      expect(json_response[:answer]).to eq('Test answer')
    end

    context 'with invalid params' do
      let(:invalid_params) do
        {
          assistant_response: {
            question: 'Test',
            answer: 'Test'
          }
        }
      end

      it 'returns unprocessable entity status' do
        post "/api/v1/accounts/#{account.id}/captain/assistant_responses",
             params: invalid_params,
             headers: admin.create_new_auth_token,
             as: :json

        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe 'PATCH /api/v1/accounts/:account_id/captain/assistant_responses/:id' do
    let!(:response_record) { create(:captain_assistant_response, assistant: assistant) }
    let(:update_params) do
      {
        assistant_response: {
          question: 'Updated question?',
          answer: 'Updated answer'
        }
      }
    end

    it 'updates the response if the user is an admin' do
      patch "/api/v1/accounts/#{account.id}/captain/assistant_responses/#{response_record.id}",
            params: update_params,
            headers: admin.create_new_auth_token,
            as: :json

      expect(response).to have_http_status(:ok)

      expect(json_response[:question]).to eq('Updated question?')
      expect(json_response[:answer]).to eq('Updated answer')
    end

    context 'with invalid params' do
      let(:invalid_params) do
        {
          assistant_response: {
            question: '',
            answer: ''
          }
        }
      end

      it 'returns unprocessable entity status' do
        patch "/api/v1/accounts/#{account.id}/captain/assistant_responses/#{response_record.id}",
              params: invalid_params,
              headers: admin.create_new_auth_token,
              as: :json

        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe 'DELETE /api/v1/accounts/:account_id/captain/assistant_responses/:id' do
    let!(:response_record) { create(:captain_assistant_response, assistant: assistant) }

    it 'deletes the response' do
      expect do
        delete "/api/v1/accounts/#{account.id}/captain/assistant_responses/#{response_record.id}",
               headers: admin.create_new_auth_token,
               as: :json
      end.to change(Captain::AssistantResponse, :count).by(-1)

      expect(response).to have_http_status(:no_content)
    end

    context 'with invalid id' do
      it 'returns not found' do
        delete "/api/v1/accounts/#{account.id}/captain/assistant_responses/0",
               headers: admin.create_new_auth_token,
               as: :json

        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'teses da FAQ (ramon, I-FQ1: teses reais da conta ou Geral)' do
    let(:url) { "/api/v1/accounts/#{account.id}/captain/assistant_responses" }
    let(:bpc) { create(:thesis, account: account, name: 'BPC/LOAS') }
    let(:trab) { create(:thesis, account: account, name: 'Trabalhista — vínculo') }

    before do
      create(:captain_assistant_response, assistant: assistant, account: account, question: 'BPC?', thesis_ids: [bpc.id, trab.id])
      create(:captain_assistant_response, assistant: assistant, account: account, question: 'Geral?', geral: true)
      create(:captain_assistant_response, assistant: assistant, account: account, question: 'Sem?')
    end

    it 'filtra por tese, Geral e sem tese' do
      get url, params: { tese: trab.id }, headers: agent.create_new_auth_token, as: :json
      expect(json_response[:payload].pluck(:question)).to eq(['BPC?'])
      expect(json_response[:payload].first).to include(thesis_ids: [bpc.id, trab.id], geral: false)

      get url, params: { tese: 'geral' }, headers: agent.create_new_auth_token, as: :json
      expect(json_response[:payload].pluck(:question)).to eq(['Geral?'])

      get url, params: { tese: 'sem' }, headers: agent.create_new_auth_token, as: :json
      expect(json_response[:payload].pluck(:question)).to eq(['Sem?'])
    end

    # IA-23: mais usadas primeiro, ou só as que a IA nunca usou.
    it 'ordena pelas mais usadas e filtra as nunca usadas', :aggregate_failures do
      assistant.responses.find_by!(question: 'Geral?').update!(usos: 9)
      assistant.responses.find_by!(question: 'Sem?').update!(usos: 2)

      get url, params: { ordem: 'usadas' }, headers: agent.create_new_auth_token, as: :json
      expect(json_response[:payload].pluck(:question)).to eq(['Geral?', 'Sem?', 'BPC?'])

      get url, params: { ordem: 'nunca' }, headers: agent.create_new_auth_token, as: :json
      expect(json_response[:payload].pluck(:question)).to eq(['BPC?'])
    end

    it 'grava as teses escolhidas na tela; Geral solta as teses; nenhuma = sem tese' do
      faq = assistant.responses.find_by!(question: 'Sem?')
      patch "#{url}/#{faq.id}", params: { assistant_response: { thesis_ids: [bpc.id, trab.id] } },
                                headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(faq.reload.thesis_ids).to eq([bpc.id, trab.id])

      patch "#{url}/#{faq.id}", params: { assistant_response: { geral: true, thesis_ids: [bpc.id] } },
                                headers: admin.create_new_auth_token, as: :json
      expect(faq.reload).to have_attributes(geral: true, thesis_ids: [])

      patch "#{url}/#{faq.id}", params: { assistant_response: { geral: false, thesis_ids: [] } },
                                headers: admin.create_new_auth_token, as: :json
      expect(faq.reload).to have_attributes(geral: false, thesis_ids: [])
    end
  end
end
