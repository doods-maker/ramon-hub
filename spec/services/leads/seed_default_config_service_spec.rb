require 'rails_helper'

RSpec.describe Leads::SeedDefaultConfigService do
  let(:account) { create(:account) }

  it 'semeia 9 etapas e 3 prioridades, idempotente' do
    described_class.new(account).perform
    described_class.new(account).perform # idempotência

    expect(account.lead_stages.count).to eq(9)
    expect(account.lead_priorities.count).to eq(3)
    expect(account.lead_stages.find_by(name: 'Fechado')).to be_is_won
    expect(account.lead_stages.find_by(name: 'Perdido')).to be_is_lost
  end

  it 'Assinatura (roxa) logo depois de Negociação; as duas reuniões em índigo', :aggregate_failures do
    described_class.new(account).perform
    expect(account.lead_stages.map(&:label)).to eq(%w[fase-novo fase-qualificacao fase-reuniao-agendada fase-reuniao-realizada
                                                      fase-negociacao fase-assinatura fase-ultima-chance fase-fechado fase-perdido])
    expect(account.lead_stages.find_by(label: 'fase-assinatura')).to have_attributes(name: 'Assinatura', color: '#8b5cf6', is_won: false)
    expect(account.lead_stages.where(label: %w[fase-reuniao-agendada fase-reuniao-realizada]).pluck(:color).uniq).to eq(['#6366f1'])
  end

  it 'grava a label canônica em cada etapa semeada' do
    account = create(:account)
    expect(account.lead_stages.find_by(name: 'Novo').label).to eq('fase-novo')
    expect(account.lead_stages.find_by(name: 'Qualificação').label).to eq('fase-qualificacao')
    expect(account.lead_stages.find_by(name: 'Última chance').label).to eq('fase-ultima-chance')
  end

  it 'NÃO cria Labels fase-* no seed (criadas sob demanda no StageLabelSync)' do
    account = create(:account)
    expect(account.labels.where('title LIKE ?', 'fase-%')).to be_empty
  end

  it 'é idempotente (re-rodar não duplica etapas)' do
    account = create(:account)
    expect { described_class.new(account).perform }.not_to(change { account.lead_stages.count })
  end

  it 'grava a cor de cada etapa a partir de STAGES' do
    described_class.new(account).perform
    novo = account.lead_stages.find_by(name: 'Novo')
    fechado = account.lead_stages.find_by(name: 'Fechado')
    expect(novo.color).to eq('#6b7280')
    expect(fechado.color).to eq('#22c55e')
  end

  it 'faz backfill da cor ao re-rodar quando a etapa está sem cor' do
    described_class.new(account).perform
    novo = account.lead_stages.find_by(name: 'Novo')
    novo.update!(color: nil)
    described_class.new(account).perform
    expect(novo.reload.color).to eq('#6b7280')
  end

  it 'semeia as 5 teses de incapacidade, as 4 trabalhistas, a de isenção de IR e a de salário-maternidade, com mais de 60 itens de playbook' do
    expect(account.theses.count).to eq(11)
    expect(ThesisItem.where(thesis: account.theses).count).to be > 60
  end

  it 'semeia a tese de auxílio-acidente com suas seções' do
    tese = account.theses.find_by(name: 'Auxílio-acidente (B36)')
    expect(tese.thesis_items.pluck(:section).uniq).to match_array(ThesisItem::SECTIONS)
  end

  {
    'Auxílio-acidente (B36)' => { pct: 30, n: 3, min: 3, base: 'sm' },
    'Auxílio por incapacidade temporária (auxílio-doença / B31)' => { pct: 30, n: nil, min: 1, base: 'sb' },
    'Aposentadoria por incapacidade permanente (invalidez / B32)' => { pct: 30, n: nil, min: 3, base: 'sb' },
    'Trabalhista — rescisão indireta' => { pct: 30, n: nil, min: nil, base: nil }
  }.each do |nome, v|
    it "seeda a linha JUR-02 de #{nome}" do
      tese = account.theses.find_by!(name: nome)
      expect(tese).to have_attributes(honorario_percentual: v[:pct], honorario_n_mensalidades: v[:n],
                                      honorario_minimo_qtd: v[:min], honorario_minimo_base: v[:base],
                                      honorario_na_tabela: true)
    end
  end

  ['BPC/LOAS (idoso ou pessoa com deficiência)', 'Acréscimo de 25% (grande invalidez)', 'Isenção de IR por doença grave',
   'Salário-maternidade'].each do |nome|
    it "deixa #{nome} fora da tabela, sem honorário" do
      tese = account.theses.find_by!(name: nome)
      expect(tese).to have_attributes(honorario_percentual: nil, honorario_n_mensalidades: nil, honorario_na_tabela: false)
    end
  end

  it 'preenche o honorário no re-seed quando a tese existente está com os dois campos nulos' do
    tese = account.theses.find_by!(name: 'Auxílio por incapacidade temporária (auxílio-doença / B31)')
    tese.update!(honorario_percentual: nil, honorario_n_mensalidades: nil)

    described_class.new(account).perform

    expect(tese.reload.honorario_percentual).to eq(30)
    expect(tese.honorario_n_mensalidades).to be_nil
  end

  it 'NÃO sobrescreve honorário customizado da tese no re-seed' do
    tese = account.theses.find_by!(name: 'BPC/LOAS (idoso ou pessoa com deficiência)')
    tese.update!(honorario_percentual: 25, honorario_n_mensalidades: 2)

    described_class.new(account).perform

    expect(tese.reload.honorario_percentual).to eq(25)
    expect(tese.reload.honorario_n_mensalidades).to eq(2)
  end

  it 'é idempotente ao rodar o seed de teses 2x (não duplica teses)' do
    expect { described_class.new(account).perform }.not_to(change { account.theses.count })
  end

  it 'é idempotente ao rodar o seed de teses 2x (não duplica itens)' do
    expect { described_class.new(account).perform }.not_to(change { ThesisItem.where(thesis: account.theses).count })
  end

  it 'semeia 1 agente de triagem Claude e é idempotente' do
    expect(account.triage_agents.count).to eq(1)
    expect(account.triage_agents.first.provider).to eq('anthropic')
    expect { described_class.new(account).perform }.not_to(change { account.triage_agents.count })
  end
end
