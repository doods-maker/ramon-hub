# Como a IA do escritório responde (Captain::Conversation::ResponseBuilderJob), por prepend no fim do arquivo dele: o Perfil
# da IA e o freio antes de gastar LLM; depois, enviar com atraso ou deixar rascunho para a equipe.
module Ramon::RespostaDaIa
  def perform(conversation, assistant, responding_to_message_id = nil)
    @conversation = conversation
    @assistant = assistant
    # o envio atrasado (RespostaIaAtrasadaJob) parte dela
    @message_id = responding_to_message_id || conversation.messages.incoming.maximum(:id)
    return if conversation_pending? && (ja_respondida?(responding_to_message_id) || entregue_a_equipe?)

    super
  end

  private

  # Retry ou deploy no meio do turno: o assistente já respondeu (ou deixou rascunho) depois desta mensagem.
  def ja_respondida?(message_id)
    message_id.present? && @conversation.messages.where('id > ?', message_id).exists?(sender_type: 'Captain::Assistant')
  end

  # Perfil lido no início do turno (lead, Etapa e Pausa de agora valem até o envio). Pausa ou lead em Perdido, ou o freio
  # (atribuída a uma pessoa, teto de gasto, respostas demais na hora): sem LLM, a conversa vai para a fila humana.
  def entregue_a_equipe?
    @perfil = Ramon::PerfilIa.de(@conversation)
    @perfil.entregar_se_pausada! || Ramon::IaFreio.entregar!(@conversation, @perfil.lead)
  rescue StandardError => e
    handle_error(e)
  end

  def generate_response_with_v2
    # ponytail: retry_on (FileNotFound/BadRequest) repete o "IA leu"; raro, aceito. Idempotente por message_id se incomodar.
    Ramon::RastroIa.leu(@conversation)
    super
  end

  def process_standard_response
    return process_failure_handoff if passagem_no_texto?

    # Classifica ANTES da transação do super: a ida ao LLM não pode segurar o lock.
    memoizar_logistica(@response['response'])
    super
    # ponytail: a sessão da resposta com atraso fica sem o vínculo com a mensagem, que ainda não nasceu; as FAQs usadas contam.
    capture_assistant_session(result_message: nil, credits_consumed: 1.0) if @enviada_com_atraso
  end

  # Contadores do Chatwoot: rascunho não é resposta ao cliente; a que sai com atraso é registrada no envio.
  def record_v2_response_completed(message)
    super unless message.private?
  end

  # Fase delicada da IA de andamento sem ela ter chamado a passagem, ou o modelo escreveu o código da passagem.
  def passagem_no_texto?
    @response['response'] == 'conversation_handoff' || Ramon::MenuEscritorio.passagem_obrigatoria?(@assistant, @response['response'])
  end

  # O classificador custa LLM: só roda depois do Marcador e quando a logística pode sair sozinha.
  def memoizar_logistica(content)
    return unless @perfil.estado == :rascunho && @perfil.logistica_sai?

    @logistica_ok = Ramon::PilotoLogisticaService.logistica?(content, account: account)
  end

  # Troca o método inteiro: o texto da passagem é outro (o turno + a passagem numa mensagem só, na IA de andamento).
  def create_handoff_message(preserve_waiting_since: false)
    @enviando_handoff = true
    padrao = @assistant.config['handoff_message'].presence || I18n.t('conversations.captain.handoff')
    @handoff_message = create_outgoing_message(Ramon::MenuEscritorio.texto_do_handoff(@assistant, @response&.dig('response'), padrao),
                                               preserve_waiting_since: preserve_waiting_since)
  end

  # Troca o método inteiro: quem decide entre enviar e rascunho é o Perfil da IA, com a Etapa do início do turno.
  # Devolve o rascunho, ou nil quando a mensagem ainda vai nascer no envio atrasado (é ele que registra a resposta).
  def create_outgoing_message(message_content, agent_name: nil, response_parts: nil, preserve_waiting_since: false)
    @perfil ||= Ramon::PerfilIa.de(@conversation)
    decisao, motivo = @perfil.decidir_turno(@response, logistica: @logistica_ok, handoff: @enviando_handoff == true)
    return create_draft_note(message_content, motivo) if decisao == :rascunho

    atributos = { 'agent_name' => agent_name, Captain::Assistant::ResponseParts::MESSAGE_ATTRIBUTE_KEY => response_parts }.compact
    enviar_com_atraso(message_content, atributos, preserve_waiting_since)
    @enviada_com_atraso = true
    nil
  end

  def enviar_com_atraso(message_content, atributos, preserve_waiting_since)
    Ramon::RespostaIaAtrasadaJob.set(wait: rand(Ramon::IaLimites.de(account)[:atraso]).seconds).perform_later(
      @conversation,
      { message_type: :outgoing, account_id: account.id, inbox_id: inbox.id, sender: @assistant, content: message_content,
        additional_attributes: atributos,
        # content_type + content_attributes; pergunta de escolha do roteiro vai com botões se a tese pedir
        **Ramon::Roteiro::Opcoes.atributos(@conversation, message_content, @perfil.carimbo(@enviando_handoff), @response, handoff: @enviando_handoff),
        preserve_waiting_since: preserve_waiting_since },
      # imagem do passo a passo do turno vai anexada a esta resposta (uma mensagem só); nunca no aviso de handoff
      @message_id, handoff: @enviando_handoff == true, passo_a_passo: (@response&.dig('passo_a_passo') unless @enviando_handoff)
    )
  end

  # Quando o Perfil da IA segura a resposta, NADA chega ao cliente: vira nota privada com o prefixo RASCUNHO, e quem
  # revisa e envia é o atendente. O motivo vai junto (ramon_ia_rascunho).
  def create_draft_note(message_content, motivo)
    nota = @conversation.messages.create!(
      message_type: :outgoing, private: true, account_id: account.id, inbox_id: inbox.id, sender: @assistant,
      content: "#{Ramon::RascunhoCarimbo::PREFIXO}\n#{message_content}",
      content_attributes: { 'ramon_ia_rascunho' => @perfil.rastro(@enviando_handoff).merge('motivo' => motivo) }
    )
    Ramon::AvisoDaIa.rascunho(@perfil.lead) # nota privada não notifica: sino + push ao responsável (1×/10 min)
    nota
  end
end
