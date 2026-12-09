require 'rails_helper'

# Período das telas de número (IA-09): Hoje · 7 dias · 30 dias · Mês no fuso de Brasília, e o anterior
# cortado no mesmo momento, para a variação ser justa.
RSpec.describe Ramon::Periodo do
  let(:zona) { Time.find_zone!('America/Sao_Paulo') }

  around { |exemplo| travel_to(zona.local(2026, 12, 9, 15, 30)) { exemplo.run } }

  it '7 dias vai do começo do dia de 6 dias atrás até agora; o anterior é a semana antes, até a mesma hora', :aggregate_failures do
    periodo = described_class.new('7d')

    expect(periodo.chave).to eq('7d')
    expect(periodo.atual.begin).to eq(zona.local(2026, 12, 3))
    expect(periodo.anterior.begin).to eq(zona.local(2026, 11, 26))
    expect(periodo.anterior.end).to eq(zona.local(2026, 12, 2, 15, 30))
    expect(periodo.anterior).to be_exclude_end
  end

  it 'mês vai do dia 1; hoje vai da meia-noite de Brasília', :aggregate_failures do
    expect(described_class.new('mes').atual.begin).to eq(zona.local(2026, 12, 1))
    expect(described_class.new('mes').anterior.begin).to eq(zona.local(2026, 11, 1))
    expect(described_class.new('hoje').atual.begin).to eq(zona.local(2026, 12, 9))
    expect(described_class.new('hoje').anterior.end).to eq(zona.local(2026, 12, 8, 15, 30))
  end

  it 'chave desconhecida cai no padrão' do
    expect(described_class.new('xyz', padrao: '30d').chave).to eq('30d')
  end
end
