require 'rails_helper'

# RS-22 (decisão 2b): a TV abre o placar por um link só de leitura. O token só abre os dados da TV, e o payload
# não leva nome completo, telefone nem CPF de cliente.
RSpec.describe 'Placar de TV pelo link só de leitura', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:aberta) { account.lead_stages.find_by(is_won: false, is_lost: false) }
  let(:ganha) { account.lead_stages.find_by(is_won: true) }
  let(:closer) { create(:user, account: account, role: :agent, name: 'Closer Teste') }
  let(:token) { Ramon::TvLink.gerar(account).split('/').last }

  around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

  before do
    contato = create(:contact, account: account, name: 'Fulano Ficticio', phone_number: '+5548999990001', cpf: '12345678909')
    lead = create(:lead, account: account, lead_stage: ganha, contact: contato, name: 'Fulano Ficticio Teste',
                         closer: closer, value: 5000)
    create(:lead_task, account: account, lead: lead, kind: 'meeting', title: 'Reunião', due_at: 2.hours.from_now, user: closer)
  end

  it 'abre os dados da TV sem login, com iniciais e sem nome, telefone ou CPF', :aggregate_failures do
    get "/ramon_tv/#{token}"

    expect(response).to have_http_status(:ok)
    tv = response.parsed_body['tv']
    expect(tv['last_won']['lead_iniciais']).to eq('F. T.')
    expect(tv['next_meeting']['lead_iniciais']).to eq('F. T.')
    expect(response.body).not_to include('Fulano', 'Ficticio', '5548999990001', '99990001', '12345678909', '123.456.789-09')
    expect(response.headers['Cache-Control']).to include('no-store')
  end

  it 'token errado, vazio de conta ou revogado dá 404', :aggregate_failures do
    get '/ramon_tv/nao-existe'
    expect(response).to have_http_status(:not_found)

    antigo = token
    Ramon::TvLink.gerar(account) # gerar de novo mata o anterior
    get "/ramon_tv/#{antigo}"
    expect(response).to have_http_status(:not_found)

    Ramon::TvLink.revogar(account)
    expect(Ramon::TvLink.desde(account.reload)).to be_nil
    expect(account.custom_attributes).not_to have_key(Ramon::TvLink::DIGEST)
  end

  it 'a conta guarda só o digest, nunca o token' do
    expect(account.reload.custom_attributes.to_json).not_to include(token)
  end

  it 'o token não abre nenhum outro endpoint (nem como cabeçalho, nem como parâmetro)', :aggregate_failures do
    tentativas = [
      "/api/v1/accounts/#{account.id}/ramon_dashboard",
      "/api/v1/accounts/#{account.id}/leads",
      "/api/v1/accounts/#{account.id}/ramon_tv_link",
      "/api/v1/accounts/#{account.id}/ramon_extrato",
      '/api/v1/profile'
    ]
    tentativas.each do |caminho|
      get caminho, params: { token: token, api_access_token: token }, headers: { 'api_access_token' => token, 'api-access-token' => token }
      expect(response).to have_http_status(:unauthorized), caminho
    end
  end

  describe 'tela de configuração (admin gera e revoga)' do
    let(:url) { "/api/v1/accounts/#{account.id}/ramon_tv_link" }

    it 'admin gera (o link aparece uma vez), vê desde quando e revoga', :aggregate_failures do
      post url, headers: admin.create_new_auth_token, as: :json
      link = response.parsed_body['url']
      expect(link).to start_with('https://hub.test/app/tv/')
      expect(link.split('/').last.length).to be >= 43

      get url, headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['desde']).to be_present
      expect(response.body).not_to include(link.split('/').last)

      delete url, headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:no_content)
      get "/ramon_tv/#{link.split('/').last}"
      expect(response).to have_http_status(:not_found)
    end

    it 'agente não gera, não vê e não revoga', :aggregate_failures do
      post url, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      get url, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      delete url, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
