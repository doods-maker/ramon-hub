# Planner do Marketing: leitura do período (slots do Calendário + peças do quadro + sem data + ideias numa estrutura só).
# Casa peça com slot por: 1) slot_id; 2) agendado_para == início e mesmo formato; 3) mesmo dia (São Paulo) e mesmo formato.
# Uma peça casa um slot só; peça com data que não casa nenhum vira "avulsa" do dia.
module Ramon::Planner # rubocop:disable Metrics/ModuleLength -- leitura do período + fila, um módulo só (API única do Planner)
  SEM_DATA = %w[rascunho aprovado montando montado].freeze
  LIMITE_SEM_DATA = 50
  LIMITE_IDEIAS = 30
  LIMITE_AVISO = 5 # ponytail: calibrar com a grade de 2027
  HORIZONTE_FILA = 60 # ponytail: olhar mais longe só se a fila passar disso (dias)
  DIAS_UTEIS = 10
  PECA_COBRE = %w[montado agendado publicando publicado].freeze
  STORY_COBRE = %w[montado agendado publicado].freeze
  TRAVADAS = %w[agendado publicando publicado].freeze
  MAX_OPCOES = 3 # rascunhos por horário; aprovar um reprova as irmãs
  MSG_LIMITE = "Horário já tem #{MAX_OPCOES} opções ou peça em andamento.".freeze

  class Ocupado < StandardError; end

  def self.url_base(account_id) = "#{ENV.fetch('FRONTEND_URL', '')}/app/accounts/#{account_id}/ramon/marketing/planner"
  class Invalido < StandardError; end

  module_function

  # rubocop:disable Naming/MethodParameterName -- `de:`/`ate:` são a assinatura da API
  def periodo(account, de:, ate:, agora: Time.current)
    zona = Time.find_zone(Ramon::GradeConteudo::FUSO)
    ini, fim = faixa_sp(de, ate, zona)
    slots = slots_entre(account, ini, fim)
    dias = montar_dias(account, slots, pecas_do_periodo(account, slots, ini, fim), (de..ate), zona)
    cartoes = dias.flat_map { |d| d[:slots] }
    usadas = cartoes.filter_map { |sl| sl[:peca]&.dig(:id) } + cartoes.flat_map { |sl| sl[:opcoes].pluck(:id) }
    sem = sem_data(account, slots.map(&:id), usadas)
    anotar_notas(dias, sem)
    { dias: dias, sem_data: sem, ideias: ideias(account), fila: fila(account, agora, zona) }
  end
  # rubocop:enable Naming/MethodParameterName

  # { peca_id => [notas, notas_novas] } numa consulta só. Nova = de link/agente (sem user) depois de notas_lidas_em (ou todas, se nunca lido).
  def notas_das_pecas(ids) = contar_notas(:peca_id, :peca, ids)

  # Liga peça sem data a um horário vazio do mesmo formato; não muda status, agenda nem updated_at.
  def vincular!(peca, slot)
    slot.with_lock do
      raise Invalido, 'Só peça sem data entra no horário.' unless SEM_DATA.include?(peca.status) && peca.agendado_para.nil?
      raise Invalido, 'Formato diferente do horário.' unless formato_da(peca) == slot.formato
      raise Ocupado, 'Horário já tem opções.' if opcoes_do_slot(slot.id).count >= 2
      raise Ocupado, 'Horário já tem peça.' unless slot_vazio?(slot)

      peca.update_columns(slot_id: slot.id) # rubocop:disable Rails/SkipsModelValidations -- sem tocar updated_at
    end
    peca
  end

  def desvincular!(peca)
    raise Invalido, 'Peça agendada ou publicada não sai do horário.' if TRAVADAS.include?(peca.status)

    peca.update_columns(slot_id: nil) # rubocop:disable Rails/SkipsModelValidations -- sem tocar updated_at
    peca
  end

  # Mesma regra do periodo: casa o slot com as peças do seu dia e olha o vazio?.
  def slot_vazio?(slot)
    zona = Time.find_zone(Ramon::GradeConteudo::FUSO)
    data = dia(slot.inicio, zona)
    ini, fim = faixa_sp(data, data, zona)
    slots = slots_entre(slot.account, ini, fim) # o dia todo, como o periodo: o mesmo casamento decide o vazio
    vazio?(casar(slots, pecas_do_periodo(slot.account, slots, ini, fim), zona)[slot.id])
  end

  # Rascunhos do quadro ligados ao horário (as "opções"), do mais antigo ao mais novo. Horário com peça em outra etapa
  # não tem opções: os rascunhos que sobraram ali são peças soltas (sem data), não concorrentes.
  def opcoes_do_slot(slot_id)
    return Peca.none if em_andamento(slot_id).exists?

    Peca.do_quadro.where(slot_id: slot_id, status: 'rascunho').order(:id)
  end

  # Mesma regra do opcoes_do_slot para peças já carregadas: { slot_id => [rascunhos por id] } dos horários com 2+ rascunhos
  # e nenhuma peça em outra etapa (uma consulta para todos).
  def opcoes_das_pecas(pecas)
    grupos = pecas.select { |p| p.status == 'rascunho' && p.slot_id }.group_by(&:slot_id).select { |_, g| g.size > 1 }
    grupos.except(*em_andamento(grupos.keys).distinct.pluck(:slot_id)).transform_values { |g| g.sort_by(&:id) }
  end

  # Cabe mais uma opção? Só com horário vazio ou já ocupado apenas por rascunhos, abaixo do limite.
  def aceita_opcao?(slot)
    ligadas = Peca.do_quadro.where(account_id: slot.account_id, slot_id: slot.id).where.not(status: 'reprovado')
    em_andamento(slot.id).none? && ligadas.count < MAX_OPCOES && (ligadas.exists? || slot_vazio?(slot))
  end

  # Peças ligadas ao(s) horário(s) que já saíram do rascunho (e não foram reprovadas).
  def em_andamento(slot_ids) = Peca.do_quadro.where(slot_id: slot_ids).where.not(status: %w[rascunho reprovado])

  # Fila de dias cobertos a partir de `agora` (independe de de/ate): reaproveita o casamento sobre [hoje, hoje + HORIZONTE_FILA].
  def fila(account, agora, zona)
    hoje = dia(agora, zona)
    ini, fim = faixa_sp(hoje, hoje + HORIZONTE_FILA, zona)
    slots = slots_entre(account, ini, fim)
    casadas = casar(slots, pecas_do_periodo(account, slots, ini, fim), zona)
    cobertos = dias_cobertos(slots, casadas, zona, agora)
    faltam, sem_plano = faltam_na_janela(slots, casadas, zona, agora)
    proximo = slots.find { |s| s.inicio >= agora } # 1º horário futuro dentro do HORIZONTE_FILA (nil além dele)
    { dias_cobertos: cobertos.size, ate: cobertos.last && dia(cobertos.last.first.inicio, zona), faltam: faltam,
      aviso: cobertos.size < LIMITE_AVISO, sem_plano: sem_plano, proximo: proximo && dia(proximo.inicio, zona) }
  end

  # Dias (listas de slots) seguidos e cobertos; dia sem slot não existe aqui e hoje só conta com os horários que ainda não passaram.
  def dias_cobertos(slots, casadas, zona, agora)
    dias = slots.select { |s| s.inicio >= agora }.group_by { |s| dia(s.inicio, zona) }.values
    dias.take_while { |ss| ss.all? { |s| coberto?(casadas[s.id]) } }
  end

  # [{ formato => n } dos slots vazios futuros, sem_plano] nos próximos DIAS_UTEIS dias úteis.
  def faltam_na_janela(slots, casadas, zona, agora)
    hoje = dia(agora, zona)
    ultimo = (hoje..).lazy.select(&:on_weekday?).first(DIAS_UTEIS).last
    futuros = slots.select { |s| s.inicio >= agora && dia(s.inicio, zona) <= ultimo }
    [futuros.select { |s| vazio?(casadas[s.id]) }.map(&:formato).tally, futuros.empty?]
  end

  # Peça no ar/pronta e, salvo trial e publicada fora, com story montado/agendado/publicado.
  def coberto?(peca)
    return false unless peca && PECA_COBRE.include?(peca.status)

    formato_da(peca) == 'trial_reel' || peca.publicado_fora || STORY_COBRE.include?(peca.story&.status)
  end

  # [início do primeiro dia, início do dia seguinte ao último] em São Paulo.
  def faixa_sp(de, ate, zona) # rubocop:disable Naming/MethodParameterName -- mesmo par de/ate da API
    [zona.local(de.year, de.month, de.day), zona.local(ate.year, ate.month, ate.day) + 1.day]
  end

  def slots_entre(account, ini, fim) = ConteudoSlot.where(account_id: account.id, inicio: ini...fim).order(:inicio, :formato).to_a

  def pecas_do_periodo(account, slots, ini, fim)
    quando = Peca::QUANDO_SQL
    Peca.do_quadro.where(account_id: account.id).where.not(status: 'reprovado').includes(:story)
        .where("slot_id IN (?) OR (status IN (?) AND #{quando} >= ? AND #{quando} < ?)",
               slots.map(&:id), Ramon::CalendarioConteudo::PECAS_NO_CALENDARIO, ini, fim)
        .sort_by { |p| [p.quando, p.id] }.reverse # mais recente primeiro
  end

  def montar_dias(account, slots, pecas, datas, zona)
    casadas = casar(slots, pecas, zona)
    avulsas = avulsas_por_dia(pecas, casadas, zona)
    eventos = ConteudoEvento.where(account_id: account.id, data: datas).order(:titulo).group_by(&:data)
    por_dia = slots.group_by { |s| dia(s.inicio, zona) }
    opcoes = opcoes_por_slot(pecas)
    datas.map { |data| dia_hash(data, por_dia[data], casadas, opcoes, avulsas: avulsas[data], eventos: eventos[data]) }
  end

  def dia_hash(data, slots, casadas, opcoes, avulsas:, eventos:) # rubocop:disable Metrics/ParameterLists -- tudo do dia
    { data: data,
      slots: Array(slots).map { |s| slot_hash(s, casadas[s.id], opcoes.fetch(s.id, [])) },
      avulsas: Array(avulsas).reverse.map { |p| peca_hash(p) }, # dentro do dia, cronológico
      eventos: Array(eventos).map { |e| { id: e.id, titulo: e.titulo, nota: e.nota } } }
  end

  # { slot.id => [{id, gancho}] } pela regra do opcoes_das_pecas.
  def opcoes_por_slot(pecas) = opcoes_das_pecas(pecas).transform_values { |ps| ps.map { |p| opcao_hash(p) } }

  def opcao_hash(peca) = { id: peca.id, gancho: peca.gancho }

  # Peça com data que não casou slot nenhum, agrupada pelo dia de São Paulo.
  def avulsas_por_dia(pecas, casadas, zona)
    usadas = casadas.values.to_set(&:id)
    pecas.select { |p| no_calendario?(p) && usadas.exclude?(p.id) }.group_by { |p| dia(p.quando, zona) }
  end

  # { slot.id => peça }. Três passadas, da regra mais forte à mais fraca; peças já usadas saem do jogo.
  def casar(slots, pecas, zona)
    casadas = {}
    regras(zona).each do |regra|
      slots.each do |s|
        next if casadas.key?(s.id)

        achada = escolher(pecas.select { |p| casadas.values.exclude?(p) && regra.call(s, p) })
        casadas[s.id] = achada if achada
      end
    end
    casadas
  end

  # Mais recente que não seja rascunho (já vem na ordem); só rascunhos = opções, vence a de menor id.
  def escolher(candidatas) = candidatas.find { |p| p.status != 'rascunho' } || candidatas.min_by(&:id)

  def regras(zona)
    [
      ->(s, p) { p.slot_id == s.id },
      ->(s, p) { p.agendado_para == s.inicio && formato_da(p) == s.formato },
      ->(s, p) { no_calendario?(p) && formato_da(p) == s.formato && dia(p.quando, zona) == dia(s.inicio, zona) }
    ]
  end

  # Peça "sem data" do quadro: solta (sem slot e sem agendamento), ainda em preparo. Peça ligada a um horário do período
  # que não casou (ex.: 2ª peça no mesmo horário) também cai aqui, para não sumir.
  def sem_data(account, slot_ids = [], casadas_ids = [])
    base = Peca.do_quadro.where(account_id: account.id, agendado_para: nil, status: SEM_DATA)
    base.where(slot_id: nil).or(base.where(slot_id: slot_ids).where.not(id: casadas_ids)).includes(:story)
        .order(updated_at: :desc, id: :desc).limit(LIMITE_SEM_DATA).map { |p| peca_hash(p) }
  end

  def ideias(account)
    primeiro = Arel.sql("CASE WHEN status = 'pronto-para-pauta' THEN 0 ELSE 1 END, created_at DESC, id DESC")
    ConteudoTema.fila.where(account_id: account.id).order(primeiro).limit(LIMITE_IDEIAS)
                .map { |t| { id: t.id, texto: t.texto, tese: t.tese, status: t.status } }
  end

  # Soma `notas` e `notas_novas` nos cartões já montados (slots, peças dos slots, avulsas e sem data): uma consulta por tipo.
  def anotar_notas(dias, sem_data)
    slots = dias.flat_map { |d| d[:slots] }
    pecas = slots.filter_map { |s| s[:peca] } + dias.flat_map { |d| d[:avulsas] } + sem_data
    anotar(slots, contar_notas(:slot_id, :slot, slots.pluck(:id)))
    anotar(pecas, contar_notas(:peca_id, :peca, pecas.pluck(:id)))
    versionar(pecas)
  end

  def anotar(cartoes, contagem)
    cartoes.each { |c| c[:notas], c[:notas_novas] = contagem.fetch(c[:id], [0, 0]) }
  end

  # `versao` = mudanças de legenda + 1 (a versão atual), numa consulta só.
  def versionar(pecas)
    n = PecaVersao.where(peca_id: pecas.pluck(:id), campo: 'legenda').group(:peca_id).count
    pecas.each { |c| c[:versao] = n.fetch(c[:id], 0) + 1 }
  end

  def contar_notas(chave, assoc, ids)
    dono = PecaNota.reflect_on_association(assoc).klass.table_name
    lida = "#{dono}.notas_lidas_em"
    novas = "COUNT(*) FILTER (WHERE ramon_peca_notas.user_id IS NULL AND (#{lida} IS NULL OR ramon_peca_notas.created_at > #{lida}))"
    PecaNota.joins(assoc).where(chave => ids).group(chave).pluck(chave, Arel.sql('COUNT(*)'), Arel.sql(novas))
            .to_h { |id, total, n| [id, [total, n]] }
  end

  def slot_hash(slot, peca, opcoes)
    { id: slot.id, inicio: slot.inicio, formato: slot.formato, tema: slot.tema, tese: slot.tese, roteiro: slot.roteiro,
      roteiro_aprovado: slot.roteiro_aprovado, gravado: slot.gravado, novidade: slot.novidade, editado: slot.editado_em.present?,
      peca: peca && peca_hash(peca), opcoes: opcoes, vazio: vazio?(peca) }
  end

  def peca_hash(peca)
    { id: peca.id, gancho: peca.gancho, formato: formato_da(peca), status: peca.status, capa: peca.imagens.first,
      permalink: peca.permalink, agendado_para: peca.agendado_para, story: peca.story && { status: peca.story.status } }
  end

  # Slot sem peça, ou só com peça reprovada, está vazio (reaproveitável pelo vincular!).
  def vazio?(peca) = peca.nil? || peca.status == 'reprovado'

  def formato_da(peca) = Ramon::GradeConteudo.formato_da(peca)

  def no_calendario?(peca) = Ramon::CalendarioConteudo::PECAS_NO_CALENDARIO.include?(peca.status)

  def dia(tempo, zona) = tempo.in_time_zone(zona).to_date

  private_class_method :slot_vazio?, :fila, :dias_cobertos, :faltam_na_janela, :coberto?,
                       :pecas_do_periodo, :faixa_sp, :slots_entre, :montar_dias, :avulsas_por_dia, :dia_hash, :casar, :regras, :sem_data, :ideias,
                       :slot_hash, :opcoes_por_slot, :opcao_hash, :em_andamento, :escolher, :anotar_notas, :anotar, :versionar, :contar_notas,
                       :peca_hash, :vazio?, :formato_da, :no_calendario?, :dia
end
