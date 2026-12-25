require 'rails_helper'

RSpec.describe 'Ramon Prescription Radar API', type: :request do
  let(:account) { create(:account) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_prescription_radar/resgate" }
  let(:etapa) { account.lead_stages.find_by(is_won: false, is_lost: false) }

  it 'gestor etiqueta resgate-prescricao em todos os contatos com WhatsApp da fila, sem olhar a flag do hub', :aggregate_failures do
    com_whatsapp = %w[+5548999000001 +5548999000002].map { |fone| create(:contact, account: account, phone_number: fone) }
    sem_whatsapp = create(:contact, account: account, phone_number: nil)
    [*com_whatsapp, com_whatsapp.first, sem_whatsapp].each do |contact|
      create(:lead, account: account, lead_stage: etapa, contact: contact, dcb_em: 62.months.ago.to_date)
    end

    post url, headers: create(:user, account: account, role: :administrator).create_new_auth_token, as: :json

    expect(response.parsed_body).to include('label' => 'resgate-prescricao', 'count' => 2)
    expect(account.labels.pluck(:title)).to include('resgate-prescricao')
    expect(com_whatsapp.map { |c| c.reload.label_list }).to all(include('resgate-prescricao'))
    expect(sem_whatsapp.reload.label_list).to be_empty
  end

  it 'agente não etiqueta a base' do
    post url, headers: create(:user, account: account, role: :agent).create_new_auth_token, as: :json

    expect(response).to have_http_status(:unauthorized)
  end
end
