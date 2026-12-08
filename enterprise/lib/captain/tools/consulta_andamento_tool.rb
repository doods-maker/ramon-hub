# Consulta de andamento (ADR 0008, revisada 20/10 e 01/12): quem diz que já é cliente informa o CPF; com o CPF
# conferindo no cadastro do ADVBOX a tool devolve a fase de cada processo em linguagem simples e o link do Painel.
# Os fatos vêm de Ramon::Andamento (mesma regra do Painel do Cliente: tribunal + tarefas, nunca a etapa do ADVBOX);
# esta tool só aplica o limite de falhas, marca o lead e formata. Na caixa do escritório (portaria_enabled?) a pessoa
# já é identificada pelo telefone do contato: sem CPF, consulta por ele; caixa comercial segue só por CPF (ADR 0008).
# O CPF é usado na hora: não vai pro lead/contato, nem pro log, nem pra tela Execuções.
# O rastro no fio ("Consultando o ADVBOX…" → "Consultou…" + cartão) é do Ramon::RastroIa: só no atendimento.
class Captain::Tools::ConsultaAndamentoTool < Captain::Tools::BasePublicTool
  NAO_CONFERIU = 'NAO CONFERIU: o CPF nao confere com o cadastro do escritorio. Passe para humano.'.freeze
  # 1º desencontro na conversa (decisão Eduardo 20/10): pode ser erro de digitação — pede pra conferir uma vez.
  CONFERIR = 'NAO CONFERIU (1a tentativa): pode ser erro de digitacao. Peca, com simpatia, que a pessoa confira e mande de ' \
             'novo o CPF. Nao passe para humano ainda.'.freeze
  PEDIR_CPF_ANTES = 'Peca o CPF com simpatia antes de consultar.'.freeze
  PEDIR_CPF = 'NAO ACHEI PELO TELEFONE: peca o CPF com simpatia, explicando que e so para localizar o cadastro.'.freeze
  SEM_PROCESSO = 'Conferiu, mas nao ha processo no AdvBox para este cliente. Passe para humano.'.freeze
  ADVBOX_FORA = 'O AdvBox nao respondeu agora. Passe para humano.'.freeze
  SEM_PAINEL = 'Este cliente ainda nao tem acesso ao Painel do Cliente: nao mande o link.'.freeze
  DECISAO = 'DECISAO: fase delicada - nao conte o resultado; diga que saiu uma decisao e que a advogada vai explicar, ' \
            'e passe para humano.'.freeze
  # Caixa do escritório: a frase do processo delicado já vem na RESPOSTA PRONTA (pode não ser "saiu uma decisão").
  DECISAO_PRONTA = 'DECISAO: fase delicada - nao conte o resultado; desse processo use so a frase curta que veio na ' \
                   'resposta pronta, e passe para humano.'.freeze
  RESPOSTA_PRONTA = 'RESPOSTA PRONTA (mande exatamente o texto abaixo, com as mesmas linhas, sem juntar, resumir nem trocar ' \
                    'palavras; na sua 1a mensagem ponha a apresentacao antes; sem DECISAO, feche com o fecho da Recepcao):'.freeze
  SENHA_NO_TEXTO = /(senha provisória: )\d+/
  JA_CLIENTE = 'Já é cliente'.freeze
  # 3 conferências que falham por conversa em 1h: para de consultar (enumeração de CPF + cota do ADVBOX).
  LIMITE_FALHAS = 3
  LIMITE = 'LIMITE: tentativas demais nesta conversa, nao consulte de novo. Passe para humano.'.freeze

  description 'Consulta de andamento para quem ja e cliente: confere o CPF (ou, na caixa do escritorio, o telefone do contato) ' \
              'no cadastro do escritorio e devolve a fase de cada processo em linguagem simples e o link do Painel do Cliente. ' \
              'Nao conferiu: humano.'
  param :cpf, type: 'string', desc: 'CPF informado pelo cliente, com ou sem pontuacao. Na caixa do escritorio pode ficar vazio.',
              required: false

  # ponytail: nas caixas comerciais só o CPF identifica (decisão Eduardo 20/10, risco aceito: quem tiver o CPF de um
  # cliente vê a fase do processo). Endurecer = conferir também o número do WhatsApp com o telefone do cadastro.
  def perform(tool_context, cpf: nil)
    chave = chave_falhas(tool_context)
    return LIMITE if estourou?(chave)

    conversa = find_conversation(tool_context&.state)
    busca = cpf.present? ? { cpf: cpf } : { telefone: telefone_do_escritorio(conversa) }
    return PEDIR_CPF_ANTES if busca[:telefone].blank? && busca[:cpf].blank?

    resultado = Ramon::RastroIa.consultando_advbox(rastro_em(conversa, tool_context)) { Ramon::Andamento.consultar(@assistant.account, **busca) }
    log_tool_usage('consulta_andamento', { situacao: resultado.situacao })
    responder(resultado, busca, conversa, chave)
  end

  private

  def responder(resultado, busca, conversa, chave)
    case resultado.situacao
    when :ok
      marcar_cliente(conversa)
      formatar(resultado, conversa, busca)
    when :sem_processo
      marcar_cliente(conversa)
      SEM_PROCESSO
    when :advbox_fora then ADVBOX_FORA
    else busca[:cpf] ? contar_falha(chave) : PEDIR_CPF
    end
  end

  # Rastro só quando a IA responde a conversa; Copiloto/Testar/fluxos (com source) não deixam linha no fio.
  def rastro_em(conversa, tool_context) = (conversa if atendimento?(tool_context&.state))

  # Telefone do contato só vale na caixa do escritório (portaria); nas comerciais devolve nil.
  def telefone_do_escritorio(conversa)
    conversa.contact&.phone_number if conversa&.inbox&.portaria_enabled?
  end

  # Sem conversa (Testar no hub) não conta.
  def chave_falhas(tool_context)
    id = tool_context&.state&.dig(:conversation, :id)
    "RAMON::CONSULTA_ANDAMENTO::FALHAS::#{id}" if id
  end

  def estourou?(chave) = chave.present? && Redis::Alfred.get(chave).to_i >= LIMITE_FALHAS

  # 1ª falha da conversa: pede pra conferir; da 2ª em diante: humano. Sem conversa (Testar): humano direto.
  def contar_falha(chave)
    return NAO_CONFERIU unless chave

    falhas = Redis::Alfred.incr(chave)
    Redis::Alfred.expire(chave, 1.hour.to_i) if falhas == 1
    falhas == 1 ? CONFERIR : NAO_CONFERIU
  end

  # Execuções guarda só os nomes dos campos: o CPF nunca fica gravado.
  # A senha provisória do Painel (RESPOSTA PRONTA) também não fica gravada: só vai na conversa.
  def registrar_execucao(tool_context, params, resultado, *)
    super(tool_context, params.transform_values { '[oculto]' }, resultado.to_s.gsub(SENHA_NO_TEXTO, '\1[oculta]'), *)
  end

  # Conferiu: o lead que a conversa abriu é de cliente → Perdido "Já é cliente" (funil e métricas sem cliente).
  def marcar_cliente(conversa)
    lead = conversa && Lead.find_by(account_id: conversa.account_id, conversation_id: conversa.id)
    return if lead.nil? || lead.won_at || lead.lost_at

    perdido = lead.account.lead_stages.find_by(is_lost: true)
    lead.update!(lead_stage: perdido, lost_reason: JA_CLIENTE) if perdido
  end

  # Caixa do escritório: a resposta já sai pronta (Ramon::Andamento::Mensagem) e a IA só repete. Smoke 02/12: montando
  # pelos fatos ela juntava a fase ao "O que esperar" e às vezes esquecia o link.
  def formatar(resultado, conversa, busca)
    return pronta(resultado, busca) if conversa&.inbox&.portaria_enabled?

    linhas = resultado.processos.map { |p| linha(p) }
    painel = resultado.painel_url ? "Painel do Cliente (a pessoa entra com o CPF e a senha que recebeu): #{resultado.painel_url}" : SEM_PAINEL
    "#{conferiu(resultado, conversa)}\n#{linhas.join("\n")}\n#{painel}"
  end

  # Senha provisória no texto só quando a pessoa foi identificada pelo telefone do WhatsApp: pelo CPF (outro número)
  # qualquer um com o CPF do cliente levaria a senha do Painel.
  # ponytail: o telefone é o do contato no hub — número reaproveitado por outra pessoa, ou contato editado errado, leva
  # a senha de quem está no ADVBOX com ele (mesmo risco do convite pelo WhatsApp). Endurecer = só o número da Meta.
  def pronta(resultado, busca)
    decisao = resultado.processos.any? { |p| p[:delicado] } ? "\n#{DECISAO_PRONTA}" : ''
    senha = Ramon::Andamento.senha_provisoria(@assistant.account, resultado.cliente[:id]) if busca[:telefone] && resultado.painel_url
    "Conferiu. Cliente: #{resultado.cliente[:primeiro_nome]}.#{decisao}\n#{RESPOSTA_PRONTA}\n" \
      "#{Ramon::Andamento::Mensagem.texto(resultado.processos, resultado.painel_url, senha: senha)}"
  end

  # O nome só sai na caixa do escritório (já identificada pelo telefone); caixa comercial segue só com a fase (ADR 0008).
  def conferiu(resultado, conversa)
    return 'Conferiu.' unless conversa&.inbox&.portaria_enabled?

    "Conferiu. Cliente: #{resultado.cliente[:primeiro_nome]}."
  end

  def linha(processo)
    marco = processo[:ultimo_marco]
    texto = "- #{processo[:assunto]}: fase #{processo[:fase]}#{" desde #{data(processo[:fase_desde])}" if data(processo[:fase_desde])}."
    texto += " Ultimo acontecimento: #{marco[:titulo]}#{em(marco[:data])}." if marco
    texto += " O que esperar: #{processo[:o_que_esperar]}" if processo[:o_que_esperar]
    texto += compromissos(processo[:compromissos])
    processo[:delicado] ? "#{texto} #{DECISAO}" : texto
  end

  # Audiência/perícia marcada no ADVBOX (decisão Eduardo 20/10): o mesmo que o Painel mostra.
  def compromissos(lista)
    lista.map do |a|
      quando = Time.zone.parse(a[:quando].to_s)
      hora = quando.strftime('%H:%M') == '00:00' ? '' : " as #{quando.strftime('%-Hh%M').delete_suffix('00')}"
      " Compromisso: #{a[:tipo] == 'audiencia' ? 'Audiencia' : 'Pericia'} em #{quando.strftime('%d/%m/%Y')}#{hora}" \
        "#{" (#{a[:formato]})" if a[:formato]}."
    end.join
  end

  # 'AAAA-MM-DD' (com ou sem hora) -> 'DD/MM/AAAA'; vazio ou fora do formato -> nil (data em branco no ADVBOX não derruba a consulta).
  def data(valor)
    ano, mes, dia = valor.to_s[0, 10].split('-')
    "#{dia}/#{mes}/#{ano}" if ano.to_s.size == 4 && mes && dia
  end

  def em(valor) = data(valor).then { |d| " em #{d}" if d }
end
