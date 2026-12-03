# Memória de temas do Conteúdo: o que já saiu (entregue) + fila de sugestões, saindo do Notion. `chave` dá a idempotência.
class CreateRamonConteudoTemas < ActiveRecord::Migration[7.1]
  def change
    create_table :ramon_conteudo_temas do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :tipo, null: false
      t.date :data
      t.string :formato
      t.string :tese
      t.text :texto, null: false
      t.string :status
      t.string :origem, null: false, default: 'hub'
      t.string :chave, null: false
      t.timestamps
      t.index %i[account_id chave], unique: true
      t.index %i[account_id tipo data]
    end
  end
end
