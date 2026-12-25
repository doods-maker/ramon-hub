# Contrato apto (regulamento de remuneração §3): contrato limpo (assinado + documentos mínimos + 7 dias,
# Ramon::ContratoLimpoJob) → aguarda o jurídico → apto ou devolvido com motivo. Só uma pessoa dá o apto (decisão do Eduardo
# de 25/12/2026, que revoga o "apto sozinho" de 09/11): os 5 dias úteis (seg–sex, sem feriados; conta do dia seguinte e
# vence no FIM do 5º dia) são meta, com aviso na véspera e a cada dia útil de atraso. A comissão conta no dia em que a
# pessoa valida (apto_em). Depois de apto a comissão é devida: cancelar o contrato não tira o apto.
# 'apto_por_prazo' (apto_por_id nil) não nasce mais; continua legível nos casos antigos.
# Só entram na fila os contratos limpos a partir de VALE_DESDE: o estoque anterior não vira pendência do jurídico.
# Quem valida: o advogado designado no lead → os advogados da tese (Playbooks) → os administradores. O admin sempre pode
# validar. Tese sem advogado fixo (ex.: IR): ao entrar na fila, o responsável do processo no ADVBOX (usuário do hub com o
# mesmo e-mail) vira o designado; o admin troca no painel do lead.
module Ramon::ContratoApto
  DIAS_UTEIS = 5
  ZONA = 'America/Sao_Paulo'.freeze
  AVISO = 'ramon_fluxo_aviso'.freeze
  VALE_DESDE = Time.find_zone(ZONA).local(2026, 11, 10).freeze
  # A assinatura conferida no ZapSign só é exigida no lote, e do contrato limpo a partir daqui (decisão de 12/11/2026).
  ASSINATURA_DESDE = Time.find_zone(ZONA).local(2026, 11, 12).freeze

  class Proibido < StandardError; end
  class Invalido < StandardError; end

  module_function

  # Fonte única de "contratos aptos" no intervalo: o Extrato (que paga) e a corrida da TV contam daqui.
  # O dono do apto é o Closer que ESTÁ no lead (closer_id); caso de cálculo (fora do funil) não entra.
  def aptos(account, intervalo) = account.leads.funil.reorder(nil).where(apto_em: intervalo)

  def validadores(lead)
    return [lead.validador_id] if lead.validador_id.present?

    da_tese = lead.account.account_users.where(user_id: lead.thesis&.validador_ids.to_a).pluck(:user_id)
    da_tese.presence || Ramon::Papeis.gestor_ids(lead.account)
  end

  def pode_validar?(lead, user) = user.present? && (admin?(lead, user) || validadores(lead).include?(user.id))

  # Fila "Para eu validar": o que a pessoa pode validar (o admin vê tudo), do prazo mais curto ao mais longo; devolvidos no fim.
  # ponytail: filtra em Ruby; SQL se a fila passar de algumas dezenas.
  def fila(account, user)
    casos = account.leads.includes(:thesis, :closer).where(apto_em: nil).where.not(validacao_desde: nil)
                   .where(contrato_limpo_em: VALE_DESDE..).reorder(Lead.arel_table[:devolvido_em].asc.nulls_first, :validacao_desde, :id)
    return casos.to_a if Ramon::Papeis.gestor_ids(account).include?(user.id)

    casos.select { |lead| validadores(lead).include?(user.id) }
  end

  # Valida de uma vez os aguardando que a pessoa pode validar; o resto volta em recusados (sem erro).
  # Sem assinatura conferida fica fora do lote (decisão 1b, 09/12/2026): o contrato em papel se valida um a um, no painel ou no Dossiê.
  def validar_lote!(account, user, ids)
    feitos = account.leads.where(id: ids).select { |lead| cabe_no_lote?(lead, user) }
    Lead.transaction { feitos.each { |lead| validar!(lead, user) } }
    { validados: feitos.map(&:id), recusados: ids.map(&:to_i) - feitos.map(&:id) }
  end

  def cabe_no_lote?(lead, user) = situacao(lead) == 'aguardando' && assinatura_ok?(lead) && pode_validar?(lead, user)

  # aguardando | devolvido | apto | apto_por_prazo | nil (ainda não chegou ao jurídico)
  def situacao(lead)
    return (lead.apto_por_id ? 'apto' : 'apto_por_prazo') if lead.apto_em
    return if lead.validacao_desde.nil? || lead.contrato_limpo_em.nil?

    lead.devolvido_em ? 'devolvido' : 'aguardando'
  end

  # O que o painel e o card leem (vai no comercial_event_data do lead). Quem pode validar vai no jbuilder (depende de quem pede).
  def dados(lead)
    { apto_situacao: situacao(lead), apto_prazo: prazo(lead)&.iso8601, apto_dias_restantes: dias_restantes(lead),
      apto_em: lead.apto_em&.iso8601, devolvido_motivo: lead.devolvido_motivo, validador_id: lead.validador_id,
      assinatura_conferida: assinatura_ok?(lead) }
  end

  # 'signed' é o que Ramon::ZapsignLeadStatusJob grava depois de conferir o documento no ZapSign.
  # ponytail: o painel lê assinatura_conferida só para o aviso; no estoque a exigência não vale, então vai true.
  # dados roda para todo lead, inclusive sem carimbo (contrato_limpo_em nil).
  def assinatura_ok?(lead) = lead.contrato_limpo_em&.before?(ASSINATURA_DESDE) || lead.custom_attributes&.dig('zapsign', 'status') == 'signed'

  def prazo(lead)
    return unless situacao(lead) == 'aguardando'

    dia = lead.validacao_desde.in_time_zone(ZONA).to_date
    DIAS_UTEIS.times { dia = Ramon::Agenda::Feriados.proximo_dia_util(dia) }
    Time.find_zone(ZONA).local(dia.year, dia.month, dia.day, 23, 59, 59)
  end

  # Dias úteis até o prazo: positivo = faltam; 0 = vence hoje; negativo = atrasado (venceu na sexta, no sábado já é -1).
  def dias_restantes(lead, agora = Time.current)
    fim = prazo(lead)&.to_date
    return unless fim

    hoje = agora.in_time_zone(ZONA).to_date
    return Ramon::Agenda::Feriados.dias_uteis_entre(hoje, fim) if hoje <= fim

    -[Ramon::Agenda::Feriados.dias_uteis_entre(fim, hoje), 1].max
  end

  def validar!(lead, user)
    exigir!(lead, user, 'aguardando')
    lead.update!(apto_em: Time.current, apto_por_id: user.id)
    registrar(lead, user, 'apto_validado')
    avisar_closer(lead, "Contrato apto para protocolo: #{lead.name}")
  end

  def devolver!(lead, user, motivo)
    motivo = motivo.to_s.strip
    raise Invalido, 'motivo' if motivo.empty?

    exigir!(lead, user, 'aguardando')
    lead.update!(devolvido_em: Time.current, devolvido_por_id: user.id, devolvido_motivo: motivo)
    registrar(lead, user, 'apto_devolvido', motivo)
    avisar_closer(lead, "Contrato devolvido pelo jurídico: #{lead.name} — #{motivo}")
  end

  # O Closer do lead (ou o admin) corrigiu: volta para o jurídico com relógio novo.
  def reenviar!(lead, user)
    raise Proibido unless admin?(lead, user) || lead.closer_id == user&.id
    raise Invalido, 'situacao' unless situacao(lead) == 'devolvido'

    lead.update!(validacao_desde: Time.current, devolvido_em: nil, devolvido_por_id: nil, devolvido_motivo: nil)
    registrar(lead, user, 'apto_reenviado')
    avisar_validadores(lead)
  end

  def designar!(lead, user, validador)
    raise Proibido unless admin?(lead, user)

    lead.update!(validador_id: validador&.id)
    avisar_validadores(lead) if validador && situacao(lead) == 'aguardando'
  end

  # Job horário: contrato limpo entra na fila (relógio = carimbo) e quem valida é lembrado do prazo.
  def rodar!(agora = Time.current)
    sem_apto = Lead.where(apto_em: nil).where(contrato_limpo_em: VALE_DESDE..)
    sem_apto.where(validacao_desde: nil).find_each do |lead|
      lead.update!(validacao_desde: lead.contrato_limpo_em, validador_id: lead.validador_id || responsavel_advbox(lead))
      avisar_validadores(lead)
    end
    sem_apto.where(devolvido_em: nil).where.not(validacao_desde: nil).find_each { |lead| AvisoDePrazo.avisar(lead, agora) }
  end

  def exigir!(lead, user, esperada)
    raise Proibido unless pode_validar?(lead, user)
    raise Invalido, 'situacao' unless situacao(lead) == esperada
  end

  # só para tese sem advogado fixo
  def responsavel_advbox(lead) = (Ramon::ResponsavelAdvbox.usuario_id(lead) if lead.thesis&.validador_ids.blank?)

  def admin?(lead, user) = user.present? && Ramon::Papeis.gestor_ids(lead.account).include?(user.id)

  # Histórico do lead; a devolução também é a base da constância do Programa de Metas (devolvidos no trimestre).
  def registrar(lead, user, kind, valor = nil) = lead.lead_activities.create!(account: lead.account, user: user, kind: kind, to_value: valor)

  def avisar_validadores(lead) = avisar(lead, validadores(lead), "Contrato aguardando validação do jurídico: #{lead.name}")

  def avisar_closer(lead, texto) = avisar(lead, [lead.closer_id].compact, texto)

  def avisar(lead, ids, texto)
    return if ids.empty?

    Ramon::LeadNotificationBuilder.new(lead: lead, notification_type: AVISO, user_ids: ids, meta: { 'label' => texto }).perform
  end
end
