# FU-11: motivos de perda com tela própria. Arquivado = some da lista de escolha, mas os leads continuam com ele.
# Backfill: os motivos que os leads perdidos já usam e o catálogo não tem entram arquivados (ver LostReason.backfill!).
class AddArchivedToLostReasons < ActiveRecord::Migration[7.1]
  def up
    add_column :lost_reasons, :archived, :boolean, default: false, null: false
    LostReason.reset_column_information
    Account.find_each { |account| LostReason.backfill!(account) }
  end

  def down
    remove_column :lost_reasons, :archived
  end
end
