# Grade de sugestão de horário das peças: seg–sex 12h (BRT) — o time inteiro
# reposta na hora do almoço.
module Ramon::GradeConteudo
  # ponytail: grade fixa no código; trocar aqui se as métricas pedirem
  SLOTS = (1..5).index_with { [12, 0] }.freeze
  FUSO = 'America/Sao_Paulo'.freeze
  OCUPA = %w[agendado publicando publicado].freeze

  module_function

  # Pergunta ao Calendário: slot da peça (se futuro e livre) → próximo livre do formato → grade seg–sex.
  def sugestao(peca, agora = Time.current)
    slot_livre(peca, agora)&.inicio ||
      proximo_livre_do_formato(peca, agora)&.inicio ||
      proximo_horario(peca.account, agora)
  end

  def slot_livre(peca, agora)
    inicio = peca.slot&.inicio
    return unless inicio && inicio > agora
    return if Peca.where(account_id: peca.account_id, status: OCUPA, agendado_para: inicio).where.not(id: peca.id).exists?

    peca.slot
  end

  def proximo_livre_do_formato(peca, agora)
    formato = formato_da(peca)
    Ramon::CalendarioConteudo.proximo_livre(peca.account, formato, agora) if formato
  end

  def formato_da(peca)
    return 'trial_reel' if peca.tipo == 'reel' && peca.trial

    peca.tipo if %w[carrossel estatico reel].include?(peca.tipo)
  end

  def proximo_horario(account, agora = Time.current)
    zona = Time.find_zone(FUSO)
    ocupados = account.pecas.where(status: OCUPA).where(agendado_para: agora..).pluck(:agendado_para).to_set(&:to_i)
    hoje = agora.in_time_zone(zona).to_date
    (0..21).each do |d|
      dia = hoje + d
      slot = SLOTS[dia.wday]
      next unless slot

      horario = zona.local(dia.year, dia.month, dia.day, *slot)
      return horario if horario > agora && ocupados.exclude?(horario.to_i)
    end
    nil
  end
end
