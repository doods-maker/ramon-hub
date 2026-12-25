require 'rails_helper'

RSpec.describe 'Filas do Funil', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:aberta) { account.lead_stages.find_by(is_won: false, is_lost: false) }
  let(:perdida) { account.lead_stages.find_by(is_lost: true) }

  def pegar(caminho, user = admin)
    get "/api/v1/accounts/#{account.id}/#{caminho}", headers: user.create_new_auth_token, as: :json
    response.parsed_body
  end

  def prescrevendo!(etapa, meses, valor)
    create(:lead, account: account, lead_stage: etapa, dcb_em: meses.months.ago.to_date, benefit_monthly_value: valor)
  end

  it 'os contadores vêm no formato do quadro' do
    prescrevendo!(aberta, 65, 1000)

    expect(pegar('ramon_filas')).to eq(
      'prescrevendo' => { 'total' => 1, 'mensal_prescrevendo' => 1000.0, 'mensal_em_risco' => 0.0, 'contatos_resgate' => 0 },
      'falta_documento' => { 'total' => 0 }, 'para_validar' => { 'total' => 0, 'visivel' => true }
    )
  end

  it 'quem não vê o lead não o conta nem o lista', :aggregate_failures do
    prescrevendo!(aberta, 65, 1000)
    agente = create(:user, account: account, role: :agent)

    expect(pegar('ramon_filas', agente)['prescrevendo']).to include('total' => 0, 'mensal_prescrevendo' => 0.0)
    expect(pegar('leads?fila=prescrevendo', agente)['payload']).to eq([])
  end

  it 'o índice devolve a fila na ordem dela, com o perdido há mais de 90 dias', :aggregate_failures do
    menor = prescrevendo!(aberta, 65, 1000)
    maior = prescrevendo!(perdida, 70, 2000)
    maior.update_columns(lost_at: 120.days.ago, stage_entered_at: 120.days.ago) # rubocop:disable Rails/SkipsModelValidations
    create(:lead, account: account, lead_stage: aberta)

    corpo = pegar('leads?fila=prescrevendo')

    expect(corpo['payload'].pluck('id')).to eq([maior.id, menor.id])
    expect(corpo['meta']).to include('total_quadro' => 3)
  end

  it 'fila desconhecida devolve lista vazia' do
    create(:lead, account: account, lead_stage: aberta)

    expect(pegar('leads?fila=xyz')['payload']).to eq([])
  end
end
