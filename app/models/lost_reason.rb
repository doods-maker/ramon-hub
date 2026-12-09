# Catálogo de motivos de perda da conta (FU-11). O lead guarda o motivo como TEXTO em leads.lost_reason
# ("Motivo" ou "Motivo — detalhe", do LostReasonModal): automações, IA e roteiro gravam texto, e o texto é o que
# o relatório agrupa. O catálogo dá os nomes; a costura entre os dois é o MOTIVO_SQL (a parte antes do " — ").
# Renomear aqui renomeia nos leads e nas saídas do roteiro (decisão do Eduardo, 09/12): o relatório fica num motivo só.
class LostReason < ApplicationRecord
  SEPARADOR = ' — '.freeze
  # O motivo de um lead: o texto antes do " — detalhe". Relatórios agrupam por isto.
  MOTIVO_SQL = Arel.sql("split_part(leads.lost_reason, '#{SEPARADOR}', 1)")
  # Nomes que o código grava ou procura literalmente (FunilTempoJob/FunilReativacaoJob, Roteiro::Efeitos,
  # PainelTimeSdr, consulta_andamento_tool): renomear ou excluir quebraria quem os procura.
  DO_SISTEMA = ['Sem viabilidade', 'Sumiu / não respondeu', 'Fora da área', 'Já é cliente'].freeze

  belongs_to :account

  validates :name, presence: true, uniqueness: { scope: :account_id }
  validate :nome_sem_separador
  validate :nome_do_sistema_fixo, on: :update

  after_update :levar_nome_novo, if: :saved_change_to_name?

  default_scope { order(:position, :id) }
  scope :ativos, -> { where(archived: false) }

  def self.leads_do_motivo(account, nome)
    account.leads.reorder(nil).where("#{MOTIVO_SQL} = ?", nome)
  end

  # Cria (arquivados, no fim) os motivos que os leads já usam e o catálogo não tem: aparecem na tela para
  # renomear ou excluir, sem entrar na lista de escolha. Idempotente.
  def self.backfill!(account)
    existentes = account.lost_reasons.pluck(:name)
    usados = account.leads.reorder(nil).where.not(lost_reason: [nil, '']).distinct.pluck(MOTIVO_SQL)
    posicao = account.lost_reasons.maximum(:position) || -1
    (usados.map(&:strip).compact_blank.uniq - existentes).sort.each do |nome|
      account.lost_reasons.create!(name: nome, position: posicao += 1, archived: true)
    end
  end

  def do_sistema? = DO_SISTEMA.include?(name)

  def leads_count = self.class.leads_do_motivo(account, name).count

  def em_uso?
    do_sistema? || self.class.leads_do_motivo(account, name).exists? || passos_do_motivo(name).exists?
  end

  # Excluir só sem uso; com uso, arquiva (sai da lista de escolha, os leads continuam com ele).
  def remover!
    if em_uso?
      update!(archived: true)
      return :arquivado
    end

    destroy!
    :excluido
  end

  private

  def passos_do_motivo(nome)
    RoteiroPasso.unscoped.where(account_id: account_id).where('saidas @> ?', [{ motivo_perda: nome }].to_json)
  end

  # rubocop:disable Rails/SkipsModelValidations -- troca de texto em massa; o lead não muda de etapa
  def levar_nome_novo
    antigo = name_before_last_save
    self.class.leads_do_motivo(account, antigo)
        .update_all(['lost_reason = ? || substr(lost_reason, ?)', name, antigo.length + 1])
    passos_do_motivo(antigo).find_each do |passo|
      saidas = passo.saidas.map { |s| s['motivo_perda'] == antigo ? s.merge('motivo_perda' => name) : s }
      passo.update_column(:saidas, saidas)
    end
  end
  # rubocop:enable Rails/SkipsModelValidations

  def nome_sem_separador
    errors.add(:name, :separador) if name&.include?(SEPARADOR)
  end

  def nome_do_sistema_fixo
    errors.add(:name, :do_sistema) if will_save_change_to_name? && DO_SISTEMA.include?(name_was)
  end
end
