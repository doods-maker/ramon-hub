require 'rails_helper'

# Calendário dos avisos ao time (SLA do 1º contato e da próxima resposta): segunda a sexta, 07h00–20h59 de SP.
# 07/12/2026 = segunda; 11/12 = sexta; 12 e 13 = sábado e domingo; 14 = segunda.
RSpec.describe Ramon::Expediente do
  def described_class = Ramon::Expediente
  def sp(texto) = ActiveSupport::TimeZone['America/Sao_Paulo'].parse(texto)

  it 'no_expediente? vale das 07h00 às 20h59', :aggregate_failures do
    expect(described_class.no_expediente?(sp('2026-12-07 07:00'))).to be(true)
    expect(described_class.no_expediente?(sp('2026-12-07 20:59'))).to be(true)
    expect(described_class.no_expediente?(sp('2026-12-07 21:00'))).to be(false)
    expect(described_class.no_expediente?(sp('2026-12-07 06:59'))).to be(false)
  end

  it 'no fim de semana não é expediente; segunda 07h já é', :aggregate_failures do
    expect(described_class.no_expediente?(sp('2026-12-12 10:00'))).to be(false)
    expect(described_class.no_expediente?(sp('2026-12-13 10:00'))).to be(false)
    expect(described_class.no_expediente?(sp('2026-12-14 07:00'))).to be(true)
  end

  describe '.prazo_no_expediente' do
    it 'dentro do expediente soma direto' do
      expect(described_class.prazo_no_expediente(sp('2026-12-07 10:00'), 30)).to eq(sp('2026-12-07 10:30'))
    end

    it 'o que sobra da noite passa para as 07h do dia seguinte' do
      expect(described_class.prazo_no_expediente(sp('2026-12-07 20:50'), 30)).to eq(sp('2026-12-08 07:20'))
    end

    it 'mensagem da madrugada começa a contar às 07h' do
      expect(described_class.prazo_no_expediente(sp('2026-12-08 02:00'), 30)).to eq(sp('2026-12-08 07:30'))
    end

    it 'sexta 20h50 + 30 min cai na segunda 07h20' do
      expect(described_class.prazo_no_expediente(sp('2026-12-11 20:50'), 30)).to eq(sp('2026-12-14 07:20'))
    end

    it 'mensagem de sábado ou domingo começa a contar na segunda às 07h', :aggregate_failures do
      expect(described_class.prazo_no_expediente(sp('2026-12-12 15:00'), 30)).to eq(sp('2026-12-14 07:30'))
      expect(described_class.prazo_no_expediente(sp('2026-12-13 23:00'), 5)).to eq(sp('2026-12-14 07:05'))
    end
  end

  describe '.minutos_no_expediente' do
    it 'conta só o que cai entre 07h e 21h', :aggregate_failures do
      expect(described_class.minutos_no_expediente(sp('2026-12-07 10:00'), sp('2026-12-07 10:45'))).to eq(45.0)
      expect(described_class.minutos_no_expediente(sp('2026-12-07 20:30'), sp('2026-12-08 07:10'))).to eq(40.0)
      expect(described_class.minutos_no_expediente(sp('2026-12-07 23:00'), sp('2026-12-08 06:00'))).to eq(0.0)
    end

    it 'o fim de semana não conta: sexta 20h30 → segunda 07h10 = 40 min', :aggregate_failures do
      expect(described_class.minutos_no_expediente(sp('2026-12-11 20:30'), sp('2026-12-14 07:10'))).to eq(40.0)
      expect(described_class.minutos_no_expediente(sp('2026-12-12 08:00'), sp('2026-12-13 20:00'))).to eq(0.0)
    end
  end
end
