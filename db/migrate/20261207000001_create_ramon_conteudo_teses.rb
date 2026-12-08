# Teses do conteúdo: lista editável (nome, foco, peso) que a varredura semanal lê pelo calendário público.
class CreateRamonConteudoTeses < ActiveRecord::Migration[7.1]
  def change
    create_table :ramon_conteudo_teses do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :nome, null: false
      t.text :foco
      t.integer :peso, null: false, default: 0
      t.boolean :ativa, null: false, default: true
      t.integer :position, null: false, default: 0
      t.timestamps
      t.index %i[account_id nome], unique: true
    end
  end
end
