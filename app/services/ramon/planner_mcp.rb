# Ferramentas do planner de conteúdo para o agente (MCP do hub). O agente só LÊ o planner e cria RASCUNHO/roteiro/nota:
# nenhuma ferramenta aprova, agenda, publica, reprova ou apaga (quem decide é o Eduardo no Planner). "Vazio" vem sempre
# de Ramon::Planner.periodo (regra única). Sem capa, permalink nem token na saída.
module Ramon::PlannerMcp # rubocop:disable Metrics/ModuleLength -- catálogo de ferramentas + execução, um módulo só
  MAX_PERIODO = 31
  DIAS_PADRAO = 14
  DIAS_MAX = 60
  FORMATOS_RASCUNHO = %w[carrossel estatico].freeze

  SLOT = { type: 'integer', description: 'ID do horário (slot) do Calendário' }.freeze
  TOOLS = [
    { name: 'planner_periodo',
      description: 'Resumo do Planner de Marketing num período (até 31 dias): dias com horários (id, formato, tema, vazio, peça), eventos, ' \
                   'peças sem data e a fila de dias cobertos.',
      inputSchema: { type: 'object',
                     properties: { de: { type: 'string', description: 'YYYY-MM-DD' }, ate: { type: 'string', description: 'YYYY-MM-DD' } },
                     required: %w[de ate] } },
    { name: 'planner_slots_livres',
      description: "Horários futuros com espaço: vazios ou, em carrossel/estático, com menos de #{Ramon::Planner::MAX_OPCOES} opções " \
                   '(rascunhos concorrentes; `opcoes` diz quantas já há). Com formato, tema e tese. Padrão: próximos 14 dias (máx. 60).',
      inputSchema: { type: 'object',
                     properties: { formato: { type: 'string', enum: %w[carrossel estatico reel trial_reel] },
                                   dias: { type: 'integer', description: 'Quantos dias olhar (padrão 14, máx. 60)' } },
                     required: [] } },
    { name: 'planner_criar_rascunho',
      description: 'Cria uma peça em RASCUNHO (carrossel ou estático) num horário futuro, vazio ou com menos de ' \
                   "#{Ramon::Planner::MAX_OPCOES} opções (o Eduardo escolhe uma). Nunca aprova nem agenda: o Eduardo revisa no Planner. " \
                   'Reel continua pelo motor.',
      inputSchema: { type: 'object',
                     properties: { slot_id: SLOT, gancho: { type: 'string' },
                                   conteudo: { type: 'object', description: 'Conteúdo da peça (legenda, slides…), como no motor-marketing' },
                                   tese: { type: 'string' }, estilo: { type: 'string' } },
                     required: %w[slot_id gancho conteudo] } },
    { name: 'planner_gravar_roteiro',
      description: 'Grava o roteiro de um horário de Reel. O roteiro fica NÃO aprovado até o Eduardo aprovar.',
      inputSchema: { type: 'object',
                     properties: { slot_id: SLOT, roteiro: { type: 'string' }, tema: { type: 'string' } },
                     required: %w[slot_id roteiro] } },
    { name: 'planner_nota',
      description: 'Anota um comentário numa peça (peca_id) ou num horário (slot_id) — exatamente um dos dois. Não menciona ninguém.',
      inputSchema: { type: 'object',
                     properties: { peca_id: { type: 'integer' }, slot_id: SLOT, texto: { type: 'string' } },
                     required: %w[texto] } }
  ].each { |t| t[:inputSchema][:additionalProperties] = false }.freeze

  module_function

  def executar(name, args)
    conta = conta_conteudo
    case name
    when 'planner_periodo' then periodo(conta, args)
    when 'planner_slots_livres' then slots_livres(conta, args)
    when 'planner_criar_rascunho' then criar_rascunho(conta, args)
    when 'planner_gravar_roteiro' then gravar_roteiro(conta, args)
    when 'planner_nota' then nota(conta, args)
    else raise KeyError, "ferramenta desconhecida: #{name}"
    end
  rescue ActiveRecord::RecordNotFound, ActiveRecord::RecordInvalid, Ramon::NovaPeca::Erro => e
    raise ArgumentError, e.message
  end

  def conta_conteudo
    Account.find_by(id: ENV.fetch('RAMON_CONTEUDO_ACCOUNT_ID', nil)) ||
      raise(ArgumentError, 'conta do conteúdo não configurada (RAMON_CONTEUDO_ACCOUNT_ID)')
  end

  def periodo(conta, args)
    de = Date.iso8601(args.fetch('de'))
    ate = Date.iso8601(args.fetch('ate'))
    raise ArgumentError, "período inválido (de ≤ ate, máx. #{MAX_PERIODO} dias)" if ate < de || (ate - de).to_i >= MAX_PERIODO

    resumo(Ramon::Planner.periodo(conta, de: de, ate: ate))
  end

  def resumo(dados)
    { dias: dados[:dias].map { |d| { data: d[:data].iso8601, slots: d[:slots].map { |s| slot_resumo(s) }, eventos: d[:eventos].pluck(:titulo) } },
      sem_data: dados[:sem_data].map { |p| p.slice(:id, :gancho, :formato, :status) },
      fila: fila_resumo(dados[:fila]) }
  end

  def fila_resumo(fila)
    { dias_cobertos: fila[:dias_cobertos], ate: fila[:ate]&.iso8601, faltam: fila[:faltam], aviso: fila[:aviso], sem_plano: fila[:sem_plano] }
  end

  def slot_resumo(slot)
    { id: slot[:id], inicio: slot[:inicio].iso8601, formato: slot[:formato], tema: slot[:tema], vazio: slot[:vazio],
      peca: slot[:peca]&.slice(:id, :gancho, :status) }
  end

  def slots_livres(conta, args)
    dias = args.fetch('dias', DIAS_PADRAO).to_i.clamp(1, DIAS_MAX)
    achados = Ramon::Planner.periodo(conta, de: hoje_sp, ate: hoje_sp + dias)[:dias].flat_map { |d| d[:slots] }
    achados = achados.select { |s| s[:inicio] > Time.current && formato_ok?(s, args['formato']) && com_espaco?(s) }
    achados.map { |s| { slot_id: s[:id], inicio: s[:inicio].iso8601, formato: s[:formato], tema: s[:tema], tese: s[:tese], opcoes: n_opcoes(s) } }
  end

  # Opções já no horário, lidas do hash do periodo (sem consulta por slot): vazio 0; rascunho sozinho 1; senão o tamanho de `opcoes`.
  def n_opcoes(slot) = slot[:vazio] ? 0 : [slot[:opcoes].size, 1].max

  # Reel/trial: só vazio. Carrossel/estático: também com rascunho(s) abaixo do limite; peça em outra etapa casa e fecha o horário.
  def com_espaco?(slot)
    return slot[:vazio] if slot[:vazio] || FORMATOS_RASCUNHO.exclude?(slot[:formato])

    slot[:peca][:status] == 'rascunho' && n_opcoes(slot) < Ramon::Planner::MAX_OPCOES
  end

  def criar_rascunho(conta, args)
    slot = ConteudoSlot.find_by!(account_id: conta.id, id: args.fetch('slot_id'))
    validar_rascunho!(slot, args)
    peca = slot.with_lock do # duas chamadas no mesmo horário não criam dois rascunhos
      raise ArgumentError, Ramon::Planner::MSG_LIMITE unless Ramon::Planner.aceita_opcao?(slot)

      Ramon::NovaPeca.criar(conta, dados_rascunho(slot, args))
    end
    raise ArgumentError, peca.errors.full_messages.to_sentence unless peca.persisted?

    { id: peca.id, status: peca.status, link_planner: "#{Ramon::Planner.url_base(conta.id)}?peca=#{peca.id}" }
  end

  def formato_ok?(slot, formato) = formato.blank? || slot[:formato] == formato

  def validar_rascunho!(slot, args)
    raise ArgumentError, 'Reel continua pelo motor.' unless FORMATOS_RASCUNHO.include?(slot.formato)
    raise ArgumentError, 'Horário já passou.' if slot.inicio <= Time.current
    raise ArgumentError, 'conteudo deve ser um objeto' unless args['conteudo'].is_a?(Hash)
  end

  def dados_rascunho(slot, args)
    hoje = hoje_sp.iso8601
    { slug: "#{hoje}-#{args.fetch('gancho').to_s.parameterize.first(40)}-#{SecureRandom.hex(3)}", rodada: hoje, tipo: slot.formato,
      gancho: args.fetch('gancho'), conteudo: args['conteudo'], tese: args['tese'].presence || slot.tese, estilo: args['estilo'].presence,
      slot_id: slot.id }
  end

  def gravar_roteiro(conta, args)
    alvo = ConteudoSlot.find_by!(account_id: conta.id, id: args.fetch('slot_id'))
    alvo.with_lock do # aprovação concorrente não é sobrescrita: revalida com o registro recarregado
      validar_roteiro!(alvo)
      Ramon::CalendarioConteudo.gravar_roteiro(conta, roteiro: args.fetch('roteiro'), slot_id: alvo.id, tema: (args['tema'] unless alvo.editado_em))
    end
    { slot_id: alvo.id }
  end

  def nota(conta, args)
    alvo = alvo_da_nota(conta, args)
    { id: Ramon::Notas.criar(alvo, texto: args.fetch('texto'), autor: { nome: 'Agente', origem: 'hub' }).id }
  end

  def validar_roteiro!(slot)
    raise ArgumentError, 'Roteiro só em horário de Reel.' unless slot.reel?
    raise ArgumentError, 'Roteiro já aprovado — o agente não sobrescreve.' if slot.roteiro_aprovado
    raise ArgumentError, 'Reel já gravado — o agente não mexe.' if slot.gravado
    raise ArgumentError, 'Horário já passou.' if slot.inicio <= Time.current
  end

  def alvo_da_nota(conta, args)
    raise ArgumentError, 'informe peca_id ou slot_id (exatamente um)' if args['peca_id'].present? == args['slot_id'].present?

    return Peca.find_by!(account_id: conta.id, id: args['peca_id']) if args['peca_id'].present?

    ConteudoSlot.find_by!(account_id: conta.id, id: args['slot_id'])
  end

  def hoje_sp = Time.find_zone(Ramon::GradeConteudo::FUSO).today

  private_class_method :conta_conteudo, :periodo, :resumo, :fila_resumo, :slot_resumo, :slots_livres, :n_opcoes, :com_espaco?,
                       :criar_rascunho, :dados_rascunho,
                       :validar_rascunho!, :validar_roteiro!, :alvo_da_nota, :formato_ok?,
                       :gravar_roteiro, :nota, :hoje_sp
end
