# O que o escritório acrescenta à execução do agente (Captain::Assistant::AgentRunnerService), por prepend no fim do
# arquivo dele: custo de cada execução, gatilhos e ações do Perfil da IA e o que o turno devolve para quem decide o envio.
module Ramon::TurnoDoAgente
  private

  # Tela Uso e custo: uma linha por execução, inclusive a que falhou e a repetida por vazamento de ferramenta.
  def run_agents(message_history)
    inicio = Ramon::LlmUso.agora_ms
    @last_run_result = nil
    super
  ensure
    Ramon::LlmUso.registrar_agente(assistant: @assistant, result: @last_run_result, inicio: inicio, source: @source, conversation: @conversation)
  end

  # Gatilhos da Etapa no prompt (Ramon::PerfilIa).
  def build_state
    super.merge(ramon_gatilhos: Ramon::PerfilIa.textos_do_turno(@conversation, @assistant.account))
  end

  # Permissão "nunca" no Perfil da IA = a Tool nem é oferecida ao modelo.
  def default_agent_graph
    skills = @assistant.scenarios.enabled.map { |skill| skill.agent(sem_tools: tools_bloqueadas) }
    wire_agents(@assistant.agent(sem_tools: tools_bloqueadas), skills)
  end

  # Testar sem conversa: nada bloqueado; Testar com roteiro: o perfil do teste (PlaygroundRunnerService).
  def tools_bloqueadas = @tools_bloqueadas ||= @conversation ? Ramon::PerfilIa.de(@conversation).tools_bloqueadas : []

  # A saída "humano" do roteiro já fez bot_handoff! (Ramon::Roteiro::Efeitos.humano) e marca o state: conta como
  # passagem concluída pelo sinal, nunca pelo texto da Tool.
  def track_handoff_usage(tool_name, handoff_tool_name, context_wrapper)
    anotar_tool_usada(tool_name, context_wrapper)
    pelo_roteiro = context_wrapper&.context&.dig(:state, Captain::Tools::RoteiroRegistrarTool::HANDOFF)
    super(pelo_roteiro ? handoff_tool_name : tool_name, handoff_tool_name, context_wrapper)
    @handoff_tool_completed = true if pelo_roteiro
  end

  # Ids do catálogo ("captain-tools-<id>") das Tools do turno; o Ramon::PerfilIa.decidir segura a resposta de Tool de texto.
  def anotar_tool_usada(tool_name, context_wrapper)
    state = context_wrapper&.context&.dig(:state)
    (state[:ramon_tools_usadas] ||= []) << tool_name.to_s.split('-').last if state
  end

  # roteiro_passo: o passo mostrado à IA neste turno (só a pergunta dele ganha botões, Ramon::Roteiro::Opcoes).
  # passo_a_passo: a imagem que vai com a resposta. Só entra o que aconteceu no turno.
  def process_agent_result(run_result)
    estado = Hash(run_result.context.to_h[:state])
    super.merge({ 'ferramenta_falhou' => estado[Captain::Tools::BasePublicTool::FALHOU],
                  'roteiro_passo' => estado[Captain::Tools::RoteiroPassoAtualTool::MOSTRADO],
                  'tools_usadas' => estado[:ramon_tools_usadas],
                  'passo_a_passo' => estado[Ramon::Documentos::PassoAPasso::ESTADO] }.compact_blank)
  end
end
