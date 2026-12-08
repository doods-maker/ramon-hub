class Captain::Conversation::ResponseBuilderJob < ApplicationJob
  include Captain::Conversation::V1ActionClassifier

  MAX_MESSAGE_LENGTH = 10_000
  retry_on ActiveStorage::FileNotFoundError, attempts: 3, wait: 2.seconds
  retry_on Faraday::BadRequestError, attempts: 3, wait: 2.seconds

  def perform(conversation, assistant, message_id = nil)
    @conversation = conversation
    @inbox = conversation.inbox
    @assistant = assistant

    return if !conversation_pending? || mensagem_superada?(message_id)

    # ramon: Perfil da IA lido no início do turno (lead, Etapa e Pausa de agora valem até o envio)
    @perfil = Ramon::PerfilIa.de(@conversation)
    # Pausa ou lead em Perdido; ou o freio (atribuída a uma pessoa, teto de gasto, respostas demais na hora — Ramon::IaFreio):
    # sem LLM, a conversa vai para a fila humana
    return if @perfil.entregar_se_pausada! || Ramon::IaFreio.entregar!(@conversation, @perfil.lead)

    Current.executed_by = @assistant

    if captain_v2_enabled?
      generate_response_with_v2
    else
      generate_and_process_response
    end
  rescue ActiveStorage::FileNotFoundError, Faraday::BadRequestError => e
    handle_error(e)
    raise e
  rescue StandardError => e
    handle_error(e)
  ensure
    Current.executed_by = nil
  end

  private

  delegate :account, :inbox, to: :@conversation

  def generate_and_process_response
    message_history = collect_previous_messages
    @response = Captain::Llm::AssistantChatService.new(assistant: @assistant, conversation: @conversation).generate_response(
      message_history: message_history
    )
    classify_v1_response_action(message_history) if conversation_pending?
    process_response
  end

  def generate_response_with_v2
    # ponytail: retry_on (FileNotFound/BadRequest) repete o "IA leu"; raro, aceito. Idempotente por message_id se incomodar.
    Ramon::RastroIa.leu(@conversation) # ramon (P17): rastro da IA na caixa do escritório
    @response = Captain::Assistant::AgentRunnerService.new(assistant: @assistant, conversation: @conversation).generate_response(
      message_history: collect_previous_messages
    )
    process_response
  end

  def process_response
    # Check V2 before V1: error_response can set both signals at once when HandoffTool
    # fired before the runner errored. V2 must win — running V1 on top would duplicate
    # OOO and re-dispatch the bot_handoff event.
    if v2_handoff_tool_fired?
      if conversation_pending?
        # HandoffTool flipped the flag without committing — its perform returned a
        # failure string (e.g. "Conversation not found") before bot_handoff! ran. Fall
        # back to a full V1 handoff so the customer still ends up with a human.
        process_v1_handoff
      else
        # HandoffTool already opened the conversation inside the agent loop. All that's
        # left is the customer-facing follow-up message.
        process_v2_handoff
      end
    elsif v1_handoff_requested?
      # V1 only signals via the response string — no state has been touched yet. If
      # the conversation isn't pending anymore, a human took over mid-run; bail out
      # rather than posting a stale handoff message on top of their reply.
      return unless conversation_pending?

      process_v1_handoff
    elsif conversation_pending?
      # Classifica ANTES da transação: roundtrip do LLM não pode segurar o lock.
      memoizar_logistica(@response['response'])
      ActiveRecord::Base.transaction do
        create_messages
        Rails.logger.info("[CAPTAIN][ResponseBuilderJob] Incrementing response usage for #{account.id}")
        account.increment_response_usage
      end
    end
  end

  # ramon: o classificador custa LLM — só roda depois do Marcador e quando a logística pode sair sozinha.
  def memoizar_logistica(content)
    return unless @perfil.estado == :rascunho && @perfil.logistica_sai?

    @logistica_ok = Ramon::PilotoLogisticaService.logistica?(content, account: @conversation.account)
  end

  def collect_previous_messages
    @conversation
      .messages
      .where(message_type: [:incoming, :outgoing])
      .where(private: false).last(40) # ramon: só o fim da conversa (laudo/áudio pesam a cada turno); memória vem pela tool
      .map do |message|
      message_hash = {
        content: Captain::OpenAiMessageBuilderService.new(message: message).generate_content,
        role: message.message_type == 'incoming' ? 'user' : 'assistant'
      }

      # Include agent_name if present in additional_attributes
      message_hash[:agent_name] = message.additional_attributes['agent_name'] if message.additional_attributes&.dig('agent_name').present?

      message_hash
    end
  end

  # ramon: fase delicada da IA de andamento sem ela ter chamado a passagem — o texto dela + a passagem, numa mensagem só
  def v1_handoff_requested?
    legacy_v1_handoff_token? || classifier_v1_handoff_requested? ||
      Ramon::MenuEscritorio.passagem_obrigatoria?(@assistant, @response['response'])
  end

  def classifier_v1_handoff_requested?
    @response['action'] == 'handoff'
  end

  def legacy_v1_handoff_token?
    @response['response'] == 'conversation_handoff'
  end

  def v2_handoff_tool_fired?
    @response['handoff_tool_called']
  end

  def process_v1_handoff
    I18n.with_locale(@assistant.account.locale) do
      Rails.logger.info(
        "[CAPTAIN][ResponseBuilderJob] V1 handoff requested for account=#{account.id} conversation=#{@conversation.display_id} " \
        "source=#{@response&.dig('action_source') || 'legacy'} reason=#{@response&.dig('action_reason')}"
      )
      create_handoff_message
      @conversation.bot_handoff!
      report_v1_handoff_not_executed if conversation_pending?
      send_out_of_office_message_if_applicable
    end
  end

  def process_v2_handoff
    # HandoffTool already ran bot_handoff! + OOO inside the agent loop. Preserve
    # waiting_since so this message doesn't clear the timestamp it left in place.
    I18n.with_locale(@assistant.account.locale) do
      create_handoff_message(preserve_waiting_since: true)
    end
  end

  def send_out_of_office_message_if_applicable
    # Campaign conversations should never receive OOO templates — the campaign itself
    # serves as the initial outreach, and OOO would be confusing in that context.
    return if @conversation.campaign.present?

    ::MessageTemplates::Template::OutOfOffice.perform_if_applicable(@conversation)
  end

  def create_handoff_message(preserve_waiting_since: false)
    # Handoff é logística por definição (constraint global): sai sempre que a
    # logística sai (PerfilIa.decidir). Único call site (v1 e v2 passam por aqui),
    # então o flag é setado uma vez só, imediatamente antes da chamada.
    @enviando_handoff = true
    padrao = @assistant.config['handoff_message'].presence || I18n.t('conversations.captain.handoff')
    # ramon: IA de andamento — o texto do turno + a passagem numa mensagem só (Ramon::MenuEscritorio.texto_do_handoff)
    create_outgoing_message(Ramon::MenuEscritorio.texto_do_handoff(@assistant, @response&.dig('response'), padrao),
                            preserve_waiting_since: preserve_waiting_since)
  end

  def create_messages
    raise ArgumentError, 'Message content cannot be blank' if @response['response'].blank?

    create_outgoing_message(@response['response'], agent_name: @response['agent_name'])
  end

  def create_outgoing_message(message_content, agent_name: nil, preserve_waiting_since: false)
    # `||=`: belt-and-suspenders pro caso de um caller futuro pular `perform`.
    @perfil ||= Ramon::PerfilIa.de(@conversation)
    # ramon: quem decide é o Perfil da IA (Ramon::PerfilIa.decidir), com a Etapa do início do turno.
    decisao, motivo = @perfil.decidir_turno(@response, logistica: @logistica_ok, handoff: @enviando_handoff == true)
    return create_draft_note(message_content, motivo) if decisao == :rascunho

    additional_attrs = agent_name.present? ? { agent_name: agent_name } : {}

    # ramon (20/10): o que sai sozinho espera o atraso aleatório no envio (Ramon::RespostaIaAtrasadaJob); rascunho nasce na hora
    Ramon::RespostaIaAtrasadaJob.set(wait: rand(Ramon::IaLimites.de(account)[:atraso]).seconds).perform_later(
      @conversation,
      { message_type: :outgoing, account_id: account.id, inbox_id: inbox.id, sender: @assistant, content: message_content,
        additional_attributes: additional_attrs,
        # ramon (15/10): content_type + content_attributes; pergunta de escolha do roteiro vai com botões se a tese pedir
        **Ramon::Roteiro::Opcoes.atributos(@conversation, message_content, @perfil.carimbo(@enviando_handoff), @response, handoff: @enviando_handoff),
        preserve_waiting_since: preserve_waiting_since },
      # ramon: imagem do passo a passo do turno vai anexada a esta resposta (uma mensagem só); nunca no aviso de handoff
      @message_id, handoff: @enviando_handoff == true, passo_a_passo: (@response&.dig('passo_a_passo') unless @enviando_handoff)
    )
  end

  # ramon: agente de atendimento com humano no meio (Fatia 2 da area de IA).
  # Quando o Perfil da IA segura a resposta, NADA chega ao cliente: ela vira nota
  # privada no proprio painel da conversa, com o mesmo prefixo RASCUNHO do resto
  # do hub, e quem revisa e envia e o atendente. O motivo vai junto (ramon_ia_rascunho).
  def create_draft_note(message_content, motivo)
    @conversation.messages.create!(message_type: :outgoing, private: true, account_id: account.id,
                                   inbox_id: inbox.id, sender: @assistant, content: "#{Ramon::RascunhoCarimbo::PREFIXO}\n#{message_content}",
                                   content_attributes: { 'ramon_ia_rascunho' => @perfil.rastro(@enviando_handoff).merge('motivo' => motivo) })
    Ramon::AvisoDaIa.rascunho(@perfil.lead) # nota privada não notifica: sino + push ao responsável (1×/10 min)
  end

  def handle_error(error)
    log_error(error)
    @response ||= {}
    @response['action_source'] ||= 'error'
    @response['action_reason'] ||= error_action_reason(error)
    process_v1_handoff if conversation_pending?
    true
  end

  def log_error(error)
    ChatwootExceptionTracker.new(error, account: account).capture_exception
  end

  def error_action_reason(error)
    error.class.name.underscore.tr('/', '_')
  end

  # ramon: numa linha só — a classe está no teto do Metrics/ClassLength.
  def captain_v2_enabled? = account.feature_enabled?('captain_integration_v2')

  def report_v1_handoff_not_executed
    error = StandardError.new("Captain V1 handoff requested but conversation #{@conversation.display_id} is still pending")
    ChatwootExceptionTracker.new(error, account: account).capture_exception
    Rails.logger.error(
      "[CAPTAIN][ResponseBuilderJob] V1 handoff requested but not executed for account=#{account.id} " \
      "conversation=#{@conversation.display_id}"
    )
  end

  # ramon: cliente mandou outra mensagem durante o atraso aleatório → o job dela responde tudo. Retry/deploy no meio do
  # turno: o assistente já respondeu (ou deixou rascunho) depois desta mensagem → não responde de novo.
  def mensagem_superada?(message_id)
    @message_id = message_id || @conversation.messages.incoming.maximum(:id) # o envio atrasado (RespostaIaAtrasadaJob) parte dela
    novas = @conversation.messages.where('id > ?', message_id)
    message_id.present? && (novas.incoming.exists? || novas.exists?(sender_type: 'Captain::Assistant'))
  end

  def conversation_pending?
    status = Conversation.uncached { Conversation.where(id: @conversation.id).pick(:status) }
    status == 'pending' || status == Conversation.statuses[:pending]
  end
end
Captain::Conversation::ResponseBuilderJob.prepend(Ramon::IaDigitando) # FORK(ramon): IA digitando só para a equipe
