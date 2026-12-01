# Contratos do ZapSign para as ferramentas zapsign_* do MCP do hub
# (Ramon::AdvboxMcpService), em formato enxuto e em português. Cancelar só vale
# para contrato que ninguém assinou. Mover contrato assinado de pasta a API recusa
# ("Só é possível atualizar documentos em curso.", conferido ao vivo em 01/12/2026),
# então isso continua na tela do ZapSign. O link de assinatura NÃO sai daqui: a
# equipe toda vê estas ferramentas, e o link assina como o cliente.
module Ramon::ZapsignContratos
  STATUS = { 'em_curso' => 'pending', 'assinado' => 'signed', 'recusado' => 'refused' }.freeze
  RAIZ = %w[/ raiz].freeze
  # A API não lista pastas: as da rotina comercial (skill etiquetas-zapsign-whatsapp), para
  # aceitar o nome sem acento/maiúscula. Pasta fora desta lista vai como veio.
  PASTAS = ['Aguardando Docs', 'Jurídico', 'Sem direito', 'Desistiu'].freeze
  # ponytail: busca varre a conta inteira (264 docs em 12/2026 = 11 páginas); teto de
  # 500 docs, sinalizado em truncado. Passou disso, filtrar por created_from antes de varrer.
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
    bate = casador(termo.to_s.strip)
    docs, truncado = todos
    achados = docs.select { |d| bate.call(d) }
    { encontrados: achados.size, truncado: truncado, documentos: achados.map { |d| resumo(d) } }
  end

  def documento(token)
    doc = Ramon::ZapsignClient.doc(token)
    resumo(doc).merge(arquivo_assinado: doc['signed_file'])
  end

  # Contrato com testemunha/escritório fica 'pending' depois que o cliente assina:
  # o status do documento não basta, nenhum signatário pode ter assinado.
  def cancelar(token, motivo)
    doc = Ramon::ZapsignClient.doc(token)
    raise ArgumentError, "só dá para cancelar contrato em curso (este está #{status_pt(doc['status'])})" unless doc['status'] == 'pending'
    if Array(doc['signers']).any? { |s| s['status'] == 'signed' || s['signed_at'].present? }
      raise ArgumentError, 'alguém já assinou este contrato: não dá para cancelar por aqui'
    end

    Ramon::ZapsignClient.refuse_doc(token, motivo)
    { cancelado: true, token: token, nome: doc['name'] }
  end

  def pasta(nome)
    return if nome.blank?
    return '/' if RAIZ.include?(nome.strip.downcase)

    limpo = nome.strip.delete_prefix('/').delete_suffix('/')
    "/#{PASTAS.find { |p| normalizar(p) == normalizar(limpo) } || limpo}/"
  end

  # [docs, truncado]
  def todos
    docs = []
    (1..MAX_PAGINAS).each do |pagina|
      body = Ramon::ZapsignClient.docs(include_signers: 'true', page: pagina)
      docs.concat(Array(body['results']))
      return [docs, false] if body['next'].blank?
    end
    [docs, true]
  end

  def casador(termo)
    digitos = termo.delete('^0-9')
    if termo.match?(/\A[\d\s()+\-.]+\z/)
      raise ArgumentError, 'telefone precisa de ao menos 4 dígitos' if digitos.size < 4

      por_telefone(digitos)
    else
      raise ArgumentError, 'nome precisa de ao menos 3 letras' if termo.size < 3

      por_texto(normalizar(termo))
    end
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

  # id = o "ID nnn" do card na tela do ZapSign; token = o que as outras ferramentas pedem.
  def resumo(doc)
    { id: doc['open_id'], token: doc['token'], nome: doc['name'], status: status_pt(doc['status']), pasta: doc['folder_path'],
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
