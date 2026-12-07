# Planner de Marketing: datas comemorativas, notas e histórico de versões das peças/slots, e link de revisão.
class PlannerMarketing < ActiveRecord::Migration[7.1]
  def change # rubocop:disable Metrics/AbcSize, Metrics/MethodLength -- três create_table + colunas; precedente das migrações do repo
    create_table :ramon_conteudo_eventos do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.date :data, null: false
      t.string :titulo, null: false
      t.text :nota
      t.datetime :editado_em
      t.timestamps
      t.index %i[account_id data titulo], unique: true
    end

    create_table :ramon_peca_notas do |t|
      t.references :account, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.references :peca, foreign_key: { to_table: :ramon_pecas, on_delete: :cascade }
      t.references :slot, foreign_key: { to_table: :ramon_conteudo_slots, on_delete: :cascade }
      t.references :user, foreign_key: { on_delete: :nullify }
      t.string :autor_nome, null: false
      t.string :origem, null: false, default: 'hub'
      t.text :texto, null: false
      t.datetime :created_at, null: false
    end

    create_table :ramon_peca_versoes do |t|
      t.references :peca, foreign_key: { to_table: :ramon_pecas, on_delete: :cascade }
      t.references :slot, foreign_key: { to_table: :ramon_conteudo_slots, on_delete: :cascade }
      t.string :campo, null: false
      t.text :antes
      t.text :depois
      t.references :user, foreign_key: { on_delete: :nullify }
      t.string :origem, null: false, default: 'hub'
      t.datetime :created_at, null: false
    end

    %i[ramon_pecas ramon_conteudo_slots].each do |tabela|
      add_column tabela, :notas_lidas_em, :datetime
      add_column tabela, :revisao_token, :string
      add_column tabela, :revisao_expira_em, :datetime
      add_index tabela, :revisao_token, unique: true
    end
  end
end
