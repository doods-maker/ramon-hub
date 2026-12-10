require 'rails_helper'

# Período das telas de número: as chaves da Inteligência (7d, 30d) entram no mesmo módulo dos painéis de
# Resultados (hoje, semana, mês, mês passado), no fuso de Brasília, com o anterior cortado no mesmo momento.
RSpec.describe Ramon::Periodo do
  let(:zona) { Time.find_zone!('America/Sao_Paulo') }
  let(:agora) { zona.local(2026, 12, 9, 15, 30) }

  it '7 dias vai do começo do dia de 6 dias atrás até o fim de hoje; o anterior é a semana antes, até a mesma hora',
     :aggregate_failures do
    atual = described_class.intervalo('7d', agora)
    anterior = described_class.anterior('7d', agora)

    expect(atual.begin).to eq(zona.local(2026, 12, 3))
    expect(atual.end).to eq(zona.local(2026, 12, 10))
    expect(anterior.begin).to eq(zona.local(2026, 11, 26))
    expect(anterior.end).to eq(zona.local(2026, 12, 2, 15, 30))
  end

  it '30 dias começa 29 dias atrás e anda 30 dias para o anterior', :aggregate_failures do
    expect(described_class.intervalo('30d', agora).begin).to eq(zona.local(2026, 11, 10))
    expect(described_class.anterior('30d', agora).begin).to eq(zona.local(2026, 10, 11))
  end

  it 'as chaves dos painéis seguem como antes (mês e hoje)', :aggregate_failures do
    expect(described_class.intervalo('mes', agora).begin).to eq(zona.local(2026, 12, 1))
    expect(described_class.anterior('mes', agora).end).to eq(zona.local(2026, 11, 9, 15, 30))
    expect(described_class.intervalo('hoje', agora).begin).to eq(zona.local(2026, 12, 9))
  end

  it 'chave inválida cai no padrão; sem período, a faixa é nil (lista inteira)', :aggregate_failures do
    expect(described_class.chave('xyz', padrao: '30d')).to eq('30d')
    expect(described_class.chave('7d', padrao: '30d')).to eq('7d')
    expect(described_class.faixa('')).to be_nil
    travel_to(agora) { expect(described_class.faixa('7d').begin).to eq(zona.local(2026, 12, 3)) }
  end
end
