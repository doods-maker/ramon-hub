require 'rails_helper'

RSpec.describe 'Ramon Fluxos API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_fluxos" }
  let(:grafo) { grafo_linear({ 'tipo' => 'manual' }, ['nota_privada', { 'texto' => 'oi' }]) }

  it 'agente não acessa' do
    get url, headers: agente.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it 'cria, edita o rascunho, publica e lista com contadores' do
    post url, params: { nome: 'Pós-contrato', rascunho: grafo }, headers: admin.create_new_auth_token, as: :json
    id = response.parsed_body['id']
    patch "#{url}/#{id}", params: { ativo: true, limite_dia: 20 }, headers: admin.create_new_auth_token, as: :json
    post "#{url}/#{id}/publicar", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('versao' => 1)

    get url, headers: admin.create_new_auth_token, as: :json
    meu = response.parsed_body['payload'].find { |f| f['origem'] == 'usuario' }
    expect(meu).to include('nome' => 'Pós-contrato', 'gatilho_tipo' => 'manual', 'versao' => 1, 'ativo' => true, 'hoje' => 0)
    expect(response.parsed_body['resumo']).to include('ligados' => 1, 'total' => 1)
  end

  it 'o desenho aberto traz a versão publicada, para o "Voltar à versão publicada" (IA-05)', :aggregate_failures do
    post url, params: { nome: 'Cadência', rascunho: grafo }, headers: admin.create_new_auth_token, as: :json
    id = response.parsed_body['id']
    get "#{url}/#{id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['publicada']).to be_nil

    post "#{url}/#{id}/publicar", headers: admin.create_new_auth_token, as: :json
    patch "#{url}/#{id}", params: { rascunho: { nos: [], setas: [] } }, headers: admin.create_new_auth_token, as: :json
    get "#{url}/#{id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['publicada']).to eq(grafo)
  end

  it 'publicar inválido devolve os erros' do
    post url, params: { nome: 'X', rascunho: { nos: [], setas: [] } }, headers: admin.create_new_auth_token, as: :json
    post "#{url}/#{response.parsed_body['id']}/publicar", headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['erros']).to include('O fluxo precisa de exatamente 1 gatilho')
  end

  it 'ensaio com um lead devolve a trilha' do
    fluxo = fluxo_publicado(account, grafo)
    lead = create(:lead, account: account)
    post "#{url}/#{fluxo.id}/ensaio", params: { lead_id: lead.id, usar: 'publicada' }, headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('status' => 'concluida', 'ensaio' => true)
    expect(response.parsed_body['trilha'].pluck('no')).to eq(%w[g p1])
  end

  it 'ensaio da publicada sem publicar devolve 422' do
    post url, params: { nome: 'Z', rascunho: grafo }, headers: admin.create_new_auth_token, as: :json
    post "#{url}/#{response.parsed_body['id']}/ensaio", params: { lead_id: create(:lead, account: account).id, usar: 'publicada' },
                                                        headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['erros']).to eq(['O fluxo ainda não foi publicado'])
  end

  it 'fluxo do sistema é só leitura: não edita, não publica, não roda e não ensaia' do
    fluxo = fluxo_publicado(account, grafo, origem: 'sistema')
    lead = create(:lead, account: account)
    patch "#{url}/#{fluxo.id}", params: { nome: 'Y' }, headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:forbidden)
    post "#{url}/#{fluxo.id}/publicar", headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:forbidden)
    post "#{url}/#{fluxo.id}/ensaio", params: { lead_id: lead.id }, headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:forbidden)
    post "#{url}/#{fluxo.id}/rodar", params: { lead_id: lead.id }, headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:forbidden)
    expect(fluxo.execucoes.count).to eq(0)
  end

  # ramon: fluxo pode escrever nota e mandar a conversa para a IA; nunca na caixa Equipe (ADR 0011)
  it 'rodar e ensaiar não alcançam conversa da Equipe; caixa comum segue', :aggregate_failures do
    fluxo = fluxo_publicado(account, grafo)
    Ramon::Equipe.sincronizar(account, criar: true)
    geral = Ramon::Equipe.caixa(account).contact_inboxes.find_by!(source_id: 'equipe-geral').conversations.first

    %w[rodar ensaio].each do |acao|
      post "#{url}/#{fluxo.id}/#{acao}", params: { conversation_id: geral.display_id }, headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:not_found)
    end
    expect(fluxo.execucoes.count).to eq(0)

    comum = create(:conversation, account: account)
    post "#{url}/#{fluxo.id}/rodar", params: { conversation_id: comum.display_id }, headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:ok)
  end

  it 'a lista traz os 31 do sistema com Hoje, grupo e selo; os 4 números contam só os meus' do
    fluxo_publicado(account, grafo)
    get url, headers: admin.create_new_auth_token, as: :json
    sistema = response.parsed_body['payload'].select { |f| f['origem'] == 'sistema' }
    expect(sistema.size).to eq(31)
    avisos = sistema.find { |f| f['sistema_chave'] == 'avisos_painel' }
    expect(avisos).to include('hoje' => nil, 'ativo' => false, 'versao' => nil, 'grupo' => 'painel_cliente',
                              'alcance' => 'fala_com_cliente', 'gatilho_rotulo' => 'Todo dia às 08:00 (só com PORTAL_AVISOS=on)')
    expect(sistema.find { |f| f['sistema_chave'] == 'lead_ganho' }).to include('hoje' => 0, 'alcance' => nil)
    expect(response.parsed_body['resumo']).to include('ligados' => 1, 'total' => 1)

    get "#{url}/#{avisos['id']}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('alcance' => 'fala_com_cliente', 'origem' => 'sistema')
    expect(response.parsed_body['rascunho']['nos']).to be_present
  end

  it 'lista execuções do fluxo' do
    fluxo = fluxo_publicado(account, grafo)
    Ramon::Fluxos::Disparo.manual(fluxo, create(:lead, account: account))
    get "#{url}/#{fluxo.id}/execucoes", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['payload'].size).to eq(1)
  end

  it 'uma execução devolve o desenho em que rodou' do
    fluxo = fluxo_publicado(account, grafo)
    execucao = Ramon::Fluxos::Disparo.ensaiar(fluxo, create(:lead, account: account), usar: 'publicada')
    fluxo.update!(rascunho: { nos: [], setas: [] }) # editar depois não muda o desenho da execução
    get "#{url}/#{fluxo.id}/execucoes/#{execucao.id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['grafo']['nos'].pluck('id')).to eq(%w[g p1])
  end

  it 'opções do ADVBOX para o passo (só admin, sem e-mail)' do
    allow(Ramon::AdvboxClient).to receive(:settings).and_return(
      'users' => [{ 'id' => 266_778, 'name' => 'EDUARDO SCHLATA', 'email' => 'nao-sai' }],
      'tasks' => [{ 'id' => 8_745_408, 'task' => 'AGUARDANDO DOCUMENTOS CLIENTE', 'reward' => 5 }]
    )
    get "#{url}/opcoes_advbox", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to eq('usuarios' => [{ 'id' => 266_778, 'nome' => 'EDUARDO SCHLATA' }],
                                       'tipos_tarefa' => [{ 'id' => 8_745_408, 'nome' => 'AGUARDANDO DOCUMENTOS CLIENTE' }])
    get "#{url}/opcoes_advbox", headers: agente.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  it 'ADVBOX fora do ar ou recusando (4xx) devolve 503' do
    [Ramon::AdvboxClient::UnavailableError.new('AdvBox indisponível'), Ramon::AdvboxClient::RequestError.new(401, {})].each do |erro|
      allow(Ramon::AdvboxClient).to receive(:settings).and_raise(erro)
      get "#{url}/opcoes_advbox", headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:service_unavailable)
      expect(response.parsed_body).to eq('erro' => erro.message)
    end
  end

  it 'ensaio do Horário da conta roda na conta toda (B5)' do
    grafo_conta = grafo_linear({ 'tipo' => 'horario_conta', 'hora' => '08:00' }, ['avisar_push', { 'texto' => 'oi' }])
    fluxo = fluxo_publicado(account, grafo_conta)
    post "#{url}/#{fluxo.id}/ensaio", params: { conta: true, usar: 'publicada' }, headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('status' => 'concluida', 'ensaio' => true, 'alvo_type' => 'Account', 'alvo_id' => account.id)
    expect(response.parsed_body['trilha'].last['resumo']).to eq('faria: push "oi"')
  end

  it 'o desenho do sistema aberto traz a ficha (a lista não); a do fluxo aponta o fluxo de verdade (decisão 08/10)' do
    get url, headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['payload'].filter_map { |f| f['ficha'] }).to eq([])
    do_sistema = ->(chave) { account.fluxos.find_by!(origem: 'sistema', sistema_chave: chave) }

    get "#{url}/#{do_sistema.call('contrato_limpo').id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to include('fixa' => true, 'ficha' => include('travas' => be_present, 'fluxos' => []))

    proprio = fluxo_publicado(account, grafo, sistema_chave: 'lead_ganho', modo: 'normal')
    get "#{url}/#{do_sistema.call('lead_ganho').id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['ficha']['fluxos']).to eq([{ 'id' => proprio.id, 'nome' => 'Fluxo de teste', 'modo' => 'normal', 'ativo' => true }])

    get "#{url}/#{proprio.id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['ficha']).to be_nil
  end
end
