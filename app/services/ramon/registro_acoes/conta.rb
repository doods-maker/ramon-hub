# Linha de auditoria da Account no Registro de ações: ou mexeu no Perfil da IA, nos limites ou no teto (tipo ia, ver
# Ramon::PerfilIa::Historico) ou uma pessoa mudou uma configuração da conta (tipo configuracao). Job mexendo em
# contador ou limite (sem pessoa, fora destas colunas) não é ação de ninguém: não entra.
class Ramon::RegistroAcoes::Conta
  COLUNAS = %w[name locale domain support_email auto_resolve_duration feature_flags settings].freeze
  SQL = {
    'ia' => Ramon::PerfilIa::Historico::SQL,
    'configuracao' => "NOT #{Ramon::PerfilIa::Historico::SQL} AND audits.user_id IS NOT NULL " \
                      "AND audits.audited_changes ?| array['#{COLUNAS.join("','")}']"
  }.freeze

  # Condição das linhas da Account que entram no tipo (sem tipo da conta: as dos dois).
  def self.sql(tipo) = "((#{SQL.fetch(tipo) { SQL.values.join(') OR (') }}))"

  def initialize(account)
    @historico = Ramon::PerfilIa::Historico.new(account)
  end

  def tipo(audit) = @historico.ia?(audit) ? 'ia' : 'configuracao'

  # No lugar de alvo e mudanças (o settings inteiro não vai): o que mudou em cada alvo da IA, ou os campos mexidos.
  def extra(audit)
    tipo(audit) == 'ia' ? { ia: @historico.mudancas(audit) } : { campos: campos(audit) }
  end

  private

  # As colunas de configuração mexidas, com o settings aberto nas chaves que mudaram.
  def campos(audit)
    antes, depois = Array(audit.audited_changes['settings']).values_at(0, 1).map { |s| s.is_a?(Hash) ? s : {} }
    (audit.audited_changes.keys & (COLUNAS - ['settings'])) + (antes.keys | depois.keys).reject { |chave| antes[chave] == depois[chave] }
  end
end
