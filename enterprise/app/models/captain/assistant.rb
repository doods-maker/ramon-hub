# == Schema Information
#
# Table name: captain_assistants
#
#  id                  :bigint           not null, primary key
#  config              :jsonb            not null
#  description         :string
#  guardrails          :jsonb
#  name                :string           not null
#  response_guidelines :jsonb
#  created_at          :datetime         not null
#  updated_at          :datetime         not null
#  account_id          :bigint           not null
#
# Indexes
#
#  index_captain_assistants_on_account_id  (account_id)
#
class Captain::Assistant < ApplicationRecord
  include Avatarable
  include Concerns::CaptainToolsHelpers
  include Concerns::Agentable

  self.table_name = 'captain_assistants'

  belongs_to :account
  # ramon (IA-02): apagar/voltar diretriz ou limite fica no Registro de ações (tipo ia)
  audited only: %w[response_guidelines guardrails], on: [:update], associated_with: :account
  has_many :documents, class_name: 'Captain::Document', dependent: :destroy_async
  has_many :responses, class_name: 'Captain::AssistantResponse', dependent: :destroy_async
  has_many :captain_inboxes,
           class_name: 'CaptainInbox',
           foreign_key: :captain_assistant_id,
           dependent: :destroy_async
  has_many :inboxes,
           through: :captain_inboxes
  has_many :messages, as: :sender, dependent: :nullify
  has_many :copilot_threads, dependent: :destroy_async
  has_many :scenarios, class_name: 'Captain::Scenario', dependent: :destroy_async
  # ramon (Etapa Documentos): imagens do passo a passo, uma por tema (nome do arquivo = tema; Ramon::Documentos::PassoAPasso).
  # A mensagem ao cliente leva uma cópia: trocar ou remover a imagem do tema não mexe no histórico.
  has_many_attached :passos_a_passo

  # ramon: até onde a IA vai sozinha é do Perfil da IA (Ramon::PerfilIa, por tese/caixa/padrão); não há marca no assistente.
  store_accessor :config, :temperature, :feature_faq, :feature_memory, :feature_contact_attributes, :product_name

  validates :name, presence: true
  validates :description, presence: true
  validates :account_id, presence: true

  scope :ordered, -> { order(created_at: :desc) }

  scope :for_account, ->(account_id) { where(account_id: account_id) }

  def available_name
    name
  end

  def available_agent_tools
    tools = self.class.built_in_agent_tools.dup

    custom_tools = account.captain_custom_tools.enabled.map(&:to_tool_metadata)
    tools.concat(custom_tools)

    tools
  end

  def available_tool_ids
    available_agent_tools.pluck(:id)
  end

  def push_event_data
    {
      id: id,
      name: name,
      avatar_url: avatar_url.presence || default_avatar_url,
      description: description,
      created_at: created_at,
      type: 'captain_assistant'
    }
  end

  def webhook_data
    {
      id: id,
      name: name,
      avatar_url: avatar_url.presence || default_avatar_url,
      description: description,
      created_at: created_at,
      type: 'captain_assistant'
    }
  end

  private

  def agent_name
    name.parameterize(separator: '_')
  end

  # FORK-PONTO (ramon): faq_lookup so entra quando existe FAQ cadastrada. Sem
  # base ela nao tem o que responder e, nesta instalacao, nem chega a buscar —
  # depende de embeddings da OpenAI e aqui so ha credencial de DeepSeek. O
  # agente estava gastando o turno numa tool que sempre falha em vez de
  # responder com o que sabe.
  # sem_tools (Perfil da IA) não se aplica: handoff e faq_lookup nunca são bloqueadas.
  def agent_tools(sem_tools = [])
    tools = [self.class.resolve_tool_class('handoff').new(self)]
    tools.unshift(self.class.resolve_tool_class('faq_lookup').new(self)) if responses.exists?
    (tools + tools_das_skills_da_etapa(sem_tools)).uniq(&:name) # nome repetido derruba a chamada ao modelo
  end

  # ramon: assistente de etapa (lead_stages.captain_assistant_id, hoje o de Documentos) e o de andamento do escritório
  # levam as tools das próprias skills na mão. Com elas só no sub-agente da skill, o modelo passava para a equipe em vez de
  # transferir (teste de 07/11: "esqueci a senha do gov.br" virou handoff sem o passo a passo).
  # As Permissões "nunca" do Perfil da IA continuam valendo.
  def tools_das_skills_da_etapa(sem_tools)
    return [] unless LeadStage.exists?(captain_assistant_id: id) || name == Ramon::MenuEscritorio::NOME_ASSISTENTE

    scenarios.enabled.flat_map { |scenario| scenario.agent_tools(sem_tools) }
  end

  def prompt_context
    {
      name: name,
      description: description,
      product_name: config['product_name'] || 'this product',
      scenarios: scenarios.enabled.map do |scenario|
        {
          title: scenario.title,
          key: scenario.handoff_key,
          description: scenario.description
        }
      end,
      response_guidelines: response_guidelines || [],
      guardrails: guardrails || []
    }
  end

  def default_avatar_url
    "#{ENV.fetch('FRONTEND_URL', nil)}/assets/images/dashboard/captain/logo.svg"
  end
end
