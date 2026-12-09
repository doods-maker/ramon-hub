require 'rails_helper'

RSpec.describe 'Ramon Quem vê o quê API', type: :request do
  let(:account) { create(:account) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_quem_ve" }
  let(:admin) { create(:user, account: account, role: :administrator, name: 'Ana Gestora', email: 'ana@example.com') }
  let(:recepcao) { create(:user, account: account, role: :agent, name: 'Bia Recepção') }
  let(:advogada) { create(:user, account: account, role: :agent, name: 'Carla Advogada') }

  around do |exemplo|
    with_modified_env(RAMON_PAINEL_AGENTES_EMAILS: 'ana@example.com', RAMON_PAINEL_AGENTES_URL: 'https://painel.example.com/') { exemplo.run }
  end

  before do
    escritorio = create(:inbox, account: account, name: 'Escritório', portaria_enabled: true)
    equipe = create(:inbox, account: account, name: 'Equipe', equipe: true)
    create(:inbox_member, inbox: escritorio, user: recepcao)
    create(:inbox_member, inbox: equipe, user: recepcao)
    create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada)
  end

  def pessoas(user = admin)
    get url, headers: user.create_new_auth_token, as: :json
    response.parsed_body['pessoas'].index_by { |pessoa| pessoa['nome'] }
  end

  it 'mostra o papel, os times, as caixas de que é membro e o painel dos agentes de cada um', :aggregate_failures do
    lista = pessoas

    expect(lista['Ana Gestora']).to include('admin' => true, 'painel' => true, 'times' => [], 'caixas' => [])
    # a caixa Equipe não dá acesso pela participação de membro (ADR 0011): fica fora
    expect(lista['Bia Recepção']).to include('admin' => false, 'juridico' => false, 'painel' => false,
                                             'caixas' => [{ 'nome' => 'Escritório', 'escritorio' => true }])
    expect(lista['Carla Advogada']).to include('juridico' => true, 'times' => ['advogados'], 'caixas' => [])
  end

  it 'agente não vê' do
    get url, headers: recepcao.create_new_auth_token, as: :json

    expect(response).to have_http_status(:unauthorized)
  end
end
