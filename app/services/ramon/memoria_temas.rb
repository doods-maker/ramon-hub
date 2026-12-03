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
    temas = []
    removidos = 0
    ConteudoTema.transaction do
      temas = linhas.map { |attrs| gravar(account, attrs.merge(origem: origem)) }
      removidos = account.conteudo_temas.fila.where(id: Array(fila_remove)).delete_all
    end
    { gravados: temas.count(&:previously_new_record?), removidos: removidos, temas: temas }
  rescue ActiveRecord::RecordInvalid => e
    raise Erro, mensagem_erro(e.record)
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

  # Devolve o tema: novo (grava) ou existente (só completa/atualiza).
  def gravar(account, attrs)
    tema = account.conteudo_temas.find_or_initialize_by(chave: ConteudoTema.chave_de(**attrs.slice(:tipo, :data, :tese, :texto)))
    tema.persisted? ? atualizar_existente(tema, attrs) : tema.update!(attrs)
    tema
  end

  # Entregue existente: completa formato/origem só se vazios. Fila existente: atualiza status/tese se vieram.
  def atualizar_existente(tema, attrs)
    mudancas = if tema.tipo == 'entregue'
                 { formato: attrs[:formato], origem: attrs[:origem] }.select { |campo, v| v.present? && tema[campo].blank? }
               else
                 attrs.slice(:status, :tese).compact
               end
    tema.update!(mudancas) if mudancas.any?
  end

  def como_hash(item)
    raise Erro, 'Item inválido.' unless item.respond_to?(:to_h)

    item.to_h.with_indifferent_access
  end

  # Duplicata (chave) vira "Já existe um tema igual."; o resto, as mensagens padrão.
  def mensagem_erro(tema)
    tema.errors.map { |e| e.attribute == :chave ? "#{e.message.upcase_first}." : e.full_message }.to_sentence
  end

  def json(tema)
    tema.slice(:id, :tipo, :data, :formato, :tese, :texto, :status, :origem)
  end
end
