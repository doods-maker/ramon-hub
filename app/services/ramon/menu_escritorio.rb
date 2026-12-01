# Menu da caixa do escritório (inbox.portaria_enabled): toda conversa nova recebe "Recepção / Meu processo" e é roteada
# pela escolha do cliente. Estado em conversation.additional_attributes['ramon_escritorio']: nil → 'menu' → 'recepcao' |
# 'meu_processo' (o PR 2 lê 'meu_processo' para ligar a IA de andamento). Conversa com responsável ou com resposta de
# pessoa nunca recebe menu. Textos aprovados (spec 2026-12-01-menu-andamento-escritorio-design.md §5.1).
class Ramon::MenuEscritorio
  CHAVE = 'ramon_escritorio'.freeze
  ETIQUETA = 'andamento-ia'.freeze
  MENU = 'Olá! Aqui é o Ramon Antonio Advogados. Pra te atender mais rápido, toque na opção do seu assunto:'.freeze
  CONFIRMACAO_RECEPCAO = 'Certo! Já te passei para a nossa Recepção. Em instantes alguém te responde por aqui.'.freeze
  OPCOES = [{ title: 'Recepção', value: 'recepcao' }, { title: 'Meu processo', value: 'meu_processo' }].freeze

  # -> :menu | :recepcao | :meu_processo | nil (não agiu)
  def self.processar(message)
    return unless message.incoming? && message.inbox.portaria_enabled?

    conversation = message.conversation
    # lock + estado relido: cobre retry do Sidekiq e duas mensagens do cliente juntas
    conversation.with_lock { passo(conversation, message) }
  end

  def self.reiniciar(conversation)
    atributos = conversation.additional_attributes || {}
    return unless atributos.key?(CHAVE)

    conversation.update!(additional_attributes: atributos.except(CHAVE))
  end

  def self.passo(conversation, message)
    return if conversation.assignee_id.present? || pessoa_escreveu?(conversation)

    case (conversation.additional_attributes || {})[CHAVE]
    when nil then enviar_menu(conversation)
    when 'menu' then escolher(conversation, opcao(message))
    end
  end

  def self.pessoa_escreveu?(conversation)
    # human_response? (privado no Message) cobre agente e eco do app WhatsApp Business (external_echo)
    conversation.messages.outgoing.where(private: false).any? { |m| m.send(:human_response?) }
  end

  def self.enviar_menu(conversation)
    enviar(conversation, MENU, content_type: 'input_select', content_attributes: { items: OPCOES })
    gravar(conversation, 'menu')
    :menu
  end

  def self.escolher(conversation, escolha)
    gravar(conversation, escolha)
    if escolha == 'meu_processo'
      conversation.add_labels([ETIQUETA])
      enviar(conversation, CONFIRMACAO_RECEPCAO) # PR 1: sem IA, cai na Recepção; o PR 2 troca por andamento
    else
      avisar_recepcao(conversation)
    end
    escolha.to_sym
  end

  def self.avisar_recepcao(conversation)
    inbox = conversation.inbox
    if inbox.out_of_office? && inbox.out_of_office_message.present?
      MessageTemplates::Template::OutOfOffice.new(conversation: conversation).perform
    else
      enviar(conversation, CONFIRMACAO_RECEPCAO)
    end
  end

  # id do botão tem prioridade; senão o texto casa com o id, o título ou o número ("1"/"2"); o resto vai à Recepção
  def self.opcao(message)
    texto = normalizar((message.content_attributes || {})['interactive_reply_id'].presence || message.content)
    achada = OPCOES.each_with_index.find do |o, i|
      [o[:value], normalizar(o[:title]), (i + 1).to_s].include?(texto)
    end
    achada ? achada.first[:value] : 'recepcao'
  end

  def self.normalizar(texto)
    I18n.transliterate(texto.to_s).strip.downcase
  end

  def self.gravar(conversation, estado)
    conversation.update!(additional_attributes: (conversation.additional_attributes || {}).merge(CHAVE => estado))
  end

  def self.enviar(conversation, content, extra = {})
    conversation.messages.create!(
      { account_id: conversation.account_id, inbox_id: conversation.inbox_id, message_type: :outgoing, content: content }.merge(extra)
    )
  end

  private_class_method :passo, :pessoa_escreveu?, :enviar_menu, :escolher, :avisar_recepcao, :opcao, :normalizar, :gravar, :enviar
end
