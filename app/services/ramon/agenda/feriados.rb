# Feriados que tiram o dia da oferta de horários. Nacionais fixos + móveis datados (acrescentar a cada ano).
module Ramon::Agenda::Feriados
  module_function

  # data => chave do nome em ramon_feriados (config/locales/ramon.*.yml)
  NACIONAIS = {
    [1, 1] => :ano_novo, [4, 21] => :tiradentes, [5, 1] => :trabalho, [9, 7] => :independencia, [10, 12] => :aparecida,
    [11, 2] => :finados, [11, 15] => :republica, [11, 20] => :consciencia_negra, [12, 25] => :natal
  }.freeze
  MOVEIS = {
    '2026-02-16' => :carnaval, '2026-02-17' => :carnaval, '2026-04-03' => :sexta_santa, '2026-06-04' => :corpus_christi,
    '2027-02-08' => :carnaval, '2027-02-09' => :carnaval, '2027-03-26' => :sexta_santa, '2027-05-27' => :corpus_christi
  }.freeze
  # ponytail: Tubarão/SC — Eduardo informa as datas; ano novo = acrescentar móveis
  MUNICIPAIS = {}.freeze

  def feriado?(date) = chave(date).present?

  def chave(date) = NACIONAIS[[date.month, date.day]] || MOVEIS[date.iso8601] || MUNICIPAIS[date.iso8601]

  # { '2026-12-25' => 'Natal' }: os feriados do período, para a tela Agenda
  def do_periodo(inicio, fim)
    (inicio..fim).select { |dia| feriado?(dia) }.to_h { |dia| [dia.iso8601, I18n.t("ramon_feriados.#{chave(dia)}")] }
  end

  def dia_util?(dia) = !dia.on_weekend? && !feriado?(dia)

  def proximo_dia_util(dia)
    dia += 1
    dia += 1 until dia_util?(dia)
    dia
  end

  # não conta o primeiro dia
  def dias_uteis_entre(inicio, fim) = ((inicio + 1)..fim).count { |dia| dia_util?(dia) }
end
