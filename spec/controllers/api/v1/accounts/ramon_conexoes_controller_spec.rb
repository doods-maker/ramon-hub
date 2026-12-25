require 'rails_helper'

RSpec.describe 'Ramon Conexões API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_conexoes" }
  let(:envs) { { ADVBOX_API_TOKEN: 'token-secreto', ZAPSIGN_API_TOKEN: nil, ANTHROPIC_API_KEY: 'chave-secreta' } }

  around { |exemplo| with_modified_env(envs) { exemplo.run } }

  def testar(chave, usuario = admin)
    post "#{url}/testar", params: { chave: chave }, headers: usuario.create_new_auth_token, as: :json
    response.parsed_body
  end

  it 'lista o que está ligado e o que não está, sem mostrar chave nenhuma', :aggregate_failures do
    get url, headers: admin.create_new_auth_token, as: :json

    ligadas = response.parsed_body['conexoes'].to_h { |c| c.values_at('chave', 'ligada') }
    expect(ligadas).to include('advbox' => true, 'zapsign' => false, 'anthropic' => true)
    expect(response.body).not_to include('secret')
  end

  it 'teste que responde: ok; sem configurar: desligada; chave que não existe: 404', :aggregate_failures do
    stub_request(:get, %r{app.advbox.com.br/api/v1/customers}).to_return(status: 200, body: '{}', headers: { 'Content-Type' => 'application/json' })

    expect(testar('advbox')).to eq('estado' => 'ok')
    expect(testar('zapsign')).to eq('estado' => 'desligada')
    testar('outra')
    expect(response).to have_http_status(:not_found)
  end

  { 401 => 'autorizacao', 404 => 'recusou', 503 => 'fora_do_ar' }.each do |codigo, motivo|
    it "HTTP #{codigo}: #{motivo}, sem a mensagem do outro sistema", :aggregate_failures do
      stub_request(:get, 'https://api.anthropic.com/v1/models').to_return(status: codigo, body: 'detalhe interno')
      stub_request(:get, /app.advbox.com.br/).to_return(status: codigo, body: 'detalhe interno')

      expect(testar('anthropic')).to eq('estado' => 'falhou', 'motivo' => motivo)
      expect(testar('advbox')).to eq('estado' => 'falhou', 'motivo' => motivo)
    end
  end

  it 'demora ou rede fora: fora do ar' do
    stub_request(:get, 'https://api.anthropic.com/v1/models').to_timeout

    expect(testar('anthropic')).to eq('estado' => 'falhou', 'motivo' => 'fora_do_ar')
  end

  it 'caixa do WhatsApp com o acesso vencido na Meta: autorização', :aggregate_failures do
    canal = create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', sync_templates: false, validate_provider_config: false)
    stub_request(:get, /graph.facebook.com/)
      .to_return(status: 400, body: { error: { code: 190, message: 'expired' } }.to_json, headers: { 'Content-Type' => 'application/json' })

    expect(testar("caixa_#{canal.inbox.id}")).to eq('estado' => 'falhou', 'motivo' => 'autorizacao')
  end

  it 'atendente não entra', :aggregate_failures do
    atendente = create(:user, account: account, role: :agent)
    get url, headers: atendente.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    testar('advbox', atendente)
    expect(response).to have_http_status(:unauthorized)
  end
end
