require 'rails_helper'

RSpec.describe 'Ramon notas API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator, name: 'Eduardo Schlata') }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent, name: 'Tamires Souza', display_name: 'Tamires Souza', email: 'tamires@example.com') }
  let!(:peca) { create(:peca, account: account) }
  let!(:slot) { create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-10 12:00'), formato: 'reel') }
  let(:conteudo) { "/api/v1/accounts/#{account.id}/ramon_conteudo/#{peca.id}/notas" }
  let(:calendario) { "/api/v1/accounts/#{account.id}/ramon_calendario/#{slot.id}/notas" }

  it 'agente fora do time → 401', :aggregate_failures do
    get conteudo, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
    post calendario, params: { texto: 'x' }, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  describe 'advogada (time advogados)' do
    before { create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada) }

    it 'advogada lê e escreve nota na peça e no roteiro', :aggregate_failures do
      [conteudo, calendario].each do |url|
        post url, params: { texto: 'Trocar a capa' }, headers: advogada.create_new_auth_token
        expect(response).to have_http_status(:created)
        expect(response.parsed_body).to include('autor' => 'Tamires Souza', 'origem' => 'hub', 'texto' => 'Trocar a capa')

        get url, headers: advogada.create_new_auth_token
        expect(response.parsed_body['notas'].pluck('texto')).to eq ['Trocar a capa']
      end
    end

    it 'nota vazia → 422' do
      post conteudo, params: { texto: ' ' }, headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'advogada abrir as notas não marca como lidas' do
      create(:peca_nota, peca: peca, user: nil, origem: 'link')
      get conteudo, headers: advogada.create_new_auth_token
      expect(peca.reload.notas_lidas_em).to be_nil
    end
  end

  it 'admin abrir as notas zera as novas sem mexer no updated_at da peça', :aggregate_failures do
    create(:peca_nota, peca: peca, user: nil, origem: 'link')
    antes = peca.updated_at
    get conteudo, headers: admin.create_new_auth_token
    expect(peca.reload.notas_lidas_em).to be_present
    expect(peca.updated_at).to eq antes
    expect(Ramon::Planner.notas_das_pecas([peca.id])[peca.id]).to eq [1, 0]
  end

  it 'admin marca lida só até a nota mais nova listada (nota posterior continua nova)', :aggregate_failures do
    visto = create(:peca_nota, peca: peca, user: nil, origem: 'link', created_at: 2.hours.ago)
    get conteudo, headers: admin.create_new_auth_token
    expect(peca.reload.notas_lidas_em).to be_within(1.second).of(visto.created_at)
    create(:peca_nota, peca: peca, user: nil, origem: 'link')
    expect(Ramon::Planner.notas_das_pecas([peca.id])[peca.id]).to eq [2, 1]
  end

  it 'notas vêm da mais antiga para a mais nova' do
    create(:peca_nota, peca: peca, texto: 'nova', created_at: 1.hour.ago)
    create(:peca_nota, peca: peca, texto: 'velha', created_at: 1.day.ago)
    get conteudo, headers: admin.create_new_auth_token
    expect(response.parsed_body['notas'].pluck('texto')).to eq %w[velha nova]
  end

  it 'mencionaveis traz o primeiro nome de quem é da conta' do
    advogada
    get conteudo, headers: admin.create_new_auth_token
    expect(response.parsed_body['mencionaveis']).to include({ 'id' => advogada.id, 'nome' => 'Tamires' })
  end

  it 'versões mais recentes primeiro; advogada lê', :aggregate_failures do
    create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada)
    create(:peca_versao, peca: peca, antes: 'a', depois: 'b', created_at: 2.days.ago)
    create(:peca_versao, peca: peca, antes: 'b', depois: 'c', user: advogada, created_at: 1.day.ago)
    get "#{conteudo.delete_suffix('notas')}versoes", headers: advogada.create_new_auth_token
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body.pluck('depois')).to eq %w[c b]
    expect(response.parsed_body.first).to include('campo' => 'legenda', 'autor' => 'Tamires Souza', 'origem' => 'hub')
  end
end
