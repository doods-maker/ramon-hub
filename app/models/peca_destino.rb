# Onde mais a peça sai além do Instagram (rede = 'facebook'). Estado próprio: falhar aqui nunca mexe na peça.
class PecaDestino < ApplicationRecord
  self.table_name = 'ramon_peca_destinos'

  STATUS = %w[publicando publicado falhou].freeze
  # Mesmo prazo da peça: publicação sem resposta há mais que isso é considerada morta.
  TRAVA = 30.minutes

  belongs_to :peca

  validates :rede, presence: true # unicidade: índice [peca_id, rede] (create_or_find_by! depende dele)
  validates :status, inclusion: { in: STATUS }

  # ponytail: sem iniciado_em (linha recém-criada) também conta como parado.
  def parado? = status == 'publicando' && (iniciado_em.nil? || iniciado_em < TRAVA.ago)
end
