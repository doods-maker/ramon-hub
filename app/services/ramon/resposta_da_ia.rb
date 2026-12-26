# Como a IA do escritório responde (Captain::Conversation::ResponseBuilderJob), por prepend no fim do arquivo dele: o Perfil
# da IA e o freio antes de gastar LLM; depois, enviar com atraso ou deixar rascunho para a equipe.
module Ramon::RespostaDaIa
  # A frase com que as nossas skills passam a conversa ("alguém da equipe continua a conversa por aqui") e as variações
  # do modelo. "Vai te atender" e "vai te chamar" ficam de fora: é assim que a IA fala de reunião marcada.
  PROMESSA = /
    \balgu[eé]m\sda\s(nossa\s)?equipe\s(j[aá]\s)?(continua|segue|assume|vai\s(continuar|seguir|assumir))\b |
    \bequipe\s(j[aá]\s)?(continua|vai\scontinuar)\s(a|com\sa|essa|esta|nossa)\sconversa\b
  /xi
  # Oferta não é promessa: "se preferir, alguém da equipe continua", "quer que… ?".
  CONDICIONAL = /\b(se|quando|assim que|depois que)\b/i
  private_constant :PROMESSA, :CONDICIONAL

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
    return unless @enviada_com_atraso

    # A mensagem ainda não nasceu: quem liga a sessão a ela é o envio (RespostaIaAtrasadaJob).
    capture_assistant_session(result_message: nil, credits_consumed: 1.0)
    cumprir_promessa if prometeu_equipe?
  end

  # A IA disse ao cliente que a equipe continua sem chamar a ferramenta: ninguém era avisado (25/12/2026). O texto dela
  # vai ao cliente e a conversa passa. Rascunho não passa: o cliente ainda não leu a promessa.
  def cumprir_promessa
    @conversation.bot_handoff!
    send_out_of_office_message_if_applicable
    record_v2_failure_handoff(source: Captain::ConversationEvents::Sources::TOOL)
  end

  # O campo handoff sozinho não vale quando o roteiro recusou a passagem neste turno; a frase dita ao cliente, sim.
  def prometeu_equipe?
    promessa_no_texto? || (@response['handoff'] == true && !@response['passagem_recusada'])
  end

  def promessa_no_texto?
    @response['response'].to_s.split(/(?<=[.!?])\s+|\n+/).any? do |frase|
      dita = frase.match(PROMESSA)
      dita && !frase.end_with?('?') && !dita.pre_match.match?(CONDICIONAL)
    end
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
    @handoff_message = create_outgoing_message(Ramon::MenuEscritorio.texto_do_handoff(@assistant, @response&.dig('response'), frase_da_passagem),
                                               preserve_waiting_since: preserve_waiting_since)
  end

  def frase_da_passagem = @assistant.config['handoff_message'].presence || I18n.t('conversations.captain.handoff', locale: account.locale)

  # Troca o método inteiro: quem decide entre enviar e rascunho é o Perfil da IA, com a Etapa do início do turno.
  # Devolve o rascunho, ou nil quando a mensagem ainda vai nascer no envio atrasado (é ele que registra a resposta).
  def create_outgoing_message(message_content, agent_name: nil, response_parts: nil, preserve_waiting_since: false)
    @perfil ||= Ramon::PerfilIa.de(@conversation)
    decisao, motivo = @perfil.decidir_turno(@response, logistica: @logistica_ok, handoff: @enviando_handoff == true)
    return create_draft_note(message_content, motivo) if decisao == :rascunho

    if !@enviando_handoff && prometeu_equipe?
      # o envio atrasado só sai de conversa que já passou quando é aviso de passagem
      @enviando_handoff = true
      response_parts = nil
      message_content = "#{message_content}\n\n#{frase_da_passagem}" unless promessa_no_texto?
    end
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
