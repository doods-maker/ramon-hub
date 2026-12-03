# Calendário de conteúdo: horários planejados por formato; a peça aponta para o horário (slot_id).
class CreateRamonConteudoSlots < ActiveRecord::Migration[7.1]
  def change
    create_table :ramon_conteudo_slots do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.datetime :inicio, null: false
      t.string :formato, null: false
      t.string :tema
      t.string :tese
      t.text :roteiro
      t.boolean :roteiro_aprovado, null: false, default: false
      t.boolean :gravado, null: false, default: false
      t.boolean :novidade, null: false, default: false
      t.datetime :editado_em
      t.timestamps
      t.index %i[account_id inicio formato], unique: true
    end
    add_reference :ramon_pecas, :slot, foreign_key: { to_table: :ramon_conteudo_slots, on_delete: :nullify }, index: true
  end
end
