# Data comemorativa do calendário de Conteúdo (planner de marketing).
class ConteudoEvento < ApplicationRecord
  self.table_name = 'ramon_conteudo_eventos'

  belongs_to :account

  validates :data, presence: true
  validates :titulo, presence: true, length: { maximum: 120 }
  validates :titulo, uniqueness: { scope: %i[account_id data] }
end
