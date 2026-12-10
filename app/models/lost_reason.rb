# Catálogo de motivos de perda da conta (FU-11). O lead guarda o motivo como TEXTO em leads.lost_reason
# ("Motivo" ou "Motivo — detalhe", do LostReasonModal): automações, IA e roteiro gravam texto, e o texto é o que
# o relatório agrupa. O catálogo dá os nomes; a costura entre os dois é o MOTIVO_SQL (a parte antes do " — ").
# Renomear ou fundir aqui leva o nome aos leads, às saídas do roteiro e às sugestões pendentes do copiloto
# (decisão do Eduardo, 09/12): o relatório fica num motivo só.
class LostReason < ApplicationRecord
  SEPARADOR = ' — '.freeze
  # Nome canônico do "Outro": a janela de perda o identifica por este nome (vem no lead_config), não pelo texto traduzido.
  OUTRO = 'Outro'.freeze
  # O motivo de um lead: o texto antes do " — detalhe", sem espaços em volta. Relatórios, busca e troca usam isto.
  MOTIVO_SQL = Arel.sql("btrim(split_part(leads.lost_reason, '#{SEPARADOR}', 1))")

  belongs_to :account

  normalizes :name, with: ->(nome) { nome.strip }
  validates :name, presence: true, uniqueness: { scope: :account_id }
  validate :nome_sem_separador
  validate :nome_do_sistema_fixo, on: :update

  after_update :levar_nome_novo, if: :saved_change_to_name?

  default_scope { order(:position, :id) }
  scope :ativos, -> { where(archived: false) }

  attr_writer :leads_count, :no_roteiro

  # Nomes que o código grava ou procura literalmente: renomear, fundir ou excluir quebraria quem os procura.
  def self.do_sistema
    [Ramon::FunilTempoJob::MOTIVO_PERDA, Ramon::FunilReativacaoJob::MOTIVO, Ramon::Roteiro::Efeitos::MOTIVO_PERDA_PADRAO,
     *Ramon::PainelTimeSdr::MOTIVOS_SEM_QUALIFICACAO,
     'Já é cliente', # Captain::Tools::ConsultaAndamentoTool::JA_CLIENTE (enterprise: o CI roda sem ele)
     OUTRO].uniq
  end

  def self.leads_do_motivo(account, nome)
    account.leads.reorder(nil).where("#{MOTIVO_SQL} = ?", nome)
  end

  # A tela inteira em 3 consultas: catálogo, leads por motivo e motivos das saídas do roteiro.
  def self.com_uso(account)
    contagem = account.leads.reorder(nil).where.not(lost_reason: nil).group(MOTIVO_SQL).count
    no_roteiro = account.roteiro_passos.motivos_perda
    account.lost_reasons.to_a.each do |motivo|
      motivo.leads_count = contagem[motivo.name].to_i
      motivo.no_roteiro = no_roteiro.include?(motivo.name)
    end
  end

  # Cria (arquivados, no fim) os motivos que os leads usam e o catálogo não tem: aparecem na tela para fundir,
  # renomear ou excluir, sem entrar na lista de escolha. Idempotente; roda quando a tela abre.
  def self.sincronizar!(account)
    usados = account.leads.reorder(nil).where.not(lost_reason: nil).distinct.pluck(MOTIVO_SQL).compact_blank
    novos = (usados - account.lost_reasons.pluck(:name)).sort
    posicao = account.lost_reasons.maximum(:position) || -1
    novos.each { |nome| account.lost_reasons.create!(name: nome, position: posicao += 1, archived: true) }
  end

  # rubocop:disable Rails/SkipsModelValidations -- troca de texto em massa; o lead não muda de etapa
  def self.trocar_nome!(account, antigo, novo)
    corte = "strpos(lost_reason, '#{SEPARADOR}')"
    leads_do_motivo(account, antigo).update_all(
      ["lost_reason = CASE WHEN #{corte} > 0 THEN ? || substr(lost_reason, #{corte}) ELSE ? END", novo, novo]
    )
    account.roteiro_passos.trocar_motivo_perda!(antigo, novo)
    CopilotSuggestion.where(account_id: account.id).trocar_motivo_perda!(antigo, novo)
  end
  # rubocop:enable Rails/SkipsModelValidations

  # Pelo nome gravado: um update recusado (ex.: renomear "Outro") deixa o nome novo só na memória.
  def do_sistema? = self.class.do_sistema.include?(name_in_database)

  def leads_count = @leads_count ||= self.class.leads_do_motivo(account, name_in_database).count

  def no_roteiro? = @no_roteiro.nil? ? account.roteiro_passos.com_motivo_perda(name_in_database).exists? : @no_roteiro

  def em_uso? = do_sistema? || leads_count.positive? || no_roteiro?

  # Excluir só sem uso; com uso, arquiva (sai da lista de escolha, os leads continuam com ele).
  def remover!
    if em_uso?
      restore_attributes # um update recusado (nome inválido) não vai junto com o arquivar
      update!(archived: true)
      return :arquivado
    end

    destroy!
    :excluido
  end

  # Renomear para um nome que já existe: os leads, as saídas do roteiro e as sugestões vão para o destino; este some.
  def fundir!(destino)
    if do_sistema? || destino.account_id != account_id || destino == self
      errors.add(:name, :nao_funde)
      raise ActiveRecord::RecordInvalid, self
    end

    transaction do
      self.class.trocar_nome!(account, name, destino.name)
      destroy!
    end
  end

  private

  def levar_nome_novo
    self.class.trocar_nome!(account, name_before_last_save, name)
  end

  def nome_sem_separador
    errors.add(:name, :separador) if name&.include?(SEPARADOR)
  end

  def nome_do_sistema_fixo
    errors.add(:name, :do_sistema) if will_save_change_to_name? && self.class.do_sistema.include?(name_was)
  end
end
