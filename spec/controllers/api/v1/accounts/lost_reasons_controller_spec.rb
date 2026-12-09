require 'rails_helper'

# Intranet → Configurações → Motivos de perda (FU-11): só o administrador.
RSpec.describe 'Lost Reasons API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:perdido) { account.lead_stages.find_by!(is_lost: true) }
  let(:honorario) { account.lost_reasons.find_by!(name: 'Honorário') }
  let(:base) { "/api/v1/accounts/#{account.id}/lost_reasons" }

  it 'só o administrador lista, cria, renomeia, reordena e remove', :aggregate_failures do
    get base, headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    post base, params: { name: 'Já tem advogado' }, headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    patch "#{base}/#{honorario.id}", params: { name: 'Caro' }, headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    post "#{base}/reorder", params: { ids: [honorario.id] }, headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    delete "#{base}/#{honorario.id}", headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    post "#{base}/#{honorario.id}/fundir", params: { destino_id: honorario.id }, headers: agent.create_new_auth_token, as: :json
    expect(response).to have_http_status(:unauthorized)
    expect(honorario.reload.name).to eq('Honorário')
  end

  it 'lista todos, arquivados inclusive, com a contagem de leads e se está em uso', :aggregate_failures do
    create(:lead, account: account, lead_stage: perdido, lost_reason: 'Honorário — achou caro')
    honorario.update!(archived: true)

    get base, headers: admin.create_new_auth_token, as: :json

    linha = response.parsed_body.find { |r| r['name'] == 'Honorário' }
    expect(linha).to include('archived' => true, 'leads_count' => 1, 'em_uso' => true, 'do_sistema' => false)
    expect(response.parsed_body.find { |r| r['name'] == 'Sem viabilidade' }['do_sistema']).to be(true)
  end

  it 'ao abrir, o motivo novo que um lead usa e o catálogo não tem entra arquivado', :aggregate_failures do
    create(:lead, account: account, lead_stage: perdido, lost_reason: 'Já tem advogado — primo')

    get base, headers: admin.create_new_auth_token, as: :json

    linha = response.parsed_body.find { |r| r['name'] == 'Já tem advogado' }
    expect(linha).to include('archived' => true, 'leads_count' => 1)
  end

  it 'funde: os leads vão para o destino e a origem some', :aggregate_failures do
    destino = account.lost_reasons.create!(name: 'Já tem advogado')
    lead = create(:lead, account: account, lead_stage: perdido, lost_reason: 'Honorário')

    post "#{base}/#{honorario.id}/fundir", params: { destino_id: destino.id }, headers: admin.create_new_auth_token, as: :json

    expect(response).to have_http_status(:success)
    expect(lead.reload.lost_reason).to eq('Já tem advogado')
    expect(LostReason.exists?(honorario.id)).to be(false)
  end

  it 'cria no fim da lista' do
    post base, params: { name: 'Já tem advogado' }, headers: admin.create_new_auth_token, as: :json

    expect(response.parsed_body).to include('name' => 'Já tem advogado', 'archived' => false,
                                            'position' => account.lost_reasons.maximum(:position))
  end

  it 'renomear leva o nome novo aos leads perdidos', :aggregate_failures do
    lead = create(:lead, account: account, lead_stage: perdido, lost_reason: 'Honorário')

    patch "#{base}/#{honorario.id}", params: { name: 'Valor do honorário' }, headers: admin.create_new_auth_token, as: :json

    expect(response).to have_http_status(:success)
    expect(lead.reload.lost_reason).to eq('Valor do honorário')
  end

  it 'arquiva e reativa' do
    patch "#{base}/#{honorario.id}", params: { archived: true }, headers: admin.create_new_auth_token, as: :json

    expect(honorario.reload.archived).to be(true)
  end

  it 'reordena' do
    ids = account.lost_reasons.ids.reverse
    post "#{base}/reorder", params: { ids: ids }, headers: admin.create_new_auth_token, as: :json

    expect(account.lost_reasons.reload.ids).to eq(ids)
  end

  it 'excluir sem uso apaga; com uso arquiva', :aggregate_failures do
    novo = account.lost_reasons.create!(name: 'Já tem advogado')
    create(:lead, account: account, lead_stage: perdido, lost_reason: 'Honorário')

    delete "#{base}/#{novo.id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to eq('resultado' => 'excluido')
    delete "#{base}/#{honorario.id}", headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body).to eq('resultado' => 'arquivado')
    expect(honorario.reload.archived).to be(true)
  end

  it 'a ficha do lead (lead_config) só oferece os motivos ativos e manda o formato do motivo', :aggregate_failures do
    honorario.update!(archived: true)

    get "/api/v1/accounts/#{account.id}/lead_config", headers: admin.create_new_auth_token, as: :json

    expect(response.parsed_body['lost_reasons'].pluck('name')).not_to include('Honorário')
    expect(response.parsed_body['lost_reason_formato']).to eq('outro' => 'Outro', 'separador' => ' — ')
  end
end
