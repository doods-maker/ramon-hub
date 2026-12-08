require 'rails_helper'

RSpec.describe 'Ramon Planner API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_planner" }
  let(:headers) { admin.create_new_auth_token }
  let!(:slot) { create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-10 12:00'), formato: 'carrossel') }

  it 'agente fora do time → 401' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  it 'admin vê o período com pode_editar e formatos', :aggregate_failures do
    get base, params: { de: '2026-12-07', ate: '2026-12-13' }, headers: headers
    body = response.parsed_body
    expect(response).to have_http_status(:ok)
    expect(body).to include('pode_editar' => true, 'formatos' => ConteudoSlot::FORMATOS)
    expect(body['dias'].size).to eq 7
    expect(body['dias'].flat_map { |d| d['slots'] }.pluck('id')).to eq [slot.id]
    expect(body.keys).to include('sem_data', 'ideias', 'fila')
  end

  it 'sem datas devolve a semana atual', :aggregate_failures do
    get base, headers: headers
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body['dias'].size).to eq 7
  end

  it 'advogada vê com pode_editar false e não vincula nem mexe em evento', :aggregate_failures do
    create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada)
    h = advogada.create_new_auth_token
    get base, params: { de: '2026-12-07', ate: '2026-12-13' }, headers: h
    expect(response.parsed_body).to include('pode_editar' => false)
    post "#{base}/vincular", params: { peca_id: 1, slot_id: slot.id }, headers: h
    expect(response).to have_http_status(:unauthorized)
    post "#{base}/desvincular", params: { peca_id: 1 }, headers: h
    expect(response).to have_http_status(:unauthorized)
    post "#{base}/eventos", params: { data: '2026-12-25', titulo: 'Natal' }, headers: h
    expect(response).to have_http_status(:unauthorized)
    patch "#{base}/eventos/1", params: { titulo: 'x' }, headers: h
    expect(response).to have_http_status(:unauthorized)
    delete "#{base}/eventos/1", headers: h
    expect(response).to have_http_status(:unauthorized)
  end

  it 'período inválido ou maior que 92 dias → 422', :aggregate_failures do
    [%w[2026-12-10 2026-12-01], %w[2026-01-01 2026-04-03], %w[lixo 2026-12-01]].each do |de, ate|
      get base, params: { de: de, ate: ate }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Período inválido.'
    end
    get base, params: { de: '2026-01-01', ate: '2026-04-02' }, headers: headers
    expect(response).to have_http_status(:ok)
  end

  describe 'instagram' do
    it 'devolve o feed real para quem lê o Planner; agente fora do time → 401', :aggregate_failures do
      allow(Ramon::InstagramFeed).to receive(:recentes).and_return(conectado: false, posts: [])
      get "#{base}/instagram", headers: headers
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('conectado' => false, 'posts' => [])
      get "#{base}/instagram", headers: agent.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
    end

    it 'conta os leads que cada post trouxe', :aggregate_failures do
      posts = [{ id: '111', permalink: 'https://www.instagram.com/p/a/' }, { id: '222', permalink: 'https://www.instagram.com/p/b/' }]
      allow(Ramon::InstagramFeed).to receive(:recentes).and_return(conectado: true, posts: posts)
      2.times { create(:lead, account: account, custom_attributes: { 'instagram_post' => { 'media_id' => '111', 'via' => 'story' } }) }
      create(:lead, account: create(:account), custom_attributes: { 'instagram_post' => { 'media_id' => '222' } })

      get "#{base}/instagram", headers: headers
      contagem = response.parsed_body['posts'].map { |p| p.slice('id', 'leads') }
      expect(contagem).to eq [{ 'id' => '111', 'leads' => 2 }, { 'id' => '222', 'leads' => 0 }]
    end

    it 'dá o saldo de seguidores do dia (SP) em que cada post saiu; sem dado = nil' do
      posts = [{ id: '111', quando: '2026-12-08T02:30:00Z' }, { id: '222', quando: '2026-12-08T15:00:00Z' }, { id: '333', quando: nil }]
      allow(Ramon::InstagramFeed).to receive(:recentes).and_return(conectado: true, posts: posts)
      account.ig_seguidores_dia.create!(data: Date.new(2026, 12, 7), seguiram: 10, deixaram: 4)
      create(:account).ig_seguidores_dia.create!(data: Date.new(2026, 12, 8), seguiram: 9, deixaram: 0)

      get "#{base}/instagram", headers: headers
      saldos = response.parsed_body['posts'].map { |p| p.slice('id', 'seguidores_dia') }
      expect(saldos).to eq [{ 'id' => '111', 'seguidores_dia' => 6 }, { 'id' => '222', 'seguidores_dia' => nil },
                            { 'id' => '333', 'seguidores_dia' => nil }]
    end
  end

  describe 'vincular' do
    let!(:peca) { create(:peca, account: account, status: 'aprovado') }

    it 'liga peça sem data a buraco do mesmo formato sem mudar status, agenda nem updated_at', :aggregate_failures do
      atualizado = peca.updated_at
      post "#{base}/vincular", params: { peca_id: peca.id, slot_id: slot.id }, headers: headers
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('ok' => true)
      expect(peca.reload).to have_attributes(status: 'aprovado', agendado_para: nil, slot_id: slot.id, updated_at: atualizado)
    end

    it 'recusa formato diferente (422) e horário ocupado (409)', :aggregate_failures do
      reel = create(:peca, :reel, account: account, status: 'aprovado')
      post "#{base}/vincular", params: { peca_id: reel.id, slot_id: slot.id }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Formato diferente do horário.'

      post "#{base}/vincular", params: { peca_id: peca.id, slot_id: slot.id }, headers: headers
      outra = create(:peca, account: account, status: 'aprovado')
      post "#{base}/vincular", params: { peca_id: outra.id, slot_id: slot.id }, headers: headers
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body['error']).to eq 'Horário já tem peça.'
      expect(outra.reload.slot_id).to be_nil
    end

    it 'peça com data não entra (422)' do
      datada = create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2026-12-20 12:00'))
      post "#{base}/vincular", params: { peca_id: datada.id, slot_id: slot.id }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Só peça sem data entra no horário.'
    end

    it 'trial_reel aceita reel com trial', :aggregate_failures do
      trial = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-11 12:00'), formato: 'trial_reel')
      reel = create(:peca, :reel, account: account, status: 'aprovado', trial: true)
      post "#{base}/vincular", params: { peca_id: reel.id, slot_id: trial.id }, headers: headers
      expect(response).to have_http_status(:ok)
      expect(reel.reload.slot_id).to eq trial.id
    end
  end

  describe 'desvincular' do
    it 'solta; agendada → 422', :aggregate_failures do
      peca = create(:peca, account: account, status: 'aprovado', slot_id: slot.id)
      post "#{base}/desvincular", params: { peca_id: peca.id }, headers: headers
      expect(response).to have_http_status(:ok)
      expect(peca.reload.slot_id).to be_nil

      agendada = create(:peca, account: account, status: 'agendado', agendado_para: slot.inicio, slot_id: slot.id)
      post "#{base}/desvincular", params: { peca_id: agendada.id }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(agendada.reload.slot_id).to eq slot.id
    end
  end

  describe 'eventos' do
    it 'cria, edita e apaga, com editado_em; repetido → 422', :aggregate_failures do
      post "#{base}/eventos", params: { data: '2026-12-25', titulo: 'Natal', nota: 'Sem post comercial' }, headers: headers
      expect(response).to have_http_status(:ok)
      id = response.parsed_body['id']
      expect(response.parsed_body).to include('data' => '2026-12-25', 'titulo' => 'Natal', 'nota' => 'Sem post comercial')
      expect(ConteudoEvento.find(id).editado_em).to be_present

      post "#{base}/eventos", params: { data: '2026-12-25', titulo: 'Natal' }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)

      patch "#{base}/eventos/#{id}", params: { titulo: 'Natal 2026' }, headers: headers
      expect(response.parsed_body).to include('id' => id, 'titulo' => 'Natal 2026')

      delete "#{base}/eventos/#{id}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(ConteudoEvento.exists?(id)).to be(false)
    end

    it 'evento de outra conta é 404' do
      outro = create(:conteudo_evento, account: create(:account))
      delete "#{base}/eventos/#{outro.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end
  end
end
