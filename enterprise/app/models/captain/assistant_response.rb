# == Schema Information
#
# Table name: captain_assistant_responses
#
#  id                :bigint           not null, primary key
#  answer            :text             not null
#  documentable_type :string
#  edited            :boolean          default(FALSE), not null
#  embedding         :vector(1536)
#  geral             :boolean          default(FALSE), not null
#  question          :string           not null
#  status            :integer          default("approved"), not null
#  tese              :string
#  thesis_ids        :integer          default([]), not null, is an Array
#  created_at        :datetime         not null
#  updated_at        :datetime         not null
#  account_id        :bigint           not null
#  assistant_id      :bigint           not null
#  documentable_id   :bigint
#
# Indexes
#
#  idx_cap_asst_resp_on_documentable                  (documentable_id,documentable_type)
#  index_captain_assistant_responses_on_account_id    (account_id)
#  index_captain_assistant_responses_on_assistant_id  (assistant_id)
#  index_captain_assistant_responses_on_status        (status)
#  index_captain_assistant_responses_on_thesis_ids    (thesis_ids) USING gin
#
class Captain::AssistantResponse < ApplicationRecord
  self.table_name = 'captain_assistant_responses'

  belongs_to :assistant, class_name: 'Captain::Assistant'
  belongs_to :account
  belongs_to :documentable, polymorphic: true, optional: true
  has_neighbors :embedding, normalize: true

  validates :question, presence: true
  validates :answer, presence: true
  validate :assistant_belongs_to_account

  before_validation :ensure_account
  before_validation :ensure_status
  # FORK-PONTO (ramon): teses reais da FAQ (thesis_ids, várias) ou Geral (vale para todo caso, sem tese ligada) —
  # regras em Ramon::FaqTeses. ponytail: a coluna tese (slug antigo) não é mais lida nem gravada; migração futura remove.
  before_validation -> { self.thesis_ids = [] if geral? }
  before_validation :mark_as_edited, on: :update
  after_commit :update_response_embedding

  scope :ordered, -> { order(created_at: :desc) }
  scope :by_account, ->(account_id) { where(account_id: account_id) }
  scope :by_assistant, ->(assistant_id) { where(assistant_id: assistant_id) }
  scope :with_document, ->(document_id) { where(document_id: document_id) }
  # The approved FAQs a reply suggestion can search: the inbox assistant's, or the whole account's without one.
  scope :for_reply_search, lambda { |account:, assistant: nil|
    relation = approved.where(account_id: account.id)
    assistant.present? ? relation.where(assistant_id: assistant.id) : relation
  }

  enum :status, { approved: 1 }

  # FORK-PONTO (ramon): sem OpenAI aqui — em modo texto (padrao) a busca e full-text
  # em portugues (websearch; fallback OR das palavras). Ver Ramon::FaqBusca.
  TSV_PT = "to_tsvector('portuguese', question || ' ' || answer)".freeze

  def self.search(query, account_id: nil)
    return search_textual(query) if Ramon::FaqBusca.textual?

    embedding = Captain::Llm::EmbeddingService.new(account_id: account_id).get_embedding(query)
    nearest_neighbors(:embedding, embedding, distance: 'cosine').limit(5)
  end

  def self.search_textual(query)
    ranked = search_tsquery("websearch_to_tsquery('portuguese', ?)", query)
    return ranked if ranked.exists?

    palavras = query.to_s.scan(/[[:alpha:]]{3,}/).uniq
    return none if palavras.empty?

    search_tsquery("to_tsquery('portuguese', ?)", palavras.join(' | '))
  end

  def self.search_tsquery(tsquery_sql, arg)
    where("#{TSV_PT} @@ #{tsquery_sql}", arg)
      .order(Arel.sql(sanitize_sql_array(["ts_rank(#{TSV_PT}, #{tsquery_sql}) DESC", arg])))
      .limit(5)
  end

  def customer_visible_source_url
    documentable.customer_visible_source_url if documentable.is_a?(Captain::Document)
  end

  private

  def ensure_status
    self.status ||= :approved
  end

  def mark_as_edited
    self.edited = true if question_changed? || answer_changed?
  end

  def ensure_account
    self.account ||= assistant&.account
  end

  def assistant_belongs_to_account
    return if assistant.blank? || assistant.account_id == account_id

    errors.add(:assistant, :invalid)
  end

  def update_response_embedding
    return if Ramon::FaqBusca.textual? # FORK-PONTO (ramon): sem embedding em modo texto
    return unless saved_change_to_question? || saved_change_to_answer? || embedding.nil?

    Captain::Llm::UpdateEmbeddingJob.perform_later(self, "#{question}: #{answer}")
  end
end
