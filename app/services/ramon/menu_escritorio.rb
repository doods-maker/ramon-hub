# Menu da caixa do escritório (inbox.portaria_enabled): toda conversa nova recebe "Recepção / Meu processo" e é roteada
# pela escolha do cliente. Estado em conversation.additional_attributes['ramon_escritorio']: nil → 'menu' → 'recepcao' |
# 'meu_processo' (o PR 2 lê 'meu_processo' para ligar a IA de andamento). Conversa com responsável ou com resposta de
# pessoa desde a última resolução (corte) nunca recebe menu. Textos aprovados (spec 2026-12-01-menu-andamento-escritorio-design.md §5.1).
class Ramon::MenuEscritorio
  CHAVE = 'ramon_escritorio'.freeze
  ETIQUETA = 'andamento-ia'.freeze
  MENU = 'Olá! Aqui é o Ramon Antonio Advogados. Pra te atender mais rápido, toque na opção do seu assunto:'.freeze
  CONFIRMACAO_RECEPCAO = 'Certo! Já te passei para a nossa Recepção. Em instantes alguém te responde por aqui.'.freeze
  MENU_ID = 'ramon_escritorio_menu_id'.freeze
  CORTE = 'ramon_escritorio_corte'.freeze
  ESTADOS_FINAIS = %w[recepcao meu_processo].freeze
  NOME_ASSISTENTE = 'Andamento do escritório'.freeze
  OPCOES = [{ title: 'Recepção', value: 'recepcao' }, { title: 'Meu processo', value: 'meu_processo' }].freeze

  # -> :menu | :recepcao | :meu_processo | nil (não agiu)
  def self.processar(message)
    return unless message.incoming? && message.inbox.portaria_enabled?

    conversation = message.conversation
    return if ESTADOS_FINAIS.include?(atributos(conversation)[CHAVE]) # barato: sem lock nem consulta de mensagens

    # lock + estado relido: cobre retry do Sidekiq e duas mensagens do cliente juntas. reload antes: conversa recém-criada
    # fica com display_id "sujo" (o gatilho do banco o preenche) e o with_lock recusa registro com mudança não salva.
    conversation.reload.with_lock { passo(conversation, message) }
  end

  # Gate da IA de andamento: caixa do escritório, cliente em 'meu_processo' e ninguém assumiu a conversa.
  def self.andamento?(conversation)
    return false unless conversation&.inbox&.portaria_enabled?

    atributos(conversation)[CHAVE] == 'meu_processo' && conversation.assignee_id.nil?
  end

  # O assistente do seed (por nome); sem ele (seed não rodado, CI sem enterprise) = nil e o menu segue como no PR 1.
  # Sem condição: quem decide se vale para a conversa é `andamento?`.
  def self.assistente_de_andamento(conversation)
    conversation.account.try(:captain_assistants)&.find_by(name: NOME_ASSISTENTE)
  end

  # Resolver zera o estado e marca o corte: de lá em diante só conta resposta de pessoa escrita depois dele.
  def self.reiniciar(conversation)
    return unless conversation.inbox.portaria_enabled?

    corte = conversation.messages.maximum(:id).to_i
    conversation.update!(additional_attributes: atributos(conversation).except(CHAVE, MENU_ID).merge(CORTE => corte))
  end

  def self.passo(conversation, message)
    estado = atributos(conversation)[CHAVE]
    return if ESTADOS_FINAIS.include?(estado) || conversation.assignee_id.present? || pessoa_escreveu?(conversation)

    if estado.nil?
      enviar_menu(conversation)
    # rajada: mensagem que chegou antes do menu sair não é a escolha
    elsif message.id > atributos(conversation)[MENU_ID].to_i
      escolher(conversation, opcao(message))
    end
  end

  def self.pessoa_escreveu?(conversation)
    # human_response? (privado no Message) cobre agente e eco do app WhatsApp Business (external_echo)
    conversation.messages.outgoing.where(private: false).where('messages.id > ?', atributos(conversation)[CORTE].to_i)
                .includes(:sender).any? { |m| m.send(:human_response?) }
  end

  def self.enviar_menu(conversation)
    menu = enviar(conversation, MENU, content_type: 'input_select', content_attributes: { items: OPCOES })
    gravar(conversation, 'menu', MENU_ID => menu.id)
    :menu
  end

  def self.escolher(conversation, escolha)
    gravar(conversation, escolha)
    conversation.add_labels([ETIQUETA]) if escolha == 'meu_processo'
    avisar_recepcao(conversation) # PR 1: sem IA, "Meu processo" também cai na Recepção; o PR 2 troca por andamento
    escolha.to_sym
  end

  # fora do horário sai a ausência da caixa (a nativa é calada nas caixas com portaria); senão, a confirmação
  def self.avisar_recepcao(conversation)
    MessageTemplates::Template::OutOfOffice.perform_if_applicable(conversation) || enviar(conversation, CONFIRMACAO_RECEPCAO)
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

  def self.gravar(conversation, estado, extra = {})
    conversation.update!(additional_attributes: atributos(conversation).merge(CHAVE => estado).merge(extra))
  end

  def self.atributos(conversation)
    conversation.additional_attributes || {}
  end

  def self.enviar(conversation, content, extra = {})
    conversation.messages.create!(
      { account_id: conversation.account_id, inbox_id: conversation.inbox_id, message_type: :outgoing, content: content }.merge(extra)
    )
  end

  private_class_method :passo, :pessoa_escreveu?, :enviar_menu, :escolher, :avisar_recepcao, :opcao, :normalizar, :gravar, :enviar, :atributos
end
