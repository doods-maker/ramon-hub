require 'agents'

class Captain::Tools::BasePublicTool < Agents::Tool
  NEWER_MESSAGE_ARRIVED = 'Tool skipped because a newer customer message arrived'.freeze

  # A tool class built at runtime needs a constant, or Class#name is nil and the LLM request gets an empty function name.
  # Registering a name again replaces the class an earlier build left there.
  def self.register_generated(namespace, class_name, tool_class)
    namespace.send(:remove_const, class_name) if namespace.const_defined?(class_name, false)
    namespace.const_set(class_name, tool_class)
  end

  def initialize(assistant)
    @assistant = assistant
    super()
  end

  # A tool that changes nothing can still run after a newer customer message, and can run for a reply suggestion
  def read_only?
    false
  end

  # The tool to use when an admin or an agent is the user. A tool that fills verified values builds its Copilot version.
  def for_copilot
    self
  end

  # ramon: log auditavel da tela Execucoes (Fatia 3 da area de IA). O
  # instrumentation nativo do Captain so grava com OpenTelemetry ligado, e aqui
  # nao esta — sem isto nao ha o que auditar. Registrar nunca pode derrubar a
  # tool: falha de gravacao vira linha de log e o resultado segue.
  # ramon: tool que estoura NAO pode derrubar a resposta inteira. O runner do
  # agente devolve output nil quando uma tool levanta, o job trata isso como
  # resposta em branco e transfere a conversa — foi o que aconteceu com o
  # faq_lookup, que depende de embeddings da OpenAI (esta instalacao so tem
  # DeepSeek). O erro vira String pro LLM, que segue a conversa sem a tool, e
  # fica registrado com status 'erro' na tela Execucoes.
  ERRO_NA_TOOL = 'A ferramenta falhou agora. Siga sem ela e avise que esse dado nao pode ser consultado no momento.'.freeze

  # ramon (roteiro F5, spec §5 fail-safe): a ferramenta que falhou marca o turno no state da execução; o
  # AgentRunnerService devolve 'ferramenta_falhou' e o ResponseBuilderJob faz a resposta do turno virar rascunho.
  FALHOU = :ramon_ferramenta_falhou

  # ramon: o roteiro recusou a passagem para a equipe neste turno (Ramon::TurnoDoAgente#track_handoff_usage).
  PASSAGEM_RECUSADA = :ramon_passagem_recusada

  # ramon (roteiro F5, LGPD): dado pessoal fora da tela Execuções. A tool que recebe mais dado pessoal redefine a lista.
  PARAMS_SENSIVEIS = %i[cpf].freeze

  # ramon: modo teste (Casos de teste da IA). Com source 'teste' no estado, so
  # as consultas rodam; o resto devolve o que faria, sem executar nada.
  SOURCE_TESTE = 'teste'.freeze

  # ramon: tool de escritório (agenda, funil, AdvBox por nome/CPF livre) só roda para a equipe. No atendimento, a IA
  # fala com o CLIENTE e ele pediria dado de terceiro; a tool que se declara so_equipe? recusa ali, anexada ou não.
  SO_EQUIPE = 'Essa consulta e so da equipe do escritorio e nao roda no atendimento ao cliente. Siga sem ela.'.freeze

  def self.so_equipe? = false

  def self.teste?(tool_context)
    tool_context&.state&.dig(:source).to_s == SOURCE_TESTE
  end

  # CPF etc. viram '***' tanto no registro de Execuções quanto na simulação do teste (que também vai para o ToolRun).
  # self:: = a lista da tool que chamou (sem ele, o escopo léxico daria sempre a da base).
  def self.mascarar(params)
    params.to_h { |chave, valor| [chave, self::PARAMS_SENSIVEIS.include?(chave.to_sym) ? '***' : valor.to_s] }
  end

  def self.simulacao(nome, params)
    "[TESTE] faria #{nome}(#{mascarar(params).map { |chave, valor| "#{chave}: #{valor}" }.join(', ')})"
  end

  def execute(tool_context, **params)
    inicio = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    resultado = no_lugar_de_executar(tool_context, params) || super
    registrar_execucao(tool_context, params, resultado, 'ok', inicio)
    resultado
  rescue StandardError => e
    Rails.logger.error("#{self.class.name}: falhou (#{e.class}: #{e.message})")
    tool_context&.state&.store(FALHOU, true)
    registrar_execucao(tool_context, params, "#{e.class}: #{e.message}", 'erro', inicio)
    ERRO_NA_TOOL
  end

  private

  # O que volta sem rodar a ferramenta: só da equipe, simulação no teste ou mensagem mais nova do cliente. nil = roda.
  def no_lugar_de_executar(tool_context, params)
    return SO_EQUIPE if self.class.so_equipe? && atendimento?(tool_context&.state)
    return self.class.simulacao(id_catalogo, params) if escreve_em_teste?(tool_context)

    return failure_result(NEWER_MESSAGE_ARRIVED, tool_context.state) if superada?(tool_context)

    recusa_do_roteiro(tool_context, params)
  end

  # Reunião, contrato e passagem esperam o roteiro (Ramon::Roteiro::Conducao). A passagem é recusada uma vez por turno: na
  # segunda, vale a decisão da IA.
  def recusa_do_roteiro(tool_context, params)
    turno = tool_context.state&.dig(:ramon_turno)
    return unless turno && ::Ramon::Roteiro::Conducao::ESPERAM.include?(id_catalogo)

    recusa = no_lead_do_turno(tool_context.state) do |lead|
      ::Ramon::Roteiro::Conducao.new(lead, bloqueadas: turno['bloqueadas']).recusa(id_catalogo, motivo: params[:reason_category])
    end
    id_catalogo == ::Ramon::Roteiro::Conducao::EQUIPE ? passagem_recusada(recusa, turno, tool_context.state) : recusa
  end

  def passagem_recusada(recusa, turno, state)
    return if recusa.nil? || turno['passagem_avisada']

    turno['passagem_avisada'] = state[PASSAGEM_RECUSADA] = true
    recusa
  end

  # O lead da conversa em atendimento, ou o descartável do Testar com roteiro; nos outros lugares, nenhum.
  def no_lead_do_turno(state, &)
    return ::Ramon::Roteiro::Teste.com_lead(@assistant.account, state[:roteiro_teste], &) if state&.dig(:roteiro_teste)

    lead = account_scoped(::Lead).find_by(conversation_id: state.dig(:conversation, :id)) if atendimento?(state)
    yield lead if lead
  end

  # Atendimento ao cliente = a IA respondendo na conversa (ResponseBuilderJob: conversa no state e sem source).
  # Copiloto, agente, Testar e fluxos trazem source (ou nao tem conversa).
  def atendimento?(state) = state&.dig(:conversation, :id).present? && state[:source].blank?

  # A trava do oficial (4.21.0): chegou mensagem mais nova do cliente, a ferramenta que muda algo não roda.
  def superada?(tool_context) = !read_only? && newer_customer_message_arrived?(tool_context&.state)

  # RubyLLM::Tool#name devolve "captain-tools-checar_prescricao"; o catalogo
  # (config/agents/tools.yml) e as telas usam o id.
  def id_catalogo
    name.to_s.split('-').last
  end

  # Ferramenta fora do catalogo conta como escrita: no teste, na duvida, nao executa.
  def escreve_em_teste?(tool_context)
    self.class.teste?(tool_context) && !consulta_no_catalogo?
  end

  def consulta_no_catalogo?
    ::Captain::Assistant.built_in_agent_tools.find { |tool| tool[:id] == id_catalogo }&.dig(:nivel) == 'consulta'
  end

  def registrar_execucao(tool_context, params, resultado, status, inicio)
    ::Captain::ToolRun.create!(
      account_id: @assistant&.account_id, assistant_id: @assistant&.id, **origem(tool_context),
      lead_id: Integer(params[:lead_id].to_s, exception: false),
      tool_name: id_catalogo, status: status,
      params: self.class.mascarar(params.except(:lead_id)),
      resultado: resultado.to_s.truncate(::Captain::ToolRun::MAX_RESULTADO),
      duration_ms: ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - inicio) * 1000).round
    )
  rescue StandardError => e
    Rails.logger.warn("Captain::ToolRun: nao registrou execucao de #{name} (#{e.class}: #{e.message})")
  end

  # source separa playground/teste do atendimento real nas telas.
  def origem(tool_context)
    state = tool_context&.state || {}
    { conversation_id: state.dig(:conversation, :id), source: state[:source]&.to_s }
  end

  def account_scoped(model_class)
    model_class.where(account_id: @assistant.account_id)
  end

  def failure_result(message, state)
    state&.dig(:source) == 'playground' ? "ERROR: #{message}" : message
  end

  def find_conversation(state)
    conversation_id = state&.dig(:conversation, :id)
    return nil unless conversation_id

    account_scoped(::Conversation).find_by(id: conversation_id)
  end

  def find_contact(state)
    contact_id = state&.dig(:contact, :id)
    return nil unless contact_id

    account_scoped(::Contact).find_by(id: contact_id)
  end

  def newer_customer_message_arrived?(state)
    responding_to_message_id = state&.dig(:responding_to_message_id)
    return false if responding_to_message_id.blank?

    conversation_id = state&.dig(:conversation, :id)

    ::Message.uncached do
      account_scoped(::Message)
        .where(conversation_id: conversation_id)
        .captain_response_triggering
        .exists?(['messages.id > ?', responding_to_message_id])
    end
  end

  def log_tool_usage(action, details = {})
    Rails.logger.info do
      "#{self.class.name}: #{action} for assistant #{@assistant&.id} - #{details.inspect}"
    end
  end
end
