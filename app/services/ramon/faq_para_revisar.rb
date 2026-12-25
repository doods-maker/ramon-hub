# FAQ gerada de documento entra direto na base; a que fala de valor, prazo, promessa ou dado pessoal vira sugestão para o
# Eduardo aprovar (regra dele, 24/12/2026).
module Ramon::FaqParaRevisar
  VALOR = /R\$|\d\s*%|\bsal[áa]rios?[- ]m[íi]nimos?\b|\bhonor[áa]rios?\b|\breais\b/i
  PRAZO = /\bprazos?\b|\bprescri|\bdecad[êe]ncia|\d+\s*(?:horas?|dias?|semanas?|m[êe]s|meses|anos?)\b/i
  PROMESSA = /\bgarant|\bcom certeza\b|\bcertamente\b|\bvai (?:ganhar|receber|conseguir)\b/i

  def self.motivo(pergunta, resposta)
    texto = "#{pergunta}\n#{resposta}"
    return 'dado_pessoal' if Ramon::Pseudonymizer.mask(texto) != texto

    { 'valor' => VALOR, 'prazo' => PRAZO, 'promessa' => PROMESSA }.find { |_, padrao| texto.match?(padrao) }&.first
  end
end
