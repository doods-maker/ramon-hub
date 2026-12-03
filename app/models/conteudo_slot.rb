# Horário planejado do Calendário de conteúdo (um formato num instante). Peças ficam ligadas por Peca#slot_id.
class ConteudoSlot < ApplicationRecord
  self.table_name = 'ramon_conteudo_slots'

  FORMATOS = %w[carrossel estatico reel trial_reel].freeze

  belongs_to :account
  has_many :pecas, class_name: 'Peca', foreign_key: :slot_id, inverse_of: :slot, dependent: nil

  validates :inicio, presence: true
  validates :formato, inclusion: { in: FORMATOS }
  validates :formato, uniqueness: { scope: %i[account_id inicio] }

  def reel? = %w[reel trial_reel].include?(formato)
end
