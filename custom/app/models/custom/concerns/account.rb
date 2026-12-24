# O que a conta do escritório tem além do Chatwoot.
module Custom::Concerns::Account
  extend ActiveSupport::Concern

  included do # rubocop:disable Metrics/BlockLength
    has_many :copilot_suggestions, dependent: :destroy_async
    has_many :agente_execucoes, class_name: 'AgenteExecucao', dependent: :destroy_async
    has_many :calculos, dependent: :destroy_async
    has_many :reunioes, class_name: 'Reuniao', dependent: :destroy_async
    has_many :chegadas, class_name: 'Chegada', dependent: :destroy_async
    has_many :peticoes, class_name: 'Peticao', dependent: :destroy_async
    has_many :pastas_prontas, class_name: 'PastaPronta', dependent: :delete_all
    has_many :fluxos, class_name: 'Fluxo', dependent: :destroy_async
    has_many :pecas, class_name: 'Peca', dependent: :destroy_async
    has_many :conteudo_slots, class_name: 'ConteudoSlot', dependent: :destroy_async
    has_many :conteudo_temas, class_name: 'ConteudoTema', dependent: :destroy_async
    has_many :conteudo_teses, class_name: 'ConteudoTese', dependent: :destroy_async
    has_many :ig_comentarios, class_name: 'IgComentario', dependent: :destroy_async
    has_many :ig_regras_dm, class_name: 'IgRegraDm', dependent: :destroy_async
    has_many :ig_seguidores_dia, class_name: 'IgSeguidorDia', dependent: :delete_all
    has_many :conteudo_eventos, class_name: 'ConteudoEvento', dependent: :destroy_async
    has_many :portal_clientes, dependent: :destroy_async
    has_many :ramon_conferencias_fase, class_name: 'RamonConferenciaFase', dependent: :delete_all
    has_many :lead_activities, dependent: :destroy_async
    has_many :lead_notes, dependent: :destroy_async
    has_many :lead_priorities, dependent: :destroy_async
    has_many :lead_stages, dependent: :destroy_async
    has_many :lead_tasks, dependent: :destroy_async
    has_many :leads, dependent: :destroy_async
    has_many :lost_reasons, dependent: :destroy_async
    has_many :roteiro_passos, dependent: :destroy_async
    has_many :theses, dependent: :destroy_async
    has_many :triage_agents, dependent: :destroy_async
    has_many :lead_triages, dependent: :destroy_async

    has_one_attached :ramon_bi # BI do escritório (HTML único, só a versão mais nova)

    # after_create (NÃO _commit): semeia na mesma transação da conta (atômico)
    # e dispara sob fixtures transacionais nos specs. Não trocar por after_create_commit.
    after_create :seed_lead_config

    validate :validate_assinatura_interna
  end

  private

  def seed_lead_config
    Leads::SeedDefaultConfigService.new(self).perform
  end

  # A assinatura do Claude (runner da VPS) só serve tarefa interna do gestor, nunca atendimento,
  # copiloto ou documentos (termos de uso; Ramon::LlmEscolha).
  def validate_assinatura_interna
    vetados = (captain_models || {}).select { |_feature, model_name| Ramon::LlmEscolha.assinatura?(model_name) }
    errors.add(:captain_models, "assinatura do Claude só para uso interno do gestor: #{vetados.keys.join(', ')}") if vetados.any?
  end
end
