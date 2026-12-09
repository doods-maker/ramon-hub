class LeadStage < ApplicationRecord
  # Etiqueta que o código procura pelo `label` (quiz/LP → qualificação): a etapa
  # pode ser renomeada (o label é fixo desde a criação), mas não removida.
  AUTOMATION_LABELS = %w[fase-qualificacao].freeze

  belongs_to :account
  # IA-06: quem atende na etapa de ganho é mudança na IA — fica no Registro de ações (tipo ia)
  audited only: %w[captain_assistant_id], on: [:update], associated_with: :account
  has_many :leads, dependent: :restrict_with_exception

  validates :name, presence: true, uniqueness: { scope: :account_id }
  validates :probability, numericality: { in: 0..100 }
  validates :stalled_after_days, numericality: { greater_than: 0 }, allow_nil: true
  # só quando muda: assistente apagado depois (sem FK) não trava salvar a etapa por outro motivo
  validate :assistente_da_conta, if: -> { captain_assistant_id? && will_save_change_to_captain_assistant_id? }
  default_scope { order(:position) }

  before_save :ensure_single_lost

  def automacao?
    AUTOMATION_LABELS.include?(label)
  end

  # O que o cliente lê no portal (link mágico): o nome próprio para ele, se a
  # equipe definiu um; senão o nome interno da etapa.
  def nome_para_cliente
    nome_cliente.presence || name
  end

  private

  # Assistente desta etapa (Etapa Documentos): só um da conta. Captain é enterprise: sem ele, nenhum vale.
  def assistente_da_conta
    return if account.try(:captain_assistants)&.exists?(id: captain_assistant_id)

    errors.add(:captain_assistant_id, 'não é um assistente desta conta')
  end

  # Ganho pode ter várias etapas (Fechado, Documentos, Jurídico — ADR 0015);
  # perdido continua único: marcar uma desmarca a anterior.
  def ensure_single_lost
    unset_flag_on_others(:is_lost) if is_lost? && (new_record? || will_save_change_to_is_lost?)
  end

  def unset_flag_on_others(flag)
    account.lead_stages.where.not(id: id).update_all(flag => false) # rubocop:disable Rails/SkipsModelValidations
  end
end

LeadStage.include_mod_with('Concerns::LeadStage')
