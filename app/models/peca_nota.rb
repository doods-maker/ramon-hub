# Nota de revisão numa peça ou num roteiro (slot): do hub ou do link público de revisão. Só created_at (sem updated_at).
class PecaNota < ApplicationRecord
  include AlvoDeRevisao

  self.table_name = 'ramon_peca_notas'

  ORIGENS = %w[hub link].freeze

  belongs_to :account
  belongs_to :user, optional: true

  validates :autor_nome, presence: true, length: { maximum: 80 }
  validates :texto, presence: true, length: { maximum: 2000 }
  validates :origem, inclusion: { in: ORIGENS }
end
