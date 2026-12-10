# LGPD: o caso de teste que nasceu de um rascunho guarda a conversa de origem, para a eliminação do titular
# (Ramon::ContactAnonymizer) apagar os casos daquela conversa.
class AddConversationIdToRamonIaCasos < ActiveRecord::Migration[7.1]
  def change
    add_column :ramon_ia_casos, :conversation_id, :bigint
    add_index :ramon_ia_casos, :conversation_id
  end
end
