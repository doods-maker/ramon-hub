# Horário planejado do Calendário de conteúdo (um formato num instante). Peças ficam ligadas por Peca#slot_id.
class ConteudoSlot < ApplicationRecord
  self.table_name = 'ramon_conteudo_slots'

  FORMATOS = %w[carrossel estatico reel trial_reel].freeze

  belongs_to :account
  has_many :pecas, class_name: 'Peca', foreign_key: :slot_id, inverse_of: :slot, dependent: nil
  has_many :notas, class_name: 'PecaNota', foreign_key: :slot_id, inverse_of: :slot, dependent: nil

  has_many :versoes, class_name: 'PecaVersao', foreign_key: :slot_id, inverse_of: :slot, dependent: nil

  after_update -> { PecaVersao.registrar(self, 'roteiro') }, if: :saved_change_to_roteiro?

  validates :inicio, presence: true
  validates :formato, inclusion: { in: FORMATOS }
  validates :formato, uniqueness: { scope: %i[account_id inicio] }

  def reel? = %w[reel trial_reel].include?(formato)

  def titulo_revisao = tema

  def chave_revisao = :slot

  def rotulo_revisao = 'no roteiro'

  def revisao_fechada? = false

  def link_planner = "#{Ramon::Planner.url_base(account_id)}?slot=#{id}&dia=#{inicio.in_time_zone('America/Sao_Paulo').to_date}"

  # Trabalho que subir o plano não pode desfazer calado.
  def com_trabalho? = editado_em.present? || roteiro.present? || gravado || notas.exists? || pecas.exists?
end
