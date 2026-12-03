# Reel e story de chamada (9:16, filho da peça-mãe via mae_id) no quadro de Conteúdo.
# - video_url: arquivo do reel; trial: reel de teste; publicado_fora: postado à mão no Instagram.
class AddReelStoryToRamonPecas < ActiveRecord::Migration[7.1]
  def change
    add_column :ramon_pecas, :video_url, :string
    add_column :ramon_pecas, :trial, :boolean, default: false, null: false
    add_column :ramon_pecas, :publicado_fora, :boolean, default: false, null: false
    add_reference :ramon_pecas, :mae, foreign_key: { to_table: :ramon_pecas, on_delete: :cascade }, index: true
  end
end
