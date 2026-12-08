class AddPriorityToLeads < ActiveRecord::Migration[7.1]
  def change
    # ponytail: sem índice; os filtros do funil já vêm por conta e o volume é de milhares.
    # Índice em (account_id, priority) se o filtro ficar lento.
    add_column :leads, :priority, :integer
  end
end
