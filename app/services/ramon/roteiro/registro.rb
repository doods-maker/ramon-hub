# Registra a resposta da IA num passo do roteiro: normaliza, faz a conta, escolhe a saída, avança o estado e aplica
# os efeitos (spec 2026-10-13 §3.4 e §5). Porta de entrada: Ramon::Roteiro.registrar.
class Ramon::Roteiro::Registro
  SEGUIR = { 'id' => 'seguir', 'acao' => 'seguir' }.freeze
  PERGUNTE = 'Nao registrei: a pessoa ainda nao respondeu isso. Nao deduza: faca a pergunta deste passo agora (se ' \
             'ela ja contou, confirme em uma frase) e registre com a resposta dela.'.freeze
  PERGUNTE_DE_NOVO = 'Nao registrei: a resposta ainda nao decide o caso. Pergunte mais uma vez, de outro jeito, pedindo um ' \
                     'exemplo do dia a dia, e registre com a resposta. Nao passe para a equipe ainda.'.freeze
  ESCOLHA_A_SAIDA = 'Nao registrei: escolha o saida_id que descreve a resposta. Saidas: '.freeze
  EXEMPLO = 'Nao registrei: antes de encerrar o caso, pergunte mais uma vez, de forma aberta, pedindo um exemplo do dia a dia ' \
            '(ou, se for doenca, o nome que o medico deu). Nao sugira sintoma nem diga o que conta. Se a resposta for a ' \
            'mesma, aceite e registre. Se nesta conversa ela JA respondeu a duas perguntas suas dizendo que nada mudou, nao ' \
            'pergunte de novo: registre agora com as duas frases dela no trecho, copiadas e separadas por |.'.freeze
  # Pista de tempo na fala da pessoa: sem nenhuma, a data que a IA mandou foi inventada.
  TEMPO = %r{\b(?:(?:19|20)\d\d|\d{1,2}[/.-]\d{1,2}|hoje|hj|ontem|anteontem|agora|dias?|seman\w*|mes|meses|anos?|sabado|domingo|
             segunda|terca|quarta|quinta|sexta|natal|pascoa|carnaval|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|
             setembro|outubro|novembro|dezembro)\b}x
  # Anotação da IA no lugar da resposta ("texto livre pendente", "Pergunta feita junto com o passo..."): nunca vale.
  ANOTACAO = /\A(?:pendente|texto|pergunta(?:r|da|do)?|passo)\b/x
  # Sem resposta: só vale se a pessoa foi perguntada e não quis dizer.
  SEM_RESPOSTA = %r{\A(?:sem\ resposta|desconhecid[oa]|n/?a|[-?.]+|a\ (?:confirmar|definir|perguntar|informar)|
                    nao\ (?:informad[oa]|informou|perguntad[oa]|respondid[oa]|respondeu|mencionad[oa]|mencionou|disse)(?:\ ainda)?)\.?\z}x
  private_constant :ANOTACAO, :SEM_RESPOSTA, :TEMPO, :PERGUNTE, :PERGUNTE_DE_NOVO, :EXEMPLO, :ESCOLHA_A_SAIDA

  def initialize(lead, turno: nil)
    @lead = lead
    @turno = turno
    @passos = Ramon::Roteiro.passos(lead)
    @estado = Ramon::Roteiro.estado(lead)
  end

  # @return { erro: } | { estado:, proximo:, calc:, mensagem:, handoff: }
  def call(chave:, valor: nil, saida_id: nil, trecho: nil)
    @trecho = trecho
    @passo = @passos.find { |p| p.chave == chave.to_s }
    erro = motivo_da_recusa(chave)
    return { erro: erro } if erro

    normal, erro = normalizar_resposta(valor, saida_id)
    return { erro: erro } if erro
    return { erro: 'Informe o assunto em texto no valor.' } if assunto? && normal.blank?

    calc = calcular(normal)
    saida = saida_de(saida_id, normal, calc)
    erro = recusa_da_saida(saida, saida_id)
    return { erro: erro } if erro

    gravar(normal, calc, saida)
  end

  private

  def normalizar_resposta(valor, saida_id)
    return [nil, PERGUNTE] if inventada?(valor)

    normal, erro = Ramon::Roteiro::Resposta.normalizar(@passo, valor)
    erro ||= 'Informe o valor da resposta ou o saida_id.' if normal.nil? && saida_id.blank?
    [normal, erro]
  end

  # Antes da pergunta, "quebrei meu pé no serviço" virava acidente com a data de hoje e função "pendente" (25/12/2026).
  def inventada?(valor)
    return false if @turno.nil?
    return texto_inventado?(Ramon::Roteiro::Resposta.normal(valor)) if @passo.tipo_resposta == 'texto'

    !perguntado? && (@passo.tipo_resposta == 'data' ? data_inventada?(valor) : filtro_inventado?)
  end

  # "Não tem advogado" anotado sem perguntar deixava passar justamente quem o filtro procura (25/12/2026).
  def filtro_inventado? = !@estado['respostas'].key?(@passo.chave) && Ramon::Roteiro::Encerramento.calou?(@passo, @turno['falas'])

  def perguntado? = [@turno['passo'], @turno['junto']].include?(@passo.chave)

  def texto_inventado?(texto) = texto.match?(ANOTACAO) || (!perguntado? && texto.match?(SEM_RESPOSTA))

  # Sem ninguém falar de tempo, ou copiada de outra pergunta (a do acidente virava a da aposentadoria).
  def data_inventada?(valor)
    return false if @estado['respostas'].key?(@passo.chave) || @turno['falas'].blank?

    copiada = @estado['respostas'].values.pluck('valor').include?(Ramon::Roteiro::Resposta.normalizar(@passo, valor).first)
    copiada || sem_tempo?(@turno['falas'])
  end

  def sem_tempo?(falas) = falas.none? { |fala| Ramon::Roteiro::Resposta.normal(fala).match?(TEMPO) }

  def motivo_da_recusa(chave)
    return 'Este caso nao tem roteiro.' if @passos.empty?
    return "O roteiro ja terminou (#{@estado['desfecho']}). Nao registre mais passos." if @estado['desfecho']

    "Passo #{chave} nao existe. Passos: #{@passos.map(&:chave).join(', ')}." if @passo.nil?
  end

  def recusa_da_saida(saida, saida_id)
    return "A saida #{saida_id} nao existe neste passo." if saida.nil?

    pularia_passos?(saida) ? fora_da_vez : insistir(saida)
  end

  # Uma mensagem do lead responde vários passos (regra 11, 24/12). Resposta adiantada que só segue é gravada, e a que
  # desqualifica vale na hora (filtro; com a IA, depois de perguntada ou com o trecho da pessoa: #insistir). As outras
  # ("vai para", concluir, equipe) deixariam sem pergunta os passos que faltam antes dela, ou fariam a conta sem o dado
  # deles: esperam a vez.
  def pularia_passos?(saida)
    return false if passo_da_vez.nil? || %w[seguir desqualificar].include?(saida['acao'])

    @passos.index(passo_da_vez) < @passos.index(@passo)
  end

  # A IA registrava "não sabe" ou "já tem advogado" sem ter perguntado, e o caso bom ia embora (25/12/2026). Resposta que
  # encerra o caso só vale depois de a pessoa ter sido perguntada, ou de ela mesma ter dito (Encerramento.disse?); a que
  # passa para a equipe por texto livre, depois de uma segunda pergunta.
  # Conta feita (calculadora) não é opinião da IA: vale na hora.
  def insistir(saida)
    return if @turno.nil? || %w[humano desqualificar].exclude?(saida['acao']) || sem_pergunta?
    return recusar_adiantada(saida) if @turno['passo'] != @passo.chave

    return insistir_no_texto(saida) if saida['acao'] == 'humano'

    adiar(@passo.chave, EXEMPLO) if Ramon::Roteiro::Encerramento.falta_exemplo?(@passo, saida, @trecho, @turno['vezes'])
  end

  # A pessoa deixou claro sem ninguém perguntar ("meu advogado já entrou com o pedido"): não se gasta mensagem perguntando.
  # No nível 3 a insistência da IA não conta como pergunta feita: espera a vez do passo (correção de resposta dada, não).
  def recusar_adiantada(saida)
    return if Ramon::Roteiro::Encerramento.disse?(@passo, saida, @trecho, @turno['falas'])
    return PERGUNTE if Ramon::Roteiro::Encerramento.duas_vezes?(@passo, saida) && !@estado['respostas'].key?(@passo.chave)

    adiar("#{@passo.chave}?", PERGUNTE)
  end

  # Passo que a IA avalia sozinha (sem_perguntar) ou que é conta: não há pergunta a esperar.
  def sem_pergunta? = @passo.sem_perguntar || @passo.calculadora.present? || assunto?

  def insistir_no_texto(saida)
    return if @passo.tipo_resposta != 'texto'
    return adiar(@passo.chave, PERGUNTE_DE_NOVO) unless saida['id'] == Ramon::Roteiro::SEM_SAIDA

    ESCOLHA_A_SAIDA + @passo.saidas.map { |s| "#{s['id']} = #{s['quando']}" }.join('; ')
  end

  # Recusa no turno em que a marca nasce; no turno seguinte, vale o que a pessoa respondeu. Marcas do passo: "chave?" =
  # mandamos perguntar; "chave" = mandamos perguntar de novo.
  def adiar(marca, recado)
    marcas = @estado['insistiu'] ||= {}
    return if marcas[marca] && marcas[marca] != @turno['id']

    marcas[marca] = @turno['id']
    @lead.update!(custom_attributes: (@lead.custom_attributes || {}).merge('roteiro' => @estado))
    recado
  end

  def passo_da_vez = Ramon::Roteiro.proximo(@passos, @estado)

  def fora_da_vez
    "Registre antes o passo #{passo_da_vez.chave}. Guarde esta resposta e registre #{@passo.chave} quando ele for o passo " \
      'atual, sem perguntar de novo.'
  end

  # Campos da calculadora vêm das respostas; o do próprio passo, da resposta de agora.
  def calcular(valor)
    return if @passo.calculadora.blank?

    campos = @passo.calculadora_campos.transform_values do |chave|
      chave == @passo.chave ? valor : @estado.dig('respostas', chave, 'valor')
    end
    Ramon::Roteiro::Calculadoras.calcular(@passo.calculadora, campos)
  end

  # Sem saídas = só coleta (segue). Com saídas e nada casando = roteiro sem saída (equipe).
  def escolher(saida_id, comparado)
    return SEGUIR if @passo.saidas.blank?
    return @passo.saidas.find { |s| s['id'].to_s == saida_id.to_s } if saida_id.present?

    @passo.saidas.find { |s| Ramon::Roteiro::Resposta.casa?(s['quando'], comparado) } || sem_saida('nenhuma saida casou')
  end

  # O saida_id só escolhe em texto livre: a IA mandava "Acidente" com o id da saída de doença, e o caso bom era dispensado.
  def saida_de(saida_id, normal, calc)
    return assunto(normal) if assunto?

    comparado = calc ? calc[:resultado] : normal
    escolher((saida_id if comparado.nil? || @passo.tipo_resposta == 'texto'), comparado)
  end

  def assunto?
    @passo.thesis_id.nil? && @passo.chave == Ramon::Roteiro::ASSUNTO
  end

  # Passo comum "assunto" (F3): a resposta casa com nome/palavras-chave das teses. Casou com uma → o lead ganha a tese
  # e o roteiro segue nos passos dela (as respostas dos comuns ficam); nenhuma ou mais de uma → equipe.
  def assunto(texto)
    tese = Ramon::TeseAutomatica.por_texto(@lead.account, texto)
    return { 'id' => 'sem_tese', 'acao' => 'humano', 'motivo' => 'assunto sem tese cadastrada' } if tese.nil?

    @lead.update!(thesis: tese)
    @passos = Ramon::Roteiro.passos(@lead)
    @estado = Ramon::Roteiro.estado(@lead)
    { 'id' => 'tese', 'acao' => 'seguir' }
  end

  def gravar(valor, calc, saida)
    guardar_resposta(valor, calc, saida)
    saida = avancar(saida)
    perda = desqualificacao(saida)
    @estado['aguarda_equipe'] = true if %i[sugerir equipe].include?(perda)
    proximo = @estado['desfecho'] ? nil : Ramon::Roteiro.proximo(@passos, @estado)
    @estado['passo'] = proximo&.chave # bi_roteiro (F4): onde o lead parou
    ActiveRecord::Base.transaction do
      @lead.update!(custom_attributes: (@lead.custom_attributes || {}).merge('roteiro' => @estado))
      Ramon::Roteiro::Efeitos.aplicar(@lead, @passo, saida)
    end
    { estado: @estado, proximo: proximo, calc: calc, mensagem: saida['mensagem'], handoff: handoff?(perda) }
  end

  # O roteiro acabou de passar o caso para a equipe com a conversa ligada (Efeitos.humano fez o bot_handoff! se a conversa
  # estava pendente) — saída "humano" ou desqualificação que o perfil não permite: a tool sinaliza o handoff ao runner
  # pelo state — nada depende do texto devolvido à IA.
  def handoff?(perda)
    @lead.conversation.present? && (@estado['desfecho'] == Ramon::Roteiro::HUMANO || perda == :equipe)
  end

  def guardar_resposta(valor, calc, saida)
    # Correção de um passo já respondido: vale a nova resposta e o caminho é refeito com ela (decisão 13/10).
    antiga = @estado['respostas'][@passo.chave]
    refazer_contas if antiga && antiga['valor'] != valor
    @estado['respostas'][@passo.chave] = { 'valor' => valor, 'calc' => calc&.stringify_keys, 'saida' => saida['id'],
                                           'em' => Time.zone.now.iso8601 }.compact
  end

  # A conta feita com a resposta antiga não vale mais: o passo dela volta a ser pedido (ex.: corrigir os moradores refaz a renda).
  def refazer_contas
    dependentes = @passos.select { |p| p != @passo && p.calculadora_campos.to_h.value?(@passo.chave) }
    @estado['respostas'] = @estado['respostas'].except(*dependentes.map(&:chave))
  end

  # seguir/ir_para sem passo pela frente = concluir (qualificado) — menos numa tese sem passos próprios:
  # ao fim dos comuns a IA volta para a triagem de sempre, sem desfecho (decisão 13/10).
  def avancar(saida)
    sem_destino = saida['acao'] == 'ir_para' && @passos.none? { |p| p.chave == saida['alvo'] }
    return avancar(sem_saida("destino #{saida['alvo']} nao existe")) if sem_destino

    saida = saida.merge('acao' => 'concluir') if acabou?(saida)
    encerrar(saida)
    saida
  end

  # O que a desqualificação vai fazer (nil fora dela) — o mesmo predicado que os Efeitos usam para decidir: Perdido em
  # sugestão ou a equipe chamada = aguardando a equipe.
  def desqualificacao(saida)
    Ramon::Roteiro::Efeitos.desqualificacao(@lead) if saida['acao'] == 'desqualificar'
  end

  def acabou?(saida)
    %w[seguir ir_para].include?(saida['acao']) && Ramon::Roteiro.proximo(@passos, @estado).nil? && @passos.any?(&:thesis_id)
  end

  def encerrar(saida)
    desfecho = Ramon::Roteiro::DESFECHO_DA_ACAO[saida['acao']]
    return if desfecho.nil?

    @estado.merge!('desfecho' => desfecho, 'motivo' => saida['motivo'], 'decisivo' => @passo.chave)
  end

  def sem_saida(detalhe)
    { 'id' => Ramon::Roteiro::SEM_SAIDA, 'acao' => 'humano', 'motivo' => "roteiro sem saida no passo #{@passo.chave} (#{detalhe})" }
  end
end
