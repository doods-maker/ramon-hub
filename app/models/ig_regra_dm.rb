# Regra comentário→DM: comentário novo com a palavra (sem acento, sem caixa) recebe o texto no Direct.
# Nasce desligada; ligar é o "aprovado" do Eduardo para aquele texto. Só roda com RAMON_IG_DM_AUTO=on.
class IgRegraDm < ApplicationRecord
  self.table_name = 'ramon_ig_regras_dm'

  belongs_to :account

  before_validation { self.palavra = palavra.to_s.squish }
  before_save :exigir_aprovacao

  validates :palavra, :texto, presence: true
  validates :palavra, uniqueness: { scope: :account_id, message: 'já tem uma regra com essa palavra' } # rubocop:disable Rails/I18nLocaleTexts

  scope :ativas, -> { where(ativa: true).order(:id) }

  def self.normal(valor) = I18n.transliterate(valor.to_s).downcase

  def casa?(texto) = palavra.present? && self.class.normal(texto).include?(self.class.normal(palavra))

  def json = { id: id, palavra: palavra, texto: texto, ativa: ativa, ativada_em: ativada_em }

  private

  # Trocar palavra ou texto de regra ligada desliga (o texto novo precisa de novo "aprovado"); ligar marca a hora,
  # e a regra só vale para comentário feito depois dela.
  def exigir_aprovacao
    self.ativa = false if persisted? && (palavra_changed? || texto_changed?) && !ativa_changed?
    self.ativada_em = ativa ? Time.current : nil if ativa_changed?
  end
end
