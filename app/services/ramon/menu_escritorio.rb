# Menu da caixa do escritório (inbox.portaria_enabled): toda conversa nova recebe "Recepção / Meu processo" e é roteada
# pela escolha do cliente. Estado em conversation.additional_attributes['ramon_escritorio']: nil → 'menu' → 'recepcao' |
# 'meu_processo'. Com o assistente "Andamento do escritório" (seed), "Meu processo" e texto livre LIGAM a IA ('meu_processo',
# etiqueta, conversa Pendente, resposta agendada); pessoa escrevendo (agente ou eco do app) ou handoff da IA DESLIGAM
# ('meu_processo' → 'recepcao', sem etiqueta, conversa Aberta). Sem o assistente, tudo como no PR 1 (Meu processo = Recepção).
# Conversa com responsável ou com resposta de pessoa desde a última resolução (corte) nunca recebe menu.
# Textos aprovados: spec 2026-12-01-menu-andamento-escritorio-design.md §5.1.
class Ramon::MenuEscritorio
  CHAVE = 'ramon_escritorio'.freeze
  ETIQUETA = 'andamento-ia'.freeze
  MENU = 'Olá! Aqui é o Ramon Antonio Advogados. Pra te atender mais rápido, toque na opção do seu assunto:'.freeze
  CONFIRMACAO_RECEPCAO = 'Certo! Já te passei para a nossa Recepção. Em instantes alguém te responde por aqui.'.freeze
  MENU_ID = 'ramon_escritorio_menu_id'.freeze
  CORTE = 'ramon_escritorio_corte'.freeze
  ESTADOS_FINAIS = %w[recepcao meu_processo].freeze
  NOME_ASSISTENTE = 'Andamento do escritório'.freeze
  # mesmo atraso do hook enterprise (Enterprise::MessageTemplates::HookExecutionService::ATRASO_ANEXO): anexo terminar de subir
  ATRASO_ANEXO = 5.seconds
  OPCOES = [{ title: 'Recepção', value: 'recepcao' }, { title: 'Meu processo', value: 'meu_processo' }].freeze

  # -> :menu | :recepcao | :meu_processo | nil (não agiu)
  def self.processar(message)
    return unless message.inbox.portaria_enabled?
    return pessoa_assumiu(message) unless message.incoming?

    conversation = message.conversation
    return if ESTADOS_FINAIS.include?(atributos(conversation)[CHAVE]) # barato: sem lock nem consulta de mensagens

    # lock + estado relido: cobre retry do Sidekiq e duas mensagens do cliente juntas. reload antes: conversa recém-criada
    # fica com display_id "sujo" (o gatilho do banco o preenche) e o with_lock recusa registro com mudança não salva.
    estado, assistente, ultima_id, espera = conversation.reload.with_lock { passo(conversation, message) }
    # a IA só é agendada DEPOIS do commit do lock: o job lê o status Pendente do banco e sairia sem responder
    # Se o enfileiramento falhar após o commit (Redis fora), o retry da mensagem acha estado final e não reagenda: a
    # conversa fica Pendente (visível em Conferir + aviso de 24h), nunca perdida.
    agendar_ia(conversation, assistente, ultima_id, espera) if assistente
    estado
  end

  # Desliga a IA de andamento: só vale em 'meu_processo' e com o assistente presente (sem ele, tudo como no PR 1).
  # Sem mensagem ao cliente (a da IA/handoff já saiu; pessoa escrevendo dispensa).
  # -> true se desligou
  def self.para_recepcao(conversation)
    conversation.reload
    return false unless atributos(conversation)[CHAVE] == 'meu_processo' && assistente_de_andamento(conversation)

    gravar(conversation, 'recepcao')
    conversation.update_labels(conversation.label_list - [ETIQUETA])
    conversation.open! if conversation.pending?
    true
  end

  # Gate da IA de andamento: caixa do escritório, cliente em 'meu_processo' e ninguém assumiu a conversa.
  def self.andamento?(conversation)
    return false unless conversation&.inbox&.portaria_enabled?

    atributos(conversation)[CHAVE] == 'meu_processo' && conversation.assignee_id.nil?
  end

  # ramon: na vez do handoff da IA de andamento, o texto que ela escreveu (ex.: "saiu uma decisão, a advogada vai explicar")
  # e a mensagem de passagem saem numa mensagem só (a ordem é garantida; o atraso aleatório de duas poderia trocá-las).
  # Outros assistentes: só a mensagem de handoff. 'conversation_handoff' é o token legado de erro, não texto de cliente.
  # A IA às vezes copia a frase fixa que as instruções citam (com outro espaço, caixa ou sem o ponto): sai do texto.
  def self.texto_do_handoff(assistant, resposta, padrao)
    return padrao unless assistant&.name == NOME_ASSISTENTE

    texto = resposta.to_s.gsub(frase_flexivel(padrao), '').gsub(/[ \t]+\n/, "\n").gsub(/\n{3,}/, "\n\n").squeeze(' ').strip
    return padrao if texto.blank? || texto == 'conversation_handoff'

    "#{texto}\n\n#{padrao}"
  end

  # Fase delicada sempre vai para a Recepção, mesmo quando a IA esquece de chamar a passagem (smoke 03/12, conversa #62:
  # escreveu "saiu uma decisão…" e a conversa ficou Pendente). A frase vem pronta da consulta, então dá para reconhecer.
  def self.passagem_obrigatoria?(assistant, resposta)
    assistant&.name == NOME_ASSISTENTE &&
      Ramon::Andamento::Mensagem.frases_delicadas.any? { |frase| resposta.to_s.match?(frase_flexivel(frase)) }
  end

  def self.frase_flexivel(frase)
    palavras = frase.to_s.strip.delete_suffix('.').split.map { |p| Regexp.escape(p) }
    Regexp.new("#{palavras.join('\s+')}\\.?", Regexp::IGNORECASE)
  end
  private_class_method :frase_flexivel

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

  # mensagem de saída de pessoa (agente ou eco do app do WhatsApp) na conversa de andamento: a IA sai de cena.
  # Mensagem da IA (sender Captain::Assistant) e do próprio menu (sem sender) não é human_response?.
  def self.pessoa_assumiu(message)
    para_recepcao(message.conversation) if !message.private? && message.send(:human_response?)
    nil
  end

  def self.agendar_ia(conversation, assistente, mensagem_id, espera)
    Captain::Conversation::ResponseBuilderJob.set(wait: espera).perform_later(conversation, assistente, mensagem_id)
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

  # -> :recepcao | :meu_processo | [:meu_processo, assistente, mensagem_id, espera] (IA ligada: quem chama agenda depois do commit)
  def self.escolher(conversation, escolha)
    assistente = assistente_de_andamento(conversation) unless escolha == 'recepcao'
    return ligar_ia(conversation, assistente) if assistente

    escolha ||= 'recepcao' # sem IA, texto livre vai à Recepção
    gravar(conversation, escolha)
    conversation.add_labels([ETIQUETA]) if escolha == 'meu_processo'
    avisar_recepcao(conversation) # sem assistente, "Meu processo" também cai na Recepção (PR 1)
    escolha.to_sym
  end

  # grava 'meu_processo' ANTES de qualquer coisa que consulte andamento?
  # Não manda confirmação nem ausência: quem responde é a IA.
  def self.ligar_ia(conversation, assistente)
    gravar(conversation, 'meu_processo')
    conversation.add_labels([ETIQUETA])
    conversation.pending!
    mensagem_id, espera = ultima_do_cliente(conversation)
    [:meu_processo, assistente, mensagem_id, espera]
  end

  # Rajada: a IA responde à ÚLTIMA mensagem do cliente (o job descarta a que foi superada por outra mais nova) e espera o anexo
  # se alguma mensagem do cliente depois do menu tem anexo.
  def self.ultima_do_cliente(conversation)
    recentes = conversation.messages.incoming.where('messages.id > ?', atributos(conversation)[MENU_ID].to_i)
    [recentes.maximum(:id), recentes.joins(:attachments).exists? ? ATRASO_ANEXO : 0]
  end

  # fora do horário sai a ausência da caixa (a nativa é calada nas caixas com portaria); senão, a confirmação
  def self.avisar_recepcao(conversation)
    MessageTemplates::Template::OutOfOffice.perform_if_applicable(conversation) || enviar(conversation, CONFIRMACAO_RECEPCAO)
  end

  # id do botão tem prioridade; senão o texto casa com o id, o título ou o número ("1"/"2"); o resto = nil (texto livre)
  def self.opcao(message)
    texto = normalizar((message.content_attributes || {})['interactive_reply_id'].presence || message.content)
    achada = OPCOES.each_with_index.find do |o, i|
      [o[:value], normalizar(o[:title]), (i + 1).to_s].include?(texto)
    end
    achada&.first&.fetch(:value)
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

  private_class_method :passo, :pessoa_assumiu, :agendar_ia, :ligar_ia, :ultima_do_cliente, :pessoa_escreveu?, :enviar_menu, :escolher,
                       :avisar_recepcao, :opcao, :normalizar, :gravar, :enviar, :atributos
end
