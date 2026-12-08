require 'rails_helper'

RSpec.describe 'Ramon Conteudo Teses API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_conteudo_teses" }
  let!(:item) { create(:conteudo_tese, account: account, nome: 'IR', peso: 20, position: 1) }

  it 'agente fora do time não acessa' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  it 'admin lista (inclusive desligadas, em ordem) com pode_editar true', :aggregate_failures do
    antes = create(:conteudo_tese, account: account, ativa: false, position: 0)
    get base, headers: admin.create_new_auth_token
    body = response.parsed_body
    expect(body['pode_editar']).to be(true)
    expect(body['payload'].pluck('id')).to eq [antes.id, item.id]
    expect(body['payload'].last).to include('nome' => 'IR', 'peso' => 20, 'ativa' => true, 'position' => 1)
  end

  describe 'advogada (time advogados)' do
    before { create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada) }

    it 'lê com pode_editar false' do
      get base, headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include('pode_editar' => false)
    end

    it 'não cria, não edita, não apaga', :aggregate_failures do
      headers = advogada.create_new_auth_token
      post base, params: { nome: 'x' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      patch "#{base}/#{item.id}", params: { nome: 'x' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      delete "#{base}/#{item.id}", headers: headers
      expect(response).to have_http_status(:unauthorized)
      expect(item.reload.nome).to eq 'IR'
    end
  end

  it 'admin cria tese', :aggregate_failures do
    post base, params: { nome: 'Novo', foco: 'Foco', peso: 30, ativa: false, position: 5 }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:created)
    expect(response.parsed_body).to include('nome' => 'Novo', 'foco' => 'Foco', 'peso' => 30, 'ativa' => false, 'position' => 5)
    expect(account.conteudo_teses.find_by(nome: 'Novo')).to be_present
  end

  it 'tese criada sem position vai para o fim', :aggregate_failures do
    headers = admin.create_new_auth_token
    post base, params: { nome: 'A' }, headers: headers
    post base, params: { nome: 'B' }, headers: headers
    get base, headers: headers
    expect(response.parsed_body['payload'].pluck('nome')).to eq %w[IR A B]
    expect(response.parsed_body['payload'].pluck('position')).to eq [1, 2, 3]
  end

  it 'admin edita tese' do
    patch "#{base}/#{item.id}", params: { peso: 40, ativa: false }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:ok)
    expect(item.reload).to have_attributes(peso: 40, ativa: false)
  end

  it 'admin remove tese' do
    delete "#{base}/#{item.id}", headers: admin.create_new_auth_token
    expect(response).to have_http_status(:no_content)
    expect(account.conteudo_teses.count).to eq 0
  end

  it 'peso 150 devolve 422 com mensagem', :aggregate_failures do
    post base, params: { nome: 'Alto', peso: 150 }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to be_present
  end

  it 'nome repetido devolve 422 com a mensagem', :aggregate_failures do
    post base, params: { nome: ' IR ' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to include('já existe uma tese com esse nome')
  end

  it 'não mexe em tese de outra conta' do
    outra = create(:conteudo_tese)
    patch "#{base}/#{outra.id}", params: { peso: 1 }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:not_found)
  end
end
