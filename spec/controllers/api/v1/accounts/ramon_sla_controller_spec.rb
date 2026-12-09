require 'rails_helper'

RSpec.describe 'Ramon SLA API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_sla" }

  it 'gestor recebe o relatório do período pedido', :aggregate_failures do
    get url, params: { periodo: 'semana' }, headers: admin.create_new_auth_token, as: :json

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to include('periodo' => 'semana', 'primeiro' => hash_including('total' => 0), 'estourados' => [])
  end

  it 'período desconhecido cai no mês' do
    get url, params: { periodo: 'ano' }, headers: admin.create_new_auth_token, as: :json

    expect(response.parsed_body['periodo']).to eq('mes')
  end

  it 'agente não vê o relatório' do
    get url, headers: agente.create_new_auth_token, as: :json

    expect(response).to have_http_status(:unauthorized)
  end
end
