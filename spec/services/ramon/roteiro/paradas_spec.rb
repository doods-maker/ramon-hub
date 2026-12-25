require 'rails_helper'

RSpec.describe Ramon::Roteiro::Paradas do
  let(:account) { create(:account) }
  let(:thesis) { create(:thesis, account: account) }

  def lead(passo:, ultima:, desfecho: nil)
    roteiro = { 'tese_id' => thesis.id, 'passo' => passo, 'desfecho' => desfecho,
                'respostas' => { 'nome' => { 'valor' => 'x', 'em' => ultima.iso8601 } } }.compact
    create(:lead, account: account, thesis: thesis, custom_attributes: { 'roteiro' => roteiro })
  end

  it 'conta quem está há 3 dias sem responder, sobre todos os que começaram', :aggregate_failures do
    stub_const("#{described_class}::MINIMO", 4)
    lead(passo: 'sequela', ultima: 5.days.ago)
    lead(passo: 'sequela', ultima: 1.hour.ago)
    lead(passo: nil, ultima: 9.days.ago, desfecho: 'qualificado')
    create(:lead, account: account, thesis: thesis, custom_attributes: { 'roteiro' => { 'tese_id' => thesis.id, 'passo' => 'nome' } })
    expect(described_class.por_tese(account)).to eq({}) # quem não respondeu nada não conta

    lead(passo: 'laudo', ultima: 9.days.ago)
    expect(described_class.por_tese(account)).to eq(thesis.id => { 'sequela' => 25, 'laudo' => 25 })
  end
end
