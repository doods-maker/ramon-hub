# Registro (nota, versão) que pertence a exatamente uma peça OU um roteiro (slot).
module AlvoDeRevisao
  extend ActiveSupport::Concern

  included do
    belongs_to :peca, class_name: 'Peca', optional: true
    belongs_to :slot, class_name: 'ConteudoSlot', optional: true
    validate :um_alvo
  end

  private

  def um_alvo
    errors.add(:base, 'informe a peça ou o roteiro (só um)') unless peca_id.present? ^ slot_id.present?
  end
end
