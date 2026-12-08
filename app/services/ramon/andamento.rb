# Pacote de fatos do andamento (spec 2026-12-01-menu-andamento-escritorio-design.md §5.2): dado um telefone, CPF ou
# customer_id do ADVBOX, devolve só fatos (fase, o que esperar, último marco, compromissos, link do Painel) — quem
# redige o texto é a tool da IA (caixa comercial) ou a do escritório. O espelho do processo é o mesmo que a
# ConsultaAndamentoTool montava (Ramon::PortalTexto: tribunal + tarefas, nunca a etapa do ADVBOX). Também dá a ficha
# do painel de cliente ADVBOX (P10): os mesmos dados, projetados em campos de lista.
# Nada de notes, telefone ou CPF inteiro sai daqui (a ficha leva o CPF mascarado): o cadastro do ADVBOX traz senhas
# nas anotações.
# Duas decisões (Eduardo/PR 2): compromissos incluem audiência (a tool já mostrava desde 20/10), e o limite de
# 3 falhas/hora fica na tool, que conhece a conversa — este módulo não usa Redis.
# ponytail: ao vivo, 1 + 2 chamadas ao ADVBOX por processo (andamentos + tarefas), dividindo a cota de 500/dia/rota.
module Ramon::Andamento # rubocop:disable Metrics/ModuleLength
  T = Ramon::PortalTexto
  SYNC = Ramon::PortalSyncService
  DECISAO = 'Saiu uma decisão'.freeze
  Resultado = Data.define(:situacao, :cliente, :processos, :painel_url)
  SITUACAO_BOTAO = { ok: 'ok', nao_identificado: 'escolher', varios_clientes: 'escolher', sem_processo: 'sem_processo',
                     advbox_fora: 'advbox_fora' }.freeze
  # Links do ADVBOX web (format com id:). nil até o Eduardo passar as URLs (07/12): aí o P11 esconde os botões.
  # A ficha busca mais que o LIMITE_PROCESSOS: o limite é dos ativos, aplicado depois de filtrar. 100 = ConferenciaFases::PAGINA
  # (ponto de smoke: limit 100 no ADVBOX real).
  BUSCA_PROCESSOS = 100
  ADVBOX_WEB_CLIENTE = nil
  ADVBOX_WEB_PROCESSO = nil

  class << self
    def consultar(account, telefone: nil, cpf: nil, customer_id: nil, advbox: Ramon::AdvboxClient)
      clientes = identificar(advbox, telefone: telefone, cpf: cpf, customer_id: customer_id)
      return resultado(:nao_identificado) if clientes.empty?
      return resultado(:varios_clientes) if clientes.size > 1

      montar(account, advbox, clientes.first)
    rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError
      resultado(:advbox_fora)
    end

    # Login do Painel no WhatsApp (pedido do Eduardo 02/12): a senha guardada é cifrada, então a única senha que dá pra
    # mandar é uma provisória nova — a mesma do convite (Ramon::PortalConvite). Só para quem nunca entrou, para não
    # trocar a senha que a pessoa já escolheu. Quem chama decide se a pessoa está identificada o bastante (telefone).
    def senha_provisoria(account, advbox_customer_id)
      cliente = account.portal_clientes.find_by(advbox_customer_id: advbox_customer_id)
      return unless cliente&.convidado_em.present? && !cliente.suspenso? && cliente.ultimo_acesso_em.nil?

      cliente.gerar_senha_provisoria!
    end

    # Rascunho do botão "Andamento" (caixa do escritório): consulta, mapeia a situação e monta o texto na voz do escritório.
    # Com customer_id (cliente escolhido na lista) o telefone é ignorado. Senha provisória só de quem nunca entrou.
    def rascunho(account, telefone: nil, customer_id: nil, advbox: Ramon::AdvboxClient)
      return { situacao: 'escolher', texto: nil } if telefone.blank? && customer_id.blank?

      r = consultar(account, telefone: (telefone if customer_id.blank?), customer_id: customer_id, advbox: advbox)
      situacao = SITUACAO_BOTAO.fetch(r.situacao)
      return { situacao: situacao, texto: nil } unless r.situacao == :ok

      senha = senha_provisoria(account, r.cliente[:id]) if r.painel_url
      { situacao: situacao, texto: Mensagem.rascunho(r, senha: senha) }
    end

    # Lista para o atendente escolher o cliente: só id, nome e cidade (nunca CPF, telefone ou notes). Máx. 10.
    def buscar_clientes(termo, advbox: Ramon::AdvboxClient)
      cpf = digitos(termo)
      achados = if cpf.size == 11
                  por_cpf(advbox, cpf)
                else
                  nome = I18n.transliterate(termo.to_s).strip
                  nome.size < 3 ? [] : lista(advbox.customers(name: nome, limit: 10))
                end
      achados.first(10).map { |c| { id: c['id'], nome: c['name'], cidade: c['city'] } }
    rescue Ramon::AdvboxClient::NotFoundError
      []
    end

    # Ficha do painel de cliente ADVBOX (caixa do escritório): cliente, advogada e processos ativos. Situação 'ok',
    # 'escolher' (ninguém ou vários cadastros: nunca o primeiro) ou 'advbox_fora'. Com customer_id o telefone é ignorado.
    def ficha(account, telefone: nil, customer_id: nil, advbox: Ramon::AdvboxClient)
      clientes = identificar_ficha(advbox, telefone, customer_id)
      return ficha_vazia('escolher') unless clientes.size == 1

      lawsuits = processos_por_cpf(advbox, digitos(clientes.first['identification']))
      # Filtra os encerrados pela listagem (step/stage), sem gastar chamada, e só então limita: cliente com muitos
      # arquivados não perde processo ativo nem gasta a cota do ADVBOX. O 'desde' usa todos os lawsuits.
      ativos = lawsuits.reject { |l| T.encerrado?('fase' => l['step'], 'etapa' => l['stage']) }
                       .first(SYNC::LIMITE_PROCESSOS).map { |l| [l, processo(advbox, l)] }
      { situacao: 'ok', cliente: cartao_cliente(account, clientes.first, lawsuits, ativos.map(&:first)),
        processos: ativos.map { |l, p| cartao_processo(l, p) } }
    rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError
      ficha_vazia('advbox_fora')
    end

    # Ficha sem cliente (também a base do vazio do Ramon::ClienteDaConversa).
    def ficha_vazia(situacao) = { situacao: situacao, cliente: nil, processos: [] }

    # Telefone canônico: só dígitos, sem o 55, sem o 9 do celular (DDD + 8). Sem DDD não identifica ninguém.
    def mesmo_telefone?(primeiro, segundo)
      a = canonico(primeiro)
      a.size >= 10 && a == canonico(segundo)
    end

    private

    def resultado(situacao, cliente: nil, processos: [], painel_url: nil)
      Resultado.new(situacao: situacao, cliente: cliente, processos: processos, painel_url: painel_url)
    end

    def digitos(valor) = valor.to_s.delete('^0-9')

    def sem_pais(telefone)
      d = digitos(telefone)
      d.size >= 12 && d.start_with?('55') ? d[2..] : d
    end

    def canonico(telefone)
      d = sem_pais(telefone)
      d.size == 11 && d[2] == '9' ? d[0, 2] + d[3..] : d
    end

    # Cadastros válidos (podem ser 0, 1 ou vários). 404 do ADVBOX = ninguém.
    def identificar(advbox, telefone:, cpf:, customer_id:)
      return [desembrulhar(advbox.customer(customer_id))].compact if customer_id.present?
      return por_cpf(advbox, digitos(cpf)) if cpf.present?

      por_telefone(advbox, telefone)
    rescue Ramon::AdvboxClient::NotFoundError
      []
    end

    # customer(id) vem com ou sem o envelope { data: {...} } (mesmo tratamento do PortalSyncService).
    def desembrulhar(dados) = dados.is_a?(Hash) && dados['data'].is_a?(Hash) ? dados['data'] : dados

    # O filtro do ADVBOX casa parcial: só vale cadastro com o mesmo CPF.
    def por_cpf(advbox, cpf)
      return [] unless cpf.size == 11

      lista(advbox.customers(identification: cpf)).select { |c| digitos(c['identification']) == cpf }
    end

    def por_telefone(advbox, telefone)
      return [] if canonico(telefone).size < 10

      lista(advbox.customers(phone: sem_pais(telefone))).select do |c|
        mesmo_telefone?(c['cellphone'], telefone) || mesmo_telefone?(c['phone'], telefone)
      end
    end

    def montar(account, advbox, cliente)
      info = { id: cliente['id'], primeiro_nome: cliente['name'].to_s.split.first.to_s.capitalize }
      cpf = digitos(cliente['identification'])
      lawsuits = cpf.empty? ? [] : lista(advbox.lawsuits(identification: cpf, limit: SYNC::LIMITE_PROCESSOS))
      processos = lawsuits.map { |l| fatos(processo(advbox, l)) }
      return resultado(:sem_processo) if processos.empty?

      resultado(:ok, cliente: info, processos: processos, painel_url: painel(account, cpf))
    rescue Ramon::AdvboxClient::NotFoundError
      resultado(:sem_processo) # cliente só no :ok (spec §5.2)
    end

    # O processo no formato do espelho do Painel do Cliente (Ramon::PortalSyncService#espelho + PortalNovidades).
    def processo(advbox, lawsuit)
      movimentos = lista(avisando_404 { advbox.movements(lawsuit['id'], limit: SYNC::LIMITE_ANDAMENTOS) })
      andamentos = movimentos.map { |m| { 'data' => m['date'].to_s[0, 10], 'titulo' => m['title'] } }
      tarefas = lista(avisando_404 { advbox.posts(lawsuit_id: lawsuit['id'], limit: SYNC::LIMITE_TAREFAS) })
      { 'numero' => lawsuit['process_number'], 'protocolo' => lawsuit['protocol_number'], 'tipo' => lawsuit['type'],
        'etapa' => lawsuit['stage'], 'fase' => lawsuit['step'], 'andamentos' => andamentos,
        'tribunal' => T.achado_do_tribunal(andamentos), 'agenda' => SYNC.agenda(tarefas), 'docs_pendentes' => pedidos(tarefas),
        'ultimo_andamento_em' => movimentos.filter_map { |m| m['date'].presence }.max } # cru: o andamento real vem sem hora (AAAA-MM-DD)
    end

    # Com customer_id o telefone nem entra (não depende da ordem interna de identificar).
    def identificar_ficha(advbox, telefone, customer_id)
      identificar(advbox, telefone: (telefone if customer_id.blank?), cpf: nil, customer_id: customer_id)
    end

    # 404 em lawsuits = cliente sem processo (resgatado aqui: NotFoundError < UnavailableError, que vira advbox_fora).
    def processos_por_cpf(advbox, cpf)
      cpf.empty? ? [] : lista(avisando_404 { advbox.lawsuits(identification: cpf, limit: BUSCA_PROCESSOS) })
    end

    # nome/cidade como o ADVBOX grava (MAIÚSCULAS): quem formata é o P11. Advogada do 1º processo ativo com responsável.
    def cartao_cliente(account, cliente, lawsuits, ativos)
      { id: cliente['id'], nome: cliente['name'], cidade: cidade(cliente), cpf_mascarado: mascarar_cpf(cliente['identification']),
        desde: desde(lawsuits), advogada: advogada(account, ativos.find { |l| l['responsible'].present? }),
        advbox_url: link(ADVBOX_WEB_CLIENTE, cliente['id']) }
    end

    def cartao_processo(lawsuit, processo)
      f = fatos(processo)
      { id: lawsuit['id'], **f.slice(:numero, :protocolo, :assunto, :fase),
        compromisso: f[:compromissos].first, ultimo_andamento_em: processo['ultimo_andamento_em'],
        advbox_url: link(ADVBOX_WEB_PROCESSO, lawsuit['id']) }
    end

    def cidade(cliente) = cliente['city'].presence && [cliente['city'], cliente['state'].presence].compact.join('/')

    # "Cliente desde": o processo mais antigo, inclusive os encerrados. O lawsuit real não tem 'date' (só process_date,
    # que pode vir nulo, e created_at).
    def desde(lawsuits) = lawsuits.filter_map { |l| (l['process_date'].presence || l['created_at'].presence)&.slice(0, 10) }.min

    def mascarar_cpf(cpf)
      d = digitos(cpf)
      "•••.#{d[3, 3]}.#{d[6, 3]}-••" if d.size == 11
    end

    def advogada(account, lawsuit)
      return unless lawsuit

      hub = usuario_do_hub(account, lawsuit['responsible_id'])
      { nome: hub&.name || lawsuit['responsible'], user_id: hub&.id }
    end

    # O casamento por e-mail lê o settings do ADVBOX (cache de 24 h); se ele falhar, a advogada sai sem user_id.
    def usuario_do_hub(account, advbox_user_id)
      Ramon::AgendaHojeService.new(account).usuario_do_hub(advbox_user_id)
    rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError
      nil
    end

    def link(modelo, id) = modelo && format(modelo, id: id)

    # Processo sem andamento ou sem tarefa no ADVBOX (404) não derruba a consulta.
    def avisando_404
      yield
    rescue Ramon::AdvboxClient::NotFoundError
      []
    end

    # Pedido de documento aberto (só a presença importa pra fase).
    def pedidos(tarefas)
      tarefas.select { |p| T.normalizar(p['task']).include?(SYNC::TAREFA_SOLICITAR) && SYNC.aberta?(p) && p['notes'].present? }
    end

    def fatos(processo)
      etapa = T.etapa_real(processo)
      dados = T::V2['etapas'][T.normalizar(etapa)]
      achado = processo['tribunal']
      delicado = dados&.dig('delicada') == true
      { numero: processo['numero'], protocolo: processo['protocolo'], assunto: T.identificacao(processo).first,
        fase: fase(etapa, processo['fase']),
        fase_desde: achado && achado['etapa'] == etapa ? achado['data'] : nil, delicado: delicado,
        frase_delicada: (dados['frase_delicada'] if delicado),
        ultimo_marco: ultimo_marco(processo['andamentos']), o_que_esperar: (esperar(dados) unless delicado),
        compromissos: processo['agenda'].map { |a| { tipo: a['tipo'], quando: a['quando'], formato: a['formato'] } } }
    end

    # Fase delicada fica sem este texto (pode antecipar o resultado, ex.: "o INSS não aceitou"): fatos passa nil.
    def esperar(dados) = (dados || T::V2['padrao'])['o_que_esperar'] || T::V2['padrao']['o_que_esperar']

    def fase(etapa, step)
      chave = T.fase_de(etapa, step) || 'documentos'
      T::V2['fases'].find { |f| f['chave'] == chave }['nome']
    end

    # Sempre o dicionário V2 (a regra de sentença do V1 pega "cumprimento de/conclusos para sentença").
    # Decisão vira "Saiu uma decisão" (o painel nunca antecipa resultado); a data fica.
    def ultimo_marco(andamentos)
      marco = T.marcos(andamentos, T::V2).last
      marco && { titulo: marco['delicada'] ? DECISAO : marco['titulo'], data: marco['data'] }
    end

    # Link só pra quem consegue entrar (mesma regra do login do painel).
    def painel(account, cpf)
      cliente = account.portal_clientes.find_by(cpf: cpf)
      return unless cliente&.convidado_em.present? && !cliente.suspenso?

      ENV.fetch('PORTAL_URL', "#{ENV.fetch('FRONTEND_URL', nil)}/cliente")
    end

    # Envelope das listas do ADVBOX: { offset, limit, totalCount, data }.
    def lista(resposta) = Array(resposta.is_a?(Hash) ? resposta['data'] : resposta)
  end
end
