# Peça → post de blog (pedido no Planner, devolvido pela rotina) + IGSID de quem recebeu o Direct do comentário.
# Spec: docs/superpowers/specs/2026-12-08-blog-e-origem-post-design.md
class AddBlogEOrigemPost < ActiveRecord::Migration[7.1]
  def change
    change_table :ramon_pecas, bulk: true do |t|
      t.datetime :blog_pedido_em
      t.string :blog_url
      t.datetime :blog_feito_em
    end
    add_column :ramon_ig_comentarios, :dm_recipient_id, :string
    add_index :ramon_ig_comentarios, %i[account_id dm_recipient_id]
  end
end
