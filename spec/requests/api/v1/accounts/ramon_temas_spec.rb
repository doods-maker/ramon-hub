require 'rails_helper'

RSpec.describe 'Ramon Temas API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_temas" }
  let!(:item) { create(:conteudo_tema, account: account, texto: 'Tema da fila') }

  it 'agente fora do time não acessa' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  it 'admin lista entregues e fila com pode_editar true' do
    entregue = create(:conteudo_tema, :entregue, account: account, data: Time.zone.today)
    get base, headers: admin.create_new_auth_token
    body = response.parsed_body
    expect(body['pode_editar']).to be(true)
    expect(body['fila'].first).to include('id' => item.id, 'texto' => 'Tema da fila', 'status' => 'aguardando-fato', 'origem' => 'hub')
    expect(body['entregues'].pluck('id')).to eq [entregue.id]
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
      post base, params: { texto: 'x' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      patch "#{base}/#{item.id}", params: { texto: 'x' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      delete "#{base}/#{item.id}", headers: headers
      expect(response).to have_http_status(:unauthorized)
      expect(item.reload.texto).to eq 'Tema da fila'
    end
  end

  it 'admin cria sugestão na fila com origem hub' do
    post base, params: { texto: 'Novo tema', tese: 'ir' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:created)
    expect(account.conteudo_temas.fila.find_by(texto: 'Novo tema')).to have_attributes(tese: 'ir', status: 'aguardando-fato', origem: 'hub')
  end

  it 'criar devolve a linha criada', :aggregate_failures do
    post base, params: { texto: 'Novo tema', tese: 'ir' }, headers: admin.create_new_auth_token
    expect(response.parsed_body).to include('texto' => 'Novo tema', 'tese' => 'ir', 'status' => 'aguardando-fato', 'origem' => 'hub')
    expect(response.parsed_body['id']).to be_present
  end

  it 'criar sem texto devolve 422' do
    post base, params: { texto: '' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
  end

  it 'admin edita e apaga item da fila', :aggregate_failures do
    patch "#{base}/#{item.id}", params: { texto: 'Editado', status: 'pronto-para-pauta' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:ok)
    expect(item.reload).to have_attributes(texto: 'Editado', status: 'pronto-para-pauta')
    delete "#{base}/#{item.id}", headers: admin.create_new_auth_token
    expect(response).to have_http_status(:no_content)
    expect(ConteudoTema.exists?(item.id)).to be(false)
  end

  it 'edição com status inválido devolve 422' do
    patch "#{base}/#{item.id}", params: { status: 'qualquer' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(item.reload.status).to eq 'aguardando-fato'
  end

  it 'edição que repete outro tema devolve 422 amigável' do
    create(:conteudo_tema, account: account, texto: 'Outro')
    patch "#{base}/#{item.id}", params: { texto: 'Outro' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to eq 'Já existe um tema igual.'
  end

  it 'entregue não edita nem apaga (404)', :aggregate_failures do
    entregue = create(:conteudo_tema, :entregue, account: account)
    patch "#{base}/#{entregue.id}", params: { texto: 'x' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:not_found)
    delete "#{base}/#{entregue.id}", headers: admin.create_new_auth_token
    expect(response).to have_http_status(:not_found)
  end
end
