require 'rails_helper'

RSpec.describe 'Ramon Calendario API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_calendario" }
  let!(:slot) { create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-10 12:00'), formato: 'reel', roteiro: 'Fala 1') }

  def novo_plano(inicio)
    [{ inicio: inicio.iso8601, formato: 'carrossel', tema: 'Novo tema' }].to_json
  end

  it 'agente fora do time não acessa' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  it 'admin vê o mês com slots, peças e formatos' do
    peca = create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2026-12-11 12:00'), slot_id: slot.id)
    get base, params: { mes: '2026-12' }, headers: admin.create_new_auth_token
    body = response.parsed_body
    expect(body['pode_editar']).to be(true)
    expect(body['formatos']).to eq ConteudoSlot::FORMATOS
    expect(body['slots'].first).to include('id' => slot.id, 'formato' => 'reel', 'tema' => 'Auxílio-acidente', 'roteiro' => 'Fala 1',
                                           'roteiro_aprovado' => false, 'gravado' => false, 'novidade' => false, 'editado' => false)
    expect(body['pecas'].first).to include('id' => peca.id, 'slot_id' => slot.id, 'status' => 'agendado',
                                           'quando' => peca.agendado_para.iso8601)
  end

  it 'peça publicada fora do hub, sem agendamento, vem com quando = última mudança' do
    travel_to(Time.zone.parse('2026-12-12 15:00')) do
      peca = create(:peca, account: account, status: 'publicado', publicado_fora: true, permalink: 'https://www.instagram.com/p/x/')
      create(:peca, account: account, status: 'rascunho')
      get base, params: { mes: '2026-12' }, headers: admin.create_new_auth_token
      expect(response.parsed_body['pecas'].map { |p| p.slice('id', 'quando') }).to eq [{ 'id' => peca.id, 'quando' => peca.updated_at.iso8601 }]
    end
  end

  it 'mês inválido devolve 422' do
    get base, params: { mes: '2026-13' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to eq 'Mês inválido.'
  end

  describe 'advogada (time advogados)' do
    before { create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada) }

    it 'vê o mês com pode_editar false' do
      get base, params: { mes: '2026-12' }, headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include('pode_editar' => false)
      expect(response.parsed_body['slots'].pluck('id')).to eq [slot.id]
    end

    it 'não edita, não aprova, não sobe', :aggregate_failures do
      headers = advogada.create_new_auth_token
      patch "#{base}/#{slot.id}", params: { tema: 'x' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      post "#{base}/#{slot.id}/aprovar_roteiro", headers: headers
      expect(response).to have_http_status(:unauthorized)
      post "#{base}/#{slot.id}/marcar_gravado", params: { gravado: true }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      post "#{base}/importar", params: { arquivo: '[]' }, headers: headers
      expect(response).to have_http_status(:unauthorized)
      expect(slot.reload).to have_attributes(tema: 'Auxílio-acidente', roteiro_aprovado: false, gravado: false)
    end
  end

  describe 'editar' do
    it 'marca editado e zera a aprovação ao mudar o roteiro', :aggregate_failures do
      slot.update!(roteiro_aprovado: true)
      patch "#{base}/#{slot.id}", params: { tema: 'Outro', roteiro: 'Fala nova' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(slot.reload).to have_attributes(tema: 'Outro', roteiro: 'Fala nova', roteiro_aprovado: false)
      expect(slot.editado_em).to be_present
      expect(response.parsed_body).to include('editado' => true)
    end

    it 'mantém a aprovação se o roteiro não mudou' do
      slot.update!(roteiro_aprovado: true)
      patch "#{base}/#{slot.id}", params: { tema: 'Outro', roteiro: 'Fala 1' }, headers: admin.create_new_auth_token
      expect(slot.reload.roteiro_aprovado).to be(true)
    end

    it 'formato inválido devolve 422' do
      patch "#{base}/#{slot.id}", params: { formato: 'podcast' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
      expect(slot.reload.formato).to eq 'reel'
    end

    it 'slot de outra conta é 404' do
      outro = create(:conteudo_slot, account: create(:account))
      patch "#{base}/#{outro.id}", params: { tema: 'x' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'aprovar roteiro' do
    it 'aprova' do
      post "#{base}/#{slot.id}/aprovar_roteiro", headers: admin.create_new_auth_token
      expect(slot.reload.roteiro_aprovado).to be(true)
    end

    it 'aprova quando o roteiro mostrado é o gravado' do
      post "#{base}/#{slot.id}/aprovar_roteiro", params: { roteiro: slot.roteiro }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(slot.reload.roteiro_aprovado).to be(true)
    end

    it 'roteiro diferente do gravado devolve 409 e não aprova', :aggregate_failures do
      post "#{base}/#{slot.id}/aprovar_roteiro", params: { roteiro: 'Texto antigo na tela' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body['error']).to include('O roteiro mudou')
      expect(slot.reload.roteiro_aprovado).to be(false)
    end

    it 'roteiro vazio devolve 422' do
      slot.update!(roteiro: nil)
      post "#{base}/#{slot.id}/aprovar_roteiro", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
      expect(slot.reload.roteiro_aprovado).to be(false)
    end
  end

  it 'marca gravado e desmarca', :aggregate_failures do
    post "#{base}/#{slot.id}/marcar_gravado", params: { gravado: true }, headers: admin.create_new_auth_token
    expect(slot.reload.gravado).to be(true)
    post "#{base}/#{slot.id}/marcar_gravado", params: { gravado: false }, headers: admin.create_new_auth_token
    expect(slot.reload.gravado).to be(false)
  end

  describe 'importar' do
    # Depois do slot fixo de 10/12 (com roteiro): ele é passado e não entra na conta dos conflitos.
    around { |ex| travel_to(Time.zone.parse('2026-12-15 12:00')) { ex.run } }

    it '409 com horário futuro editado e confirma depois', :aggregate_failures do
      futuro = create(:conteudo_slot, account: account, inicio: 5.days.from_now.change(usec: 0), editado_em: Time.current)
      arquivo = novo_plano(6.days.from_now)

      post "#{base}/importar", params: { arquivo: arquivo }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body).to include('precisa_confirmar' => true, 'editados' => 1)
      expect(ConteudoSlot.exists?(futuro.id)).to be(true)

      post "#{base}/importar", params: { arquivo: arquivo, confirmar: true }, headers: admin.create_new_auth_token
      expect(response.parsed_body).to eq('gravados' => 1)
      expect(ConteudoSlot.exists?(futuro.id)).to be(false)
    end

    it 'confirmar "false" não confirma' do
      futuro = create(:conteudo_slot, account: account, inicio: 5.days.from_now.change(usec: 0), editado_em: Time.current)
      post "#{base}/importar", params: { arquivo: novo_plano(6.days.from_now), confirmar: 'false' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
      expect(ConteudoSlot.exists?(futuro.id)).to be(true)
    end

    it 'JSON inválido devolve 422' do
      post "#{base}/importar", params: { arquivo: 'não é json' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'arquivo não é JSON'
    end
  end

  describe 'link de revisão' do
    around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

    it 'admin gera o link; advogada → 401', :aggregate_failures do
      post "#{base}/#{slot.id}/revisao_link", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body['url']).to eq "https://hub.test/r/#{slot.reload.revisao_token}"

      create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada)
      post "#{base}/#{slot.id}/revisao_link", headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
