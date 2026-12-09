# FU-11: motivos de perda com tela própria. Arquivado = some da lista de escolha, mas os leads continuam com ele.
# Sem backfill aqui: os motivos que os leads usam e o catálogo não tem entram arquivados quando a tela abre
# (LostReason.sincronizar!, idempotente) — a migração não depende do modelo da aplicação.
class AddArchivedToLostReasons < ActiveRecord::Migration[7.1]
  def up
    add_column :lost_reasons, :archived, :boolean, default: false, null: false
  end

  # Sem a coluna, um arquivado voltaria à lista de escolha: sai antes (os leads guardam o texto, nada se perde).
  def down
    execute 'DELETE FROM lost_reasons WHERE archived'
    remove_column :lost_reasons, :archived
  end
end
