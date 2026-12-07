# Versão anterior de uma legenda (peça) ou de um roteiro (slot): guarda antes/depois a cada mudança. Só created_at.
class PecaVersao < ApplicationRecord
  include AlvoDeRevisao

  self.table_name = 'ramon_peca_versoes'

  CAMPOS = %w[legenda roteiro].freeze
  ORIGENS = %w[hub motor].freeze

  belongs_to :user, optional: true

  validates :campo, inclusion: { in: CAMPOS }
  validates :origem, inclusion: { in: ORIGENS }

  # Chamado pelo after_update do dono (Peca ou ConteudoSlot) logo depois de `campo` mudar. Sem Current.user = motor/worker.
  def self.registrar(dono, campo)
    antes, depois = dono.saved_change_to_attribute(campo)
    dono.versoes.create!(campo: campo, antes: antes, depois: depois, user_id: Current.user&.id, origem: Current.user ? 'hub' : 'motor')
  end
end
