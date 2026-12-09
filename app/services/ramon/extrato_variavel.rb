# Extrato mensal da variável por pessoa, nas duas grades decididas pelo Eduardo em 09/11/2026
# (comercial\docs\2026-11-09-briefing-hub-extrato-duas-grades.md; plano 2026-11-09-extrato-duas-grades):
# - modelo A, SDR e Closer separados (`operacao-comercial\03-remuneracao.md`): valor por unidade até a meta do mês e
#   outro acima dela, na ordem em que as unidades aconteceram, × fator de qualidade do trimestre (MetaComercial#fator);
# - modelo B, híbrido (kit `contratacao\02` e `09`): comissão da tese por contrato apto (Thesis#comissao_apto) + Programa
#   de Metas do trimestre (ProgramaMetas: faixa do mês, gás acima de N e constância no mês seguinte ao trimestre).
# DSR sobre a variável (Súmula 27/TST): × (domingos e feriados ÷ dias de seg a sáb). Bônus do Programa sem DSR por cima.
# Contrato apto = Ramon::ContratoApto; depois de apto a comissão é devida, então não há desconto em mês seguinte.
# Pessoas = times `sdr`/`closer` + quem tem meta lançada no mês. Papel = meta do mês → última meta lançada → time.
# Quem recebe é o SDR/Closer que ESTÁ no lead na hora da apuração.
class Ramon::ExtratoVariavel
  TIME_ZONE = 'America/Sao_Paulo'.freeze

  # Modelo A. Mudou a grade, muda aqui (e no 03-remuneracao).
  GRADES = {
    Ramon::Papeis::SDR => { meta: 50, ate_a_meta: 8, acima: 12 },
    Ramon::Papeis::CLOSER => { meta: 20, ate_a_meta: 30, acima: 45 }
  }.freeze
  REUNIAO = 'reuniao_qualificada'.freeze
  APTO = 'contrato_apto'.freeze

  APTO_POR_PRAZO = 'contrato_apto_prazo'.freeze

  pattr_initialize [:account!, :mes!]

  def pessoas
    pares.map { |user, papel| linha(user, papel) }
  end

  # Quem conta contrato apto no mês (Closer e híbrido), no mesmo recorte de pessoas do extrato: a corrida da TV.
  def quem_conta_aptos
    pares.reject { |_user, papel| papel == Ramon::Papeis::SDR }.map(&:first)
  end

  private

  def pares
    users = User.where(id: ids_do_time | metas.keys).index_by(&:id)
    users.values.map { |user| [user, papel_de(user.id)] }
         .sort_by { |user, papel| [MetaComercial::PAPEIS.index(papel), user.name.to_s] }
  end

  # o híbrido fica no time `closer` (não há time `hibrido`)
  def ids_do_time = sdr_ids | Ramon::Papeis.membro_ids(account, Ramon::Papeis::CLOSER)

  def sdr_ids = @sdr_ids ||= Ramon::Papeis.membro_ids(account, Ramon::Papeis::SDR)

  # Papel vigente = a última meta lançada até este mês; sem nenhuma, o time.
  def vigente(user_id) = historico[user_id]&.last

  def papel_de(user_id)
    vigente(user_id)&.papel || (sdr_ids.include?(user_id) ? Ramon::Papeis::SDR : Ramon::Papeis::CLOSER)
  end

  # 1º mês da pessoa = o mês da 1ª meta lançada para ela (o gestor lança na admissão)
  def primeiro_mes?(user_id) = historico[user_id]&.first&.mes == mes

  def linha(user, papel)
    base = papel == Ramon::Papeis::HIBRIDO ? hibrido(user) : modelo_a(user, papel)
    variavel = base[:soma].round(2)
    dsr = (variavel * razao_dsr).round(2)
    bonus = base[:bonus] || []
    { user: { id: user.id, name: user.name }, papel: papel, variavel: variavel.to_f, dsr: dsr.to_f, bonus: bonus,
      total: (variavel + dsr + bonus.sum { |b| b[:valor].to_d }).round(2).to_f }.merge(base.except(:soma, :bonus))
  end

  def modelo_a(user, papel)
    grade = GRADES.fetch(papel)
    alvo = alvo_do_mes(user.id, grade)
    fator = Ramon::FatorTrimestre.de(account, user, papel, mes, metas: historico[user.id])
    unidades = unidades_a(user, papel, alvo, grade)
    { meta: alvo, fator: fator[:fator], fator_base: fator[:base], contagem: unidades.size, unidades: unidades,
      soma: soma(unidades) * fator[:fator].to_d }.merge(faltam_meta: [alvo - unidades.size, 0].max, **extras_sdr(user, papel))
  end

  # valor pela posição no mês: até a meta um, acima outro
  def unidades_a(user, papel, alvo, grade)
    eventos_a(user, papel).each_with_index.map do |(lead, data, evento), i|
      unidade(lead, data, evento, i < alvo ? grade[:ate_a_meta] : grade[:acima])
    end
  end

  # Reuniões marcadas pela IA não pagam o SDR; o cartão mostra quantas foram (decisão 09/11/2026).
  def extras_sdr(user, papel)
    return {} unless papel == Ramon::Papeis::SDR

    { reunioes_ia: reunioes_qualificadas(user).where(reuniao_pela_ia: true).count }
  end

  # meta lançada NESTE mês; sem ela, a padrão da grade
  def alvo_do_mes(user_id, grade)
    lancada = metas[user_id]&.meta.to_i
    lancada.positive? ? lancada : grade[:meta]
  end

  def eventos_a(user, papel)
    papel == Ramon::Papeis::SDR ? reunioes(user).map { |lead, data| [lead, data, REUNIAO] } : aptos_com_evento(user)
  end

  # Modelo B. Mês de admissão: só comissão (o Programa começa no 1º mês cheio).
  def hibrido(user)
    unidades = aptos_com_evento(user).map { |lead, data, evento| unidade(lead, data, evento, lead.thesis&.comissao_apto || 0) }
    bonus = primeiro_mes?(user.id) ? [] : bonus_do_programa(user, unidades.size)
    { meta: nil, fator: 1.0, contagem: unidades.size, unidades: unidades, soma: soma(unidades), bonus: bonus,
      sem_valor: aptos(user).count { |lead, _| lead.thesis&.comissao_apto.nil? } }.merge(progresso_hibrido(user, unidades.size))
  end

  # Quanto falta: a próxima faixa do Programa do mês e a constância do trimestre até este mês.
  def progresso_hibrido(user, contagem)
    programa = ProgramaMetas.do_mes(account, mes)
    return {} unless programa

    regra = programa.regras['constancia']
    meses = (programa.inicio..mes.end_of_month).map(&:beginning_of_month).uniq
    constancia = regra && { min_mes: regra['min_mes'].to_i, meses: meses.map { |m| mes_da_constancia(user, m, regra['min_mes'].to_i) },
                            max_problemas: regra['max_problemas'].to_f, taxa: taxa_ate_agora(user, programa) }
    { proxima_faixa: programa.proxima_faixa(contagem), constancia: constancia }
  end

  # devolvidos ou cancelados depois de aptos ÷ enviados, do início do trimestre até o fim deste mês (nil sem enviados)
  def taxa_ate_agora(user, programa)
    trimestre = periodo_de(programa.inicio).first...periodo.last
    enviados = leads.where(closer_id: user.id, contrato_limpo_em: trimestre).count
    enviados.zero? ? nil : problemas(user, trimestre).fdiv(enviados).round(4)
  end

  def mes_da_constancia(user, mes_do_trimestre, minimo)
    contagem = aptos(user, periodo_de(mes_do_trimestre)).size
    { mes: mes_do_trimestre.strftime('%Y-%m'), contagem: contagem, ok: contagem >= minimo }
  end

  def aptos_com_evento(user)
    aptos(user).map { |lead, data| [lead, data, lead.apto_por_id ? APTO : APTO_POR_PRAZO] }
  end

  def soma(unidades) = unidades.sum { |u| u[:valor].to_d }

  def bonus_do_programa(user, contagem)
    Array(ProgramaMetas.do_mes(account, mes)&.bonus_do_mes(contagem)) + [constancia(user)].compact
  end

  # Constância do trimestre que terminou no mês anterior: mínimo de aptos em CADA mês e no máximo X% de problemas
  # (devolvidos pelo jurídico ou cancelados depois de aptos) sobre os enviados à validação (contrato limpo) no trimestre.
  def constancia(user)
    programa = ProgramaMetas.encerrado_antes_de(account, mes)
    regra = programa&.regras&.dig('constancia')
    return if primeiro_mes?(user.id)
    return unless regra && minimo_todo_mes?(user, programa, regra['min_mes'].to_i)

    return if taxa_de_problemas(user, periodo_de(programa.inicio).first...periodo_de(programa.fim).last) > regra['max_problemas'].to_f

    { tipo: 'constancia', valor: regra['valor'].to_f }
  end

  # sem nenhum enviado no trimestre = 100% (não paga)
  def taxa_de_problemas(user, trimestre)
    enviados = leads.where(closer_id: user.id, contrato_limpo_em: trimestre).count
    enviados.zero? ? 1.0 : problemas(user, trimestre).fdiv(enviados)
  end

  def minimo_todo_mes?(user, programa, minimo)
    (programa.inicio..programa.fim).map(&:beginning_of_month).uniq.all? { |m| aptos(user, periodo_de(m)).size >= minimo }
  end

  def problemas(user, trimestre)
    dele = leads.where(closer_id: user.id)
    devolvidos = LeadActivity.where(lead_id: dele.select(:id), kind: 'apto_devolvido', created_at: trimestre).pluck(:lead_id)
    cancelados = dele.where.not(apto_em: nil).where(contrato_cancelado_em: trimestre).pluck(:id)
    (devolvidos | cancelados).size
  end

  def reunioes_qualificadas(user)
    leads.where(sdr_id: user.id, reuniao_resultado: 'qualificada', reuniao_registrada_em: periodo)
  end

  def reunioes(user)
    reunioes_qualificadas(user).where(reuniao_pela_ia: false).includes(:thesis)
                               .order(:reuniao_registrada_em).map { |lead| [lead, lead.reuniao_registrada_em] }
  end

  def aptos(user, intervalo = periodo)
    @aptos ||= {}
    @aptos[[user.id, intervalo]] ||= Ramon::ContratoApto.aptos(account, intervalo).includes(:thesis).where(closer_id: user.id)
                                                        .order(:apto_em).map { |lead| [lead, lead.apto_em] }
  end

  def unidade(lead, data, evento, valor)
    { data: data.iso8601, lead_id: lead.id, lead_nome: lead.name, tese: lead.thesis&.name, evento: evento, valor: valor.to_f }
  end

  # domingos e feriados ÷ dias de seg a sáb (feriados de Ramon::Agenda::Feriados)
  def razao_dsr
    @razao_dsr ||= begin
      dias = mes.all_month.to_a
      descanso = dias.count { |dia| dia.sunday? || Ramon::Agenda::Feriados.feriado?(dia) }
      descanso.to_d / (dias.size - descanso)
    end
  end

  def leads
    account.leads.funil.reorder(nil)
  end

  def metas
    @metas ||= historico.transform_values(&:last).select { |_, meta| meta.mes == mes }
  end

  # metas lançadas até este mês, por pessoa, em ordem
  def historico
    @historico ||= MetaComercial.where(account: account, mes: ..mes).order(:mes).group_by(&:user_id)
  end

  def periodo = periodo_de(mes)

  def periodo_de(data)
    inicio = ActiveSupport::TimeZone[TIME_ZONE].local(data.year, data.month, 1)
    inicio...(inicio + 1.month)
  end
end
