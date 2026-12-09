require 'rails_helper'

RSpec.describe LeadResumoIa do
  let(:account) { create(:account) }
  let!(:lead) { create(:lead, account: account, custom_attributes: { 'temperatura' => { 'nivel' => 'quente' } }) }

  it 'grava só a sub-chave resumo_ia, sem pisar nas outras chaves nem disparar o update do lead', :aggregate_failures do
    allow(Rails.configuration.dispatcher).to receive(:dispatch)
    freeze_time do
      lead.gravar_resumo_ia!('resumo', autor: 'Fulana')
      attrs = lead.reload.custom_attributes
      expect(attrs['resumo_ia']).to eq('texto' => 'resumo', 'em' => Time.current.iso8601, 'autor' => 'Fulana')
      expect(attrs['temperatura']).to eq('nivel' => 'quente')
    end
    expect(Rails.configuration.dispatcher).not_to have_received(:dispatch)
  end
end
