require 'rails_helper'

RSpec.describe 'Ramon Prescription Radar API', type: :request do
  let(:account) { create(:account) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_prescription_radar" }
  let(:active_stage) { account.lead_stages.find_by(is_won: false, is_lost: false) }
  let(:lost_stage) { account.lead_stages.find_by(is_lost: true) }

  # O radar segue a visibilidade do lead (LeadPolicy::Scope): quem tem visão total do funil vê a base inteira.
  before { create(:team_member, team: create(:team, account: account, name: 'comercial'), user: agent) }

  it 'quem não vê o lead não o recebe no radar' do
    create(:lead, account: account, lead_stage: active_stage, dcb_em: 65.months.ago.to_date, benefit_monthly_value: 1000)

    get url, headers: create(:user, account: account, role: :agent).create_new_auth_token, as: :json

    expect(response.parsed_body['items']).to eq([])
  end

  it 'ordena por sangramento e soma o resumo (incluindo lead perdido)' do
    big = create(:lead, account: account, lead_stage: lost_stage, dcb_em: 70.months.ago.to_date, benefit_monthly_value: 2000)
    small = create(:lead, account: account, lead_stage: active_stage, dcb_em: 65.months.ago.to_date, benefit_monthly_value: 1000)
    risk = create(:lead, account: account, lead_stage: active_stage, dcb_em: 58.months.ago.to_date, benefit_monthly_value: 500)

    get url, headers: agent.create_new_auth_token, as: :json

    expect(response).to have_http_status(:success)
    body = response.parsed_body
    expect(body['items'].pluck('lead_id')).to eq([big.id, small.id, risk.id])
    expect(body['items'].first).to include('is_lost' => true, 'lost_installments' => 10, 'monthly_value' => 2000.0)
    expect(body['summary']).to include('bleeding_monthly' => 3000.0, 'bleeding_count' => 2)
    expect(body['summary']).to include('at_risk_90d_monthly' => 500.0, 'at_risk_90d_count' => 1)
  end

  it 'exclui ganhos com docs completos, caso de cálculo, sem DCB e quem consumiu menos da metade do prazo' do
    won_stage = account.lead_stages.find_by(is_won: true)
    ganho = create(:lead, account: account, lead_stage: won_stage, dcb_em: 70.months.ago.to_date, benefit_monthly_value: 900)
    ganho.update_columns(docs_completos_em: 1.day.ago) # rubocop:disable Rails/SkipsModelValidations
    create(:lead, account: account, lead_stage: active_stage, dcb_em: 70.months.ago.to_date, source: Lead::FONTE_CALCULO)
    create(:lead, account: account, lead_stage: active_stage, dcb_em: 10.months.ago.to_date)
    create(:lead, account: account, lead_stage: active_stage)
    kept = create(:lead, account: account, lead_stage: active_stage, dcb_em: 40.months.ago.to_date)

    get url, headers: agent.create_new_auth_token, as: :json

    body = response.parsed_body
    expect(body['items'].pluck('lead_id')).to eq([kept.id])
    expect(body['items'].first['months_to_cliff']).to eq(20)
    expect(body['items'].first['pct_consumed']).to be_within(0.01).of(0.66)
    expect(body['summary']).to include('bleeding_count' => 0, 'at_risk_90d_count' => 0)
  end

  it 'inclui cliente (ganho) ainda juntando documentos, marcado como cliente', :aggregate_failures do
    won_stage = account.lead_stages.find_by(is_won: true)
    cliente = create(:lead, account: account, lead_stage: won_stage, dcb_em: 62.months.ago.to_date, benefit_monthly_value: 900)

    get url, headers: agent.create_new_auth_token, as: :json

    item = response.parsed_body['items'].first
    expect(item).to include('lead_id' => cliente.id, 'is_client' => true, 'lost_installments' => 2)
    expect(response.parsed_body['summary']).to include('bleeding_count' => 1)
  end

  describe 'POST resgate (campanha de resgate)' do
    let(:admin) { create(:user, account: account, role: :administrator) }

    it 'gestor etiqueta resgate-prescricao em TODOS os contatos com WhatsApp do radar, sem olhar a flag do hub', :aggregate_failures do
      com_whatsapp = %w[+5548999000001 +5548999000002].map { |fone| create(:contact, account: account, phone_number: fone) }
      sem_whatsapp = create(:contact, account: account, phone_number: nil)
      [*com_whatsapp, sem_whatsapp].each do |contact|
        create(:lead, account: account, lead_stage: active_stage, contact: contact, dcb_em: 62.months.ago.to_date)
      end
      stub_const('Api::V1::Accounts::RamonPrescriptionRadarController::LIST_LIMIT', 1)

      get url, headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['summary']).to include('rescue_count' => 2, 'total_count' => 3)

      post "#{url}/resgate", headers: admin.create_new_auth_token, as: :json

      expect(response.parsed_body).to include('label' => 'resgate-prescricao', 'count' => 2)
      expect(account.labels.pluck(:title)).to include('resgate-prescricao')
      expect(com_whatsapp.map { |c| c.reload.label_list }).to all(include('resgate-prescricao'))
      expect(sem_whatsapp.reload.label_list).to be_empty
    end

    it 'agente não etiqueta a base' do
      post "#{url}/resgate", headers: agent.create_new_auth_token, as: :json

      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'Ramon Pos Venda API' do
    let(:url) { "/api/v1/accounts/#{account.id}/ramon_pos_venda" }
    let(:won_stage) { account.lead_stages.find_by(is_won: true) }

    it 'separa ganhos com doc pendente dos concluidos, e ganho sem item de documento na tese fica fora' do
      thesis = create(:thesis, account: account)
      doc_item = create(:thesis_item, thesis: thesis, section: 'documento')

      pendente = create(:lead, account: account, lead_stage: won_stage, thesis: thesis)
      concluido = create(:lead, account: account, lead_stage: won_stage, thesis: thesis,
                                custom_attributes: { 'doc_status' => { doc_item.id.to_s => 'recebido' } })

      thesis_sem_documento = create(:thesis, account: account)
      create(:thesis_item, thesis: thesis_sem_documento, section: 'colheita')
      fora = create(:lead, account: account, lead_stage: won_stage, thesis: thesis_sem_documento)

      get url, headers: agent.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      body = response.parsed_body
      expect(body['pendentes'].pluck('id')).to eq([pendente.id])
      expect(body['pendentes'].first).to include('docs_received' => 0, 'docs_total' => 1)
      expect(body['pendentes'].first['docs_pendentes']).to contain_exactly(include('id' => doc_item.id, 'status' => 'pendente'))
      expect(body['concluidos'].pluck('id')).to eq([concluido.id])
      expect(body['concluidos_total']).to eq(1)
      expect((body['pendentes'] + body['concluidos']).pluck('id')).not_to include(fora.id)
    end

    # FU-24: o concluído com carimbo vem do SQL; o de antes do carimbo (docs completos sem docs_completos_em) ainda conta.
    it 'concluídos somam os carimbados e os de antes do carimbo, do ganho mais novo ao mais antigo', :aggregate_failures do
      thesis = create(:thesis, account: account)
      doc_item = create(:thesis_item, thesis: thesis, section: 'documento')
      recebido = { 'doc_status' => { doc_item.id.to_s => 'recebido' } }
      carimbado = create(:lead, account: account, lead_stage: won_stage, thesis: thesis, custom_attributes: recebido)
      antigo = create(:lead, account: account, lead_stage: won_stage, thesis: thesis, custom_attributes: recebido)
      carimbado.update_columns(won_at: 2.days.ago) # rubocop:disable Rails/SkipsModelValidations
      antigo.update_columns(won_at: 1.day.ago, docs_completos_em: nil) # rubocop:disable Rails/SkipsModelValidations

      get url, headers: agent.create_new_auth_token, as: :json

      body = response.parsed_body
      expect(carimbado.reload.docs_completos_em).to be_present
      expect(body['concluidos'].pluck('id')).to eq([antigo.id, carimbado.id])
      expect(body['concluidos_total']).to eq(2)
      expect(body['pendentes']).to be_empty
    end

    it 'item de documento novo na tese apaga o carimbo: o lead volta a pendente', :aggregate_failures do
      thesis = create(:thesis, account: account)
      doc_item = create(:thesis_item, thesis: thesis, section: 'documento')
      lead = create(:lead, account: account, lead_stage: won_stage, thesis: thesis,
                           custom_attributes: { 'doc_status' => { doc_item.id.to_s => 'recebido' } })
      expect(lead.reload.docs_completos_em).to be_present

      create(:thesis_item, thesis: thesis, section: 'documento')
      get url, headers: agent.create_new_auth_token, as: :json

      expect(lead.reload.docs_completos_em).to be_nil
      expect(response.parsed_body['pendentes'].pluck('id')).to eq([lead.id])
      expect(response.parsed_body['concluidos_total']).to eq(0)
    end

    it 'tese que perdeu todos os itens de documento não conta como concluído', :aggregate_failures do
      thesis = create(:thesis, account: account)
      doc_item = create(:thesis_item, thesis: thesis, section: 'documento')
      create(:lead, account: account, lead_stage: won_stage, thesis: thesis,
                    custom_attributes: { 'doc_status' => { doc_item.id.to_s => 'recebido' } })
      doc_item.destroy!

      get url, headers: agent.create_new_auth_token, as: :json

      body = response.parsed_body
      expect(body['concluidos']).to be_empty
      expect(body['concluidos_total']).to eq(0)
      expect(body['pendentes']).to be_empty
    end

    it 'ordena os pendentes por urgência de prescrição: sangrando (maior valor) → prazo curto → sem DCB' do
      thesis = create(:thesis, account: account)
      create(:thesis_item, thesis: thesis, section: 'documento')
      pendente = ->(**attrs) { create(:lead, account: account, lead_stage: won_stage, thesis: thesis, **attrs) }
      sem_dcb = pendente.call
      prazo_curto = pendente.call(dcb_em: 58.months.ago.to_date)
      sangra_pouco = pendente.call(dcb_em: 62.months.ago.to_date, benefit_monthly_value: 500)
      sangra_muito = pendente.call(dcb_em: 61.months.ago.to_date, benefit_monthly_value: 2000)

      get url, headers: agent.create_new_auth_token, as: :json

      expect(response.parsed_body['pendentes'].pluck('id')).to eq([sangra_muito.id, sangra_pouco.id, prazo_curto.id, sem_dcb.id])
    end

    it 'lista os ganhos sem tese à parte (defina a tese), fora de pendentes e concluídos', :aggregate_failures do
      sem_tese = create(:lead, account: account, lead_stage: won_stage)
      create(:lead, account: account, lead_stage: account.lead_stages.find_by(is_won: false, is_lost: false))

      get url, headers: agent.create_new_auth_token, as: :json

      body = response.parsed_body
      expect(body['sem_tese'].pluck('id')).to eq([sem_tese.id])
      expect((body['pendentes'] + body['concluidos']).pluck('id')).to be_empty
    end
  end
end
