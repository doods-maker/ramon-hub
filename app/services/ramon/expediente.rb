# Calendário dos avisos ao time (dono único): SLA do 1º contato, SLA da próxima resposta, relatório de SLA e janela
# do WhatsApp. Segunda a sexta, horas cheias 07h00–20h59 de São Paulo (decisão do Eduardo, 09/12/2026): fora disso
# não sai aviso nem conta estouro, e o relógio volta a correr na abertura seguinte (sexta 20h50 + 30 min = segunda
# 07h20). A IA segue atendendo no fim de semana; isso não muda aqui. Mudar o calendário é aqui e só aqui.
# Difere do horário comercial (Ramon::HorarioComercial, seg–sex 8h30–18h, da IA e do Painel do time) de propósito.
module Ramon::Expediente
  module_function

  TIME_ZONE = 'America/Sao_Paulo'.freeze
  HORAS = (7..20)
  DIAS = (1..5) # Date#wday: segunda a sexta

  def no_expediente?(momento = Time.current)
    local = momento.in_time_zone(TIME_ZONE)
    DIAS.cover?(local.wday) && HORAS.cover?(local.hour)
  end

  # `inicio` + `minutos` contados só dentro do expediente (o que sobra da noite passa para a abertura seguinte).
  def prazo_no_expediente(inicio, minutos)
    momento = inicio.in_time_zone(TIME_ZONE)
    restante = minutos * 60.0
    loop do
      abre, fecha = janela(momento.to_date)
      if abre
        momento = [momento, abre].max
        livre = fecha - momento
        return momento + restante if restante < livre

        restante -= [livre, 0].max
      end
      momento = (momento.to_date + 1).in_time_zone(TIME_ZONE)
    end
  end

  # Minutos (Float) de [inicio, fim] que caem no expediente.
  def minutos_no_expediente(inicio, fim)
    return 0.0 if fim <= inicio

    (inicio.in_time_zone(TIME_ZONE).to_date..fim.in_time_zone(TIME_ZONE).to_date).sum do |dia|
      abre, fecha = janela(dia)
      abre ? [[fecha, fim].min - [abre, inicio].max, 0].max / 60.0 : 0.0
    end
  end

  # [abre, fecha) do dia; nil no fim de semana.
  def janela(dia)
    return unless DIAS.cover?(dia.wday)

    zona = ActiveSupport::TimeZone[TIME_ZONE]
    [zona.local(dia.year, dia.month, dia.day, HORAS.first), zona.local(dia.year, dia.month, dia.day, HORAS.last + 1)]
  end
end
