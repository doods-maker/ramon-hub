# Uma linha por rede (hoje só facebook) onde a peça também sai; o Instagram segue nas colunas da própria peça.
class CreateRamonPecaDestinos < ActiveRecord::Migration[7.1]
  def change
    create_table :ramon_peca_destinos do |t|
      t.references :peca, null: false, foreign_key: { to_table: :ramon_pecas, on_delete: :cascade }, index: false
      t.string :rede, null: false
      t.string :status, null: false, default: 'publicando'
      t.string :post_id
      t.string :permalink
      t.text :erro
      t.datetime :iniciado_em
      t.timestamps
      t.index %i[peca_id rede], unique: true
    end
    add_column :ramon_pecas, :tambem_facebook, :boolean, null: false, default: true
  end
end
