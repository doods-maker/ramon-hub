module Concerns::Agentable
  extend ActiveSupport::Concern

  DEFAULT_TEMPERATURE = 0.5
  # FORK-PONTO (ramon): no Claude 5.x o raciocínio só vale para as instruções em que nasceu, e a passagem para um
  # cenário troca as instruções no meio do turno: a API recusava a conversa (400). drop_block manda descartá-lo.
  DESCARTAR_RACIOCINIO_NA_PASSAGEM = {
    headers: { 'anthropic-beta' => 'thinking-binding-controls-2026-08-01' },
    params: { thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } } }
  }.freeze

  # ramon: sem_tools = ids do catálogo que o Perfil da IA bloqueia no turno (Ramon::PerfilIa#tools_bloqueadas).
  def agent(sem_tools: [], runtime_configuration: nil, runtime_agent_name: nil)
    model = agent_model
    Agents::Agent.new(
      name: runtime_agent_name || agent_name,
      instructions: ->(context) { agent_instructions(context, runtime_configuration: runtime_configuration) },
      tools: agent_tools(sem_tools),
      model: model,
      response_schema: agent_response_schema,
      **Captain::ResponsesConfig.options(model: model, temperature: temperature.presence&.to_f || DEFAULT_TEMPERATURE),
      **(model.to_s.match?(/\Aclaude-[a-z]+-5/) ? DESCARTAR_RACIOCINIO_NA_PASSAGEM : {})
    )
  end

  def agent_instructions(context = nil, prompt_template: template_name, runtime_configuration: nil)
    enhanced_context = runtime_prompt_context(prompt_context, runtime_configuration)

    if context
      state = context.context[:state] || {}
      config = state[:assistant_config] || {}
      enhanced_context = enhanced_context.merge(
        current_time: format_current_time(state[:timezone]),
        conversation: state[:conversation] || {},
        contact: config['feature_contact_attributes'].present? ? state[:contact] : nil,
        can_verify_email: state[:can_verify_email],
        verified_email: state[:verified_email],
        campaign: state[:campaign] || {},
        message_length_limit: state[:message_length_limit]
      )
      enhanced_context = com_gatilhos(enhanced_context, [*state[:ramon_gatilhos], *state[:ramon_situacao]])
    end

    Captain::PromptRenderer.render(prompt_template, enhanced_context.with_indifferent_access)
  end

  # FORK-PONTO (ramon): o modelo do atendimento sai da tela Uso e custo (Ramon::LlmEscolha; sem escolha, a env
  # RAMON_CAPTAIN_MODEL). O oficial leria CAPTAIN_OPEN_AI_MODEL, que nesta instalação já guardou o modelo da transcrição.
  def agent_model
    Ramon::LlmEscolha.para(try(:account), 'atendimento')[:model]
  end

  private

  # ramon: Gatilhos de equipe ligados na Etapa da conversa (Ramon::PerfilIa#textos_dos_gatilhos) e a situação do roteiro entram nas diretrizes.
  def com_gatilhos(contexto, gatilhos)
    return contexto if gatilhos.blank?

    contexto.merge(response_guidelines: Array(contexto[:response_guidelines]) + gatilhos)
  end

  def runtime_prompt_context(context, runtime_configuration)
    return context unless runtime_configuration

    runtime_configuration.prompt_context_for(self, context)
  end

  def agent_name
    raise NotImplementedError, "#{self.class} must implement agent_name"
  end

  def template_name
    self.class.name.demodulize.underscore
  end

  def agent_tools(_sem_tools = [])
    []  # Default implementation, override if needed
  end

  # FORK-PONTO (ramon): a DeepSeek recusa response_format json_schema e a resposta sairia vazia; sem schema ela responde
  # em texto, que o AgentRunnerService embrulha.
  def agent_response_schema
    Captain::HandoffResponseSchema unless agent_model.to_s.downcase.start_with?('deepseek')
  end

  def format_current_time(timezone)
    tz = ActiveSupport::TimeZone[timezone] if timezone.present?
    time = tz ? Time.current.in_time_zone(tz) : Time.current
    time.strftime('%A, %B %d, %Y %I:%M %p %Z')
  end

  def prompt_context
    raise NotImplementedError, "#{self.class} must implement prompt_context"
  end
end
