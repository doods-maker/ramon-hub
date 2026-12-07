# Criação de peça num lugar só (API do motor e ferramenta MCP do agente). `dados` com chaves símbolo:
# slug, rodada, tipo, gancho, estilo, tese, notion_page_id, slot_id, conteudo e, no reel, video_url, capa, legenda, trial, story_imagem.
# Reel nasce pronto (`montado`, sem pauta/montagem) com o story de chamada na mesma transação.
module Ramon::NovaPeca
  class Erro < StandardError; end

  class << self
    # Devolve a Peca persistida (ou com `errors`); regra de pedido inválido levanta Erro.
    def criar(conta, dados)
      validar_pedido!(conta, dados)
      reel = reel?(dados)
      raise Erro, 'conteudo obrigatório' if !reel && dados[:conteudo].blank?

      Peca.transaction do
        conta.pecas.create(atributos(dados, reel)).tap { |peca| peca.gravar_story!(dados[:story_imagem]) if reel && peca.persisted? }
      end
    end

    # Regras que valem antes de qualquer outra coisa (inclusive para reenviar peça já existente).
    def validar_pedido!(conta, dados)
      raise Erro, 'video_url e capa são obrigatórios no reel' if reel?(dados) && (dados[:video_url].blank? || dados[:capa].blank?)
      return if dados[:slot_id].blank? || conta.conteudo_slots.exists?(id: dados[:slot_id])

      raise Erro, 'Horário do Calendário não encontrado.'
    end

    private

    def reel?(dados) = dados[:tipo] == 'reel'

    def atributos(dados, reel)
      base = dados.slice(:slug, :rodada, :tipo, :gancho, :estilo, :tese, :notion_page_id).merge(slot_id: dados[:slot_id].presence)
      return base.merge(conteudo: dados[:conteudo]) unless reel

      base.merge(conteudo: {}, status: 'montado', video_url: dados[:video_url], imagens: [dados[:capa]], legenda: dados[:legenda],
                 trial: dados[:trial] == true)
    end
  end
end
