class ThesisItem < ApplicationRecord
  SECTIONS = %w[abertura apresentacao qualificacao objecao documento roteiro colheita].freeze

  belongs_to :thesis

  # Item de documento novo (ou que passou a ser de documento): a checklist dos leads da tese cresceu, então o carimbo
  # de "documentos completos" deixa de valer e eles voltam a pendentes no Pós-venda (FU-24).
  after_commit :descarimbar_leads, on: [:create, :update], if: -> { section == 'documento' && saved_change_to_section? }

  validates :section, presence: true, inclusion: { in: SECTIONS }
  validates :content, presence: true
  default_scope { order(:position) }

  private

  def descarimbar_leads
    thesis.leads.where.not(docs_completos_em: nil).update_all(docs_completos_em: nil) # rubocop:disable Rails/SkipsModelValidations
  end
end
