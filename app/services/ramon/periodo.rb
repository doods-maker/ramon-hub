# Períodos das telas de número (Resultados: Painel do time, SLA; Inteligência: Visão geral, Execuções, Uso e custo):
# hoje, 7 e 30 dias, semana, mês corrente e mês passado, no fuso do escritório, e o anterior de cada um — um passo
# atrás, cortado no mesmo ponto do atual (regra "período e variação" do docs/regras-de-design.md).
module Ramon::Periodo
  module_function

  TIME_ZONE = Ramon::Expediente::TIME_ZONE
  TODOS = %w[hoje semana mes mes_passado].freeze
  # 7 e 30 dias (Inteligência): do começo do dia de 6 (29) dias atrás até o fim de hoje.
  DIAS = { '7d' => 6, '30d' => 29 }.freeze
  CHAVES = (TODOS + DIAS.keys).freeze
  PASSO = { 'hoje' => 1.day, 'semana' => 1.week, '7d' => 7.days, '30d' => 30.days }.freeze

  def intervalo(periodo, agora = Time.current)
    local = agora.in_time_zone(TIME_ZONE)
    case periodo
    when 'hoje' then local.beginning_of_day...(local.beginning_of_day + 1.day)
    when 'semana' then local.beginning_of_week...(local.beginning_of_week + 1.week)
    when *DIAS.keys then (local - DIAS.fetch(periodo).days).beginning_of_day...(local.beginning_of_day + 1.day)
    else
      inicio = (periodo == 'mes_passado' ? local.prev_month : local).beginning_of_month
      inicio...(inicio + 1.month)
    end
  end

  # 1–18/nov 14h → 1–18/out 14h; mês passado (fechado) → o mês antes dele inteiro.
  def anterior(periodo, agora = Time.current)
    atual = intervalo(periodo, agora)
    passo = PASSO.fetch(periodo, 1.month)
    (atual.begin - passo)...([atual.end, agora].min - passo)
  end

  # A chave da tela se é válida; senão o padrão (nil = "sem período", a lista inteira).
  def chave(valor, padrao: nil) = CHAVES.include?(valor) ? valor : padrao

  # O intervalo de uma chave da tela, ou nil quando não há período (filtro "Todo o período").
  def faixa(valor) = chave(valor) && intervalo(valor)
end
