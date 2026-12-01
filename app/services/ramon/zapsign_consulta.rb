# Leitura dos contratos do ZapSign para as ferramentas zapsign_* do MCP do hub
# (Ramon::AdvboxMcpService), em formato enxuto e em português. Cancelar só vale
# para contrato em curso. Mover contrato assinado de pasta a API recusa
# ("Só é possível atualizar documentos em curso.", conferido ao vivo em 01/12/2026),
# então isso continua na tela do ZapSign.
module Ramon::ZapsignConsulta
  STATUS = { 'em_curso' => 'pending', 'assinado' => 'signed', 'recusado' => 'refused' }.freeze
  RAIZ = %w[/ raiz fora].freeze
  # ponytail: busca varre a conta inteira (264 docs em 12/2026 = 11 páginas); teto de
  # 500 docs. Passou disso, filtrar por created_from/created_to antes de varrer.
  MAX_PAGINAS = 20

  module_function

  def documentos(args)
    pagina = Integer(args['pagina'] || 1)
    query = { folder_path: pasta(args['pasta']), status: args['status'] && STATUS.fetch(args['status']),
              created_from: args['criado_de'], created_to: args['criado_ate'],
              include_signers: 'true', page: pagina }.compact
    body = Ramon::ZapsignClient.docs(query)
    { total: body['count'], pagina: pagina, proxima_pagina: body['next'].present? ? pagina + 1 : nil,
      documentos: Array(body['results']).map { |d| resumo(d) } }
  end

  def buscar(termo)
    termo = termo.to_s.strip
    raise ArgumentError, 'termo precisa de ao menos 3 letras ou 4 dígitos do telefone' if termo.size < 3

    bate = casador(termo)
    achados = todos.select { |d| bate.call(d) }
    { encontrados: achados.size, documentos: achados.map { |d| resumo(d) } }
  end

  def documento(token)
    doc = Ramon::ZapsignClient.doc(token)
    resumo(doc).merge(arquivo_assinado: doc['signed_file'],
                      signatarios: Array(doc['signers']).map { |s| signatario(s).merge(link_para_assinar: s['sign_url']) })
  end

  def cancelar(token, motivo)
    doc = Ramon::ZapsignClient.doc(token)
    raise ArgumentError, "só dá para cancelar contrato em curso (este está #{status_pt(doc['status'])})" unless doc['status'] == 'pending'

    Ramon::ZapsignClient.refuse_doc(token, motivo)
    { cancelado: true, token: token, nome: doc['name'] }
  end

  def pasta(nome)
    return if nome.blank?
    return '/' if RAIZ.include?(nome.strip.downcase)

    "/#{nome.strip.delete_prefix('/').delete_suffix('/')}/"
  end

  def todos
    (1..MAX_PAGINAS).each_with_object([]) do |pagina, docs|
      body = Ramon::ZapsignClient.docs(include_signers: 'true', page: pagina)
      docs.concat(Array(body['results']))
      break docs if body['next'].blank?
    end
  end

  def casador(termo)
    digitos = termo.delete('^0-9')
    termo.match?(/\A[\d\s()+\-.]+\z/) && digitos.size >= 4 ? por_telefone(digitos) : por_texto(normalizar(termo))
  end

  # Telefone vem sujo no ZapSign (sem 55, nono dígito a mais): compara pelos últimos 8 dígitos.
  def por_telefone(digitos)
    fim = digitos.last(8)
    ->(d) { Array(d['signers']).any? { |s| s['telefone'].to_s.delete('^0-9').end_with?(fim) } }
  end

  def por_texto(alvo)
    ->(d) { ([d['name']] + Array(d['signers']).flat_map { |s| [s['nome'], s['email']] }).any? { |t| normalizar(t).include?(alvo) } }
  end

  def normalizar(texto)
    I18n.transliterate(texto.to_s).downcase
  end

  def resumo(doc)
    { token: doc['token'], nome: doc['name'], status: status_pt(doc['status']), pasta: doc['folder_path'],
      criado_em: doc['created_at'], signatarios: Array(doc['signers']).map { |s| signatario(s) } }
  end

  # A listagem devolve o signatário com chaves em português; o detalhe, em inglês.
  def signatario(sig)
    telefone = sig['telefone'] || ("+#{sig['phone_country']} #{sig['phone_number']}" if sig['phone_number'].present?)
    { nome: sig['nome'] || sig['name'], telefone: telefone, email: sig['email'], status: sig['status'],
      assinado_em: sig['data_hora_assinatura'] || sig['signed_at'] }
  end

  def status_pt(status)
    STATUS.key(status) || status
  end
end
