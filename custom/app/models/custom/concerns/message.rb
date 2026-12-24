# Carimbo "veio de rascunho da IA" (Ramon::RascunhoCarimbo).
module Custom::Concerns::Message
  extend ActiveSupport::Concern

  included do
    before_create :ramon_carimbar_rascunho, if: -> { Ramon::RascunhoCarimbo.candidata?(self) }
  end

  private

  def ramon_carimbar_rascunho
    Ramon::RascunhoCarimbo.aplicar(self)
  rescue StandardError => e
    Rails.logger.warn("[ramon_rascunho_ia] #{e.class}: #{e.message}")
  end
end
