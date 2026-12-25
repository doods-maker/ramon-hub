# Lembrete do prazo de validação no sino, chamado de hora em hora pelo Ramon::ContratoApto.rodar!. Véspera: quem valida.
# Vencido: quem valida e os administradores, a cada dia útil, até validar ou devolver. Um aviso por caso e dia, das 8h em diante.
module Ramon::ContratoApto::AvisoDePrazo
  A_PARTIR_DAS = 8

  module_function

  def avisar(lead, agora)
    dias = Ramon::ContratoApto.dias_restantes(lead, agora)
    return unless dias == 1 || dias&.negative?

    local = agora.in_time_zone(Ramon::ContratoApto::ZONA)
    return unless hora_de_avisar?(local) && primeiro_do_dia?(lead, local.to_date)

    Ramon::ContratoApto.avisar(lead, destinatarios(lead, dias), "#{texto(dias)}: #{lead.name}")
  end

  def hora_de_avisar?(local) = local.hour >= A_PARTIR_DAS && Ramon::Agenda::Feriados.dia_util?(local.to_date)

  def primeiro_do_dia?(lead, dia) = Redis::Alfred.set("ramon:apto_aviso:#{lead.id}:#{dia}", 1, nx: true, ex: 2.days.to_i)

  def destinatarios(lead, dias)
    validadores = Ramon::ContratoApto.validadores(lead)
    dias.negative? ? validadores | Ramon::Papeis.gestor_ids(lead.account) : validadores
  end

  def texto(dias)
    return 'Falta 1 dia útil para validar' if dias == 1

    dias == -1 ? 'Validação atrasada há 1 dia útil' : "Validação atrasada há #{-dias} dias úteis"
  end
end
