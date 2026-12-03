# Memória de temas do Conteúdo: tipo `entregue` (já saiu, com data) ou `fila` (sugestão esperando pauta).
class ConteudoTema < ApplicationRecord
  self.table_name = 'ramon_conteudo_temas'

  TIPOS = %w[entregue fila].freeze
  STATUS_FILA = %w[aguardando-fato pronto-para-pauta].freeze
  ORIGENS = %w[notion rotina hub].freeze

  belongs_to :account

  before_validation :padrao_status
  before_validation :gerar_chave

  validates :tipo, inclusion: { in: TIPOS }
  validates :texto, presence: true
  validates :data, presence: true, if: -> { tipo == 'entregue' }
  validates :status, inclusion: { in: STATUS_FILA }, if: -> { tipo == 'fila' }
  validates :origem, inclusion: { in: ORIGENS }
  validates :chave, uniqueness: { scope: :account_id, message: 'já existe um tema igual' } # rubocop:disable Rails/I18nLocaleTexts

  scope :entregues, -> { where(tipo: 'entregue') }
  scope :fila, -> { where(tipo: 'fila') }

  def self.normalizar(valor) = valor.to_s.strip.gsub(/\s+/, ' ')

  # SHA1 de tipo|data|tese|texto normalizados: a mesma linha reenviada não duplica.
  def self.chave_de(tipo:, tese:, texto:, data: nil)
    Digest::SHA1.hexdigest([tipo, data&.iso8601, normalizar(tese), normalizar(texto)].join('|'))
  end

  private

  def padrao_status
    self.status = 'aguardando-fato' if tipo == 'fila' && status.blank?
  end

  def gerar_chave
    self.chave = self.class.chave_de(tipo: tipo, data: data, tese: tese, texto: texto)
  end
end
