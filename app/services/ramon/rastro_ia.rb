# Rastro da IA no fio (P17): "IA leu a mensagem" e "Consultando o ADVBOX…" → "Consultou…", atividade síncrona para a
# troca no lugar ser na MESMA mensagem (o ActivityMessageJob não devolve o id). Sem dado pessoal nem de saúde (ADR 0007).
# Só caixa do escritório e só atendimento (quem chama garante o atendimento). Atividade nunca chega ao cliente.
module Ramon::RastroIa
  # O front repete esta lista (TIPOS_RASTRO em components-next/message/bubbles/RamonEvent.vue): mudou aqui, muda lá.
  TIPO_LIDA = 'tool_lida'.freeze
  TIPO_ADVBOX = 'tool_advbox'.freeze
  TIPOS = [TIPO_LIDA, TIPO_ADVBOX, 'dado_guardado'].freeze
  # Texto interno (não fala com cliente): gravado no content em PT, como os eventos coach/doc_match/fluxo.
  TEXTOS = { leu: 'IA leu a mensagem', consultando: 'Consultando o ADVBOX…', consultou: 'Consultou o ADVBOX',
             sem_processo: 'Consultou o ADVBOX · nenhum processo', nao_achou: 'Consultou o ADVBOX · cliente não encontrado',
             falhou: 'O ADVBOX não respondeu' }.freeze
  # Situação do Ramon::Andamento → [estado (valor JSON), chave do TEXTOS]. advbox_fora, nil ou exceção caem no FALHOU.
  SITUACOES = { ok: ['ok', :consultou], sem_processo: ['ok', :sem_processo], nao_identificado: ['ok', :nao_achou],
                varios_clientes: ['ok', :nao_achou] }.freeze
  FALHOU = ['falhou', :falhou].freeze

  class << self
    def leu(conversation) = criar(conversation, TIPO_LIDA, 'ok', :leu)

    # Devolve o valor do bloco. Exceção no bloco: o evento vira falhou e a exceção sobe (BasePublicTool#execute trata).
    def consultando_advbox(conversation)
      evento = criar(conversation, TIPO_ADVBOX, 'andamento', :consultando)
      return yield unless evento

      resultado = nil
      begin
        resultado = yield
      ensure
        trocar(evento, resultado)
      end
    end

    private

    def criar(conversation, tipo, estado, chave)
      return unless conversation&.inbox&.portaria_enabled?

      conversation.messages.create!(account_id: conversation.account_id, inbox_id: conversation.inbox_id, message_type: :activity,
                                    content: TEXTOS.fetch(chave), content_attributes: { 'ramon_event' => tipo, 'estado' => estado })
    rescue StandardError => e
      avisar(e)
    end

    # O cartão é calculado aqui dentro: fixture/processo sem numero não pode derrubar o turno.
    def trocar(evento, resultado)
      estado, chave = SITUACOES.fetch(resultado.try(:situacao), FALHOU)
      # "Ver andamentos" é um botão no front (abre a aba Processos): só a consulta que achou o cliente leva a flag.
      extra = chave == :consultou ? cartao(resultado.processos).merge('ver_andamentos' => true) : {}
      evento.update!(content: TEXTOS.fetch(chave), content_attributes: evento.content_attributes.merge('estado' => estado).merge(extra))
    rescue StandardError => e
      avisar(e)
    end

    # Nenhum processo identificado = sem cartão (nada de "Requerimento " vazio no fio).
    def cartao(processos)
      processo = escolher(processos)
      return {} unless processo

      c = Array(processo[:compromissos]).first
      { 'processo' => { 'numero' => processo[:numero].presence, 'protocolo' => processo[:protocolo].presence,
                        'compromisso' => c && { 'tipo' => c[:tipo], 'quando' => c[:quando], 'formato' => c[:formato] } } }
    end

    # ponytail: um cartão só por consulta; mais de um = pedir ao Eduardo.
    # Só processo identificado (número ou protocolo): o de compromisso mais próximo, senão o primeiro.
    def escolher(processos)
      identificados = Array(processos).select { |p| p[:numero].present? || p[:protocolo].present? }
      com_compromisso = identificados.select { |p| Array(p[:compromissos]).any? }
      com_compromisso.min_by { |p| p[:compromissos].first[:quando].to_s } || identificados.first
    end

    def avisar(erro)
      Rails.logger.warn("Ramon::RastroIa: #{erro.class}: #{erro.message}")
      nil
    end
  end
end
