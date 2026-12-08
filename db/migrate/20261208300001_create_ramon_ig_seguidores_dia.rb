# Seguidores ganhos/perdidos por dia (Ramon::IgSeguidoresJob) + view do Metabase cruzando com o que saiu no dia.
class CreateRamonIgSeguidoresDia < ActiveRecord::Migration[7.1]
  def change
    create_table :ramon_ig_seguidores_dia do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.date :data, null: false
      t.integer :seguiram, null: false, default: 0
      t.integer :deixaram, null: false, default: 0
      t.timestamps
      t.index %i[account_id data], unique: true
    end
    create_view :bi_ig_seguidores_dia
  end
end
