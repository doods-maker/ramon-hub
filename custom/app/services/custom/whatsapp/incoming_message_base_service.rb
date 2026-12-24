# Recebimento de mensagens do WhatsApp: mensagem e status que não se perdem, e a opção tocada pelo cliente.
module Custom::Whatsapp::IncomingMessageBaseService
  private

  # Erro no meio (ex.: timeout no download da mídia) solta o lock; senão o retry do job o encontra e descarta a mensagem.
  def process_messages
    super
  rescue StandardError
    Whatsapp::MessageDedupLock.new(messages_data.first[:id]).release! if @lock_desta_tentativa
    raise
  end

  def lock_message_source_id!
    @lock_desta_tentativa = super
  end

  # A Meta pode mandar vários status no mesmo webhook, e o oficial só lê o 1º.
  def process_statuses
    @processed_params[:statuses].each do |status|
      @processed_params = @processed_params.merge(statuses: [status])
      super()
    end
  end

  # O id do botão ou da linha tocada; o content guarda só o título.
  def message_content_attributes(message)
    reply_id = message.dig(:interactive, :button_reply, :id) || message.dig(:interactive, :list_reply, :id)
    super.merge({ interactive_reply_id: reply_id.presence }.compact)
  end

  # Opção do roteiro com título cortado ("…") vem inteira no id da linha (até Ramon::Roteiro::Opcoes::ID); a descrição
  # corta em 72. Id que não começa pelo título (lista de outra origem) não vale.
  def message_content(message)
    reply = message.dig(:interactive, :list_reply)
    titulo = reply.present? ? reply[:title].to_s : ''
    return super unless titulo.end_with?('…')

    reply[:id].to_s.start_with?(titulo.delete_suffix('…')) ? reply[:id] : reply[:description].presence || reply[:title]
  end
end
