# FORK-PONTO (ramon) — Inteligência A4 (I-X3): no painel do Copiloto da conversa, o assistente da EQUIPE
# (sem caixa conectada) com skills ligadas roda o MESMO agente do Testar (skills + ferramentas da banca),
# não o Captain::Copilot::TurnService do upstream. O de leads segue no upstream.
# Nada vai ao cliente: a resposta fica no painel; escrita no AdvBox segue a regra de ouro (prévia + "confirma?").
# Contexto do caso: Ramon::CopilotoPainel (LGPD). Uso e custo: source 'copiloto_painel'.
class Captain::Copilot::SkillsService
  ERRO = 'Não consegui responder agora. Tente de novo em instantes.'.freeze

  def self.usa?(assistant) = assistant.inboxes.none? && assistant.scenarios.enabled.exists?

  # run e token: a vez do painel e a trava dela (Captain::Copilot::TurnJob).
  def initialize(run, token)
    @run = run
    @token = token
    @thread = run.copilot_thread
    @assistant = @thread.assistant
  end

  # Sempre deixa uma resposta no painel (o "pensando" não fica girando) e encerra a vez: repetir rodaria o agente de novo
  # (pagaria duas vezes). Só a trava perdida sobe, porque aí outro job já assumiu.
  def responder
    mensagem = turno
    @run.with_lease(@token) do
      @run.release!(:completed, error: nil)
      @thread.copilot_messages.create!(message: mensagem.merge(run_id: @run.id), message_type: :assistant)
    end
  end

  private

  def turno
    mensagens = Ramon::CopilotoPainel.com_contexto(historico(@thread), @assistant.account, @run.conversation_id, @thread.user)
    resposta = agente.generate_response(message_history: mensagens)
    { content: texto(resposta), agent_name: resposta['agent_name'] }.compact
  rescue StandardError => e
    Rails.logger.error("[Captain::Copilot::SkillsService] painel sem resposta: #{e.class}: #{e.message}")
    { content: ERRO }
  end

  # A trava dura 2 minutos: renova a cada ferramenta, para o agente demorado não ser repetido por outro job.
  def agente
    renovar = ->(*) { @run.renew_lease(@token) }
    opcoes = Captain::Assistant::AgentRunnerService::RunOptions.new(source: 'copiloto_painel',
                                                                    callbacks: { on_tool_start: renovar, on_tool_complete: renovar })
    Captain::Assistant::AgentRunnerService.new(assistant: @assistant, run_options: opcoes)
  end

  # Como o Testar: agent_name em cada resposta, para o runner devolver o turno à skill dona
  # (prévia → "confirma?" → "sim" volta para a mesma skill, que grava no AdvBox).
  def historico(thread)
    thread.copilot_messages.where(message_type: %w[user assistant]).order(:created_at).map do |item|
      { role: item.message_type, content: item.message['content'], agent_name: item.message['agent_name'] }.compact
    end
  end

  def texto(resposta)
    return ERRO if resposta['reasoning'].to_s.start_with?('Error occurred') || resposta['response'] == 'conversation_handoff'

    resposta['response'].to_s.presence || ERRO
  end
end
