# Link público de revisão (sem login, só comentário) de uma peça ou de um roteiro. O token urlsafe de 32 bytes É a credencial.
module Ramon::RevisaoLink
  module_function

  VALIDADE = 14.days
  FECHADAS = %w[publicado reprovado].freeze

  # Gerar de novo troca o token (o link antigo morre). update_columns: não mexe no updated_at (Peca#quando cai nele).
  def gerar(alvo)
    token = SecureRandom.urlsafe_base64(32)
    alvo.update_columns(revisao_token: token, revisao_expira_em: VALIDADE.from_now) # rubocop:disable Rails/SkipsModelValidations
    "#{ENV.fetch('FRONTEND_URL')}/r/#{token}"
  end

  def achar(token)
    return if token.blank?

    alvo = Peca.find_by(revisao_token: token.to_s) || ConteudoSlot.find_by(revisao_token: token.to_s)
    alvo if alvo && vivo?(alvo)
  end

  def vivo?(alvo)
    alvo.revisao_expira_em.present? && alvo.revisao_expira_em > Time.current && !(alvo.is_a?(Peca) && FECHADAS.include?(alvo.status))
  end
end
