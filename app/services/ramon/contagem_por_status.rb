# Abertas · Pendentes · Adiadas · Resolvidas dos chips de status (D14): contagem de um recorte de
# conversas (já sem filtro de status nem de responsável), num COUNT FILTER só.
module Ramon::ContagemPorStatus
  STATUS = %w[open pending snoozed resolved].freeze

  def self.call(relation)
    filtros = STATUS.map { |s| Arel.sql("COUNT(*) FILTER (WHERE conversations.status = #{Conversation.statuses[s]})") }
    STATUS.map(&:to_sym).zip(relation.unscope(:order).pick(*filtros) || [0, 0, 0, 0]).to_h
  end
end
