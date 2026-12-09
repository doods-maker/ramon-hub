# Onde mais a peça sai além do Instagram (rede = 'facebook'). Estado próprio: falhar aqui nunca mexe na peça.
class PecaDestino < ApplicationRecord
  self.table_name = 'ramon_peca_destinos'

  STATUS = %w[publicando publicado falhou].freeze
  # Mesmo prazo com que o cron dá a publicação do Instagram por interrompida.
  TRAVA = Ramon::PublicarPecasJob::INTERROMPIDA

  belongs_to :peca

  validates :rede, presence: true # unicidade: índice [peca_id, rede] (create_or_find_by! depende dele)
  validates :status, inclusion: { in: STATUS }

  # ponytail: sem iniciado_em (linha recém-criada) também conta como parado.
  def parado? = status == 'publicando' && (iniciado_em.nil? || iniciado_em < TRAVA.ago)

  # Já foi (ou está indo) ao Facebook: a caixinha não desmarca mais.
  def travado? = status == 'publicado' || (status == 'publicando' && !parado?)

  # O botão "Tentar de novo" vale: falhou, ou publicando parado.
  def retentavel? = status == 'falhou' || parado?
end
