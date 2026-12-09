# Link só de leitura do Placar de TV (RS-22, decisão 2b do Eduardo, 09/12/2026): a TV abre o placar sem sessão de admin.
# O token urlsafe de 32 bytes é a credencial e vale SÓ para Public::RamonTvController (os dados da TV); não é token de
# usuário, então nenhuma outra rota o aceita. Ele vai no FRAGMENTO do link (/app/tv#t=…), que o navegador não manda
# ao servidor, e volta no cabeçalho X-Tv-Token: nunca no caminho nem na query, para não cair em log (Rails, lograge,
# Caddy). Na conta fica só o SHA-256 (custom_attributes, que não vão para o frontend): o link aparece uma vez, ao
# gerar. Gerar de novo troca o token (o link antigo morre); revogar apaga.
module Ramon::TvLink
  module_function

  DIGEST = 'ramon_tv_token_digest'.freeze
  DESDE = 'ramon_tv_token_desde'.freeze

  def gerar(account)
    token = SecureRandom.urlsafe_base64(32)
    gravar(account, DIGEST => digest(token), DESDE => Time.current.iso8601)
    "#{ENV.fetch('FRONTEND_URL', '')}/app/tv#t=#{token}"
  end

  def revogar(account)
    gravar(account, DIGEST => nil, DESDE => nil)
  end

  # Quando o link atual foi gerado (nil = sem link).
  def desde(account)
    account.custom_attributes&.dig(DESDE) if account.custom_attributes&.dig(DIGEST).present?
  end

  def achar(token)
    return if token.blank?

    Account.find_by("custom_attributes ->> '#{DIGEST}' = ?", digest(token.to_s))
  end

  def digest(token) = Digest::SHA256.hexdigest(token)

  def gravar(account, valores)
    account.update!(custom_attributes: (account.custom_attributes || {}).merge(valores).compact)
  end
end
