# Em que pergunta do roteiro as pessoas param (tela Teses): por tese, a porcentagem de quem começou o roteiro e está há
# PARADO_HA sem responder ao passo, sem desfecho e com o lead aberto. Tese com menos de MINIMO conversas fica de fora: a conta enganaria.
module Ramon::Roteiro::Paradas
  PARADO_HA = 3.days
  MINIMO = 30
  SQL = <<~SQL.squish.freeze
    SELECT bi_roteiro.thesis_id, COUNT(*) AS n,
           CASE WHEN desfecho IS NULL AND ultima_resposta_em < :corte AND leads.won_at IS NULL AND leads.lost_at IS NULL
                THEN passo_atual END AS passo
    FROM bi_roteiro JOIN leads ON leads.id = lead_id
    WHERE bi_roteiro.account_id = :conta AND bi_roteiro.thesis_id IS NOT NULL AND ultima_resposta_em IS NOT NULL
    GROUP BY 1, 3
  SQL
  private_constant :SQL

  module_function

  # @return { tese_id => { chave do passo => % } }
  def por_tese(account)
    sql = ActiveRecord::Base.sanitize_sql([SQL, { conta: account.id, corte: PARADO_HA.ago }])
    ActiveRecord::Base.connection.select_all(sql).group_by { |linha| linha['thesis_id'] }.filter_map do |tese_id, linhas|
      total = linhas.sum { |linha| linha['n'] }
      next if total < MINIMO

      [tese_id, linhas.select { |linha| linha['passo'] }.to_h { |linha| [linha['passo'], (linha['n'] * 100.0 / total).round] }]
    end.to_h
  end
end
