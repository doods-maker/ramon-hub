require 'rails_helper'

RSpec.describe Ramon::EtapaAssinatura do
  let(:account) { create(:account) }

  def labels = account.lead_stages.reload.map(&:label)

  before { account.lead_stages.find_by(label: described_class::LABEL)&.destroy! }

  it 'cria Assinatura aberta e roxa logo depois de Proposta, com Última chance em seguida', :aggregate_failures do
    etapa = described_class.criar!(account)

    expect(labels.index('fase-assinatura')).to eq(labels.index('fase-negociacao') + 1)
    expect(labels[labels.index('fase-assinatura') + 1]).to eq('fase-ultima-chance')
    expect(etapa).to have_attributes(name: 'Assinatura', color: '#8b5cf6', is_won: false, is_lost: false, nome_cliente: nil)
    expect(account.lead_stages.reload.map(&:position)).to eq((0...labels.size).to_a)
  end

  it 'grava o nome que o cliente lê só quando é passado' do
    expect(described_class.criar!(account, nome_cliente: 'Assinatura do contrato').nome_cliente).to eq('Assinatura do contrato')
  end

  it 'etapa já existente com o label: mantém nome, cor e nome para o cliente e volta para depois de Proposta', :aggregate_failures do
    antiga = account.lead_stages.create!(name: 'Contrato', label: 'fase-assinatura', color: '#123456', nome_cliente: 'X', position: 99)

    described_class.criar!(account, nome_cliente: 'Outro')

    expect(antiga.reload).to have_attributes(name: 'Contrato', color: '#123456', nome_cliente: 'X')
    expect(labels.index('fase-assinatura')).to eq(labels.index('fase-negociacao') + 1)
  end

  it 'etapa já existente marcada como ganho ou perda: volta a aberta', :aggregate_failures do
    antiga = account.lead_stages.create!(name: 'Contrato', label: 'fase-assinatura', is_won: true, position: 99)

    described_class.criar!(account)

    expect(antiga.reload).to have_attributes(is_won: false, is_lost: false)
  end

  it 'rodar de novo não duplica nem mexe na ordem' do
    described_class.criar!(account)
    antes = account.lead_stages.reload.map { |s| [s.id, s.position] }

    described_class.criar!(account)

    expect(account.lead_stages.reload.map { |s| [s.id, s.position] }).to eq(antes)
  end

  it 'conta sem Proposta (fase-negociacao): levanta e não cria nada' do
    account.lead_stages.find_by!(label: 'fase-negociacao').destroy!

    expect { described_class.criar!(account) }.to raise_error(ActiveRecord::RecordNotFound)
    expect(account.lead_stages.exists?(label: 'fase-assinatura')).to be(false)
  end

  it 'nome "Assinatura" já usado por etapa sem label: levanta e não cria outra' do
    account.lead_stages.create!(name: 'Assinatura', position: 50)

    expect { described_class.criar!(account) }.to raise_error(ActiveRecord::RecordInvalid)
    expect(account.lead_stages.exists?(label: 'fase-assinatura')).to be(false)
  end
end
