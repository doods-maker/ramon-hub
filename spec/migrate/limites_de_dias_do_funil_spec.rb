require 'rails_helper'
require Rails.root.join('db/migrate/20261225200000_limites_de_dias_do_funil.rb')

RSpec.describe LimitesDeDiasDoFunil do
  let(:account) { create(:account) }
  let(:qualificacao) { account.lead_stages.find_by!(label: 'fase-qualificacao') }
  let(:assinatura) { account.lead_stages.find_by!(label: 'fase-assinatura') }

  before { qualificacao.update!(stalled_after_days: 3) }

  def rodar(direcao)
    ActiveRecord::Migration.suppress_messages { described_class.new.public_send(direcao) }
  end

  it 'troca o valor de fábrica, respeita o que foi mudado à mão e volta' do
    assinatura.update!(stalled_after_days: 9)

    rodar(:up)
    expect([qualificacao, assinatura].map { |e| e.reload.stalled_after_days }).to eq([5, 9])

    rodar(:down)
    expect(qualificacao.reload.stalled_after_days).to eq(3)
  end
end
