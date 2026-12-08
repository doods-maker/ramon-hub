# Tese do conteúdo: o assunto que a varredura semanal pode pautar, com o peso (0..100) na divisão das pautas.
class ConteudoTese < ApplicationRecord
  self.table_name = 'ramon_conteudo_teses'

  belongs_to :account

  before_validation { self.nome = nome.to_s.squish }

  validates :nome, presence: true
  validates :nome, uniqueness: { scope: :account_id, message: 'já existe uma tese com esse nome' } # rubocop:disable Rails/I18nLocaleTexts
  validates :peso, numericality: { only_integer: true, in: 0..100 }

  scope :ordenadas, -> { order(:position, :id) }
  scope :ativas, -> { where(ativa: true).ordenadas }

  def json = { id: id, nome: nome, foco: foco, peso: peso, ativa: ativa, position: position }
end
