# Memória de temas do Conteúdo: o que já foi entregue (anti-repetição) + fila de sugestões. Tudo por conta.
module Ramon::MemoriaTemas
  class Erro < StandardError; end

  module_function

  # Entregues dos últimos `dias` (de hoje em Brasília), mais recentes primeiro + a fila inteira, mais recente primeiro.
  def consulta(account, dias: 60)
    desde = Time.find_zone(Ramon::GradeConteudo::FUSO).today - dias.to_i
    { entregues: account.conteudo_temas.entregues.where(data: desde..).order(data: :desc, id: :desc).map { |t| json(t) },
      fila: account.conteudo_temas.fila.order(id: :desc).map { |t| json(t) } }
  end

  # Upsert por `chave` (reenviar não duplica). Valida tudo antes e grava numa transação.
  # fila_add: string ou { texto, tese, status }; fila_remove: ids da fila (inexistente/de outra conta é ignorado).
  def registrar(account, origem:, entregues: [], fila_add: [], fila_remove: [])
    linhas = Array(entregues).map { |e| linha_entregue(e) } + Array(fila_add).map { |f| linha_fila(f) }
    gravados = 0
    removidos = 0
    ConteudoTema.transaction do
      linhas.each { |attrs| gravados += 1 if gravar(account, attrs.merge(origem: origem)) }
      removidos = account.conteudo_temas.fila.where(id: Array(fila_remove)).delete_all
    end
    { gravados: gravados, removidos: removidos }
  rescue ActiveRecord::RecordInvalid => e
    raise Erro, e.record.errors.full_messages.to_sentence
  end

  def linha_entregue(item)
    item = como_hash(item)
    data = Date.iso8601(item[:data].to_s)
    { tipo: 'entregue', data: data, formato: item[:formato].presence, tese: item[:tese].presence, texto: item[:texto].to_s, status: nil }
  rescue Date::Error
    raise Erro, "Data inválida em entregue: #{item[:data].inspect} (use AAAA-MM-DD)."
  end

  def linha_fila(item)
    item = item.is_a?(String) ? { texto: item } : como_hash(item)
    { tipo: 'fila', texto: item[:texto].to_s, tese: item[:tese].presence, status: item[:status].presence }
  end

  # Novo: grava (true). Existente: só completa/atualiza (false).
  def gravar(account, attrs)
    tema = account.conteudo_temas.find_or_initialize_by(chave: ConteudoTema.chave_de(**attrs.slice(:tipo, :data, :tese, :texto)))
    return atualizar_existente(tema, attrs) if tema.persisted?

    tema.update!(attrs.merge(status: attrs[:status] || ('aguardando-fato' if attrs[:tipo] == 'fila')))
  end

  # Entregue existente: completa formato/origem só se vazios. Fila existente: atualiza status/tese se vieram.
  def atualizar_existente(tema, attrs)
    mudancas = if tema.tipo == 'entregue'
                 { formato: attrs[:formato], origem: attrs[:origem] }.select { |campo, v| v.present? && tema[campo].blank? }
               else
                 attrs.slice(:status, :tese).compact
               end
    tema.update!(mudancas) if mudancas.any?
    false
  end

  def como_hash(item)
    raise Erro, 'Item inválido.' unless item.respond_to?(:to_h)

    item.to_h.with_indifferent_access
  end

  def json(tema)
    tema.slice(:id, :tipo, :data, :formato, :tese, :texto, :status, :origem)
  end
end
