# Períodos dos painéis de Resultados (Painel do time, SLA): hoje, semana, mês corrente e mês passado, no fuso do
# escritório, e o anterior de cada um — um passo atrás, cortado no mesmo ponto do atual (regra "período e variação"
# do docs/regras-de-design.md).
module Ramon::Periodo
  module_function

  TIME_ZONE = Ramon::Expediente::TIME_ZONE
  TODOS = %w[hoje semana mes mes_passado].freeze
  PASSO = { 'hoje' => 1.day, 'semana' => 1.week }.freeze

  def intervalo(periodo, agora = Time.current)
    local = agora.in_time_zone(TIME_ZONE)
    case periodo
    when 'hoje' then local.beginning_of_day...(local.beginning_of_day + 1.day)
    when 'semana' then local.beginning_of_week...(local.beginning_of_week + 1.week)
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
end
