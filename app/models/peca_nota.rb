# Nota de revisão numa peça ou num roteiro (slot): do hub ou do link público de revisão. Só created_at (sem updated_at).
class PecaNota < ApplicationRecord
  self.table_name = 'ramon_peca_notas'

  ORIGENS = %w[hub link].freeze

  belongs_to :account
  belongs_to :peca, class_name: 'Peca', optional: true
  belongs_to :slot, class_name: 'ConteudoSlot', optional: true
  belongs_to :user, optional: true

  validates :autor_nome, presence: true, length: { maximum: 80 }
  validates :texto, presence: true, length: { maximum: 2000 }
  validates :origem, inclusion: { in: ORIGENS }
  validate :um_alvo

  private

  def um_alvo
    errors.add(:base, 'informe a peça ou o roteiro (só um)') unless peca_id.present? ^ slot_id.present?
  end
end
