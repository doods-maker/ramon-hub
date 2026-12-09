require 'rails_helper'

# Só as contas de expediente do SLA da próxima resposta (07h00–20h59 de São Paulo, todo dia).
RSpec.describe Ramon::Cadencia do
  def described_class = Ramon::Cadencia
  def sp(texto) = ActiveSupport::TimeZone['America/Sao_Paulo'].parse(texto)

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
  end

  describe '.minutos_no_expediente' do
    it 'conta só o que cai entre 07h e 21h', :aggregate_failures do
      expect(described_class.minutos_no_expediente(sp('2026-12-07 10:00'), sp('2026-12-07 10:45'))).to eq(45.0)
      expect(described_class.minutos_no_expediente(sp('2026-12-07 20:30'), sp('2026-12-08 07:10'))).to eq(40.0)
      expect(described_class.minutos_no_expediente(sp('2026-12-07 23:00'), sp('2026-12-08 06:00'))).to eq(0.0)
    end
  end
end
