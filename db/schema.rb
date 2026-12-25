# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.1].define(version: 2026_12_25_200000) do
  # These extensions should be enabled to support this database
  enable_extension "pg_stat_statements"
  enable_extension "pg_trgm"
  enable_extension "pgcrypto"
  enable_extension "plpgsql"
  enable_extension "vector"

  create_table "access_tokens", force: :cascade do |t|
    t.string "owner_type"
    t.bigint "owner_id"
    t.string "token"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["owner_type", "owner_id"], name: "index_access_tokens_on_owner_type_and_owner_id"
    t.index ["token"], name: "index_access_tokens_on_token", unique: true
  end

  create_table "account_saml_settings", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "sso_url"
    t.text "certificate"
    t.string "sp_entity_id"
    t.string "idp_entity_id"
    t.json "role_mappings", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "metadata_url"
    t.datetime "metadata_refreshed_at"
    t.index ["account_id"], name: "index_account_saml_settings_on_account_id"
  end

  create_table "account_users", force: :cascade do |t|
    t.bigint "account_id"
    t.bigint "user_id"
    t.integer "role", default: 0
    t.bigint "inviter_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.datetime "active_at", precision: nil
    t.integer "availability", default: 0, null: false
    t.boolean "auto_offline", default: true, null: false
    t.bigint "custom_role_id"
    t.bigint "agent_capacity_policy_id"
    t.boolean "accepts_conversations", default: true, null: false
    t.boolean "accepts_calls", default: true, null: false
    t.index ["account_id", "user_id"], name: "uniq_user_id_per_account_id", unique: true
    t.index ["account_id"], name: "index_account_users_on_account_id"
    t.index ["agent_capacity_policy_id"], name: "index_account_users_on_agent_capacity_policy_id"
    t.index ["custom_role_id"], name: "index_account_users_on_custom_role_id"
    t.index ["user_id"], name: "index_account_users_on_user_id"
  end

  create_table "accounts", id: :serial, force: :cascade do |t|
    t.string "name", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.integer "locale", default: 0
    t.string "domain", limit: 100
    t.string "support_email", limit: 100
    t.bigint "feature_flags", default: 0, null: false
    t.integer "auto_resolve_duration"
    t.jsonb "limits", default: {}
    t.jsonb "custom_attributes", default: {}
    t.integer "status", default: 0
    t.jsonb "internal_attributes", default: {}, null: false
    t.jsonb "settings", default: {}
    t.bigint "feature_flags_ext_1", default: 0, null: false
    t.index ["status"], name: "index_accounts_on_status"
  end

  create_table "action_mailbox_inbound_emails", force: :cascade do |t|
    t.integer "status", default: 0, null: false
    t.string "message_id", null: false
    t.string "message_checksum", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["message_id", "message_checksum"], name: "index_action_mailbox_inbound_emails_uniqueness", unique: true
  end

  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.bigint "record_id", null: false
    t.bigint "blob_id", null: false
    t.datetime "created_at", precision: nil, null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", precision: nil, null: false
    t.string "service_name", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "advbox_events", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "event_key", null: false
    t.jsonb "payload", default: {}, null: false
    t.string "status", default: "received", null: false
    t.string "note"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "event_key"], name: "index_advbox_events_on_account_id_and_event_key", unique: true
    t.index ["account_id"], name: "index_advbox_events_on_account_id"
  end

  create_table "agent_bot_inboxes", force: :cascade do |t|
    t.integer "inbox_id"
    t.integer "agent_bot_id"
    t.integer "status", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "account_id"
  end

  create_table "agent_bots", force: :cascade do |t|
    t.string "name"
    t.string "description"
    t.string "outgoing_url"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "account_id"
    t.integer "bot_type", default: 0
    t.jsonb "bot_config", default: {}
    t.string "secret"
    t.index ["account_id"], name: "index_agent_bots_on_account_id"
  end

  create_table "agent_capacity_policies", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", limit: 255, null: false
    t.text "description"
    t.jsonb "exclusion_rules", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_agent_capacity_policies_on_account_id"
  end

  create_table "agent_sessions", force: :cascade do |t|
    t.integer "session_type", null: false
    t.string "subject_type", null: false
    t.bigint "subject_id", null: false
    t.string "result_type"
    t.bigint "result_id"
    t.bigint "account_id", null: false
    t.bigint "assistant_id", null: false
    t.bigint "user_id"
    t.string "llm_model"
    t.float "credits_consumed"
    t.jsonb "faq_ids", default: []
    t.jsonb "document_ids", default: []
    t.jsonb "scenario_ids", default: []
    t.jsonb "run_context", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "cited_document_ids", default: [], null: false
    t.jsonb "used_faq_ids", default: [], null: false
    t.index ["account_id", "result_type", "result_id"], name: "idx_on_account_id_result_type_result_id_ca66c00cd7"
    t.index ["account_id", "session_type", "created_at"], name: "idx_on_account_id_session_type_created_at_c20a14bd4e"
    t.index ["account_id", "subject_type", "subject_id"], name: "idx_on_account_id_subject_type_subject_id_6d60963b3d"
    t.index ["account_id"], name: "index_agent_sessions_on_account_id"
    t.index ["assistant_id"], name: "index_agent_sessions_on_assistant_id"
    t.index ["cited_document_ids"], name: "index_agent_sessions_on_cited_document_ids", using: :gin
    t.index ["document_ids"], name: "index_agent_sessions_on_document_ids", using: :gin
    t.index ["used_faq_ids"], name: "index_agent_sessions_on_used_faq_ids", using: :gin
    t.index ["user_id"], name: "index_agent_sessions_on_user_id"
  end

  create_table "agente_execucoes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "conversation_id"
    t.bigint "lead_id"
    t.text "pedido", null: false
    t.string "status", null: false
    t.text "resumo"
    t.jsonb "acoes", default: [], null: false
    t.string "modelo"
    t.string "esforco"
    t.integer "duracao_ms"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "input_tokens"
    t.integer "output_tokens"
    t.decimal "custo_usd", precision: 12, scale: 6
    t.index ["account_id", "created_at"], name: "index_agente_execucoes_on_account_id_and_created_at"
    t.index ["account_id"], name: "index_agente_execucoes_on_account_id"
    t.index ["conversation_id"], name: "index_agente_execucoes_on_conversation_id"
    t.index ["lead_id"], name: "index_agente_execucoes_on_lead_id"
  end

  create_table "applied_slas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "sla_policy_id", null: false
    t.bigint "conversation_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "sla_status", default: 0
    t.datetime "completed_at"
    t.index ["account_id", "sla_policy_id", "conversation_id"], name: "index_applied_slas_on_account_sla_policy_conversation", unique: true
    t.index ["account_id"], name: "index_applied_slas_on_account_id"
    t.index ["conversation_id"], name: "index_applied_slas_on_conversation_id"
    t.index ["sla_policy_id"], name: "index_applied_slas_on_sla_policy_id"
  end

  create_table "article_embeddings", force: :cascade do |t|
    t.bigint "article_id", null: false
    t.text "term", null: false
    t.vector "embedding", limit: 1536
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["embedding"], name: "index_article_embeddings_on_embedding", using: :ivfflat
  end

  create_table "article_versions", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "article_id", null: false
    t.bigint "user_id"
    t.string "title"
    t.text "content"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_article_versions_on_account_id"
    t.index ["article_id", "created_at"], name: "index_article_versions_on_article_id_and_created_at"
  end

  create_table "articles", force: :cascade do |t|
    t.integer "account_id", null: false
    t.integer "portal_id", null: false
    t.integer "category_id"
    t.integer "folder_id"
    t.string "title"
    t.text "description"
    t.text "content"
    t.integer "status"
    t.integer "views"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "author_id"
    t.bigint "associated_article_id"
    t.jsonb "meta", default: {}
    t.string "slug", null: false
    t.integer "position"
    t.string "locale", default: "en", null: false
    t.string "draft_title"
    t.text "draft_content"
    t.index ["account_id"], name: "index_articles_on_account_id"
    t.index ["associated_article_id"], name: "index_articles_on_associated_article_id"
    t.index ["author_id"], name: "index_articles_on_author_id"
    t.index ["category_id"], name: "index_articles_on_category_id"
    t.index ["portal_id"], name: "index_articles_on_portal_id"
    t.index ["slug"], name: "index_articles_on_slug", unique: true
    t.index ["status"], name: "index_articles_on_status"
    t.index ["views"], name: "index_articles_on_views"
  end

  create_table "assignment_policies", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", limit: 255, null: false
    t.text "description"
    t.integer "assignment_order", default: 0, null: false
    t.integer "conversation_priority", default: 0, null: false
    t.integer "fair_distribution_limit", default: 100, null: false
    t.integer "fair_distribution_window", default: 3600, null: false
    t.boolean "enabled", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "exclude_older_than_hours", default: 168
    t.index ["account_id", "name"], name: "index_assignment_policies_on_account_id_and_name", unique: true
    t.index ["account_id"], name: "index_assignment_policies_on_account_id"
    t.index ["enabled"], name: "index_assignment_policies_on_enabled"
  end

  create_table "attachments", id: :serial, force: :cascade do |t|
    t.integer "file_type", default: 0
    t.string "external_url"
    t.float "coordinates_lat", default: 0.0
    t.float "coordinates_long", default: 0.0
    t.integer "message_id", null: false
    t.integer "account_id", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.string "fallback_title"
    t.string "extension"
    t.jsonb "meta", default: {}
    t.index ["account_id"], name: "index_attachments_on_account_id"
    t.index ["message_id"], name: "index_attachments_on_message_id"
  end

  create_table "audits", force: :cascade do |t|
    t.bigint "auditable_id"
    t.string "auditable_type"
    t.bigint "associated_id"
    t.string "associated_type"
    t.bigint "user_id"
    t.string "user_type"
    t.string "username"
    t.string "action"
    t.jsonb "audited_changes"
    t.integer "version", default: 0
    t.string "comment"
    t.string "remote_address"
    t.string "request_uuid"
    t.datetime "created_at", precision: nil
    t.string "city"
    t.string "country"
    t.string "country_code"
    t.index ["associated_type", "associated_id", "created_at"], name: "index_audits_on_associated_and_created_at"
    t.index ["associated_type", "associated_id"], name: "associated_index"
    t.index ["auditable_type", "auditable_id", "version"], name: "auditable_index"
    t.index ["created_at"], name: "index_audits_on_created_at"
    t.index ["request_uuid"], name: "index_audits_on_request_uuid"
    t.index ["user_id", "user_type"], name: "user_index"
  end

  create_table "automation_rule_pending_executions", force: :cascade do |t|
    t.bigint "automation_rule_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "account_id", null: false
    t.bigint "message_id"
    t.datetime "due_at", null: false
    t.string "episode_key", null: false
    t.integer "status", default: 0, null: false
    t.string "skip_reason"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_automation_rule_pending_executions_on_account_id"
    t.index ["automation_rule_id", "conversation_id", "episode_key"], name: "uniq_automation_pending_execution_episode", unique: true
    t.index ["automation_rule_id"], name: "index_automation_rule_pending_executions_on_automation_rule_id"
    t.index ["conversation_id"], name: "index_automation_rule_pending_executions_on_conversation_id"
    t.index ["status", "due_at"], name: "index_automation_rule_pending_executions_on_status_and_due_at"
    t.index ["status", "updated_at"], name: "index_automation_pending_executions_on_status_and_updated_at"
  end

  create_table "automation_rules", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.text "description"
    t.string "event_name", null: false
    t.jsonb "conditions", default: "{}", null: false
    t.jsonb "actions", default: "{}", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "active", default: true, null: false
    t.integer "execution_delay"
    t.bigint "monitor_id"
    t.datetime "monitor_event_activated_at"
    t.index ["account_id"], name: "index_automation_rules_on_account_id"
    t.index ["monitor_id"], name: "index_automation_rules_on_monitor_id"
  end

  create_table "benefit_types", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "name"], name: "index_benefit_types_on_account_id_and_name", unique: true
  end

  create_table "calculos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.bigint "user_id"
    t.string "tipo", null: false
    t.string "segurado_nome"
    t.string "segurado_cpf"
    t.date "der"
    t.jsonb "snapshot", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "created_at"], name: "index_calculos_on_account_id_and_created_at"
    t.index ["account_id", "segurado_nome"], name: "index_calculos_on_account_id_and_segurado_nome"
    t.index ["account_id"], name: "index_calculos_on_account_id"
    t.index ["lead_id"], name: "index_calculos_on_lead_id"
    t.index ["user_id"], name: "index_calculos_on_user_id"
  end

  create_table "calls", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "inbox_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "contact_id", null: false
    t.bigint "message_id"
    t.bigint "accepted_by_agent_id"
    t.string "provider_call_id", null: false
    t.integer "provider", default: 0, null: false
    t.integer "direction", null: false
    t.string "status", default: "ringing", null: false
    t.datetime "started_at"
    t.integer "duration_seconds"
    t.string "end_reason"
    t.jsonb "meta", default: {}
    t.text "transcript"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "ring_state", default: {}, null: false
    t.index ["account_id", "contact_id"], name: "index_calls_on_account_id_and_contact_id"
    t.index ["account_id", "conversation_id"], name: "index_calls_on_account_id_and_conversation_id"
    t.index ["account_id", "created_at"], name: "index_calls_on_account_id_and_created_at"
    t.index ["message_id"], name: "index_calls_on_message_id"
    t.index ["provider", "created_at"], name: "index_calls_ringing_on_provider_and_created_at", where: "((status)::text = 'ringing'::text)"
    t.index ["provider", "provider_call_id"], name: "index_calls_on_provider_and_provider_call_id", unique: true
  end

  create_table "campaign_recipients", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "campaign_id", null: false
    t.bigint "contact_id", null: false
    t.bigint "inbox_id", null: false
    t.string "source_id"
    t.integer "status", default: 0, null: false
    t.string "error_code"
    t.string "error_title"
    t.text "error_message"
    t.text "message_content"
    t.datetime "sent_at"
    t.datetime "delivered_at"
    t.datetime "read_at"
    t.datetime "failed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "contact_inbox_id"
    t.datetime "send_attempted_at"
    t.index ["account_id", "campaign_id"], name: "index_campaign_recipients_on_account_id_and_campaign_id"
    t.index ["account_id"], name: "index_campaign_recipients_on_account_id"
    t.index ["campaign_id", "contact_id"], name: "index_campaign_recipients_on_campaign_id_and_contact_id", unique: true
    t.index ["campaign_id", "status"], name: "index_campaign_recipients_on_campaign_id_and_status"
    t.index ["campaign_id"], name: "index_campaign_recipients_on_campaign_id"
    t.index ["contact_id"], name: "index_campaign_recipients_on_contact_id"
    t.index ["contact_inbox_id"], name: "index_campaign_recipients_on_contact_inbox_id"
    t.index ["inbox_id"], name: "index_campaign_recipients_on_inbox_id"
    t.index ["source_id"], name: "index_campaign_recipients_on_source_id", unique: true, where: "(source_id IS NOT NULL)"
  end

  create_table "campaigns", force: :cascade do |t|
    t.integer "display_id", null: false
    t.string "title", null: false
    t.text "description"
    t.text "message", null: false
    t.integer "sender_id"
    t.boolean "enabled", default: true
    t.bigint "account_id", null: false
    t.bigint "inbox_id", null: false
    t.jsonb "trigger_rules", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "campaign_type", default: 0, null: false
    t.integer "campaign_status", default: 0, null: false
    t.jsonb "audience", default: []
    t.datetime "scheduled_at", precision: nil
    t.boolean "trigger_only_during_business_hours", default: false
    t.jsonb "template_params"
    t.datetime "started_at"
    t.datetime "completed_at"
    t.bigint "whatsapp_cursor"
    t.index ["account_id"], name: "index_campaigns_on_account_id"
    t.index ["campaign_status"], name: "index_campaigns_on_campaign_status"
    t.index ["campaign_type"], name: "index_campaigns_on_campaign_type"
    t.index ["inbox_id"], name: "index_campaigns_on_inbox_id"
    t.index ["scheduled_at"], name: "index_campaigns_on_scheduled_at"
  end

  create_table "canned_responses", id: :serial, force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "short_code"
    t.text "content"
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.integer "visibility", default: 0, null: false
    t.bigint "created_by_id"
  end

  create_table "captain_assistant_responses", force: :cascade do |t|
    t.string "question", null: false
    t.text "answer", null: false
    t.vector "embedding", limit: 1536
    t.bigint "assistant_id", null: false
    t.bigint "documentable_id"
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "status", default: 1, null: false
    t.string "documentable_type"
    t.boolean "edited", default: false, null: false
    t.string "tese"
    t.integer "usos", default: 0, null: false
    t.datetime "usada_em"
    t.integer "thesis_ids", default: [], null: false, array: true
    t.boolean "geral", default: false, null: false
    t.index ["account_id"], name: "index_captain_assistant_responses_on_account_id"
    t.index ["assistant_id"], name: "index_captain_assistant_responses_on_assistant_id"
    t.index ["documentable_id", "documentable_type"], name: "idx_cap_asst_resp_on_documentable"
    t.index ["status"], name: "index_captain_assistant_responses_on_status"
    t.index ["thesis_ids"], name: "index_captain_assistant_responses_on_thesis_ids", using: :gin
  end

  create_table "captain_assistants", force: :cascade do |t|
    t.string "name", null: false
    t.bigint "account_id", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "config", default: {}, null: false
    t.jsonb "response_guidelines", default: []
    t.jsonb "guardrails", default: []
    t.index ["account_id"], name: "index_captain_assistants_on_account_id"
  end

  create_table "captain_custom_tools", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "slug", null: false
    t.string "title", null: false
    t.text "description"
    t.string "http_method", default: "GET", null: false
    t.text "endpoint_url", null: false
    t.text "request_template"
    t.text "response_template"
    t.string "auth_type", default: "none"
    t.jsonb "auth_config", default: {}
    t.jsonb "param_schema", default: []
    t.boolean "enabled", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "assistant_id"
    t.jsonb "headers", default: {}, null: false
    t.jsonb "source_metadata"
    t.jsonb "settings", default: {}, null: false
    t.index ["account_id"], name: "index_captain_custom_tools_on_account_id"
    t.index ["assistant_id", "slug"], name: "index_captain_custom_tools_on_assistant_id_and_slug", unique: true
  end

  create_table "captain_documents", force: :cascade do |t|
    t.string "name"
    t.text "external_link", null: false
    t.text "content"
    t.bigint "assistant_id", null: false
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "status", default: 0, null: false
    t.jsonb "metadata", default: {}
    t.integer "sync_status"
    t.datetime "last_synced_at"
    t.datetime "last_sync_attempted_at"
    t.index "assistant_id, md5(external_link)", name: "idx_captain_documents_on_assistant_id_and_external_link_md5", unique: true
    t.index ["account_id", "assistant_id", "sync_status", "last_synced_at"], name: "idx_captain_documents_on_account_assistant_sync_stats"
    t.index ["account_id", "sync_status"], name: "index_captain_documents_on_account_id_and_sync_status"
    t.index ["account_id"], name: "index_captain_documents_on_account_id"
    t.index ["assistant_id"], name: "index_captain_documents_on_assistant_id"
    t.index ["status"], name: "index_captain_documents_on_status"
  end

  create_table "captain_faq_observations", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "faq_suggestion_id"
    t.string "generated_question", null: false
    t.text "generated_answer", null: false
    t.string "language", default: "en", null: false
    t.integer "status", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_captain_faq_observations_on_account_id"
    t.index ["conversation_id", "faq_suggestion_id"], name: "idx_captain_faq_observations_on_conversation_and_suggestion", unique: true, where: "(faq_suggestion_id IS NOT NULL)"
    t.index ["conversation_id"], name: "index_captain_faq_observations_on_conversation_id"
    t.index ["faq_suggestion_id"], name: "index_captain_faq_observations_on_faq_suggestion_id"
  end

  create_table "captain_faq_suggestions", force: :cascade do |t|
    t.string "question", null: false
    t.text "answer", null: false
    t.vector "embedding", limit: 1536
    t.bigint "assistant_id", null: false
    t.bigint "account_id", null: false
    t.string "language", default: "en", null: false
    t.integer "source_count", default: 0, null: false
    t.integer "status", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "response_id"
    t.index ["account_id"], name: "index_captain_faq_suggestions_on_account_id"
    t.index ["account_id", "assistant_id", "status", "language"], name: "idx_cap_faq_suggestions_on_account_assistant_status_language"
    t.index ["assistant_id"], name: "index_captain_faq_suggestions_on_assistant_id"
    t.index ["embedding"], name: "vector_idx_captain_faq_suggestions_embedding", opclass: :vector_cosine_ops, using: :ivfflat
    t.index ["response_id"], name: "index_captain_faq_suggestions_on_response_id"
  end

  create_table "captain_inboxes", force: :cascade do |t|
    t.bigint "captain_assistant_id", null: false
    t.bigint "inbox_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["captain_assistant_id", "inbox_id"], name: "index_captain_inboxes_on_captain_assistant_id_and_inbox_id", unique: true
    t.index ["captain_assistant_id"], name: "index_captain_inboxes_on_captain_assistant_id"
    t.index ["inbox_id"], name: "index_captain_inboxes_on_inbox_id"
  end

  create_table "captain_mcp_servers", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "assistant_id", null: false
    t.text "url", null: false
    t.string "name", null: false
    t.string "auth_type", default: "none", null: false
    t.string "auth_header"
    t.jsonb "auth_config", default: {}
    t.jsonb "oauth_credentials", default: {}
    t.string "status", default: "active", null: false
    t.text "last_error"
    t.boolean "enabled", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_captain_mcp_servers_on_account_id"
    t.index ["assistant_id", "url"], name: "index_captain_mcp_servers_on_assistant_id_and_url", unique: true
  end

  create_table "captain_mcp_tools", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "mcp_server_id", null: false
    t.string "name", null: false
    t.string "captain_name", null: false
    t.jsonb "approved_definition", default: {}, null: false
    t.string "approved_digest", null: false
    t.jsonb "param_sources", default: {}, null: false
    t.jsonb "settings", default: {}, null: false
    t.boolean "enabled", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "review_state", default: "current", null: false
    t.index ["account_id"], name: "index_captain_mcp_tools_on_account_id"
    t.index ["captain_name"], name: "index_captain_mcp_tools_on_captain_name", unique: true
    t.index ["mcp_server_id", "name"], name: "index_captain_mcp_tools_on_mcp_server_id_and_name", unique: true
  end

  create_table "captain_message_reports", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "message_id", null: false
    t.bigint "user_id", null: false
    t.string "report_reason", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_captain_message_reports_on_account_id"
    t.index ["conversation_id"], name: "index_captain_message_reports_on_conversation_id"
    t.index ["message_id"], name: "index_captain_message_reports_on_message_id"
    t.index ["user_id"], name: "index_captain_message_reports_on_user_id"
  end

  create_table "captain_scenarios", force: :cascade do |t|
    t.string "title"
    t.text "description"
    t.text "instruction"
    t.jsonb "tools", default: []
    t.boolean "enabled", default: true, null: false
    t.bigint "assistant_id", null: false
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "edited", default: false, null: false
    t.string "seed_titulo"
    t.text "exemplo"
    t.jsonb "papeis", default: [], null: false
    t.index ["account_id"], name: "index_captain_scenarios_on_account_id"
    t.index ["assistant_id", "enabled"], name: "index_captain_scenarios_on_assistant_id_and_enabled"
    t.index ["assistant_id"], name: "index_captain_scenarios_on_assistant_id"
    t.index ["enabled"], name: "index_captain_scenarios_on_enabled"
  end

  create_table "captain_tool_runs", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "assistant_id"
    t.bigint "conversation_id"
    t.bigint "lead_id"
    t.string "tool_name", null: false
    t.string "status", default: "ok", null: false
    t.integer "duration_ms"
    t.jsonb "params", default: {}
    t.text "resultado"
    t.datetime "created_at", null: false
    t.string "source"
    t.index ["account_id", "created_at"], name: "index_captain_tool_runs_on_account_id_and_created_at"
    t.index ["account_id"], name: "index_captain_tool_runs_on_account_id"
  end

  create_table "categories", force: :cascade do |t|
    t.integer "account_id", null: false
    t.integer "portal_id", null: false
    t.string "name"
    t.text "description"
    t.integer "position"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "locale", default: "en"
    t.string "slug", null: false
    t.bigint "parent_category_id"
    t.bigint "associated_category_id"
    t.string "icon", default: ""
    t.string "icon_color", default: ""
    t.index ["associated_category_id"], name: "index_categories_on_associated_category_id"
    t.index ["locale", "account_id"], name: "index_categories_on_locale_and_account_id"
    t.index ["locale"], name: "index_categories_on_locale"
    t.index ["parent_category_id"], name: "index_categories_on_parent_category_id"
    t.index ["slug", "locale", "portal_id"], name: "index_categories_on_slug_and_locale_and_portal_id", unique: true
  end

  create_table "channel_api", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "webhook_url"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "identifier"
    t.string "hmac_token"
    t.boolean "hmac_mandatory", default: false
    t.jsonb "additional_attributes", default: {}
    t.string "secret"
    t.index ["hmac_token"], name: "index_channel_api_on_hmac_token", unique: true
    t.index ["identifier"], name: "index_channel_api_on_identifier", unique: true
  end

  create_table "channel_email", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "email", null: false
    t.string "forward_to_email", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "imap_enabled", default: false
    t.string "imap_address", default: ""
    t.integer "imap_port", default: 0
    t.string "imap_login", default: ""
    t.string "imap_password", default: ""
    t.boolean "imap_enable_ssl", default: true
    t.boolean "smtp_enabled", default: false
    t.string "smtp_address", default: ""
    t.integer "smtp_port", default: 0
    t.string "smtp_login", default: ""
    t.string "smtp_password", default: ""
    t.string "smtp_domain", default: ""
    t.boolean "smtp_enable_starttls_auto", default: true
    t.string "smtp_authentication", default: "login"
    t.string "smtp_openssl_verify_mode", default: "none"
    t.boolean "smtp_enable_ssl_tls", default: false
    t.jsonb "provider_config", default: {}
    t.string "provider"
    t.string "imap_authentication", default: "plain"
    t.boolean "verified_for_sending", default: false, null: false
    t.index ["email"], name: "index_channel_email_on_email", unique: true
    t.index ["forward_to_email"], name: "index_channel_email_on_forward_to_email", unique: true
  end

  create_table "channel_facebook_pages", id: :serial, force: :cascade do |t|
    t.string "page_id", null: false
    t.string "user_access_token", null: false
    t.string "page_access_token", null: false
    t.integer "account_id", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.string "instagram_id"
    t.string "provider_name"
    t.index ["page_id", "account_id"], name: "index_channel_facebook_pages_on_page_id_and_account_id", unique: true
    t.index ["page_id"], name: "index_channel_facebook_pages_on_page_id"
  end

  create_table "channel_instagram", force: :cascade do |t|
    t.string "access_token", null: false
    t.datetime "expires_at"
    t.integer "account_id", null: false
    t.string "instagram_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "provider_name"
    t.string "auth_type", default: "instagram_login", null: false
    t.string "configuration_id"
    t.index ["instagram_id"], name: "index_channel_instagram_on_instagram_id", unique: true
  end

  create_table "channel_line", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "line_channel_id", null: false
    t.string "line_channel_secret", null: false
    t.string "line_channel_token", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["line_channel_id"], name: "index_channel_line_on_line_channel_id", unique: true
  end

  create_table "channel_sms", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "phone_number", null: false
    t.string "provider", default: "default"
    t.jsonb "provider_config", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "secret"
    t.boolean "callback_auth_enforced", default: true, null: false
    t.index ["phone_number"], name: "index_channel_sms_on_phone_number", unique: true
  end

  create_table "channel_telegram", force: :cascade do |t|
    t.string "bot_name"
    t.integer "account_id", null: false
    t.string "bot_token", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["bot_token"], name: "index_channel_telegram_on_bot_token", unique: true
  end

  create_table "channel_tiktok", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "business_id", null: false
    t.string "access_token", null: false
    t.datetime "expires_at", null: false
    t.string "refresh_token", null: false
    t.datetime "refresh_token_expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "provider_name"
    t.index ["business_id"], name: "index_channel_tiktok_on_business_id", unique: true
  end

  create_table "channel_twilio_sms", force: :cascade do |t|
    t.string "phone_number"
    t.string "auth_token", null: false
    t.string "account_sid", null: false
    t.integer "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "medium", default: 0
    t.string "messaging_service_sid"
    t.string "api_key_sid"
    t.jsonb "content_templates", default: {}
    t.datetime "content_templates_last_updated"
    t.boolean "voice_enabled", default: false, null: false
    t.string "twiml_app_sid"
    t.string "api_key_secret"
    t.jsonb "provider_config", default: {}
    t.index ["account_sid", "phone_number"], name: "index_channel_twilio_sms_on_account_sid_and_phone_number", unique: true
    t.index ["messaging_service_sid"], name: "index_channel_twilio_sms_on_messaging_service_sid", unique: true
    t.index ["phone_number"], name: "index_channel_twilio_sms_on_phone_number", unique: true
  end

  create_table "channel_twitter_profiles", force: :cascade do |t|
    t.string "profile_id", null: false
    t.string "twitter_access_token", null: false
    t.string "twitter_access_token_secret", null: false
    t.integer "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "tweets_enabled", default: true
    t.index ["account_id", "profile_id"], name: "index_channel_twitter_profiles_on_account_id_and_profile_id", unique: true
  end

  create_table "channel_web_widgets", id: :serial, force: :cascade do |t|
    t.string "website_url"
    t.integer "account_id"
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.string "website_token"
    t.string "widget_color", default: "#1f93ff"
    t.string "welcome_title"
    t.string "welcome_tagline"
    t.integer "feature_flags", default: 7, null: false
    t.integer "reply_time", default: 0
    t.string "hmac_token"
    t.boolean "pre_chat_form_enabled", default: false
    t.jsonb "pre_chat_form_options", default: {}
    t.boolean "hmac_mandatory", default: false
    t.boolean "continuity_via_email", default: true, null: false
    t.text "allowed_domains", default: ""
    t.index ["hmac_token"], name: "index_channel_web_widgets_on_hmac_token", unique: true
    t.index ["website_token"], name: "index_channel_web_widgets_on_website_token", unique: true
  end

  create_table "channel_whatsapp", force: :cascade do |t|
    t.integer "account_id", null: false
    t.text "business_management_token"
    t.string "phone_number", null: false
    t.string "provider", default: "default"
    t.jsonb "provider_config", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "message_templates", default: {}
    t.datetime "message_templates_last_updated", precision: nil
    t.jsonb "phone_number_health", default: {}, null: false
    t.datetime "phone_number_health_checked_at"
    t.string "phone_number_health_error", limit: 500
    t.index ["phone_number_health_checked_at"], name: "index_channel_whatsapp_on_phone_number_health_checked_at"
    t.index ["phone_number"], name: "index_channel_whatsapp_on_phone_number", unique: true
  end

  create_table "companies", force: :cascade do |t|
    t.string "name", null: false
    t.string "domain"
    t.text "description"
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "contacts_count"
    t.jsonb "additional_attributes", default: {}
    t.jsonb "custom_attributes", default: {}
    t.datetime "last_activity_at", precision: nil
    t.index ["account_id", "domain"], name: "index_companies_on_account_and_domain", unique: true, where: "(domain IS NOT NULL)"
    t.index ["account_id"], name: "index_companies_on_account_id"
    t.index ["name", "account_id"], name: "index_companies_on_name_and_account_id"
  end

  create_table "contact_identity_signing_keys", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "inbox_id", null: false
    t.string "secret", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_contact_identity_signing_keys_on_account_id"
    t.index ["inbox_id"], name: "index_contact_identity_signing_keys_on_inbox_id"
  end

  create_table "contact_inboxes", force: :cascade do |t|
    t.bigint "contact_id"
    t.bigint "inbox_id"
    t.text "source_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "hmac_verified", default: false
    t.string "pubsub_token"
    t.index ["contact_id"], name: "index_contact_inboxes_on_contact_id"
    t.index ["contact_id", "inbox_id"], name: "index_contact_inboxes_on_contact_id_and_inbox_id"
    t.index ["inbox_id", "source_id"], name: "index_contact_inboxes_on_inbox_id_and_source_id", unique: true
    t.index ["inbox_id"], name: "index_contact_inboxes_on_inbox_id"
    t.index ["pubsub_token"], name: "index_contact_inboxes_on_pubsub_token", unique: true
    t.index ["source_id"], name: "index_contact_inboxes_on_source_id"
  end

  create_table "contacts", id: :serial, force: :cascade do |t|
    t.string "name", default: ""
    t.string "email"
    t.string "phone_number"
    t.integer "account_id", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.jsonb "additional_attributes", default: {}
    t.string "identifier"
    t.jsonb "custom_attributes", default: {}
    t.datetime "last_activity_at", precision: nil
    t.integer "contact_type", default: 0
    t.string "middle_name", default: ""
    t.string "last_name", default: ""
    t.string "location", default: ""
    t.string "country_code", default: ""
    t.boolean "blocked", default: false, null: false
    t.bigint "company_id"
    t.string "cpf"
    t.date "data_nascimento"
    t.string "sexo"
    t.jsonb "verified_attributes", default: {}, null: false
    t.index "lower((email)::text), account_id", name: "index_contacts_on_lower_email_account_id"
    t.index ["account_id", "contact_type"], name: "index_contacts_on_account_id_and_contact_type"
    t.index ["account_id", "cpf"], name: "uniq_cpf_per_account_contact", unique: true, where: "(cpf IS NOT NULL)"
    t.index ["account_id", "email", "phone_number", "identifier"], name: "index_contacts_on_nonempty_fields", where: "(((email)::text <> ''::text) OR ((phone_number)::text <> ''::text) OR ((identifier)::text <> ''::text))"
    t.index ["account_id", "last_activity_at"], name: "index_contacts_on_account_id_and_last_activity_at", order: { last_activity_at: "DESC NULLS LAST" }
    t.index ["account_id"], name: "index_contacts_on_account_id"
    t.index ["account_id"], name: "index_resolved_contact_account_id", where: "(((email)::text <> ''::text) OR ((phone_number)::text <> ''::text) OR ((identifier)::text <> ''::text))"
    t.index ["blocked"], name: "index_contacts_on_blocked"
    t.index ["company_id"], name: "index_contacts_on_company_id"
    t.index ["email", "account_id"], name: "uniq_email_per_account_contact", unique: true
    t.index ["identifier", "account_id"], name: "uniq_identifier_per_account_contact", unique: true
    t.index ["name", "email", "phone_number", "identifier"], name: "index_contacts_on_name_email_phone_number_identifier", opclass: :gin_trgm_ops, using: :gin
    t.index ["phone_number", "account_id"], name: "index_contacts_on_phone_number_and_account_id"
  end

  create_table "conversation_monitor_automation_deliveries", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "monitor_id", null: false
    t.bigint "automation_rule_id", null: false
    t.bigint "conversation_id", null: false
    t.string "status", default: "pending", null: false
    t.string "skip_reason"
    t.datetime "claimed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_conversation_monitor_automation_deliveries_on_account_id"
    t.index ["automation_rule_id", "monitor_id", "conversation_id"], name: "index_monitor_automation_deliveries_unique", unique: true
    t.index ["automation_rule_id"], name: "idx_on_automation_rule_id_c6ed670e50"
    t.index ["conversation_id"], name: "idx_on_conversation_id_ea2ef1d691"
    t.index ["monitor_id"], name: "index_conversation_monitor_automation_deliveries_on_monitor_id"
    t.index ["status", "updated_at"], name: "index_monitor_automation_deliveries_sweep"
  end

  create_table "conversation_monitor_daily_usages", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "usage_date", null: false
    t.integer "calls_count", default: 0, null: false
    t.datetime "limit_reached_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "usage_date"], name: "index_monitor_daily_usage_unique", unique: true
    t.check_constraint "calls_count >= 0", name: "monitor_daily_usage_nonnegative"
  end

  create_table "conversation_monitor_evaluations", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "monitor_id", null: false
    t.bigint "conversation_id", null: false
    t.string "status", default: "pending", null: false
    t.bigint "input_revision", default: 0, null: false
    t.bigint "generation", default: 0, null: false
    t.bigint "requested_version"
    t.float "score"
    t.string "model"
    t.string "error_code"
    t.datetime "matched_at"
    t.datetime "evaluated_at"
    t.datetime "first_matched_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_conversation_monitor_evaluations_on_account_id"
    t.index ["conversation_id"], name: "index_conversation_monitor_evaluations_on_conversation_id"
    t.index ["monitor_id", "conversation_id"], name: "index_monitor_evaluations_unique", unique: true
    t.index ["monitor_id", "status", "conversation_id"], name: "index_monitor_evaluations_status"
    t.index ["monitor_id"], name: "index_conversation_monitor_evaluations_on_monitor_id"
  end

  create_table "conversation_monitor_scans", force: :cascade do |t|
    t.bigint "monitor_id", null: false
    t.string "kind", null: false
    t.bigint "collection_version", null: false
    t.datetime "started_at", null: false
    t.datetime "ended_at", null: false
    t.bigint "cursor", default: 0, null: false
    t.datetime "enumerated_at"
    t.datetime "cancelled_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["monitor_id", "collection_version", "kind"], name: "index_monitor_scans_version_kind", unique: true
    t.index ["monitor_id"], name: "index_monitor_scans_initial", unique: true, where: "((kind)::text = 'initial'::text)"
  end

  create_table "conversation_monitor_work_items", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "revision", default: 0, null: false
    t.bigint "processed_revision", default: 0, null: false
    t.bigint "full_history_revision", default: 0, null: false
    t.bigint "generation", default: 0, null: false
    t.datetime "due_at"
    t.string "lease_token"
    t.datetime "lease_expires_at"
    t.integer "attempts", default: 0, null: false
    t.string "error_code"
    t.datetime "requested_at"
    t.datetime "activity_at"
    t.bigint "live_activity_revision", default: 0, null: false
    t.datetime "live_activity_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_conversation_monitor_work_items_on_account_id"
    t.index ["conversation_id"], name: "index_conversation_monitor_work_items_on_conversation_id", unique: true
    t.index ["due_at"], name: "index_monitor_work_due", where: "(due_at IS NOT NULL)"
  end

  create_table "conversation_monitors", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id"
    t.string "name", null: false
    t.text "condition", null: false
    t.string "model", null: false
    t.float "threshold", null: false
    t.datetime "history_since", null: false
    t.datetime "paused_at"
    t.datetime "resumed_at"
    t.datetime "deleted_at"
    t.bigint "data_revision", default: 0, null: false
    t.bigint "collection_version", default: 0, null: false
    t.datetime "recheck_requested_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "icon", default: "chat-3-line", null: false
    t.string "icon_color", default: "#3B82F6", null: false
    t.string "slack_channel_id"
    t.index ["account_id"], name: "index_conversation_monitors_on_account_id"
    t.index ["user_id"], name: "index_conversation_monitors_on_user_id"
  end

  create_table "conversation_outcomes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "assistant_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "inbox_id", null: false
    t.datetime "first_captain_reply_at"
    t.datetime "last_captain_reply_at"
    t.integer "captain_reply_count", default: 0, null: false
    t.datetime "first_human_reply_at"
    t.datetime "handoff_at"
    t.string "handoff_reason_category"
    t.datetime "resolved_at"
    t.integer "csat_rating"
    t.datetime "csat_received_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "episode_trigger", default: "initial", null: false
    t.datetime "started_at", null: false
    t.datetime "ended_at"
    t.index ["account_id", "assistant_id", "handoff_at"], name: "idx_conversation_outcomes_on_assistant_handoff_at"
    t.index ["account_id", "assistant_id", "resolved_at"], name: "idx_conversation_outcomes_on_assistant_resolved_at"
    t.index ["account_id", "assistant_id", "started_at"], name: "idx_conversation_outcomes_on_assistant_started_at"
    t.index ["account_id", "conversation_id", "started_at"], name: "idx_conversation_outcomes_unique_boundary", unique: true
    t.index ["account_id", "conversation_id"], name: "idx_conversation_outcomes_initial_episode", unique: true, where: "((episode_trigger)::text = 'initial'::text)"
    t.index ["account_id", "conversation_id"], name: "idx_conversation_outcomes_open_episode", unique: true, where: "(ended_at IS NULL)"
    t.index ["account_id"], name: "index_conversation_outcomes_on_account_id"
    t.index ["assistant_id"], name: "index_conversation_outcomes_on_assistant_id"
    t.index ["conversation_id"], name: "index_conversation_outcomes_on_conversation_id"
    t.index ["inbox_id"], name: "index_conversation_outcomes_on_inbox_id"
  end

  create_table "conversation_participants", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.bigint "conversation_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.datetime "last_seen_at"
    t.index ["account_id"], name: "index_conversation_participants_on_account_id"
    t.index ["conversation_id"], name: "index_conversation_participants_on_conversation_id"
    t.index ["user_id", "conversation_id"], name: "index_conversation_participants_on_user_id_and_conversation_id", unique: true
    t.index ["user_id"], name: "index_conversation_participants_on_user_id"
  end

  create_table "conversations", id: :serial, force: :cascade do |t|
    t.integer "account_id", null: false
    t.integer "inbox_id", null: false
    t.integer "status", default: 0, null: false
    t.integer "assignee_id"
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.bigint "contact_id"
    t.integer "display_id", null: false
    t.datetime "contact_last_seen_at", precision: nil
    t.datetime "agent_last_seen_at", precision: nil
    t.jsonb "additional_attributes", default: {}
    t.bigint "contact_inbox_id"
    t.uuid "uuid", default: -> { "gen_random_uuid()" }, null: false
    t.string "identifier"
    t.datetime "last_activity_at", precision: nil, default: -> { "CURRENT_TIMESTAMP" }, null: false
    t.bigint "team_id"
    t.bigint "campaign_id"
    t.datetime "snoozed_until", precision: nil
    t.jsonb "custom_attributes", default: {}
    t.datetime "assignee_last_seen_at", precision: nil
    t.datetime "first_reply_created_at", precision: nil
    t.integer "priority"
    t.bigint "sla_policy_id"
    t.datetime "waiting_since"
    t.text "cached_label_list"
    t.bigint "assignee_agent_bot_id"
    t.string "ai_assignee_type"
    t.datetime "status_changed_at"
    t.datetime "last_message_at"
    t.index ["account_id", "display_id"], name: "index_conversations_on_account_id_and_display_id", unique: true
    t.index ["account_id", "id"], name: "index_conversations_on_id_and_account_id"
    t.index ["account_id", "inbox_id", "status", "assignee_id"], name: "conv_acid_inbid_stat_asgnid_idx"
    t.index ["account_id", "last_message_at", "display_id"], name: "index_conversations_on_account_newest_message", order: { last_message_at: "DESC NULLS LAST", display_id: :desc }
    t.index ["account_id", "last_message_at", "display_id"], name: "index_conversations_on_account_oldest_message"
    t.index ["account_id", "status", "created_at"], name: "index_conversations_on_account_id_status_created_at"
    t.index ["account_id"], name: "index_conversations_on_account_id"
    t.index ["assignee_id", "account_id"], name: "index_conversations_on_assignee_id_and_account_id"
    t.index ["campaign_id"], name: "index_conversations_on_campaign_id"
    t.index ["contact_id"], name: "index_conversations_on_contact_id"
    t.index ["contact_inbox_id"], name: "index_conversations_on_contact_inbox_id"
    t.index ["created_at"], name: "index_conversations_on_created_at"
    t.index ["first_reply_created_at"], name: "index_conversations_on_first_reply_created_at"
    t.index ["identifier", "account_id"], name: "index_conversations_on_identifier_and_account_id"
    t.index ["inbox_id"], name: "index_conversations_on_inbox_id"
    t.index ["priority"], name: "index_conversations_on_priority"
    t.index ["sla_policy_id"], name: "index_conversations_on_sla_policy_id", where: "(sla_policy_id IS NOT NULL)"
    t.index ["status", "account_id"], name: "index_conversations_on_status_and_account_id"
    t.index ["status", "priority"], name: "index_conversations_on_status_and_priority"
    t.index ["team_id"], name: "index_conversations_on_team_id"
    t.index ["uuid"], name: "index_conversations_on_uuid", unique: true
    t.index ["waiting_since"], name: "index_conversations_on_waiting_since"
  end

  create_table "copilot_action_items", force: :cascade do |t|
    t.bigint "copilot_run_id", null: false
    t.bigint "record_id", null: false
    t.string "status", null: false
    t.string "error"
    t.integer "attempts", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["copilot_run_id", "record_id"], name: "index_copilot_action_items_on_copilot_run_id_and_record_id", unique: true
  end

  create_table "copilot_messages", force: :cascade do |t|
    t.bigint "copilot_thread_id", null: false
    t.bigint "account_id", null: false
    t.jsonb "message", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "message_type", default: 0
    t.index ["account_id"], name: "index_copilot_messages_on_account_id"
    t.index ["copilot_thread_id"], name: "index_copilot_messages_on_copilot_thread_id"
  end

  create_table "copilot_review_findings", force: :cascade do |t|
    t.bigint "copilot_run_id", null: false
    t.bigint "conversation_id", null: false
    t.string "status", null: false
    t.boolean "matched", default: false, null: false
    t.string "category"
    t.text "reason"
    t.float "screening_score"
    t.jsonb "evidence_message_ids", default: [], null: false
    t.jsonb "reviewed_message_ids", default: [], null: false
    t.boolean "history_truncated", default: false, null: false
    t.integer "attempts", default: 0, null: false
    t.string "error"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["copilot_run_id", "conversation_id"], name: "index_copilot_findings_on_run_and_conversation", unique: true
  end

  create_table "copilot_runs", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.bigint "copilot_thread_id", null: false
    t.bigint "copilot_message_id"
    t.bigint "copilot_tool_call_id"
    t.bigint "source_run_id"
    t.string "type", null: false
    t.string "status", default: "queued", null: false
    t.jsonb "context", default: {}, null: false
    t.jsonb "transcript", default: {}, null: false
    t.decimal "total_cost_usd", precision: 16, scale: 10, default: "0.0", null: false
    t.boolean "cost_complete", default: true, null: false
    t.datetime "lease_until"
    t.string "lease_token"
    t.integer "attempts", default: 0, null: false
    t.string "error"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_copilot_runs_on_account_id"
    t.index ["copilot_message_id"], name: "index_copilot_runs_on_copilot_message_id", unique: true
    t.index ["copilot_thread_id"], name: "index_copilot_runs_on_copilot_thread_id"
    t.index ["copilot_tool_call_id"], name: "index_copilot_runs_on_copilot_tool_call_id", unique: true
    t.index ["source_run_id"], name: "index_copilot_runs_on_source_run_id"
    t.index ["status"], name: "index_copilot_runs_awaiting_approval", where: "((status)::text = 'awaiting_approval'::text)"
    t.index ["status"], name: "index_copilot_runs_claimable", where: "((status)::text = ANY ((ARRAY['queued'::character varying, 'running'::character varying])::text[]))"
    t.index ["user_id"], name: "index_copilot_runs_on_user_id"
  end

  create_table "copilot_suggestions", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.string "kind", null: false
    t.jsonb "payload", default: {}
    t.string "status", default: "pending"
    t.datetime "run_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "status"], name: "index_copilot_suggestions_on_account_id_and_status"
    t.index ["account_id"], name: "index_copilot_suggestions_on_account_id"
    t.index ["lead_id"], name: "index_copilot_suggestions_on_lead_id"
  end

  create_table "copilot_threads", force: :cascade do |t|
    t.string "title", null: false
    t.bigint "user_id", null: false
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "assistant_id"
    t.index ["account_id"], name: "index_copilot_threads_on_account_id"
    t.index ["assistant_id"], name: "index_copilot_threads_on_assistant_id"
    t.index ["user_id"], name: "index_copilot_threads_on_user_id"
  end

  create_table "copilot_tool_calls", force: :cascade do |t|
    t.bigint "copilot_run_id", null: false
    t.string "call_id", null: false
    t.string "name", null: false
    t.string "status", default: "queued", null: false
    t.jsonb "arguments", default: {}, null: false
    t.jsonb "result"
    t.integer "attempts", default: 0, null: false
    t.string "error"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["copilot_run_id", "call_id"], name: "index_copilot_tool_calls_on_copilot_run_id_and_call_id", unique: true
    t.index ["status"], name: "index_copilot_tool_calls_running", where: "((status)::text = 'running'::text)"
  end

  create_table "csat_survey_responses", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "message_id", null: false
    t.integer "rating", null: false
    t.text "feedback_message"
    t.bigint "contact_id", null: false
    t.bigint "assigned_agent_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "csat_review_notes"
    t.datetime "review_notes_updated_at"
    t.bigint "review_notes_updated_by_id"
    t.index ["account_id"], name: "index_csat_survey_responses_on_account_id"
    t.index ["assigned_agent_id"], name: "index_csat_survey_responses_on_assigned_agent_id"
    t.index ["contact_id"], name: "index_csat_survey_responses_on_contact_id"
    t.index ["conversation_id"], name: "index_csat_survey_responses_on_conversation_id"
    t.index ["message_id"], name: "index_csat_survey_responses_on_message_id", unique: true
    t.index ["review_notes_updated_by_id"], name: "index_csat_survey_responses_on_review_notes_updated_by_id"
  end

  create_table "custom_attribute_definitions", force: :cascade do |t|
    t.string "attribute_display_name"
    t.string "attribute_key"
    t.integer "attribute_display_type", default: 0
    t.integer "default_value"
    t.integer "attribute_model", default: 0
    t.bigint "account_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "attribute_description"
    t.jsonb "attribute_values", default: []
    t.string "regex_pattern"
    t.string "regex_cue"
    t.index ["account_id"], name: "index_custom_attribute_definitions_on_account_id"
    t.index ["attribute_key", "attribute_model", "account_id"], name: "attribute_key_model_index", unique: true
  end

  create_table "custom_filters", force: :cascade do |t|
    t.string "name", null: false
    t.integer "filter_type", default: 0, null: false
    t.jsonb "query", default: "{}", null: false
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_custom_filters_on_account_id"
    t.index ["user_id"], name: "index_custom_filters_on_user_id"
  end

  create_table "custom_roles", force: :cascade do |t|
    t.string "name"
    t.string "description"
    t.bigint "account_id", null: false
    t.text "permissions", default: [], array: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_custom_roles_on_account_id"
  end

  create_table "dashboard_apps", force: :cascade do |t|
    t.string "title", null: false
    t.jsonb "content", default: []
    t.bigint "account_id", null: false
    t.bigint "user_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_dashboard_apps_on_account_id"
    t.index ["user_id"], name: "index_dashboard_apps_on_user_id"
  end

  create_table "data_export_batches", force: :cascade do |t|
    t.bigint "data_export_id", null: false
    t.string "run_id", null: false
    t.integer "group_position", null: false
    t.integer "page_position", null: false
    t.bigint "conversation_ids", array: true
    t.jsonb "start_cursor"
    t.string "storage_prefix"
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["data_export_id", "run_id", "group_position", "page_position"], name: "index_data_export_batches_on_run_and_position", unique: true
  end

  create_table "data_exports", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "initiated_by_id"
    t.string "name", null: false
    t.string "data_type", default: "contacts", null: false
    t.integer "status", default: 0, null: false
    t.jsonb "export_options", default: {}, null: false
    t.string "active_run_id"
    t.integer "processed_records", default: 0, null: false
    t.integer "total_records"
    t.text "error_message"
    t.datetime "started_at"
    t.datetime "completed_at"
    t.datetime "notification_sent_at"
    t.datetime "artifacts_expired_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "id"], name: "index_active_data_exports_on_account_and_id", where: "(status = ANY (ARRAY[0, 1]))"
    t.index ["account_id", "id"], name: "index_data_exports_on_account_id_and_id"
    t.index ["completed_at"], name: "index_data_exports_on_unexpired_completion", where: "(artifacts_expired_at IS NULL)"
    t.index ["initiated_by_id"], name: "index_data_exports_on_initiated_by_id"
  end

  create_table "data_import_errors", force: :cascade do |t|
    t.bigint "data_import_id", null: false
    t.bigint "data_import_item_id"
    t.string "source_object_type"
    t.string "source_object_id"
    t.string "error_code", null: false
    t.text "message"
    t.jsonb "details", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["data_import_id"], name: "index_data_import_errors_on_data_import_id"
    t.index ["data_import_item_id"], name: "index_data_import_errors_on_data_import_item_id"
    t.index ["source_object_type", "source_object_id"], name: "idx_data_import_errors_on_source"
  end

  create_table "data_import_items", force: :cascade do |t|
    t.bigint "data_import_id", null: false
    t.string "source_provider", null: false
    t.string "source_object_type", null: false
    t.string "source_object_id", null: false
    t.integer "status", default: 0, null: false
    t.string "chatwoot_record_type"
    t.bigint "chatwoot_record_id"
    t.integer "attempt_count", default: 0, null: false
    t.string "last_error_code"
    t.text "last_error_message"
    t.jsonb "metadata", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["data_import_id", "id"], name: "index_pending_data_import_items", where: "(status = 0)"
    t.index ["chatwoot_record_type", "chatwoot_record_id"], name: "idx_data_import_items_on_record"
    t.index ["data_import_id", "source_object_type", "source_object_id"], name: "idx_data_import_items_on_import_and_source", unique: true
    t.index ["data_import_id"], name: "index_data_import_items_on_data_import_id"
    t.index ["source_provider", "source_object_type", "source_object_id"], name: "idx_data_import_items_on_source"
  end

  create_table "data_import_mappings", force: :cascade do |t|
    t.integer "account_id", null: false
    t.bigint "data_import_id", null: false
    t.string "source_provider", null: false
    t.string "source_object_type", null: false
    t.string "source_object_id", null: false
    t.string "chatwoot_record_type", null: false
    t.bigint "chatwoot_record_id", null: false
    t.jsonb "metadata", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "source_provider", "source_object_type", "source_object_id"], name: "idx_data_import_mappings_on_account_and_source", unique: true
    t.index ["chatwoot_record_type", "chatwoot_record_id"], name: "idx_data_import_mappings_on_record"
    t.index ["data_import_id"], name: "index_data_import_mappings_on_data_import_id"
  end

  create_table "data_imports", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "data_type", null: false
    t.integer "status", default: 0, null: false
    t.text "processing_errors"
    t.integer "total_records"
    t.integer "processed_records"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "name"
    t.string "source_type"
    t.string "source_provider"
    t.jsonb "import_types", default: [], null: false
    t.integer "initiated_by_id"
    t.text "access_token"
    t.jsonb "source_metadata", default: {}, null: false
    t.jsonb "stats", default: {}, null: false
    t.jsonb "cursor", default: {}, null: false
    t.datetime "started_at"
    t.datetime "completed_at"
    t.datetime "abandoned_at"
    t.datetime "last_error_at"
    t.index ["account_id"], name: "index_data_imports_on_account_id"
    t.index ["initiated_by_id"], name: "index_data_imports_on_initiated_by_id"
    t.index ["source_provider"], name: "index_data_imports_on_source_provider"
  end

  create_table "email_templates", force: :cascade do |t|
    t.string "name", null: false
    t.text "body", null: false
    t.integer "account_id"
    t.integer "template_type", default: 1
    t.integer "locale", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "inbox_id"
    t.index ["account_id", "name", "template_type", "locale"], name: "index_email_templates_on_account_scope", unique: true, where: "(account_id IS NOT NULL) AND (inbox_id IS NULL)"
    t.index ["inbox_id", "name", "template_type", "locale"], name: "index_email_templates_on_inbox_scope", unique: true, where: "(inbox_id IS NOT NULL)"
    t.index ["inbox_id"], name: "index_email_templates_on_inbox_id"
    t.index ["name", "template_type", "locale"], name: "index_email_templates_on_installation_scope", unique: true, where: "(account_id IS NULL) AND (inbox_id IS NULL)"
  end

  create_table "folders", force: :cascade do |t|
    t.integer "account_id", null: false
    t.integer "category_id", null: false
    t.string "name"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "funnel_snapshots", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "snapshot_date", null: false
    t.bigint "lead_stage_id"
    t.string "stage_name", null: false
    t.integer "stage_position", default: 0, null: false
    t.boolean "is_won", default: false, null: false
    t.boolean "is_lost", default: false, null: false
    t.bigint "thesis_id"
    t.string "thesis_name"
    t.integer "leads_count", default: 0, null: false
    t.decimal "value_sum", precision: 14, scale: 2, default: "0.0", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "snapshot_date"], name: "index_funnel_snapshots_on_account_id_and_snapshot_date"
    t.index ["lead_stage_id"], name: "index_funnel_snapshots_on_lead_stage_id"
    t.index ["thesis_id"], name: "index_funnel_snapshots_on_thesis_id"
  end

  create_table "inbox_assignment_policies", force: :cascade do |t|
    t.bigint "inbox_id", null: false
    t.bigint "assignment_policy_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["assignment_policy_id"], name: "index_inbox_assignment_policies_on_assignment_policy_id"
    t.index ["inbox_id"], name: "index_inbox_assignment_policies_on_inbox_id", unique: true
  end

  create_table "inbox_capacity_limits", force: :cascade do |t|
    t.bigint "agent_capacity_policy_id", null: false
    t.bigint "inbox_id", null: false
    t.integer "conversation_limit", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["agent_capacity_policy_id", "inbox_id"], name: "idx_on_agent_capacity_policy_id_inbox_id_71c7ec4caf", unique: true
    t.index ["agent_capacity_policy_id"], name: "index_inbox_capacity_limits_on_agent_capacity_policy_id"
    t.index ["inbox_id"], name: "index_inbox_capacity_limits_on_inbox_id"
  end

  create_table "inbox_members", id: :serial, force: :cascade do |t|
    t.integer "user_id", null: false
    t.integer "inbox_id", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.index ["inbox_id", "user_id"], name: "index_inbox_members_on_inbox_id_and_user_id", unique: true
    t.index ["inbox_id"], name: "index_inbox_members_on_inbox_id"
  end

  create_table "inboxes", id: :serial, force: :cascade do |t|
    t.integer "channel_id", null: false
    t.integer "account_id", null: false
    t.string "name", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.string "channel_type"
    t.boolean "enable_auto_assignment", default: true
    t.boolean "greeting_enabled", default: false
    t.string "greeting_message"
    t.string "email_address"
    t.boolean "working_hours_enabled", default: false
    t.string "out_of_office_message"
    t.string "timezone", default: "UTC"
    t.boolean "enable_email_collect", default: true
    t.boolean "csat_survey_enabled", default: false
    t.boolean "allow_messages_after_resolved", default: true
    t.jsonb "auto_assignment_config", default: {}
    t.boolean "lock_to_single_conversation", default: false, null: false
    t.bigint "portal_id"
    t.integer "sender_name_type", default: 0, null: false
    t.string "business_name"
    t.jsonb "csat_config", default: {}, null: false
    t.boolean "auto_create_lead", default: false, null: false
    t.integer "first_response_sla_minutes"
    t.boolean "portaria_enabled", default: false, null: false
    t.bigint "ramon_thesis_id"
    t.boolean "equipe", default: false, null: false
    t.integer "next_response_sla_minutes"
    t.index ["account_id"], name: "index_inboxes_on_account_id"
    t.index ["channel_id", "channel_type"], name: "index_inboxes_on_channel_id_and_channel_type"
    t.index ["portal_id"], name: "index_inboxes_on_portal_id"
  end

  create_table "installation_configs", force: :cascade do |t|
    t.string "name", null: false
    t.jsonb "serialized_value", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "locked", default: true, null: false
    t.index ["name", "created_at"], name: "index_installation_configs_on_name_and_created_at", unique: true
    t.index ["name"], name: "index_installation_configs_on_name", unique: true
  end

  create_table "integrations_hooks", force: :cascade do |t|
    t.integer "status", default: 1
    t.integer "inbox_id"
    t.integer "account_id"
    t.string "app_id"
    t.integer "hook_type", default: 0
    t.string "reference_id"
    t.string "access_token"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "settings", default: {}
    t.text "shopify_refresh_token"
  end

  create_table "labels", force: :cascade do |t|
    t.string "title"
    t.text "description"
    t.string "color", default: "#1f93ff", null: false
    t.boolean "show_on_sidebar"
    t.bigint "account_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_labels_on_account_id"
    t.index ["title", "account_id"], name: "index_labels_on_title_and_account_id", unique: true
  end

  create_table "lead_activities", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.bigint "user_id"
    t.string "kind", null: false
    t.string "from_value"
    t.string "to_value"
    t.datetime "created_at", null: false
    t.index ["account_id"], name: "index_lead_activities_on_account_id"
    t.index ["lead_id", "created_at"], name: "index_lead_activities_on_lead_id_and_created_at"
    t.index ["lead_id"], name: "index_lead_activities_on_lead_id"
    t.index ["user_id"], name: "index_lead_activities_on_user_id"
  end

  create_table "lead_notes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.bigint "user_id"
    t.text "body", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_lead_notes_on_account_id"
    t.index ["lead_id", "created_at"], name: "index_lead_notes_on_lead_id_and_created_at"
    t.index ["lead_id"], name: "index_lead_notes_on_lead_id"
    t.index ["user_id"], name: "index_lead_notes_on_user_id"
  end

  create_table "lead_priorities", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.integer "weight", default: 0, null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "name"], name: "index_lead_priorities_on_account_id_and_name", unique: true
  end

  create_table "lead_stages", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.integer "position", default: 0, null: false
    t.boolean "is_won", default: false, null: false
    t.boolean "is_lost", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "label"
    t.string "color"
    t.integer "probability", default: 0, null: false
    t.integer "stalled_after_days"
    t.string "nome_cliente"
    t.bigint "captain_assistant_id"
    t.index ["account_id", "label"], name: "index_lead_stages_on_account_id_and_label", unique: true
    t.index ["account_id", "name"], name: "index_lead_stages_on_account_id_and_name", unique: true
    t.index ["captain_assistant_id"], name: "index_lead_stages_on_captain_assistant_id"
  end

  create_table "lead_tasks", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.bigint "user_id"
    t.string "title", null: false
    t.string "kind", default: "follow_up", null: false
    t.datetime "due_at", null: false
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "agenda_user_id"
    t.string "google_event_id"
    t.string "meet_url"
    t.string "formato", default: "video", null: false
    t.index ["account_id", "due_at"], name: "index_lead_tasks_on_account_id_and_due_at"
    t.index ["agenda_user_id"], name: "index_lead_tasks_on_agenda_user_id"
    t.index ["lead_id", "completed_at"], name: "index_lead_tasks_on_lead_id_and_completed_at"
    t.index ["lead_id"], name: "index_lead_tasks_on_lead_id"
    t.index ["user_id"], name: "index_lead_tasks_on_user_id"
  end

  create_table "lead_triages", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.bigint "triage_agent_id"
    t.string "status", default: "pending", null: false
    t.text "result"
    t.string "viability"
    t.text "error_message"
    t.text "source_text"
    t.jsonb "kit"
    t.string "kit_status", default: "pending", null: false
    t.datetime "finished_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "input_tokens", default: 0, null: false
    t.integer "output_tokens", default: 0, null: false
    t.index ["account_id", "status"], name: "index_lead_triages_on_account_id_and_status"
    t.index ["lead_id", "id"], name: "index_lead_triages_on_lead_id_and_id"
    t.index ["lead_id"], name: "index_lead_triages_on_lead_id"
    t.index ["triage_agent_id"], name: "index_lead_triages_on_triage_agent_id"
  end

  create_table "leads", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "contact_id"
    t.bigint "conversation_id"
    t.bigint "lead_stage_id", null: false
    t.bigint "benefit_type_id"
    t.bigint "lead_priority_id"
    t.string "name"
    t.float "position", default: 0.0, null: false
    t.bigint "sdr_id"
    t.bigint "closer_id"
    t.string "lost_reason"
    t.jsonb "custom_attributes", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.decimal "value", precision: 12, scale: 2
    t.string "source"
    t.bigint "thesis_id"
    t.datetime "stage_entered_at"
    t.datetime "won_at"
    t.datetime "lost_at"
    t.date "dcb_em"
    t.decimal "benefit_monthly_value", precision: 12, scale: 2
    t.string "channel"
    t.jsonb "cnis"
    t.string "portal_token"
    t.string "reuniao_resultado"
    t.datetime "reuniao_registrada_em"
    t.datetime "docs_completos_em"
    t.datetime "contrato_limpo_em"
    t.datetime "contrato_cancelado_em"
    t.datetime "validacao_desde"
    t.datetime "apto_em"
    t.bigint "apto_por_id"
    t.datetime "devolvido_em"
    t.bigint "devolvido_por_id"
    t.text "devolvido_motivo"
    t.bigint "validador_id"
    t.boolean "reuniao_pela_ia", default: false, null: false
    t.integer "priority"
    t.index ["account_id", "lead_stage_id"], name: "index_leads_on_account_id_and_lead_stage_id"
    t.index ["account_id"], name: "index_leads_on_account_id"
    t.index ["benefit_type_id"], name: "index_leads_on_benefit_type_id"
    t.index ["channel"], name: "index_leads_on_channel"
    t.index ["contact_id"], name: "index_leads_on_contact_id"
    t.index ["conversation_id"], name: "index_leads_on_conversation_id"
    t.index ["lead_priority_id"], name: "index_leads_on_lead_priority_id"
    t.index ["lead_stage_id"], name: "index_leads_on_lead_stage_id"
    t.index ["portal_token"], name: "index_leads_on_portal_token", unique: true
    t.index ["thesis_id"], name: "index_leads_on_thesis_id"
  end

  create_table "leaves", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.date "start_date", null: false
    t.date "end_date", null: false
    t.integer "leave_type", default: 0, null: false
    t.integer "status", default: 0, null: false
    t.text "reason"
    t.bigint "approved_by_id"
    t.datetime "approved_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "status"], name: "index_leaves_on_account_id_and_status"
    t.index ["account_id"], name: "index_leaves_on_account_id"
    t.index ["approved_by_id"], name: "index_leaves_on_approved_by_id"
    t.index ["user_id"], name: "index_leaves_on_user_id"
  end

  create_table "lost_reasons", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "archived", default: false, null: false
    t.index ["account_id", "name"], name: "index_lost_reasons_on_account_id_and_name", unique: true
    t.index ["account_id"], name: "index_lost_reasons_on_account_id"
  end

  create_table "macros", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.integer "visibility", default: 0
    t.bigint "created_by_id"
    t.bigint "updated_by_id"
    t.jsonb "actions", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_macros_on_account_id"
  end

  create_table "mentions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "account_id", null: false
    t.datetime "mentioned_at", precision: nil, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_mentions_on_account_id"
    t.index ["conversation_id"], name: "index_mentions_on_conversation_id"
    t.index ["user_id", "conversation_id"], name: "index_mentions_on_user_id_and_conversation_id", unique: true
    t.index ["user_id"], name: "index_mentions_on_user_id"
  end

  create_table "messages", id: :serial, force: :cascade do |t|
    t.text "content"
    t.integer "account_id", null: false
    t.integer "inbox_id", null: false
    t.integer "conversation_id", null: false
    t.integer "message_type", null: false
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.boolean "private", default: false, null: false
    t.integer "status", default: 0
    t.text "source_id"
    t.integer "content_type", default: 0, null: false
    t.json "content_attributes", default: {}
    t.string "sender_type"
    t.bigint "sender_id"
    t.jsonb "external_source_ids", default: {}
    t.jsonb "additional_attributes", default: {}
    t.text "processed_message_content"
    t.jsonb "sentiment", default: {}
    t.index "((additional_attributes -> 'campaign_id'::text))", name: "index_messages_on_additional_attributes_campaign_id", using: :gin
    t.index ["account_id", "content_type", "created_at"], name: "idx_messages_account_content_created"
    t.index ["account_id", "created_at", "message_type"], name: "index_messages_on_account_created_type"
    t.index ["account_id", "inbox_id"], name: "index_messages_on_account_id_and_inbox_id"
    t.index ["account_id"], name: "index_messages_on_account_id"
    t.index ["content"], name: "index_messages_on_content", opclass: :gin_trgm_ops, using: :gin
    t.index ["conversation_id", "account_id", "created_at"], name: "index_messages_on_conv_account_created_desc", order: { created_at: :desc }
    t.index ["conversation_id", "account_id", "message_type", "created_at"], name: "index_messages_on_conversation_account_type_created"
    t.index ["conversation_id"], name: "index_messages_on_conversation_id"
    t.index ["created_at"], name: "index_messages_on_created_at"
    t.index ["inbox_id"], name: "index_messages_on_inbox_id"
    t.index ["sender_type", "sender_id", "created_at"], name: "index_messages_on_sender_and_created"
    t.index ["sender_type", "sender_id"], name: "index_messages_on_sender_type_and_sender_id"
    t.index ["source_id"], name: "index_messages_on_source_id"
  end

  create_table "notes", force: :cascade do |t|
    t.text "content", null: false
    t.bigint "account_id", null: false
    t.bigint "contact_id", null: false
    t.bigint "user_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_notes_on_account_id"
    t.index ["contact_id"], name: "index_notes_on_contact_id"
    t.index ["user_id"], name: "index_notes_on_user_id"
  end

  create_table "notification_settings", force: :cascade do |t|
    t.integer "account_id"
    t.integer "user_id"
    t.integer "email_flags", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "push_flags", default: 0, null: false
    t.index ["account_id", "user_id"], name: "by_account_user", unique: true
  end

  create_table "notification_subscriptions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.integer "subscription_type", null: false
    t.jsonb "subscription_attributes", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "identifier"
    t.index ["identifier"], name: "index_notification_subscriptions_on_identifier", unique: true
    t.index ["user_id"], name: "index_notification_subscriptions_on_user_id"
  end

  create_table "notifications", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.integer "notification_type", null: false
    t.string "primary_actor_type", null: false
    t.bigint "primary_actor_id", null: false
    t.string "secondary_actor_type"
    t.bigint "secondary_actor_id"
    t.datetime "read_at", precision: nil
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.datetime "snoozed_until"
    t.datetime "last_activity_at", default: -> { "CURRENT_TIMESTAMP" }
    t.jsonb "meta", default: {}
    t.index ["account_id"], name: "index_notifications_on_account_id"
    t.index ["last_activity_at"], name: "index_notifications_on_last_activity_at"
    t.index ["primary_actor_type", "primary_actor_id"], name: "uniq_primary_actor_per_account_notifications"
    t.index ["secondary_actor_type", "secondary_actor_id"], name: "uniq_secondary_actor_per_account_notifications"
    t.index ["user_id", "account_id", "snoozed_until", "read_at"], name: "idx_notifications_performance"
    t.index ["user_id"], name: "index_notifications_on_user_id"
  end

  create_table "platform_app_permissibles", force: :cascade do |t|
    t.bigint "platform_app_id", null: false
    t.string "permissible_type", null: false
    t.bigint "permissible_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["permissible_type", "permissible_id"], name: "index_platform_app_permissibles_on_permissibles"
    t.index ["platform_app_id", "permissible_id", "permissible_type"], name: "unique_permissibles_index", unique: true
    t.index ["platform_app_id"], name: "index_platform_app_permissibles_on_platform_app_id"
  end

  create_table "platform_apps", force: :cascade do |t|
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "platform_banners", force: :cascade do |t|
    t.text "banner_message", null: false
    t.integer "banner_type", default: 0, null: false
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "title"
    t.string "video_url"
  end

  create_table "portal_acessos", force: :cascade do |t|
    t.bigint "portal_cliente_id", null: false
    t.string "ip"
    t.datetime "created_at", null: false
    t.string "cpf"
    t.index ["portal_cliente_id"], name: "index_portal_acessos_on_portal_cliente_id"
  end

  create_table "portal_assinaturas", force: :cascade do |t|
    t.bigint "portal_cliente_id", null: false
    t.string "doc_token", null: false
    t.string "signer_token"
    t.string "nome"
    t.string "status", default: "pendente", null: false
    t.datetime "assinado_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["doc_token"], name: "index_portal_assinaturas_on_doc_token", unique: true
    t.index ["portal_cliente_id"], name: "index_portal_assinaturas_on_portal_cliente_id"
  end

  create_table "portal_clientes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "advbox_customer_id", null: false
    t.string "nome", null: false
    t.string "cpf"
    t.string "email"
    t.string "codigo_digest"
    t.datetime "codigo_expira_em"
    t.datetime "convidado_em"
    t.datetime "termos_aceitos_em"
    t.datetime "sincronizado_em"
    t.datetime "atualizacao_pedida_em"
    t.jsonb "processos", default: [], null: false
    t.jsonb "recados", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "senha_digest"
    t.datetime "ultimo_acesso_em"
    t.integer "dias_acesso", default: 0, null: false
    t.string "telefone"
    t.boolean "ia_consentimento"
    t.datetime "suspenso_em"
    t.string "sessao_chave"
    t.index ["account_id", "advbox_customer_id"], name: "index_portal_clientes_on_account_id_and_advbox_customer_id", unique: true
    t.index ["account_id", "cpf"], name: "index_portal_clientes_on_account_id_and_cpf", unique: true
    t.index ["account_id", "email"], name: "index_portal_clientes_on_account_id_and_email", unique: true
    t.index ["account_id"], name: "index_portal_clientes_on_account_id"
  end

  create_table "portal_envios", force: :cascade do |t|
    t.bigint "portal_cliente_id", null: false
    t.bigint "lawsuit_id"
    t.bigint "solicitacao_post_id"
    t.string "item"
    t.string "drive_file_id"
    t.string "advbox_post_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "juntada_post_id"
    t.index ["portal_cliente_id", "solicitacao_post_id"], name: "portal_envios_cliente_solicitacao_idx"
    t.index ["portal_cliente_id"], name: "index_portal_envios_on_portal_cliente_id"
  end

  create_table "portal_eventos", force: :cascade do |t|
    t.bigint "portal_cliente_id"
    t.bigint "user_id"
    t.string "acao", null: false
    t.string "detalhe"
    t.datetime "created_at", null: false
    t.index ["portal_cliente_id"], name: "index_portal_eventos_on_portal_cliente_id"
  end

  create_table "portals", force: :cascade do |t|
    t.integer "account_id", null: false
    t.string "name", null: false
    t.string "slug", null: false
    t.string "custom_domain"
    t.string "color"
    t.string "homepage_link"
    t.string "page_title"
    t.text "header_text"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "config", default: {"allowed_locales" => ["en"]}
    t.boolean "archived", default: false
    t.bigint "channel_web_widget_id"
    t.jsonb "ssl_settings", default: {}, null: false
    t.string "password_digest"
    t.index ["channel_web_widget_id"], name: "index_portals_on_channel_web_widget_id"
    t.index ["custom_domain"], name: "index_portals_on_custom_domain", unique: true
    t.index ["slug"], name: "index_portals_on_slug", unique: true
  end

  create_table "portals_members", id: false, force: :cascade do |t|
    t.bigint "portal_id", null: false
    t.bigint "user_id", null: false
    t.index ["portal_id", "user_id"], name: "index_portals_members_on_portal_id_and_user_id", unique: true
    t.index ["portal_id"], name: "index_portals_members_on_portal_id"
    t.index ["user_id"], name: "index_portals_members_on_user_id"
  end

  create_table "ramon_aprovacoes_agente", force: :cascade do |t|
    t.string "caso"
    t.string "ferramenta", null: false
    t.jsonb "entrada", default: {}, null: false
    t.string "status", default: "pendente", null: false
    t.bigint "decidida_por_id"
    t.datetime "decidida_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "motivo"
    t.index ["status"], name: "index_ramon_aprovacoes_agente_on_status"
  end

  create_table "ramon_chegadas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "criado_por_id", null: false
    t.bigint "destinatario_id", null: false
    t.string "cliente_nome", null: false
    t.string "motivo"
    t.bigint "advbox_customer_id"
    t.bigint "advbox_post_id"
    t.text "resposta"
    t.datetime "respondido_em"
    t.datetime "escalado_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "created_at"], name: "index_ramon_chegadas_on_account_id_and_created_at"
  end

  create_table "ramon_conferencias_fase", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lawsuit_id", null: false
    t.string "numero"
    t.string "cliente"
    t.string "responsavel"
    t.string "etapa_advbox"
    t.string "fase_advbox"
    t.string "painel_titulo"
    t.string "fase_painel"
    t.bigint "etapa_advbox_id"
    t.string "grupo", null: false
    t.jsonb "tribunal"
    t.jsonb "agenda", default: [], null: false
    t.date "ultimo_andamento"
    t.jsonb "sugestao"
    t.string "painel_marca"
    t.boolean "atualizar", default: false, null: false
    t.text "obs"
    t.bigint "marcado_por_id"
    t.datetime "marcado_em"
    t.datetime "aplicado_em"
    t.bigint "aplicado_por_id"
    t.string "erro_aplicacao"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "etapa_escolhida"
    t.index ["account_id", "grupo"], name: "index_ramon_conferencias_fase_on_account_id_and_grupo"
    t.index ["account_id", "lawsuit_id"], name: "index_ramon_conferencias_fase_on_account_id_and_lawsuit_id", unique: true
  end

  create_table "ramon_conteudo_eventos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "data", null: false
    t.string "titulo", null: false
    t.text "nota"
    t.datetime "editado_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "data", "titulo"], name: "index_ramon_conteudo_eventos_on_account_id_and_data_and_titulo", unique: true
  end

  create_table "ramon_conteudo_slots", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.datetime "inicio", null: false
    t.string "formato", null: false
    t.string "tema"
    t.string "tese"
    t.text "roteiro"
    t.boolean "roteiro_aprovado", default: false, null: false
    t.boolean "gravado", default: false, null: false
    t.boolean "novidade", default: false, null: false
    t.datetime "editado_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.datetime "notas_lidas_em"
    t.string "revisao_token"
    t.datetime "revisao_expira_em"
    t.index ["account_id", "inicio", "formato"], name: "index_ramon_conteudo_slots_on_account_id_and_inicio_and_formato", unique: true
    t.index ["revisao_token"], name: "index_ramon_conteudo_slots_on_revisao_token", unique: true
  end

  create_table "ramon_conteudo_temas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "tipo", null: false
    t.date "data"
    t.string "formato"
    t.string "tese"
    t.text "texto", null: false
    t.string "status"
    t.string "origem", default: "hub", null: false
    t.string "chave", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "chave"], name: "index_ramon_conteudo_temas_on_account_id_and_chave", unique: true
    t.index ["account_id", "tipo", "data"], name: "index_ramon_conteudo_temas_on_account_id_and_tipo_and_data"
  end

  create_table "ramon_conteudo_teses", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "nome", null: false
    t.text "foco"
    t.integer "peso", default: 0, null: false
    t.boolean "ativa", default: true, null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "nome"], name: "index_ramon_conteudo_teses_on_account_id_and_nome", unique: true
  end

  create_table "ramon_extratos_fechados", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.string "papel", null: false
    t.date "competencia", null: false
    t.jsonb "payload", default: {}, null: false
    t.datetime "fechado_em", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "competencia", "user_id", "papel"], name: "idx_ramon_extratos_fechados_unico", unique: true
    t.index ["account_id"], name: "index_ramon_extratos_fechados_on_account_id"
    t.index ["user_id"], name: "index_ramon_extratos_fechados_on_user_id"
  end

  create_table "ramon_fatores_trimestre", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.string "papel", null: false
    t.date "inicio", null: false
    t.decimal "fator", precision: 3, scale: 2, null: false
    t.jsonb "base", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "user_id", "papel", "inicio"], name: "index_ramon_fatores_trimestre_unico", unique: true
    t.index ["account_id"], name: "index_ramon_fatores_trimestre_on_account_id"
    t.index ["user_id"], name: "index_ramon_fatores_trimestre_on_user_id"
  end

  create_table "ramon_fluxo_execucoes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "fluxo_id", null: false
    t.bigint "versao_id"
    t.string "alvo_type", null: false
    t.bigint "alvo_id", null: false
    t.string "status", default: "rodando", null: false
    t.boolean "ensaio", default: false, null: false
    t.string "no_atual"
    t.datetime "retomar_em"
    t.integer "tentativas", default: 0, null: false
    t.integer "profundidade", default: 0, null: false
    t.jsonb "contexto", default: {}, null: false
    t.jsonb "trilha", default: [], null: false
    t.text "erro"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["fluxo_id", "alvo_type", "alvo_id"], name: "index_ramon_fluxo_execucoes_unica_ativa", unique: true, where: "(((status)::text = ANY ((ARRAY['rodando'::character varying, 'esperando'::character varying])::text[])) AND (NOT ensaio))"
    t.index ["fluxo_id", "created_at"], name: "index_ramon_fluxo_execucoes_on_fluxo_id_and_created_at"
    t.index ["retomar_em"], name: "index_ramon_fluxo_execucoes_retomar", where: "((status)::text = 'esperando'::text)"
  end

  create_table "ramon_fluxo_versoes", force: :cascade do |t|
    t.bigint "fluxo_id", null: false
    t.integer "numero", null: false
    t.jsonb "grafo", default: {}, null: false
    t.bigint "publicado_por_id"
    t.datetime "created_at", null: false
    t.index ["fluxo_id", "numero"], name: "index_ramon_fluxo_versoes_on_fluxo_id_and_numero", unique: true
  end

  create_table "ramon_fluxos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "nome", null: false
    t.text "descricao"
    t.string "gatilho_tipo"
    t.boolean "ativo", default: false, null: false
    t.integer "limite_dia"
    t.string "origem", default: "usuario", null: false
    t.string "sistema_chave"
    t.string "modo", default: "normal", null: false
    t.jsonb "rascunho", default: {}, null: false
    t.bigint "versao_publicada_id"
    t.datetime "ultimo_disparo_em"
    t.bigint "created_by_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "gatilho_tipo"], name: "index_ramon_fluxos_on_account_id_and_gatilho_tipo"
  end

  create_table "ramon_funil_acoes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.string "peca", null: false
    t.string "acao", null: false
    t.string "motivo", limit: 250
    t.string "alvo"
    t.jsonb "desfazer", default: {}, null: false
    t.boolean "ensaio", default: false, null: false
    t.datetime "desfeita_em"
    t.bigint "desfeita_por_id"
    t.datetime "created_at", null: false
    t.index ["account_id", "created_at"], name: "index_ramon_funil_acoes_on_account_id_and_created_at"
    t.index ["account_id"], name: "index_ramon_funil_acoes_on_account_id"
    t.index ["desfeita_por_id"], name: "index_ramon_funil_acoes_on_desfeita_por_id"
    t.index ["lead_id"], name: "index_ramon_funil_acoes_on_lead_id"
  end

  create_table "ramon_google_agendas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.string "email"
    t.text "access_token"
    t.text "refresh_token"
    t.datetime "expira_em"
    t.string "status", default: "conectada", null: false
    t.datetime "ultima_sincronizacao_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_ramon_google_agendas_on_account_id"
    t.index ["user_id"], name: "index_ramon_google_agendas_on_user_id", unique: true
  end

  create_table "ramon_ia_casos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "assistant_id", null: false
    t.string "codigo"
    t.string "titulo", null: false
    t.string "grupo"
    t.jsonb "mensagens", default: [], null: false
    t.jsonb "criterios", default: {}, null: false
    t.boolean "ativo", default: true, null: false
    t.string "origem", default: "usuario", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "conversation_id"
    t.index ["account_id", "assistant_id"], name: "index_ramon_ia_casos_on_account_id_and_assistant_id"
    t.index ["assistant_id", "codigo"], name: "index_ramon_ia_casos_on_assistant_id_and_codigo", unique: true, where: "(codigo IS NOT NULL)"
    t.index ["conversation_id"], name: "index_ramon_ia_casos_on_conversation_id"
  end

  create_table "ramon_ia_rodadas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "assistant_id", null: false
    t.bigint "disparado_por_id"
    t.string "status", default: "fila", null: false
    t.integer "total", default: 0, null: false
    t.integer "passou", default: 0, null: false
    t.integer "falhou", default: 0, null: false
    t.integer "duracao_ms"
    t.text "erro"
    t.jsonb "resultados", default: [], null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["assistant_id", "created_at"], name: "index_ramon_ia_rodadas_on_assistant_id_and_created_at"
    t.index ["assistant_id"], name: "idx_ramon_ia_rodadas_uma_ativa", unique: true, where: "((status)::text = ANY ((ARRAY['fila'::character varying, 'rodando'::character varying])::text[]))"
  end

  create_table "ramon_ig_comentarios", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "ig_id", null: false
    t.string "media_id", null: false
    t.string "media_permalink"
    t.text "media_capa"
    t.string "autor"
    t.text "texto"
    t.datetime "comentado_em", null: false
    t.boolean "escondido", default: false, null: false
    t.text "resposta"
    t.datetime "respondido_em"
    t.bigint "respondido_por_id"
    t.text "dm_texto"
    t.datetime "dm_enviada_em"
    t.bigint "regra_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "dm_recipient_id"
    t.index ["account_id", "comentado_em"], name: "index_ramon_ig_comentarios_on_account_id_and_comentado_em"
    t.index ["account_id", "dm_recipient_id"], name: "index_ramon_ig_comentarios_on_account_id_and_dm_recipient_id"
    t.index ["account_id", "ig_id"], name: "index_ramon_ig_comentarios_on_account_id_and_ig_id", unique: true
  end

  create_table "ramon_ig_regras_dm", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "palavra", null: false
    t.text "texto", null: false
    t.boolean "ativa", default: false, null: false
    t.datetime "ativada_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "palavra"], name: "index_ramon_ig_regras_dm_on_account_id_and_palavra", unique: true
  end

  create_table "ramon_ig_seguidores_dia", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "data", null: false
    t.integer "seguiram", default: 0, null: false
    t.integer "deixaram", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "data"], name: "index_ramon_ig_seguidores_dia_on_account_id_and_data", unique: true
  end

  create_table "ramon_llm_chamadas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "funcao", null: false
    t.string "origem", default: "real", null: false
    t.bigint "assistant_id"
    t.string "provider"
    t.string "model"
    t.integer "input_tokens", default: 0, null: false
    t.integer "output_tokens", default: 0, null: false
    t.decimal "custo_usd", precision: 12, scale: 6
    t.integer "duracao_ms"
    t.string "status", default: "ok", null: false
    t.string "erro"
    t.bigint "conversation_id"
    t.bigint "lead_id"
    t.datetime "created_at", null: false
    t.index ["account_id", "created_at"], name: "index_ramon_llm_chamadas_on_account_id_and_created_at"
  end

  create_table "ramon_marketing_custos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "thesis_id"
    t.bigint "user_id"
    t.date "data", null: false
    t.decimal "valor", precision: 12, scale: 2, null: false
    t.string "categoria", null: false
    t.string "observacao"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "data"], name: "index_ramon_marketing_custos_on_account_id_and_data"
  end

  create_table "ramon_marketing_metas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "mes", null: false
    t.string "metrica", null: false
    t.decimal "valor", precision: 14, scale: 2, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "ativa", default: false, null: false
    t.datetime "editada_em"
    t.index ["account_id", "mes", "metrica"], name: "index_ramon_marketing_metas_on_account_id_and_mes_and_metrica", unique: true
  end

  create_table "ramon_meta_eventos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "lead_id", null: false
    t.string "evento", null: false
    t.string "event_id", null: false
    t.string "status", default: "pendente", null: false
    t.string "erro"
    t.datetime "enviado_em"
    t.datetime "ocorrido_em", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "status"], name: "index_ramon_meta_eventos_on_account_id_and_status"
    t.index ["lead_id", "evento"], name: "index_ramon_meta_eventos_on_lead_id_and_evento", unique: true
  end

  create_table "ramon_meta_gastos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "data", null: false
    t.string "ad_id", null: false
    t.string "ad_name"
    t.string "campaign_id"
    t.string "campaign_name"
    t.decimal "spend", precision: 12, scale: 2, default: "0.0"
    t.bigint "impressions", default: 0
    t.bigint "clicks", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "adset_id"
    t.string "adset_name"
    t.string "objetivo"
    t.bigint "conversas", default: 0
    t.bigint "leads_meta", default: 0
    t.string "origem", default: "api", null: false
    t.index ["account_id", "ad_id", "data"], name: "index_ramon_meta_gastos_on_account_id_and_ad_id_and_data", unique: true
  end

  create_table "ramon_metas_comerciais", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id", null: false
    t.string "papel", null: false
    t.date "mes", null: false
    t.integer "meta", default: 0, null: false
    t.boolean "rampa", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.decimal "fator", precision: 3, scale: 2
    t.index ["account_id", "user_id", "mes"], name: "index_ramon_metas_comerciais_on_account_id_and_user_id_and_mes", unique: true
    t.index ["account_id"], name: "index_ramon_metas_comerciais_on_account_id"
    t.index ["user_id"], name: "index_ramon_metas_comerciais_on_user_id"
  end

  create_table "ramon_pastas_prontas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "drive_pasta_id", null: false
    t.string "titulo"
    t.bigint "responsavel_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "drive_pasta_id"], name: "index_ramon_pastas_prontas_on_conta_e_pasta", unique: true
    t.index ["responsavel_id"], name: "index_ramon_pastas_prontas_on_responsavel_id"
  end

  create_table "ramon_peca_destinos", force: :cascade do |t|
    t.bigint "peca_id", null: false
    t.string "rede", null: false
    t.string "status", default: "publicando", null: false
    t.string "post_id"
    t.string "permalink"
    t.text "erro"
    t.datetime "iniciado_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["peca_id", "rede"], name: "index_ramon_peca_destinos_on_peca_id_and_rede", unique: true
  end

  create_table "ramon_peca_notas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "peca_id"
    t.bigint "slot_id"
    t.bigint "user_id"
    t.string "autor_nome", null: false
    t.string "origem", default: "hub", null: false
    t.text "texto", null: false
    t.datetime "created_at", null: false
    t.index ["peca_id"], name: "index_ramon_peca_notas_on_peca_id"
    t.index ["slot_id"], name: "index_ramon_peca_notas_on_slot_id"
    t.index ["user_id"], name: "index_ramon_peca_notas_on_user_id"
  end

  create_table "ramon_peca_versoes", force: :cascade do |t|
    t.bigint "peca_id"
    t.bigint "slot_id"
    t.string "campo", null: false
    t.text "antes"
    t.text "depois"
    t.bigint "user_id"
    t.string "origem", default: "hub", null: false
    t.datetime "created_at", null: false
    t.index ["peca_id"], name: "index_ramon_peca_versoes_on_peca_id"
    t.index ["slot_id"], name: "index_ramon_peca_versoes_on_slot_id"
    t.index ["user_id"], name: "index_ramon_peca_versoes_on_user_id"
  end

  create_table "ramon_pecas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "slug", null: false
    t.date "rodada", null: false
    t.string "tipo", null: false
    t.string "estilo"
    t.string "tese"
    t.string "gancho", null: false
    t.jsonb "conteudo", default: {}, null: false
    t.text "legenda"
    t.string "status", default: "rascunho", null: false
    t.jsonb "imagens", default: [], null: false
    t.integer "refazer_cards", default: [], null: false, array: true
    t.datetime "agendado_para"
    t.datetime "montagem_iniciada_em"
    t.datetime "publicacao_iniciada_em"
    t.string "ig_media_id"
    t.string "permalink"
    t.text "erro"
    t.text "nota_reprovacao"
    t.string "notion_page_id"
    t.string "drive_pasta_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "alcance"
    t.integer "salvamentos"
    t.integer "compartilhamentos"
    t.integer "curtidas"
    t.integer "comentarios"
    t.datetime "metricas_em"
    t.string "video_url"
    t.boolean "trial", default: false, null: false
    t.boolean "publicado_fora", default: false, null: false
    t.bigint "mae_id"
    t.bigint "slot_id"
    t.datetime "notas_lidas_em"
    t.string "revisao_token"
    t.datetime "revisao_expira_em"
    t.datetime "blog_pedido_em"
    t.string "blog_url"
    t.datetime "blog_feito_em"
    t.boolean "tambem_facebook", default: true, null: false
    t.index ["account_id", "slug"], name: "index_ramon_pecas_on_account_id_and_slug", unique: true
    t.index ["account_id"], name: "index_ramon_pecas_on_account_id"
    t.index ["mae_id"], name: "index_ramon_pecas_on_mae_id"
    t.index ["revisao_token"], name: "index_ramon_pecas_on_revisao_token", unique: true
    t.index ["slot_id"], name: "index_ramon_pecas_on_slot_id"
    t.index ["status", "agendado_para"], name: "index_ramon_pecas_on_status_and_agendado_para"
  end

  create_table "ramon_peticao_arquivos", force: :cascade do |t|
    t.bigint "peticao_id", null: false
    t.string "nome", null: false
    t.string "tipo", null: false
    t.integer "posicao", null: false
    t.boolean "principal", default: false, null: false
    t.string "origem", null: false
    t.string "drive_origem_id"
    t.string "drive_file_id"
    t.bigint "tamanho", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["peticao_id", "posicao"], name: "index_ramon_peticao_arquivos_on_peticao_id_and_posicao"
  end

  create_table "ramon_peticoes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "contact_id"
    t.bigint "criado_por_id", null: false
    t.bigint "responsavel_id", null: false
    t.string "numero_processo"
    t.string "tribunal"
    t.boolean "inicial", default: false, null: false
    t.date "prazo"
    t.string "descricao"
    t.string "status", default: "rascunho", null: false
    t.string "executor", default: "manual", null: false
    t.string "numero_evento"
    t.datetime "protocolada_em"
    t.bigint "protocolada_por_id"
    t.string "drive_pasta_base_id"
    t.string "drive_pasta_id"
    t.datetime "arquivada_em"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "pela_pasta", default: false, null: false
    t.jsonb "leitura", default: {}, null: false
    t.index ["account_id", "drive_pasta_id"], name: "index_ramon_peticoes_on_conta_e_pasta_unica", unique: true, where: "pela_pasta"
    t.index ["account_id", "prazo"], name: "index_ramon_peticoes_on_account_id_and_prazo"
    t.index ["account_id", "status"], name: "index_ramon_peticoes_on_account_id_and_status"
    t.index ["contact_id"], name: "index_ramon_peticoes_on_contact_id"
  end

  create_table "ramon_programas_metas", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.date "inicio", null: false
    t.date "fim", null: false
    t.jsonb "regras", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_ramon_programas_metas_on_account_id"
  end

  create_table "ramon_reunioes", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "user_id"
    t.string "titulo"
    t.integer "duracao_segundos"
    t.string "status", default: "transcrevendo", null: false
    t.string "erro"
    t.text "transcricao"
    t.text "ata"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "lead_id"
    t.index ["account_id", "created_at"], name: "index_ramon_reunioes_on_account_id_and_created_at"
    t.index ["account_id"], name: "index_ramon_reunioes_on_account_id"
    t.index ["lead_id"], name: "index_ramon_reunioes_on_lead_id"
    t.index ["user_id"], name: "index_ramon_reunioes_on_user_id"
  end

  create_table "ramon_roteiro_passos", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.bigint "thesis_id"
    t.integer "position", default: 0, null: false
    t.string "chave", null: false
    t.string "titulo", null: false
    t.text "orientacao"
    t.string "tipo_resposta", default: "texto", null: false
    t.jsonb "opcoes", default: [], null: false
    t.string "calculadora"
    t.jsonb "calculadora_campos", default: {}, null: false
    t.jsonb "saidas", default: [], null: false
    t.boolean "edited", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "sem_perguntar", default: false, null: false
    t.index ["account_id", "chave"], name: "index_ramon_roteiro_passos_comuns_on_chave", unique: true, where: "(thesis_id IS NULL)"
    t.index ["account_id"], name: "index_ramon_roteiro_passos_on_account_id"
    t.index ["thesis_id", "chave"], name: "index_ramon_roteiro_passos_on_thesis_and_chave", unique: true, where: "(thesis_id IS NOT NULL)"
  end

  create_table "related_categories", force: :cascade do |t|
    t.bigint "category_id"
    t.bigint "related_category_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["category_id", "related_category_id"], name: "index_related_categories_on_category_id_and_related_category_id", unique: true
    t.index ["related_category_id", "category_id"], name: "index_related_categories_on_related_category_id_and_category_id", unique: true
  end

  create_table "reporting_events", force: :cascade do |t|
    t.string "name"
    t.float "value"
    t.integer "account_id"
    t.integer "inbox_id"
    t.integer "user_id"
    t.integer "conversation_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.float "value_in_business_hours"
    t.datetime "event_start_time", precision: nil
    t.datetime "event_end_time", precision: nil
    t.index ["account_id", "created_at"], name: "index_reporting_events_on_account_id_and_created_at"
    t.index ["account_id", "name", "created_at"], name: "reporting_events__account_id__name__created_at"
    t.index ["account_id", "name", "inbox_id", "created_at"], name: "index_reporting_events_for_response_distribution"
    t.index ["account_id"], name: "index_reporting_events_on_account_id"
    t.index ["conversation_id"], name: "index_reporting_events_on_conversation_id"
    t.index ["created_at"], name: "index_reporting_events_on_created_at"
    t.index ["inbox_id"], name: "index_reporting_events_on_inbox_id"
    t.index ["name"], name: "index_reporting_events_on_name"
    t.index ["user_id"], name: "index_reporting_events_on_user_id"
  end

  create_table "reporting_events_rollups", force: :cascade do |t|
    t.integer "account_id", null: false
    t.date "date", null: false
    t.string "dimension_type", null: false
    t.bigint "dimension_id", null: false
    t.string "metric", null: false
    t.bigint "count", default: 0, null: false
    t.float "sum_value", default: 0.0, null: false
    t.float "sum_value_business_hours", default: 0.0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id", "date", "dimension_type", "dimension_id", "metric"], name: "index_rollup_unique_key", unique: true
    t.index ["account_id", "dimension_type", "date"], name: "index_rollup_summary"
    t.index ["account_id", "metric", "date"], name: "index_rollup_timeseries"
  end

  create_table "shopify_custom_apps", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "shop_domain", null: false
    t.string "client_id", null: false
    t.text "client_secret", null: false
    t.text "install_url", null: false
    t.boolean "enabled", default: true, null: false
    t.integer "installation_generation", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_shopify_custom_apps_on_account_id", unique: true
    t.index ["client_id"], name: "index_shopify_custom_apps_on_client_id", unique: true
    t.index ["shop_domain"], name: "index_shopify_custom_apps_on_shop_domain", unique: true
  end

  create_table "sla_events", force: :cascade do |t|
    t.bigint "applied_sla_id", null: false
    t.bigint "conversation_id", null: false
    t.bigint "account_id", null: false
    t.bigint "sla_policy_id", null: false
    t.bigint "inbox_id", null: false
    t.integer "event_type"
    t.jsonb "meta", default: {}
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["account_id"], name: "index_sla_events_on_account_id"
    t.index ["applied_sla_id"], name: "index_sla_events_on_applied_sla_id"
    t.index ["conversation_id"], name: "index_sla_events_on_conversation_id"
    t.index ["inbox_id"], name: "index_sla_events_on_inbox_id"
    t.index ["sla_policy_id"], name: "index_sla_events_on_sla_policy_id"
  end

  create_table "sla_policies", force: :cascade do |t|
    t.string "name", null: false
    t.float "first_response_time_threshold"
    t.float "next_response_time_threshold"
    t.boolean "only_during_business_hours", default: false
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "description"
    t.float "resolution_time_threshold"
    t.index ["account_id"], name: "index_sla_policies_on_account_id"
  end

  create_table "taggings", id: :serial, force: :cascade do |t|
    t.integer "tag_id"
    t.string "taggable_type"
    t.integer "taggable_id"
    t.string "tagger_type"
    t.integer "tagger_id"
    t.string "context", limit: 128
    t.datetime "created_at", precision: nil
    t.index ["context"], name: "index_taggings_on_context"
    t.index ["tag_id", "taggable_id", "taggable_type", "context", "tagger_id", "tagger_type"], name: "taggings_idx", unique: true
    t.index ["tag_id"], name: "index_taggings_on_tag_id"
    t.index ["taggable_id", "taggable_type", "context"], name: "index_taggings_on_taggable_id_and_taggable_type_and_context"
    t.index ["taggable_id", "taggable_type", "tagger_id", "context"], name: "taggings_idy"
    t.index ["taggable_id"], name: "index_taggings_on_taggable_id"
    t.index ["taggable_type"], name: "index_taggings_on_taggable_type"
    t.index ["tagger_id", "tagger_type"], name: "index_taggings_on_tagger_id_and_tagger_type"
    t.index ["tagger_id"], name: "index_taggings_on_tagger_id"
  end

  create_table "tags", id: :serial, force: :cascade do |t|
    t.string "name"
    t.integer "taggings_count", default: 0
    t.index "lower((name)::text) gin_trgm_ops", name: "tags_name_trgm_idx", using: :gin
    t.index ["name"], name: "index_tags_on_name", unique: true
  end

  create_table "team_members", force: :cascade do |t|
    t.bigint "team_id", null: false
    t.bigint "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["team_id", "user_id"], name: "index_team_members_on_team_id_and_user_id", unique: true
    t.index ["team_id"], name: "index_team_members_on_team_id"
    t.index ["user_id"], name: "index_team_members_on_user_id"
  end

  create_table "teams", force: :cascade do |t|
    t.string "name", null: false
    t.text "description"
    t.boolean "allow_auto_assign", default: true
    t.bigint "account_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "icon", default: ""
    t.string "icon_color", default: ""
    t.index ["account_id"], name: "index_teams_on_account_id"
    t.index ["name", "account_id"], name: "index_teams_on_name_and_account_id", unique: true
  end

  create_table "theses", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.text "description"
    t.string "area"
    t.boolean "active", default: true, null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.decimal "honorario_percentual", precision: 5, scale: 2
    t.integer "honorario_n_mensalidades"
    t.integer "honorario_minimo_qtd"
    t.string "honorario_minimo_base"
    t.boolean "honorario_na_tabela", default: false, null: false
    t.string "palavras_chave", default: [], null: false, array: true
    t.string "zapsign_template_id"
    t.string "opcoes_botoes", default: "desligado", null: false
    t.boolean "passa_documentos", default: false, null: false
    t.bigint "validador_ids", default: [], null: false, array: true
    t.decimal "comissao_apto", precision: 8, scale: 2
    t.index ["account_id", "name"], name: "index_theses_on_account_id_and_name", unique: true
  end

  create_table "thesis_items", force: :cascade do |t|
    t.bigint "thesis_id", null: false
    t.string "section", null: false
    t.string "title"
    t.text "content"
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["thesis_id", "section", "position"], name: "index_thesis_items_on_thesis_id_and_section_and_position"
    t.index ["thesis_id"], name: "index_thesis_items_on_thesis_id"
  end

  create_table "triage_agents", force: :cascade do |t|
    t.bigint "account_id", null: false
    t.string "name", null: false
    t.text "description"
    t.string "area", default: "previdenciario", null: false
    t.text "system_prompt", null: false
    t.string "provider", default: "anthropic", null: false
    t.string "model", default: "claude-haiku-5-5", null: false
    t.boolean "sensitive", default: false, null: false
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "kit_system_prompt"
    t.index ["account_id", "name"], name: "index_triage_agents_on_account_id_and_name", unique: true
  end

  create_table "user_sessions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "client_id", null: false
    t.string "ip_address"
    t.string "user_agent"
    t.string "browser_name"
    t.string "browser_version"
    t.string "device_name"
    t.string "platform_name"
    t.string "platform_version"
    t.string "city"
    t.string "country"
    t.string "country_code"
    t.datetime "last_activity_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "client_id"], name: "index_user_sessions_on_user_id_and_client_id", unique: true
    t.index ["user_id"], name: "index_user_sessions_on_user_id"
  end

  create_table "users", id: :serial, force: :cascade do |t|
    t.string "provider", default: "email", null: false
    t.string "uid", default: "", null: false
    t.string "encrypted_password", default: "", null: false
    t.string "reset_password_token"
    t.datetime "reset_password_sent_at", precision: nil
    t.datetime "remember_created_at", precision: nil
    t.integer "sign_in_count", default: 0, null: false
    t.datetime "current_sign_in_at", precision: nil
    t.datetime "last_sign_in_at", precision: nil
    t.string "current_sign_in_ip"
    t.string "last_sign_in_ip"
    t.string "confirmation_token"
    t.datetime "confirmed_at", precision: nil
    t.datetime "confirmation_sent_at", precision: nil
    t.string "unconfirmed_email"
    t.string "name", null: false
    t.string "display_name"
    t.string "email"
    t.json "tokens"
    t.datetime "created_at", precision: nil, null: false
    t.datetime "updated_at", precision: nil, null: false
    t.string "pubsub_token"
    t.integer "availability", default: 0
    t.jsonb "ui_settings", default: {}
    t.jsonb "custom_attributes", default: {}
    t.string "type"
    t.text "message_signature"
    t.string "otp_secret"
    t.integer "consumed_timestep"
    t.boolean "otp_required_for_login", default: false
    t.text "otp_backup_codes"
    t.integer "device_trust_version", default: 0, null: false
    t.index ["email"], name: "index_users_on_email"
    t.index ["otp_required_for_login"], name: "index_users_on_otp_required_for_login"
    t.index ["otp_secret"], name: "index_users_on_otp_secret", unique: true
    t.index ["pubsub_token"], name: "index_users_on_pubsub_token", unique: true
    t.index ["reset_password_token"], name: "index_users_on_reset_password_token", unique: true
    t.index ["uid", "provider"], name: "index_users_on_uid_and_provider", unique: true
  end

  create_table "webhooks", force: :cascade do |t|
    t.integer "account_id"
    t.integer "inbox_id"
    t.text "url"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "webhook_type", default: 0
    t.jsonb "subscriptions", default: ["conversation_status_changed", "conversation_updated", "conversation_created", "contact_created", "contact_updated", "message_created", "message_updated", "webwidget_triggered"]
    t.string "name"
    t.string "secret"
    t.index ["account_id", "url"], name: "index_webhooks_on_account_id_and_url", unique: true
  end

  create_table "working_hours", force: :cascade do |t|
    t.bigint "inbox_id"
    t.bigint "account_id"
    t.integer "day_of_week", null: false
    t.boolean "closed_all_day", default: false
    t.integer "open_hour"
    t.integer "open_minutes"
    t.integer "close_hour"
    t.integer "close_minutes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "open_all_day", default: false
    t.index ["account_id"], name: "index_working_hours_on_account_id"
    t.index ["inbox_id"], name: "index_working_hours_on_inbox_id"
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "agente_execucoes", "accounts"
  add_foreign_key "agente_execucoes", "conversations", on_delete: :nullify
  add_foreign_key "agente_execucoes", "leads", on_delete: :nullify
  add_foreign_key "calculos", "accounts"
  add_foreign_key "calculos", "leads"
  add_foreign_key "calculos", "users"
  add_foreign_key "campaign_recipients", "accounts", on_delete: :cascade
  add_foreign_key "campaign_recipients", "campaigns", on_delete: :cascade
  add_foreign_key "campaign_recipients", "contacts", on_delete: :cascade
  add_foreign_key "campaign_recipients", "inboxes", on_delete: :cascade
  add_foreign_key "captain_faq_suggestions", "captain_assistant_responses", column: "response_id", on_delete: :nullify
  add_foreign_key "captain_tool_runs", "accounts"
  add_foreign_key "conversation_monitor_daily_usages", "accounts", on_delete: :cascade
  add_foreign_key "conversation_monitor_evaluations", "accounts", on_delete: :cascade
  add_foreign_key "conversation_monitor_evaluations", "conversation_monitors", column: "monitor_id", on_delete: :cascade
  add_foreign_key "conversation_monitor_evaluations", "conversations", on_delete: :cascade
  add_foreign_key "conversation_monitor_scans", "conversation_monitors", column: "monitor_id", on_delete: :cascade
  add_foreign_key "conversation_monitor_work_items", "accounts", on_delete: :cascade
  add_foreign_key "conversation_monitor_work_items", "conversations", on_delete: :cascade
  add_foreign_key "conversation_monitors", "accounts", on_delete: :cascade
  add_foreign_key "conversation_monitors", "users", on_delete: :nullify
  add_foreign_key "copilot_suggestions", "accounts"
  add_foreign_key "copilot_suggestions", "leads"
  add_foreign_key "data_export_batches", "data_exports", on_delete: :cascade
  add_foreign_key "data_exports", "accounts"
  add_foreign_key "data_exports", "users", column: "initiated_by_id", on_delete: :nullify
  add_foreign_key "funnel_snapshots", "lead_stages", on_delete: :nullify
  add_foreign_key "funnel_snapshots", "theses", on_delete: :nullify
  add_foreign_key "inboxes", "portals"
  add_foreign_key "lead_activities", "accounts"
  add_foreign_key "lead_activities", "leads"
  add_foreign_key "lead_activities", "users"
  add_foreign_key "lead_notes", "accounts"
  add_foreign_key "lead_notes", "leads"
  add_foreign_key "lead_notes", "users"
  add_foreign_key "lead_tasks", "users", column: "agenda_user_id", on_delete: :nullify
  add_foreign_key "lead_triages", "leads", on_delete: :cascade
  add_foreign_key "lead_triages", "triage_agents", on_delete: :nullify
  add_foreign_key "leads", "theses", on_delete: :nullify
  add_foreign_key "portal_assinaturas", "portal_clientes"
  add_foreign_key "portal_clientes", "accounts"
  add_foreign_key "portal_envios", "portal_clientes"
  add_foreign_key "ramon_conteudo_eventos", "accounts", on_delete: :cascade
  add_foreign_key "ramon_conteudo_slots", "accounts", on_delete: :cascade
  add_foreign_key "ramon_conteudo_temas", "accounts", on_delete: :cascade
  add_foreign_key "ramon_conteudo_teses", "accounts", on_delete: :cascade
  add_foreign_key "ramon_fatores_trimestre", "accounts"
  add_foreign_key "ramon_fatores_trimestre", "users"
  add_foreign_key "ramon_funil_acoes", "accounts", on_delete: :cascade
  add_foreign_key "ramon_funil_acoes", "leads", on_delete: :cascade
  add_foreign_key "ramon_funil_acoes", "users", column: "desfeita_por_id", on_delete: :nullify
  add_foreign_key "ramon_google_agendas", "accounts", on_delete: :cascade
  add_foreign_key "ramon_google_agendas", "users", on_delete: :cascade
  add_foreign_key "ramon_ig_comentarios", "accounts", on_delete: :cascade
  add_foreign_key "ramon_ig_regras_dm", "accounts", on_delete: :cascade
  add_foreign_key "ramon_ig_seguidores_dia", "accounts", on_delete: :cascade
  add_foreign_key "ramon_marketing_custos", "accounts", on_delete: :cascade
  add_foreign_key "ramon_marketing_custos", "theses", on_delete: :nullify
  add_foreign_key "ramon_marketing_metas", "accounts", on_delete: :cascade
  add_foreign_key "ramon_meta_eventos", "accounts", on_delete: :cascade
  add_foreign_key "ramon_meta_eventos", "leads", on_delete: :cascade
  add_foreign_key "ramon_meta_gastos", "accounts", on_delete: :cascade
  add_foreign_key "ramon_pastas_prontas", "accounts", on_delete: :cascade
  add_foreign_key "ramon_pastas_prontas", "users", column: "responsavel_id", on_delete: :nullify
  add_foreign_key "ramon_peca_destinos", "ramon_pecas", column: "peca_id", on_delete: :cascade
  add_foreign_key "ramon_peca_notas", "accounts", on_delete: :cascade
  add_foreign_key "ramon_peca_notas", "ramon_conteudo_slots", column: "slot_id", on_delete: :cascade
  add_foreign_key "ramon_peca_notas", "ramon_pecas", column: "peca_id", on_delete: :cascade
  add_foreign_key "ramon_peca_notas", "users", on_delete: :nullify
  add_foreign_key "ramon_peca_versoes", "ramon_conteudo_slots", column: "slot_id", on_delete: :cascade
  add_foreign_key "ramon_peca_versoes", "ramon_pecas", column: "peca_id", on_delete: :cascade
  add_foreign_key "ramon_peca_versoes", "users", on_delete: :nullify
  add_foreign_key "ramon_pecas", "accounts"
  add_foreign_key "ramon_pecas", "ramon_conteudo_slots", column: "slot_id", on_delete: :nullify
  add_foreign_key "ramon_pecas", "ramon_pecas", column: "mae_id", on_delete: :cascade
  add_foreign_key "ramon_programas_metas", "accounts"
  add_foreign_key "ramon_reunioes", "accounts"
  add_foreign_key "ramon_reunioes", "leads"
  add_foreign_key "ramon_reunioes", "users"
  add_foreign_key "shopify_custom_apps", "accounts"
  add_foreign_key "thesis_items", "theses", on_delete: :cascade
  add_foreign_key "user_sessions", "users"

  create_view "bi_leads", sql_definition: <<-SQL
      SELECT l.id,
      l.account_id,
      l.contact_id,
      l.conversation_id,
      l.created_at,
      l.won_at,
      l.lost_at,
      l.lost_reason,
      l.value,
      l.benefit_monthly_value,
      l.source,
      COALESCE(l.channel, 'outro'::character varying) AS channel,
      l.thesis_id,
      t.name AS thesis_name,
      s.id AS stage_id,
      s.name AS stage_name,
      s.probability AS stage_probability,
      s.is_won,
      s.is_lost,
      (l.custom_attributes #>> '{utm,utm_campaign}'::text[]) AS utm_campaign,
      (l.custom_attributes #>> '{valor_estimado,origem}'::text[]) AS valor_origem,
      COALESCE((l.custom_attributes #>> '{meta_referral,source_id}'::text[]),
          CASE
              WHEN (((l.custom_attributes #>> '{utm,utm_source}'::text[]) = 'meta'::text) AND ((l.custom_attributes #>> '{utm,utm_content}'::text[]) ~ '^[0-9]+$'::text)) THEN (l.custom_attributes #>> '{utm,utm_content}'::text[])
              ELSE NULL::text
          END) AS meta_ad_id,
      (l.custom_attributes #>> '{meta_referral,source_type}'::text[]) AS meta_source_type,
      ((l.custom_attributes #>> '{meta_referral,ctwa_clid}'::text[]) IS NOT NULL) AS veio_de_anuncio_whatsapp
     FROM ((leads l
       LEFT JOIN theses t ON ((t.id = l.thesis_id)))
       LEFT JOIN lead_stages s ON ((s.id = l.lead_stage_id)))
    WHERE ((l.source)::text IS DISTINCT FROM 'calculo-advbox'::text);
  SQL
  create_view "bi_stage_transitions", sql_definition: <<-SQL
      SELECT la.lead_id,
      b.account_id,
      la.from_value,
      la.to_value,
      la.created_at
     FROM (lead_activities la
       JOIN bi_leads b ON ((b.id = la.lead_id)))
    WHERE ((la.kind)::text = 'stage_changed'::text);
  SQL
  create_view "bi_ia_rascunhos", sql_definition: <<-SQL
      WITH notas AS (
           SELECT m.id AS nota_id,
              m.account_id,
              m.conversation_id,
              m.inbox_id,
              m.created_at AS criado_em
             FROM messages m
            WHERE ((m.private = true) AND ((m.sender_type)::text = 'Captain::Assistant'::text) AND ((m.content)::text ~~ 'RASCUNHO (revisar antes de enviar):%'::text))
          )
   SELECT n.nota_id,
      n.account_id,
      n.conversation_id,
      n.inbox_id,
      n.criado_em,
      COALESCE(e.desfecho,
          CASE
              WHEN (EXISTS ( SELECT 1
                 FROM messages i
                WHERE ((i.conversation_id = n.conversation_id) AND (i.message_type = 0) AND (i.created_at > n.criado_em)))) THEN 'sem_resposta'::text
              ELSE 'pendente'::text
          END) AS desfecho,
      e.mensagem_id,
      round((EXTRACT(epoch FROM (e.enviada_em - n.criado_em)) / 60.0), 1) AS minutos_ate_envio
     FROM (notas n
       LEFT JOIN LATERAL ( SELECT m.id AS mensagem_id,
              m.created_at AS enviada_em,
              ((((m.content_attributes #>> '{}'::text[]))::jsonb -> 'ramon_rascunho_ia'::text) ->> 'desfecho'::text) AS desfecho
             FROM messages m
            WHERE ((m.conversation_id = n.conversation_id) AND (m.created_at >= n.criado_em) AND ((((((m.content_attributes #>> '{}'::text[]))::jsonb -> 'ramon_rascunho_ia'::text) ->> 'nota_id'::text))::bigint = n.nota_id))
            ORDER BY m.created_at
           LIMIT 1) e ON (true));
  SQL
  create_view "bi_ia_conversas", sql_definition: <<-SQL
      WITH base AS (
           SELECT c.id AS conversation_id,
              c.account_id,
              c.inbox_id,
              MIN(
                  CASE
                      WHEN (m.message_type = 0) THEN m.created_at
                      ELSE NULL::timestamp without time zone
                  END) AS iniciada_em,
              MIN(
                  CASE
                      WHEN ((m.message_type = 1) AND (m.private = false)) THEN m.created_at
                      ELSE NULL::timestamp without time zone
                  END) AS primeira_resposta_em,
              COUNT(*) FILTER (WHERE (((m.content_attributes #>> '{}'::text[]))::jsonb ? 'ramon_piloto'::text)) AS pilotos_enviados,
              COUNT(*) FILTER (WHERE ((m.private = true) AND ((m.sender_type)::text = 'Captain::Assistant'::text) AND ((m.content)::text ~~ 'RASCUNHO (revisar antes de enviar):%'::text))) AS rascunhos,
              COUNT(*) FILTER (WHERE (((m.content_attributes #>> '{}'::text[]))::jsonb ? 'ramon_rascunho_ia'::text)) AS rascunhos_usados
             FROM (conversations c
               JOIN messages m ON ((m.conversation_id = c.id)))
            GROUP BY c.id, c.account_id, c.inbox_id
          )
      SELECT b.conversation_id,
      b.account_id,
      b.inbox_id,
      b.iniciada_em,
      b.primeira_resposta_em,
          CASE
              WHEN (b.primeira_resposta_em >= b.iniciada_em) THEN round((EXTRACT(epoch FROM (b.primeira_resposta_em - b.iniciada_em)) / 60.0), 1)
              ELSE NULL::numeric
          END AS minutos_primeira_resposta,
      ((b.pilotos_enviados + b.rascunhos_usados) > 0) AS com_ia,
      b.pilotos_enviados,
      b.rascunhos,
      b.rascunhos_usados,
      ( SELECT COUNT(*) AS count
             FROM reporting_events r
            WHERE ((r.conversation_id = b.conversation_id) AND ((r.name)::text = 'conversation_bot_handoff'::text))) AS handoffs
     FROM base b
    WHERE (b.iniciada_em IS NOT NULL);
  SQL
  create_view "bi_roteiro", sql_definition: <<-SQL
      SELECT l.id AS lead_id,
      l.account_id,
      l.conversation_id,
      l.created_at AS lead_criado_em,
      (l.custom_attributes ? 'roteiro'::text) AS em_roteiro,
      ((l.custom_attributes #>> '{roteiro,tese_id}'::text[]))::bigint AS thesis_id,
      t.name AS thesis_name,
      (l.custom_attributes #>> '{roteiro,passo}'::text[]) AS passo_atual,
      (l.custom_attributes #>> '{roteiro,desfecho}'::text[]) AS desfecho,
      (l.custom_attributes #>> '{roteiro,motivo}'::text[]) AS motivo,
      (l.custom_attributes #>> '{roteiro,decisivo}'::text[]) AS passo_decisivo,
      (COALESCE(((l.custom_attributes #>> '{roteiro,aguarda_equipe}'::text[]))::boolean, false) AND (l.lost_at IS NULL)) AS aguarda_equipe,
      r.respondidos,
      r.iniciado_em,
      r.ultima_resposta_em,
      (c.custom_attributes ->> 'ia_pausa'::text) AS modo,
      (c.custom_attributes #>> '{copiloto_limite,limite}'::text[]) AS limite_atingido,
      ((c.custom_attributes #>> '{copiloto_limite,em}'::text[]))::timestamp with time zone AS limite_em,
      (c.custom_attributes #>> '{copiloto_limite,motivo}'::text[]) AS limite_motivo,
      (l.custom_attributes ->> 'roteiro_opcoes'::text) AS opcoes_grupo
     FROM (((leads l
       LEFT JOIN theses t ON ((t.id = ((l.custom_attributes #>> '{roteiro,tese_id}'::text[]))::bigint)))
       LEFT JOIN conversations c ON ((c.id = l.conversation_id)))
       CROSS JOIN LATERAL ( SELECT count(*) AS respondidos,
              min(((e.v ->> 'em'::text))::timestamp with time zone) AS iniciado_em,
              max(((e.v ->> 'em'::text))::timestamp with time zone) AS ultima_resposta_em
             FROM jsonb_each(COALESCE((l.custom_attributes #> '{roteiro,respostas}'::text[]), '{}'::jsonb)) e(chave, v)) r)
    WHERE ((l.custom_attributes ? 'roteiro'::text) OR (c.custom_attributes ? 'copiloto_limite'::text));
  SQL
  create_view "bi_meta_gastos", sql_definition: <<-SQL
      SELECT account_id,
      data,
      ad_id,
      ad_name,
      campaign_id,
      campaign_name,
      spend,
      impressions,
      clicks,
      adset_id,
      adset_name,
      objetivo,
      conversas,
      leads_meta,
      origem
     FROM ramon_meta_gastos;
  SQL
  create_view "bi_meta_eventos", sql_definition: <<-SQL
      SELECT account_id,
      lead_id,
      evento,
      status,
      erro,
      ocorrido_em,
      enviado_em
     FROM ramon_meta_eventos;
  SQL
  create_view "bi_marketing_custos", sql_definition: <<-SQL
      SELECT c.id,
      c.account_id,
      c.data,
      c.valor,
      c.categoria,
      c.thesis_id,
      t.name AS thesis_name,
      c.observacao
     FROM (ramon_marketing_custos c
       LEFT JOIN theses t ON ((t.id = c.thesis_id)));
  SQL
  create_view "bi_marketing_metas", sql_definition: <<-SQL
      SELECT account_id,
      mes,
      metrica,
      valor
     FROM ramon_marketing_metas
    WHERE ativa;
  SQL
  create_view "bi_pecas", sql_definition: <<-SQL
      SELECT id,
      account_id,
      tipo,
      tese,
      gancho,
      status,
      COALESCE(agendado_para, updated_at) AS publicado_em,
      permalink,
      alcance,
      salvamentos,
      compartilhamentos,
      curtidas,
      comentarios,
      metricas_em,
      trial,
      mae_id
     FROM ramon_pecas
    WHERE ((status)::text = 'publicado'::text);
  SQL
  create_view "bi_ig_seguidores_dia", sql_definition: <<-SQL
      SELECT account_id,
      data,
      (EXTRACT(isodow FROM data))::integer AS dia_semana,
      seguiram,
      deixaram,
      (seguiram - deixaram) AS saldo,
      ( SELECT string_agg(DISTINCT (
                  CASE
                      WHEN p.trial THEN 'trial_reel'::character varying
                      ELSE p.tipo
                  END)::text, ', '::text) AS string_agg
             FROM ramon_pecas p
            WHERE ((p.account_id = s.account_id) AND ((p.status)::text = 'publicado'::text) AND (p.mae_id IS NULL) AND ((((COALESCE(p.agendado_para, p.updated_at) AT TIME ZONE 'UTC'::text) AT TIME ZONE 'America/Sao_Paulo'::text))::date = s.data))) AS formatos
     FROM ramon_ig_seguidores_dia s;
  SQL
  create_trigger("accounts_after_insert_row_tr", :generated => true, :compatibility => 1).
      on("accounts").
      after(:insert).
      for_each(:row) do
    "execute format('create sequence IF NOT EXISTS conv_dpid_seq_%s', NEW.id);"
  end

  create_trigger("conversations_before_insert_row_tr", :generated => true, :compatibility => 1).
      on("conversations").
      before(:insert).
      for_each(:row) do
    "NEW.display_id := nextval('conv_dpid_seq_' || NEW.account_id);"
  end

  create_trigger("camp_dpid_before_insert", :generated => true, :compatibility => 1).
      on("accounts").
      name("camp_dpid_before_insert").
      after(:insert).
      for_each(:row) do
    "execute format('create sequence IF NOT EXISTS camp_dpid_seq_%s', NEW.id);"
  end

  create_trigger("campaigns_before_insert_row_tr", :generated => true, :compatibility => 1).
      on("campaigns").
      before(:insert).
      for_each(:row) do
    "NEW.display_id := nextval('camp_dpid_seq_' || NEW.account_id);"
  end

  create_trigger("audits_somente_inclusao", :generated => true, :compatibility => 1).
      on("audits").
      before(:update, :delete).
      for_each(:row) do
    <<-SQL_ACTIONS
IF TG_OP = 'UPDATE'
   AND current_setting('ramon.redacao_lgpd', true) = 'on'
   AND (to_jsonb(NEW) - 'audited_changes') = (to_jsonb(OLD) - 'audited_changes') THEN
  RETURN NEW;
END IF;
RAISE EXCEPTION 'Registro de ações: audits é somente-inclusão (% bloqueado no id %)', TG_OP, OLD.id
  USING HINT = 'A trilha fica guardada por 5 anos (LGPD). Só a redação LGPD do anonimizador reescreve audited_changes.';
    SQL_ACTIONS
  end

end
