# Comentários do Instagram lidos pela varredura (Marketing › Comentários) + regras comentário→DM.
class CreateRamonIgComentarios < ActiveRecord::Migration[7.1]
  def change
    criar_comentarios
    add_index :ramon_ig_comentarios, %i[account_id comentado_em]
    criar_regras
  end

  private

  def criar_comentarios
    create_table :ramon_ig_comentarios do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :ig_id, null: false
      t.string :media_id, null: false
      t.string :media_permalink
      t.text :media_capa
      t.string :autor
      t.text :texto
      t.datetime :comentado_em, null: false
      t.boolean :escondido, null: false, default: false
      t.text :resposta
      t.datetime :respondido_em
      t.bigint :respondido_por_id
      t.text :dm_texto
      t.datetime :dm_enviada_em
      t.bigint :regra_id
      t.timestamps
      t.index %i[account_id ig_id], unique: true
    end
  end

  def criar_regras
    create_table :ramon_ig_regras_dm do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.string :palavra, null: false
      t.text :texto, null: false
      t.boolean :ativa, null: false, default: false
      t.datetime :ativada_em
      t.timestamps
      t.index %i[account_id palavra], unique: true
    end
  end
end
