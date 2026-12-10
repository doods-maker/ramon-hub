# IA-24: a view dos rascunhos busca a mensagem carimbada na propria conversa (sem varrer todas as mensagens).
class UpdateBiIaRascunhosToV3 < ActiveRecord::Migration[7.1]
  def change
    update_view :bi_ia_rascunhos, version: 3, revert_to_version: 2
  end
end
