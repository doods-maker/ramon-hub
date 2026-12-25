# Resposta da IA que sai sozinha pro cliente (Perfil da IA): o texto nasce na hora e só o ENVIO espera o atraso
# aleatório (30s–3min, tela Como a IA atende) pra não ter ritmo de robô. Rascunho pra equipe não passa por aqui.
class Ramon::RespostaIaAtrasadaJob < ApplicationJob
  queue_as :high

  # Não sai se, depois da mensagem do cliente (apos_id), uma pessoa respondeu. Fora o aviso de handoff (sai com a
  # conversa já aberta), também não sai se o cliente escreveu de novo (o job da mensagem nova responde tudo) ou se a
  # conversa saiu da IA (pausada/assumida).
  # ponytail: "Só rascunho" ligado durante a espera não segura este envio (a conversa segue pendente); reler o Perfil
  # aqui se isso incomodar.
  # passo_a_passo: blob da imagem que a tool enviar_passo_a_passo preparou no turno; vai anexada a esta mensagem, que vira a
  # legenda (uma mensagem por resposta: Ramon::Documentos::PassoAPasso).
  def perform(conversation, message_params, apos_id, handoff: false, passo_a_passo: nil)
    depois = conversation.messages.where('messages.id > ?', apos_id)
    return if depois.outgoing.exists?(sender_type: 'User', private: false)
    return if !handoff && (cliente_escreveu?(depois) || !conversation.reload.pending?)

    mensagem = if passo_a_passo
                 Ramon::Documentos::PassoAPasso.criar_mensagem(conversation, message_params, passo_a_passo)
               else
                 conversation.messages.create!(message_params)
               end
    ligar_sessao(conversation, mensagem, apos_id)
    registrar_resposta(conversation, message_params[:sender], mensagem) unless handoff
  end

  private

  # A mesma regra do Chatwoot para "chegou mensagem nova": resposta automática de e-mail não conta.
  def cliente_escreveu?(depois)
    (ChatwootApp.enterprise? ? depois.captain_response_triggering : depois.incoming).exists?
  end

  # A sessão da IA foi gravada antes de a mensagem existir (Ramon::RespostaDaIa); é ela que mostra na tela de onde veio a resposta.
  def ligar_sessao(conversation, mensagem, apos_id)
    return unless ChatwootApp.enterprise? && mensagem.is_a?(Message)

    desde = conversation.messages.find(apos_id).created_at
    Captain::AgentSession.where(subject: conversation, result_id: nil, created_at: desde..).order(:id).last&.update!(result: mensagem)
  rescue StandardError => e
    Rails.logger.warn("Ramon::RespostaIaAtrasadaJob: #{e.class}: #{e.message}")
  end

  # Contadores do Chatwoot: a resposta conta quando sai de verdade. Falhar aqui não pode reenviar a mensagem (retry).
  def registrar_resposta(conversation, assistente, mensagem)
    return unless ChatwootApp.enterprise? && mensagem.is_a?(Message)

    Captain::ConversationEvents.response_completed(conversation: conversation, assistant: assistente, message: mensagem, at: Time.current)
  rescue StandardError => e
    Rails.logger.warn("Ramon::RespostaIaAtrasadaJob: #{e.class}: #{e.message}")
  end
end
