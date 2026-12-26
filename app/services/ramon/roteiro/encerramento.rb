# Quanto a IA precisa ouvir antes de encerrar um caso (decisão do Eduardo, 25/12/2026), por "passo/saída":
# nível 1 (NA_HORA): a pessoa já disse com clareza, ninguém pergunta;
# nível 2 (fora das listas): confirma em uma frase;
# nível 3 (DUAS_VEZES): pede um exemplo antes, porque muita gente diz "estou bem" e depois conta o que não consegue mais fazer.
# Na dúvida, a frase não vale e a IA pergunta.
# ponytail: as listas moram no código; viram campo da saída na tela Roteiro se for preciso mudar o nível por lá.
module Ramon::Roteiro::Encerramento
  NA_HORA = {
    'tem_advogado/sim' => /\b(meu|minha|nosso|nossa)\ (advogad[oa]|adv|defensora?)\b|
                           \b(tenho|contratei)\ (um\ |uma\ |o\ |a\ )?(advogad[oa]|adv)\b|
                           \b(advogad[oa]|adv)\ (ja\ )?(entrou|cuida|esta\ cuidando)\b/x,
    'aposentado/sim' => /\baposentad[oa]\b|\bme aposentei\b|\brecebo aposentadoria\b/,
    'ja_recebeu/sim' => /\b(recebi|recebemos|me pagaram)\b.*\b(maternidade|licenca)\b/,
    'processo_anterior/perdeu' => /\b(perdi|perdemos)\ ((o|a|na|esse|essa|meu|minha)\ )*(processo|justica|acao|causa)\b|
                                   \b(processo|justica|acao|causa|pau)\b.*\b(perdi|perdemos)\z/x
  }.freeze
  # Assunto das perguntas que servem de filtro: sem nenhuma destas palavras, a pessoa não falou disso.
  FALA_DE = { 'tem_advogado' => /\b(advogad\w*|adv|defensor\w*|processo\w*|justica)\b/, 'aposentado' => /\baposent/ }.freeze
  DUAS_VEZES = %w[sequela/recuperado historia/nao_impede ajuda/nao_precisa deficiencia/nao_tem doenca/fora_da_lista
                  nexo/sem_relacao].freeze
  # Antes da pista, na mesma frase: negação, desejo ou outra pessoa ("não tenho advogado", "meu marido é aposentado").
  NAO_E_DELA = /\b(nao|n|nem|nunca|sem|nenhum\w*|preciso|precisando|quero|queria|procur\w*|gostaria|
                   marido|esposa?|mulher|mae|pai|filh[oa]|irma|irmao|amig[oa])\b/x
  OUTRO_PARTO = /\b(outr[oa]|primeir[oa]|mais\ velh[oa]|anterior)\b/x
  private_constant :NA_HORA, :FALA_DE, :DUAS_VEZES, :NAO_E_DELA, :OUTRO_PARTO

  module_function

  def na_hora?(passo, saida)
    saida['acao'] == 'desqualificar' && NA_HORA.key?(chave(passo, saida))
  end

  def duas_vezes?(passo, saida)
    DUAS_VEZES.include?(chave(passo, saida))
  end

  # A IA às vezes pergunta de novo antes de registrar, e recusar o registro virava uma terceira pergunta (25/12/2026). As duas
  # respostas valem quando ela cita as frases e cada uma está numa resposta diferente da pessoa.
  def falta_exemplo?(passo, saida, trecho, vezes)
    return false unless duas_vezes?(passo, saida)

    frases = trecho.to_s.split('|').map { |frase| simples(frase) }.compact_blank
    onde = frases.map { |frase| vezes.to_a.index { |vez| simples(vez).include?(frase) } }
    onde.include?(nil) || onde.uniq.size < 2
  end

  # Pergunta de filtro de que a pessoa não disse nada: a resposta não existe ainda.
  def calou?(passo, falas)
    FALA_DE.key?(passo.chave) && falas.present? && falas.none? { |fala| simples(fala).match?(FALA_DE[passo.chave]) }
  end

  # O trecho tem que estar no que a pessoa escreveu, falar do assunto e não estar negado: a IA não encerra um caso por algo
  # que inventou nem por meia frase.
  def disse?(passo, saida, trecho, falas)
    return false unless na_hora?(passo, saida)

    pista = NA_HORA[chave(passo, saida)]
    trecho = simples(trecho)
    fala = falas.to_a.reverse.find { |f| simples(f).include?(trecho) }
    return false if fala.nil? || (passo.chave == 'ja_recebeu' && simples(fala).match?(OUTRO_PARTO))

    afirma?(trecho, fala, pista)
  end

  def afirma?(trecho, fala, pista)
    dito = trecho[pista]
    return false if dito.nil? || dito.match?(NAO_E_DELA)

    fala.split(/[.,;!?\n]/).none? { |frase| simples(frase).match?(/#{NAO_E_DELA}.*(#{pista})/) }
  end

  def chave(passo, saida)
    "#{passo.chave}/#{saida['id']}"
  end

  def simples(texto)
    Ramon::Roteiro::Resposta.normal(texto).gsub(/[^a-z0-9 ]/, ' ').squish
  end
end
