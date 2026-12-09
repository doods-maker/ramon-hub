# SLA da próxima resposta (GL-17, decisão 12, 09/12/2026): minutos por caixa; nil usa o padrão do env.
class AddNextResponseSlaMinutesToInboxes < ActiveRecord::Migration[7.1]
  def change
    add_column :inboxes, :next_response_sla_minutes, :integer
  end
end
