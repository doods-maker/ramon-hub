require 'rails_helper'

RSpec.describe 'Ramon IG Comentários API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:headers) { admin.create_new_auth_token }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_ig_comentarios" }
  let(:regras) { "/api/v1/accounts/#{account.id}/ramon_ig_regras_dm" }
  let(:graph) { 'https://graph.instagram.com/v26.0' }
  let!(:aberto) { account.ig_comentarios.create!(ig_id: 'c1', media_id: 'm1', autor: 'joao', texto: 'Tenho direito?', comentado_em: 1.hour.ago) }
  let!(:respondido) do
    account.ig_comentarios.create!(ig_id: 'c2', media_id: 'm1', autor: 'ana', texto: 'Obrigada', comentado_em: 2.hours.ago,
                                   resposta: 'Nós que agradecemos', respondido_em: 1.hour.ago)
  end

  before do
    allow(GlobalConfigService).to receive(:load).and_call_original
    allow(GlobalConfigService).to receive(:load).with('RAMON_IG_PUBLISH_TOKEN', nil).and_return('tk')
  end

  it 'agente → 401' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
    post "#{base}/#{aberto.id}/responder", params: { texto: 'oi' }, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
    post regras, params: { palavra: 'x', texto: 'y' }, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  it 'admin vê os sem resposta (padrão) com contador, chave e regras', :aggregate_failures do
    account.ig_regras_dm.create!(palavra: 'auxilio', texto: 'Te chamo no Direct')
    get base, headers: headers
    body = response.parsed_body
    expect(response).to have_http_status(:ok)
    expect(body).to include('sem_resposta' => 1, 'dm_auto' => false, 'conectado' => true)
    expect(body['comentarios'].pluck('id')).to eq [aberto.id]
    expect(body['comentarios'].first.keys).to match_array(
      %w[id autor texto comentado_em media_permalink media_capa escondido resposta respondido_em dm_texto dm_enviada_em pode_dm]
    )
    expect(body['comentarios'].first['pode_dm']).to be true
    regra = account.ig_regras_dm.first
    expect(body['regras']).to eq [{ 'id' => regra.id, 'palavra' => 'auxilio', 'texto' => 'Te chamo no Direct', 'ativa' => false,
                                    'ativada_em' => nil }]
  end

  it 'filtro todos traz os respondidos, mais novos primeiro' do
    get base, params: { filtro: 'todos' }, headers: headers
    expect(response.parsed_body['comentarios'].pluck('id')).to eq [aberto.id, respondido.id]
  end

  it 'responder publica no Instagram e marca a resposta', :aggregate_failures do
    stub = stub_request(:post, "#{graph}/c1/replies").with(body: hash_including('message' => 'Te chamei no Direct'))
                                                     .to_return(body: { id: 'r1' }.to_json)
    post "#{base}/#{aberto.id}/responder", params: { texto: 'Te chamei no Direct' }, headers: headers
    expect(stub).to have_been_requested
    expect(response.parsed_body).to include('resposta' => 'Te chamei no Direct')
    expect(aberto.reload).to have_attributes(respondido_por_id: admin.id)
  end

  it 'direct manda a resposta privada uma vez só', :aggregate_failures do
    stub = stub_request(:post, "#{graph}/me/messages").with(body: hash_including('recipient' => { comment_id: 'c1' }.to_json))
                                                      .to_return(body: { message_id: 'x' }.to_json)
    post "#{base}/#{aberto.id}/direct", params: { texto: 'Oi, João!' }, headers: headers
    expect(stub).to have_been_requested
    expect(response.parsed_body).to include('dm_texto' => 'Oi, João!', 'pode_dm' => false)

    post "#{base}/#{aberto.id}/direct", params: { texto: 'De novo' }, headers: headers
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to match(/7 dias/)
  end

  it 'esconder e mostrar', :aggregate_failures do
    stub_request(:post, "#{graph}/c1").to_return(body: { success: true }.to_json)
    post "#{base}/#{aberto.id}/esconder", params: { escondido: true }, headers: headers
    expect(response.parsed_body).to include('escondido' => true)
    expect(a_request(:post, "#{graph}/c1").with(body: hash_including('hide' => 'true'))).to have_been_made
    post "#{base}/#{aberto.id}/esconder", params: { escondido: false }, headers: headers
    expect(response.parsed_body).to include('escondido' => false)
  end

  it 'erro da Meta vira 422 com a mensagem', :aggregate_failures do
    stub_request(:post, "#{graph}/c1/replies").to_return(status: 400, body: { error: { message: 'Comentário apagado' } }.to_json)
    post "#{base}/#{aberto.id}/responder", params: { texto: 'oi' }, headers: headers
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to eq 'Comentário apagado'
    expect(aberto.reload.resposta).to be_nil
  end

  it 'resposta em branco → 422 sem chamar a Meta' do
    post "#{base}/#{aberto.id}/responder", params: { texto: '  ' }, headers: headers
    expect(response).to have_http_status(:unprocessable_entity)
    expect(a_request(:post, /graph\.instagram\.com/)).not_to have_been_made
  end

  describe 'regras de DM' do
    it 'cria desligada, liga, recusa repetida e apaga', :aggregate_failures do
      post regras, params: { palavra: ' auxílio ', texto: 'Te mando os detalhes', ativa: true }, headers: headers
      expect(response).to have_http_status(:created)
      regra = response.parsed_body
      expect(regra).to include('palavra' => 'auxílio', 'ativa' => false)

      patch "#{regras}/#{regra['id']}", params: { ativa: true }, headers: headers
      expect(response.parsed_body).to include('ativa' => true)

      post regras, params: { palavra: 'auxílio', texto: 'outro' }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to be_present

      delete "#{regras}/#{regra['id']}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(account.ig_regras_dm.count).to eq 0
    end
  end
end
