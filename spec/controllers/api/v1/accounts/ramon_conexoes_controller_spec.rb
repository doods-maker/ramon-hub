require 'rails_helper'

RSpec.describe 'Ramon Conexões API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_conexoes" }
  let(:envs) { { ADVBOX_API_TOKEN: 'token-secreto', ZAPSIGN_API_TOKEN: nil, ANTHROPIC_API_KEY: 'chave-secreta' } }

  around { |exemplo| with_modified_env(envs) { exemplo.run } }

  def testar(chave, usuario = admin)
    post "#{url}/testar", params: { chave: chave }, headers: usuario.create_new_auth_token, as: :json
    response.parsed_body.except('testada_em') if response.body.present? # 404 volta sem corpo
  end

  it 'lista o que está ligado e o que não está, sem mostrar chave nenhuma', :aggregate_failures do
    get url, headers: admin.create_new_auth_token, as: :json

    ligadas = response.parsed_body['conexoes'].to_h { |c| c.values_at('chave', 'ligada') }
    expect(ligadas).to include('advbox' => true, 'zapsign' => false, 'anthropic' => true)
    expect(response.body).not_to include('secret')
  end

  it 'guarda o último teste, com a data, para quem abrir a tela depois', :aggregate_failures do
    stub_request(:get, 'https://api.anthropic.com/v1/models').to_return(status: 401, body: '')
    ultimo = lambda do |chave|
      get url, headers: admin.create_new_auth_token, as: :json
      response.parsed_body['conexoes'].find { |c| c['chave'] == chave }['ultimo']
    end

    expect(ultimo.call('anthropic')).to be_nil
    freeze_time do
      testar('anthropic')
      expect(ultimo.call('anthropic')).to eq('estado' => 'falhou', 'motivo' => 'autorizacao', 'testada_em' => Time.current.iso8601)
    end
  end

  it 'caixa que pede reconexão já aparece caída, sem precisar testar' do
    canal = create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', sync_templates: false, validate_provider_config: false)
    canal.prompt_reauthorization!
    get url, headers: admin.create_new_auth_token, as: :json

    caixa = response.parsed_body['conexoes'].find { |c| c['inbox_id'] == canal.inbox.id }
    expect(caixa).to include('canal' => 'Channel::Whatsapp', 'ultimo' => { 'estado' => 'falhou', 'motivo' => 'autorizacao' })
  end

  it 'caixa testada enquanto estava caída não continua caída depois de reconectar' do
    canal = create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', sync_templates: false, validate_provider_config: false)
    canal.prompt_reauthorization!
    testar("caixa_#{canal.inbox.id}")
    canal.reauthorized!
    get url, headers: admin.create_new_auth_token, as: :json

    expect(response.parsed_body['conexoes'].find { |c| c['inbox_id'] == canal.inbox.id }['ultimo']).to be_nil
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

  describe 'caixa do WhatsApp' do
    let(:caixa) do
      create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', sync_templates: false, validate_provider_config: false).inbox
    end

    def meta_responde(status, corpo)
      stub_request(:get, /graph.facebook.com/).to_return(status: status, body: corpo.to_json, headers: { 'Content-Type' => 'application/json' })
    end

    it 'acesso vencido na Meta (HTTP 400, código 190): autorização' do
      meta_responde(400, { error: { code: 190, message: 'expired' } })
      expect(testar("caixa_#{caixa.id}")).to eq('estado' => 'falhou', 'motivo' => 'autorizacao')
    end

    it 'número banido responde 200, mas não está funcionando' do
      meta_responde(200, { status: 'BANNED' })
      expect(testar("caixa_#{caixa.id}")).to eq('estado' => 'falhou', 'motivo' => 'restrito')
    end

    it 'número conectado: ok, com o token no cabeçalho e fora da URL', :aggregate_failures do
      meta_responde(200, { status: 'CONNECTED' })
      expect(testar("caixa_#{caixa.id}")).to eq('estado' => 'ok')
      expect(a_request(:get, /access_token/)).not_to have_been_made
    end
  end

  it 'caixa de e-mail: sem teste direto, não diz que funciona' do
    canal = create(:channel_email, account: account)
    expect(testar("caixa_#{canal.inbox.id}")).to eq('estado' => 'sem_teste')
  end

  it 'Drive: pasta-raiz que o Google não abre é problema' do
    allow(Ramon::DriveClient).to receive_messages(configured?: true, root_id: 'raiz', pasta?: false)
    expect(testar('drive')).to eq('estado' => 'falhou', 'motivo' => 'recusou')
  end

  it 'erro que não é de rede: configuração' do
    allow(Ramon::DriveClient).to receive_messages(configured?: true, root_id: 'raiz')
    allow(Ramon::DriveClient).to receive(:pasta?).and_raise(Errno::ENOENT)
    expect(testar('drive')).to eq('estado' => 'falhou', 'motivo' => 'configuracao')
  end

  it 'agente pausado responde, mas não está atendendo' do
    stub_request(:get, 'http://agente.test/saude')
      .to_return(status: 200, body: { pausado: true }.to_json, headers: { 'Content-Type' => 'application/json' })
    with_modified_env(RAMON_AGENTE_RUNNER_URL: 'http://agente.test/hub') do
      expect(testar('agente')).to eq('estado' => 'falhou', 'motivo' => 'pausado')
    end
  end

  it 'atendente não entra', :aggregate_failures do
    atendente = create(:user, account: account, role: :agent)
    get url, headers: atendente.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    testar('advbox', atendente)
    expect(response).to have_http_status(:unauthorized)
  end
end
