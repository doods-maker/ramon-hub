# bi_pecas v02: colunas novas no fim (trial, mae_id) -> replace_view (CREATE OR REPLACE).
class BiPecasV02 < ActiveRecord::Migration[7.1]
  def up
    replace_view :bi_pecas, version: 2
  end

  def down
    drop_view :bi_pecas
    create_view :bi_pecas, version: 1
  end
end
