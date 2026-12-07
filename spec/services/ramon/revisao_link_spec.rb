require 'rails_helper'

RSpec.describe Ramon::RevisaoLink do
  let(:account) { create(:account) }
  let(:peca) { create(:peca, account: account) }
  let(:slot) { create(:conteudo_slot, account: account) }

  around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

  it 'gera link com token de 43 caracteres e prazo de 14 dias', :aggregate_failures do
    url = described_class.gerar(peca)
    token = url.delete_prefix('https://hub.test/r/')

    expect(token.size).to eq 43
    expect(peca.reload.revisao_token).to eq token
    expect(peca.revisao_expira_em).to be_within(1.minute).of(14.days.from_now)
  end

  it 'gera também para o roteiro (slot) e acha de volta' do
    token = described_class.gerar(slot).split('/').last

    expect(described_class.achar(token)).to eq slot
  end

  it 'gerar de novo troca o token (o antigo não acha)', :aggregate_failures do
    antigo = described_class.gerar(peca).split('/').last
    novo = described_class.gerar(peca).split('/').last

    expect(described_class.achar(antigo)).to be_nil
    expect(described_class.achar(novo)).to eq peca
  end

  it 'achar é nil para vazio, expirado, peça publicada ou reprovada', :aggregate_failures do
    token = described_class.gerar(peca).split('/').last

    expect(described_class.achar(nil)).to be_nil
    expect(described_class.achar('')).to be_nil
    expect(described_class.achar('   ')).to be_nil
    expect(described_class.achar(token[0..-2])).to be_nil
    %w[publicado reprovado].each do |status|
      peca.update_columns(status: status) # rubocop:disable Rails/SkipsModelValidations
      expect(described_class.achar(token)).to be_nil
    end
    peca.update_columns(status: 'rascunho', revisao_expira_em: 1.minute.ago) # rubocop:disable Rails/SkipsModelValidations
    expect(described_class.achar(token)).to be_nil
  end

  it 'achar ignora o story (peça tipo story)' do
    story = create(:peca, account: account, tipo: 'story')
    token = described_class.gerar(story).split('/').last

    expect(described_class.achar(token)).to be_nil
  end

  it 'gerar não mexe no updated_at da peça' do
    antes = peca.reload.updated_at

    travel_to(1.hour.from_now) { described_class.gerar(peca) }

    expect(peca.reload.updated_at).to eq antes
  end
end
