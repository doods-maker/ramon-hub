require 'rails_helper'

# Ferramentas zapsign_* do MCP do hub (v1.5): o Claude do celular lê os contratos do
# ZapSign e cancela contrato em curso. Mover contrato assinado de pasta a API recusa
# ("Só é possível atualizar documentos em curso.", conferido ao vivo em 01/12/2026).
RSpec.describe 'Public MCP — ferramentas do ZapSign', type: :request do
  let(:docs_url) { 'https://api.zapsign.com.br/api/v1/docs/' }

  def chamar(nome, argumentos = {})
    with_modified_env(RAMON_MCP_TOKEN: 'token-mcp', ZAPSIGN_API_TOKEN: 'token-zap') do
      post '/public/api/v1/mcp', params: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nome, arguments: argumentos } }.to_json,
                                 headers: { 'CONTENT_TYPE' => 'application/json', 'X-Mcp-Token' => 'token-mcp' }
    end
    response.parsed_body['result']
  end

  def texto(result)
    JSON.parse(result['content'].first['text'])
  end

  def json(body)
    { status: 200, body: body.to_json, headers: { 'Content-Type' => 'application/json' } }
  end

  # Formato real da listagem com include_signers (chaves do signatário em português).
  def doc_lista(token, nome, pasta: '/Aguardando Docs/', signatario: 'João da Silva', telefone: '+55 48999887766')
    { 'open_id' => 9101, 'token' => token, 'name' => nome, 'status' => 'signed', 'folder_path' => pasta, 'created_at' => '2026-11-20T10:00:00Z',
      'signers' => [{ 'nome' => signatario, 'status' => 'assinou', 'email' => 'cliente@exemplo.com', 'telefone' => telefone,
                      'data_hora_assinatura' => '2026-11-21T14:30:00Z', 'link_para_assinar' => 'https://app.zapsign.com.br/verificar/x' }] }
  end

  it 'anuncia as quatro ferramentas do ZapSign' do
    with_modified_env(RAMON_MCP_TOKEN: 'token-mcp') do
      post '/public/api/v1/mcp', params: { jsonrpc: '2.0', id: 1, method: 'tools/list' }.to_json,
                                 headers: { 'CONTENT_TYPE' => 'application/json', 'X-Mcp-Token' => 'token-mcp' }
    end
    expect(response.parsed_body['result']['tools'].pluck('name'))
      .to include('zapsign_documentos', 'zapsign_buscar', 'zapsign_documento', 'zapsign_cancelar_documento')
  end

  describe 'zapsign_documentos' do
    it 'lista a pasta pelo nome, com status em português, e devolve telefone e data da assinatura' do
      stub = stub_request(:get, docs_url)
             .with(query: { 'folder_path' => '/Aguardando Docs/', 'status' => 'signed', 'include_signers' => 'true', 'page' => '1' },
                   headers: { 'Authorization' => 'Bearer token-zap' })
             .to_return(json('count' => 30, 'next' => "#{docs_url}?page=2", 'results' => [doc_lista('d1', 'Contrato - João')]))

      result = chamar('zapsign_documentos', { pasta: 'Aguardando Docs', status: 'assinado' })

      expect(stub).to have_been_requested
      expect(result['isError']).to be false
      corpo = texto(result)
      expect(corpo).to include('total' => 30, 'pagina' => 1, 'proxima_pagina' => 2)
      expect(corpo['documentos'].first).to include('id' => 9101, 'token' => 'd1', 'nome' => 'Contrato - João', 'status' => 'assinado',
                                                   'pasta' => '/Aguardando Docs/')
      expect(corpo['documentos'].first['signatarios'].first)
        .to eq('nome' => 'João da Silva', 'telefone' => '+55 48999887766', 'email' => 'cliente@exemplo.com',
               'status' => 'assinou', 'assinado_em' => '2026-11-21T14:30:00Z')
    end

    it '"raiz" lista os contratos fora de pasta; última página não aponta próxima' do
      stub = stub_request(:get, docs_url).with(query: { 'folder_path' => '/', 'include_signers' => 'true', 'page' => '3' })
                                         .to_return(json('count' => 60, 'next' => nil, 'results' => []))

      corpo = texto(chamar('zapsign_documentos', { pasta: 'raiz', pagina: 3 }))

      expect(stub).to have_been_requested
      expect(corpo['proxima_pagina']).to be_nil
    end

    it 'aceita a pasta sem acento e sem maiúscula' do
      stub = stub_request(:get, docs_url).with(query: { 'folder_path' => '/Jurídico/', 'include_signers' => 'true', 'page' => '1' })
                                         .to_return(json('count' => 0, 'next' => nil, 'results' => []))

      chamar('zapsign_documentos', { pasta: 'juridico' })

      expect(stub).to have_been_requested
    end
  end

  describe 'zapsign_buscar' do
    before do
      stub_request(:get, docs_url).with(query: { 'include_signers' => 'true', 'page' => '1' })
                                  .to_return(json('count' => 3, 'next' => "#{docs_url}?page=2",
                                                  'results' => [doc_lista('d1', 'Contrato - João'),
                                                                doc_lista('d2', 'Contrato - Ana', signatario: 'Ana Souza',
                                                                                                  telefone: '+55 47988112233')]))
      stub_request(:get, docs_url).with(query: { 'include_signers' => 'true', 'page' => '2' })
                                  .to_return(json('count' => 3, 'next' => nil,
                                                  'results' => [doc_lista('d3', 'Procuração', pasta: '/Jurídico/', signatario: 'Ana Souza',
                                                                                              telefone: '+55 47988112233')]))
    end

    it 'acha pelo telefone em outra grafia, em todas as páginas' do
      corpo = texto(chamar('zapsign_buscar', { termo: '(47) 9 8811-2233' }))
      expect(corpo['documentos'].pluck('token')).to eq(%w[d2 d3])
      expect(corpo['truncado']).to be false
    end

    it 'acha pelo nome do signatário sem acento e sem maiúscula' do
      corpo = texto(chamar('zapsign_buscar', { termo: 'joao' }))
      expect(corpo['documentos'].pluck('token')).to eq(['d1'])
    end

    it 'termo curto demais vira erro, sem varrer o ZapSign' do
      result = chamar('zapsign_buscar', { termo: 'ab' })
      expect(result['isError']).to be true
      expect(a_request(:get, /api\.zapsign\.com\.br/)).not_to have_been_made
    end
  end

  it 'zapsign_buscar avisa quando a conta passou do teto de páginas' do
    stub_request(:get, docs_url).with(query: hash_including('include_signers' => 'true'))
                                .to_return(json('count' => 999, 'next' => "#{docs_url}?page=x", 'results' => []))

    corpo = texto(chamar('zapsign_buscar', { termo: 'joao' }))

    expect(corpo['truncado']).to be true
    expect(a_request(:get, docs_url).with(query: hash_including('include_signers' => 'true'))).to have_been_made.times(20)
  end

  it 'zapsign_documento devolve o contrato com o telefone do signatário montado' do
    stub_request(:get, "#{docs_url}d9/")
      .to_return(json('token' => 'd9', 'name' => 'Contrato - Ana', 'status' => 'pending', 'folder_path' => '/',
                      'created_at' => '2026-11-30T09:00:00Z', 'signed_file' => nil,
                      'signers' => [{ 'name' => 'Ana Souza', 'email' => 'ana@exemplo.com', 'phone_country' => '55', 'phone_number' => '47988112233',
                                      'status' => 'link-opened', 'signed_at' => nil, 'sign_url' => 'https://app.zapsign.com.br/verificar/y' }]))

    corpo = texto(chamar('zapsign_documento', { token: 'd9' }))

    expect(corpo).to include('token' => 'd9', 'status' => 'em_curso', 'pasta' => '/')
    expect(corpo['signatarios'].first).to include('nome' => 'Ana Souza', 'telefone' => '+55 47988112233', 'status' => 'link-opened')
    expect(corpo.to_json).not_to include('verificar/y') # o link assina como o cliente: não sai pelo MCP
  end

  describe 'zapsign_cancelar_documento' do
    it 'cancela contrato em curso sem avisar o signatário' do
      stub_request(:get, "#{docs_url}d9/").to_return(json('token' => 'd9', 'name' => 'Contrato - Ana', 'status' => 'pending', 'signers' => []))
      refuse = stub_request(:post, 'https://api.zapsign.com.br/api/v1/refuse/')
               .with(body: { doc_token: 'd9', rejected_reason: 'Lead desistiu antes de assinar', notify_signer: false }.to_json)
               .to_return(json('message' => 'ok'))

      result = chamar('zapsign_cancelar_documento', { token: 'd9', motivo: 'Lead desistiu antes de assinar' })

      expect(refuse).to have_been_requested
      expect(result['isError']).to be false
      expect(texto(result)).to include('cancelado' => true, 'token' => 'd9')
    end

    it 'recusa cancelar contrato já assinado e não chama o ZapSign' do
      stub_request(:get, "#{docs_url}d1/").to_return(json('token' => 'd1', 'name' => 'Contrato - João', 'status' => 'signed', 'signers' => []))
      refuse = stub_request(:post, 'https://api.zapsign.com.br/api/v1/refuse/')

      result = chamar('zapsign_cancelar_documento', { token: 'd1', motivo: 'teste' })

      expect(refuse).not_to have_been_requested
      expect(result['isError']).to be true
      expect(result['content'].first['text']).to include 'em curso'
    end

    it 'recusa cancelar quando o cliente já assinou e só falta a testemunha' do
      stub_request(:get, "#{docs_url}d5/")
        .to_return(json('token' => 'd5', 'name' => 'Contrato - Ana', 'status' => 'pending',
                        'signers' => [{ 'name' => 'Ana Souza', 'status' => 'signed', 'signed_at' => '2026-11-30T10:00:00Z' },
                                      { 'name' => 'Testemunha', 'status' => 'new', 'signed_at' => nil }]))
      refuse = stub_request(:post, 'https://api.zapsign.com.br/api/v1/refuse/')

      result = chamar('zapsign_cancelar_documento', { token: 'd5', motivo: 'teste' })

      expect(refuse).not_to have_been_requested
      expect(result['isError']).to be true
      expect(result['content'].first['text']).to include 'já assinou'
    end
  end

  it 'recusa do ZapSign vira isError com a mensagem dele' do
    stub_request(:get, "#{docs_url}zz/").to_return(status: 404, body: { detail: 'Não encontrado.' }.to_json,
                                                   headers: { 'Content-Type' => 'application/json' })

    result = chamar('zapsign_documento', { token: 'zz' })

    expect(result['isError']).to be true
    expect(result['content'].first['text']).to include('ZapSign recusou (HTTP 404)', 'Não encontrado.')
  end
end
