Rails.application.routes.draw do
  # AUTH STARTS
  mount_devise_token_auth_for 'User', at: 'auth', controllers: {
    confirmations: 'devise_overrides/confirmations',
    passwords: 'devise_overrides/passwords',
    sessions: 'devise_overrides/sessions',
    token_validations: 'devise_overrides/token_validations',
    omniauth_callbacks: 'devise_overrides/omniauth_callbacks'
  }, via: [:get, :post]

  post 'resend_confirmation', to: 'auth/resend_confirmations#create'

  ## renders the frontend paths only if its not an api only server
  if ActiveModel::Type::Boolean.new.cast(ENV.fetch('CW_API_ONLY_SERVER', false))
    root to: 'api#index'
  else
    root to: 'dashboard#index'

    get '/app', to: 'dashboard#index'
    get '/app/*params', to: 'dashboard#index'
    get '/app/accounts/:account_id/settings/inboxes/new/twitter', to: 'dashboard#index', as: 'app_new_twitter_inbox'
    get '/app/accounts/:account_id/settings/inboxes/new/microsoft', to: 'dashboard#index', as: 'app_new_microsoft_inbox'
    get '/app/accounts/:account_id/settings/inboxes/new/instagram', to: 'dashboard#index', as: 'app_new_instagram_inbox'
    get '/app/accounts/:account_id/settings/inboxes/new/tiktok', to: 'dashboard#index', as: 'app_new_tiktok_inbox'
    get '/app/accounts/:account_id/settings/inboxes/new/:inbox_id/agents', to: 'dashboard#index', as: 'app_twitter_inbox_agents'
    get '/app/accounts/:account_id/settings/inboxes/new/:inbox_id/agents', to: 'dashboard#index', as: 'app_email_inbox_agents'
    get '/app/accounts/:account_id/settings/inboxes/new/:inbox_id/agents', to: 'dashboard#index', as: 'app_instagram_inbox_agents'
    get '/app/accounts/:account_id/settings/inboxes/new/:inbox_id/agents', to: 'dashboard#index', as: 'app_tiktok_inbox_agents'
    get '/app/accounts/:account_id/settings/inboxes/:inbox_id', to: 'dashboard#index', as: 'app_instagram_inbox_settings'
    get '/app/accounts/:account_id/settings/inboxes/:inbox_id', to: 'dashboard#index', as: 'app_tiktok_inbox_settings'
    get '/app/accounts/:account_id/settings/inboxes/:inbox_id', to: 'dashboard#index', as: 'app_email_inbox_settings'
    get '/app/accounts/:account_id/onboarding/inbox-setup', to: 'dashboard#index', as: 'app_onboarding_inbox_setup'

    resource :widget, only: [:show]
    namespace :survey do
      resources :responses, only: [:show]
    end
    resource :slack_uploads, only: [:show]
  end

  get '/health', to: 'health#show'
  get '/api', to: 'api#index'
  namespace :api, defaults: { format: 'json' } do
    namespace :v1 do
      # ----------------------------------
      # start of account scoped api routes
      resources :accounts, only: [:create, :show, :update] do
        member do
          post :update_active_at
          get :cache_keys
        end

        scope module: :accounts do
          namespace :actions do
            resource :contact_merge, only: [:create]
          end
          resource :bulk_actions, only: [:create]
          resource :onboarding, only: [:update] do
            get :help_center_generation
          end
          resources :agents, only: [:index, :create, :update, :destroy] do
            post :bulk_create, on: :collection
          end
          namespace :captain do
            resource :preferences, only: [:show, :update]
            resources :assistants do
              member do
                post :playground
                get :buscar_faq
                get :texto_final
              end
              collection do
                get :tools
                get :stats
              end
              resources :inboxes, only: [:index, :create, :destroy], param: :inbox_id
              resources :scenarios do
                post :restaurar, on: :member # ramon (IA-02): Desfazer
              end
              # ramon (Etapa Documentos): imagens do passo a passo, uma por tema
              resources :passos_a_passo, only: [:index, :create, :destroy], param: :tema
              # ramon: Casos de teste da IA
              resources :ia_casos, only: [:index, :create, :update, :destroy] do
                post :restaurar, on: :member # Desfazer (IA-02)
              end
              resources :ia_rodadas, only: [:index, :show, :create] do
                patch :noturno, on: :collection
              end
            end
            resources :assistant_responses
            resources :ferramentas, only: [:index]
            resources :bulk_actions, only: [:create]
            resources :copilot_threads, only: [:index, :create] do
              resources :copilot_messages, only: [:index, :create]
            end
            resources :custom_tools do
              post :test, on: :collection
            end
            resources :documents, only: [:index, :show, :create, :destroy] do
              post :sync, on: :member
            end
            resource :tasks, only: [], controller: 'tasks' do
              post :rewrite
              post :summarize
              post :reply_suggestion
              post :label_suggestion
              post :follow_up
              post :advbox
            end
          end
          resource :saml_settings, only: [:show, :create, :update, :destroy]
          resources :agent_bots, only: [:index, :create, :show, :update, :destroy] do
            delete :avatar, on: :member
            post :reset_access_token, on: :member
            post :reset_secret, on: :member
          end
          resources :contact_inboxes, only: [] do
            collection do
              post :filter
            end
          end
          resources :assignable_agents, only: [:index]
          resource :audit_logs, only: [:show]
          resources :callbacks, only: [] do
            collection do
              post :register_facebook_page
              get :register_facebook_page
              post :facebook_pages
              post :reauthorize_page
            end
          end
          resources :canned_responses, only: [:index, :create, :update, :destroy]
          resources :automation_rules, only: [:index, :create, :show, :update, :destroy] do
            post :clone
          end
          resources :macros, only: [:index, :create, :show, :update, :destroy] do
            post :execute, on: :member
          end
          resources :sla_policies, only: [:index, :create, :show, :update, :destroy]
          resources :custom_roles, only: [:index, :create, :show, :update, :destroy]
          resources :agent_capacity_policies, only: [:index, :create, :show, :update, :destroy] do
            scope module: :agent_capacity_policies do
              resources :users, only: [:index, :create, :destroy]
              resources :inbox_limits, only: [:create, :update, :destroy]
            end
          end
          resources :campaigns, only: [:index, :create, :show, :update, :destroy]
          resources :dashboard_apps, only: [:index, :show, :create, :update, :destroy]
          namespace :channels do
            resource :twilio_channel, only: [:create]
          end
          resources :conversations, only: [:index, :create, :show, :update, :destroy] do
            collection do
              get :meta
              get :search
              get :unread_counts, to: 'conversations/unread_counts#index'
              post :filter
            end
            scope module: :conversations do
              resources :messages, only: [:index, :create, :destroy, :update] do
                member do
                  post :translate
                  post :retry
                end
              end
              resources :assignments, only: [:create]
              resources :labels, only: [:create, :index]
              resource :participants, only: [:show, :create, :update, :destroy]
              resource :direct_uploads, only: [:create]
              resource :draft_messages, only: [:show, :update, :destroy]
              resource :ramon_copilot, only: [:create], controller: 'ramon_copilot'
              # ramon: "Virar FAQ" numa resposta da conversa (Inteligência A4 — I-X1)
              resources :faqs, only: [:create] if ChatwootApp.enterprise?
            end
            member do
              post :mute
              post :unmute
              post :transcript
              post :toggle_status
              post :toggle_priority
              post :toggle_typing_status
              post :update_last_seen
              post :unread
              post :custom_attributes
              get :attachments
              get :inbox_assistant
              get :reporting_events if ChatwootApp.enterprise?
            end
          end

          resources :search, only: [:index] do
            collection do
              get :conversations
              get :messages
              get :contacts
              get :articles
              get :leads
            end
          end

          resources :companies, only: [:index, :show, :create, :update, :destroy] do
            collection do
              get :search
            end
            member do
              post :destroy_custom_attributes
              delete :avatar
            end
            scope module: :companies do
              resources :contacts, only: [:index, :create, :destroy] do
                collection do
                  get :search
                end
              end
              resources :conversations, only: [:index]
              resources :notes, only: [:index]
            end
          end
          resources :contacts, only: [:index, :show, :update, :create, :destroy] do
            collection do
              get :active
              get :search
              post :filter
              post :import
              post :export
            end
            member do
              get :contactable_inboxes
              post :destroy_custom_attributes
              delete :avatar
            end
            scope module: :contacts do
              resources :conversations, only: [:index]
              resources :contact_inboxes, only: [:create]
              resources :labels, only: [:create, :index]
              resources :notes
              get :attachments, to: 'attachments#index'
              post :call, on: :member, to: 'calls#create' if ChatwootApp.enterprise?
            end
          end
          resources :csat_survey_responses, only: [:index] do
            collection do
              get :metrics
              get :download
            end
            member do
              patch :update if ChatwootApp.enterprise?
            end
          end
          resources :applied_slas, only: [:index] do
            collection do
              get :metrics
              get :download
            end
          end
          resources :reporting_events, only: [:index] if ChatwootApp.enterprise?

          if ChatwootApp.enterprise?
            resources :whatsapp_calls, only: [:show] do
              member do
                post :accept
                post :reject
                post :terminate
                post :upload_recording
              end
              collection do
                post :initiate
              end
            end
          end

          resources :custom_attribute_definitions, only: [:index, :show, :create, :update, :destroy]
          resources :custom_filters, only: [:index, :show, :create, :update, :destroy]
          resources :inboxes, only: [:index, :show, :create, :update, :destroy] do
            get :assignable_agents, on: :member
            get :campaigns, on: :member
            get :agent_bot, on: :member
            post :set_agent_bot, on: :member
            delete :avatar, on: :member
            post :sync_templates, on: :member
            get :health, on: :member
            post :register_webhook, on: :member
            post :reset_secret, on: :member
            if ChatwootApp.enterprise?
              resource :conference, only: %i[create destroy], controller: 'conference' do
                get :token, on: :member
              end
              post :enable_whatsapp_calling, on: :member
              post :disable_whatsapp_calling, on: :member
              post :set_inbound_calls, on: :member
            end

            resource :csat_template, only: [:show, :create], controller: 'inbox_csat_templates' do
              post :analyze, on: :collection
            end
            resources :message_templates, only: [:create], controller: 'inbox_message_templates'
          end

          resources :inbox_members, only: [:create, :show], param: :inbox_id do
            collection do
              delete :destroy
              patch :update
            end
          end
          resources :labels, only: [:index, :show, :create, :update, :destroy]
          resource :lead_config, only: [:show], controller: 'lead_config'
          resource :ramon_dashboard, only: [:show], controller: 'ramon_dashboard'
          resource :ramon_esteira, only: [:show], controller: 'ramon_esteira' do
            post :done
            post :snooze
            delete :desfazer # HJ-12
          end
          resource :ramon_calculos, only: [], controller: 'ramon_calculos' do
            get :advbox_customers
            post :criar_caso
            post :rascunho
          end
          resources :ramon_reunioes, only: [:index, :show, :create, :update, :destroy], controller: 'ramon_reunioes' do
            member { post :reprocessar }
          end
          resource :ramon_equipe, only: [:show], controller: 'ramon_equipe' do
            post :conversa
            get :participantes
            post :reacao
          end
          resources :ramon_chegadas, only: [:index, :create], controller: 'ramon_chegadas' do
            member { post :responder }
            collection do
              get :agenda
              get :meu_dia
            end
          end
          resources :ramon_peticoes, only: [:index, :show, :create, :update, :destroy], controller: 'ramon_peticoes' do
            member do
              post :arquivos
              post :arquivos_drive
              patch 'arquivos/:arquivo_id', action: :atualizar_arquivo
              delete 'arquivos/:arquivo_id', action: :remover_arquivo
              get 'arquivos/:arquivo_id/baixar', action: :baixar
              patch :ordem
              post :registrar_protocolo
              post :reler_pasta
              post :confirmar
            end
            collection do
              get :drive
              get :drive_busca
              get :processos
              get :pastas_prontas
              post :pela_pasta
            end
          end
          resources :ramon_conteudo, only: [:index, :show], controller: 'ramon_conteudo' do
            member do
              post :aprovar
              post :reprovar
              patch :atualizar_legenda
              post :refazer
              post :agendar
              post :publicar_agora
              post :cancelar_agendamento
              post :tentar_de_novo
              patch :facebook
              post :facebook_tentar
              post :voltar_prontas
              post :marcar_publicada
              post :pedir_blog
              delete :pedir_blog, action: :cancelar_blog
              get :notas
              post :notas, action: :criar_nota
              get :versoes
              post :revisao_link
            end
          end
          resources :ramon_calendario, only: [:index, :update], controller: 'ramon_calendario' do
            member do
              post :aprovar_roteiro
              post :marcar_gravado
              get :notas
              post :notas, action: :criar_nota
              get :versoes
              post :revisao_link
            end
            collection do
              post :importar
            end
          end
          resources :ramon_temas, only: [:index, :create, :update, :destroy], controller: 'ramon_temas'
          resources :ramon_conteudo_teses, only: [:index, :create, :update, :destroy], controller: 'ramon_conteudo_teses'
          resources :ramon_ig_comentarios, only: [:index], controller: 'ramon_ig_comentarios' do
            member do
              post :responder, action: :responder_comentario
              post :direct
              post :esconder
            end
          end
          resources :ramon_ig_regras_dm, only: [:create, :update, :destroy], controller: 'ramon_ig_regras_dm'
          resources :ramon_planner, only: [:index], controller: 'ramon_planner' do
            collection do
              get :instagram
              post :vincular
              post :desvincular
              post :eventos, action: :criar_evento
              patch 'eventos/:evento_id', action: :atualizar_evento
              delete 'eventos/:evento_id', action: :apagar_evento
            end
          end
          resources :portal_clientes, only: [:index, :show, :create, :update, :destroy], controller: 'portal_clientes' do
            member do
              post :convidar
              post :assinatura
              post :suspender
              post :reativar
              post :cancelar_assinatura
            end
          end
          resources :calculos, only: [:index, :destroy] do
            member do
              post :reabrir
              post :vincular
            end
          end
          resources :ramon_lead_imports, only: [:create, :show]
          resource :ramon_prescription_radar, only: [:show], controller: 'ramon_prescription_radar' do
            post :resgate
          end
          resource :ramon_pos_venda, only: [:show], controller: 'ramon_pos_venda'
          resource :ramon_watchdog, only: [:show], controller: 'ramon_watchdog'
          resource :ramon_painel_agentes, only: [:show], controller: 'ramon_painel_agentes'
          resources :ramon_aprovacoes_agente, only: [:index, :update], controller: 'ramon_aprovacoes_agente'
          resource :ramon_inteligencia, only: [:show], controller: 'ramon_inteligencia'
          resources :ramon_fluxos, only: [:index, :show, :create, :update, :destroy], controller: 'ramon_fluxos' do
            member do
              post :publicar
              post :ensaio
              post :rodar
            end
            collection do
              get :opcoes_advbox
            end
            resources :execucoes, only: [:index, :show], controller: 'ramon_fluxo_execucoes'
          end
          resource :ramon_relatorios, only: [:show], controller: 'ramon_relatorios'
          resource :ramon_bi, only: [:show, :update], controller: 'ramon_bi'
          resource :ramon_marketing, only: [:show], controller: 'ramon_marketing' do
            post :custos, action: :criar_custo
            delete 'custos/:custo_id', action: :remover_custo
            post :importar_gasto
            post :importar_metas
            put :metas_ativas
            patch 'metas/:meta_id', action: :editar_meta
            delete :metas, action: :apagar_metas
          end
          resources :lead_aptos, only: [:index], controller: 'lead_apto' do
            post :validar_lote, on: :collection
          end
          resource :ramon_extrato, only: [:show], controller: 'ramon_extrato' do
            put :meta
            get :programas
            post :programa
          end
          resource :ramon_painel_time, only: [:show], controller: 'ramon_painel_time'
          # Link só de leitura da TV (admin gera/revoga; RS-22)
          resource :ramon_tv_link, only: [:show, :create, :destroy], controller: 'ramon_tv_link'
          resource :ramon_sla, only: [:show], controller: 'ramon_sla'
          resources :ramon_registro_acoes, only: [:index], controller: 'ramon_registro_acoes'
          resource :ramon_quem_ve, only: [:show], controller: 'ramon_quem_ve'
          resources :ramon_conferencia_fases, only: [:index, :update], controller: 'ramon_conferencia_fases' do
            post :aplicar, on: :collection
          end
          resources :captain_tool_runs, only: [:index]
          resources :ramon_agente_execucoes, only: [:index], controller: 'ramon_agente_execucoes'
          resources :ramon_ia_rascunhos, only: [:index], controller: 'ramon_ia_rascunhos'
          resources :ramon_automacoes_execucoes, only: [:index], controller: 'ramon_automacoes_execucoes'
          resource :ramon_ia_uso, only: [:show], controller: 'ramon_ia_uso'
          resource :ramon_ia_atendimento, only: [:show, :update], controller: 'ramon_ia_atendimento' do
            post :desfazer
          end
          get 'ramon_ia_conversas/:conversation_id', to: 'ramon_ia_conversas#show'
          get 'ramon_andamento/:conversation_id', to: 'ramon_andamento#show'
          get 'ramon_andamento/:conversation_id/clientes', to: 'ramon_andamento#clientes'
          get 'ramon_andamento/:conversation_id/cliente', to: 'ramon_andamento#cliente'
          post 'ramon_andamento/:conversation_id/cpf', to: 'ramon_andamento#cpf'
          resource :ramon_google_agenda, only: [:show, :destroy], controller: 'ramon_google_agenda' do
            post :autorizacao
          end
          get 'ramon_agenda/google', to: 'ramon_agenda#google'
          get 'contacts/:contact_id/linha_da_vida', to: 'linha_da_vida#show'
          get 'contacts/:contact_id/titular_export', to: 'titular_exports#show'
          resources :leads, only: [:index, :show, :create, :update, :destroy] do
            collection do
              post :for_conversation
              post :encaminhar_comercial
              get :zapsign_templates, to: 'lead_zapsign#templates'
              get :zapsign_cep, to: 'lead_zapsign#cep'
            end
            member do
              get :dossie, to: 'lead_dossies#show'
              post :dossie_entregue, to: 'lead_dossies#entregue'
              post :portal_link
              get :horarios_livres
              post :follow_up_draft
              post :reuniao
              get :roteiro, to: 'lead_roteiros#show'
              post :reabrir_roteiro, to: 'lead_roteiros#reabrir'
              post :apto, to: 'lead_apto#create'
            end
            resources :activities, only: [:index], controller: 'lead_activities'
            resources :funil_acoes, only: [] do
              post :desfazer, on: :member
            end
            resources :notes, only: [:index, :create], controller: 'lead_notes'
            resources :tasks, only: [:index, :create, :update, :destroy], controller: 'lead_tasks' do
              member { post :complete }
            end
            resources :triages, only: [:index, :create], controller: 'lead_triages' do
              member do
                post :kit
              end
            end
            resource :simulacao, only: [:create], controller: 'lead_simulacoes'
            resource :painel, only: [:create], controller: 'lead_paineis'
            resource :elegibilidade, only: [:create], controller: 'lead_elegibilidades'
            resource :pensao, only: [:create], controller: 'lead_pensoes'
            resource :maternidade, only: [:create], controller: 'lead_maternidades'
            resource :planejamento, only: [:create], controller: 'lead_planejamentos' do
              post :gerar
              get :geracao
              get :arquivo
            end
            resource :colheita, only: [:create], controller: 'lead_colheitas'
            resource :cnis, only: [:show, :create, :update, :destroy], controller: 'lead_cnis'
            resource :liquidacao, only: [:create], controller: 'lead_liquidacoes' do
              post :pdf
            end
            resource :zapsign, only: [:create], controller: 'lead_zapsign' do
              get :preview
              put :dados
            end
            resource :reuniao_agendada, only: [:create, :update, :destroy], controller: 'lead_reunioes_agendadas'
          end
          resources :lead_tasks, only: [:index], as: :account_lead_tasks
          resources :copilot_suggestions, only: [:index] do
            collection { post :apply_all }
            member do
              post :apply
              post :dismiss
            end
          end
          resources :lead_stages, only: [:create, :update, :destroy] do
            collection { post :reorder }
          end
          resources :theses, except: [:new, :edit] do
            collection { post :reorder }
            resources :thesis_items, only: [:create, :update, :destroy] do
              collection { post :reorder }
            end
          end
          resources :roteiro_passos, only: [:index, :create, :update, :destroy] do
            collection { post :reorder }
          end
          resources :triage_agents, except: [:new, :edit]
          resources :lead_priorities, only: [:create, :update, :destroy] do
            collection { post :reorder }
          end
          resources :lost_reasons, only: [:index, :create, :update, :destroy] do
            collection { post :reorder }
            member { post :fundir }
          end

          resources :notifications, only: [:index, :update, :destroy] do
            collection do
              post :read_all
              get :unread_count
              post :destroy_all
            end
            member do
              post :snooze
              post :unread
            end
          end
          resource :notification_settings, only: [:show, :update]

          resources :teams do
            resources :team_members, only: [:index, :create] do
              collection do
                delete :destroy
                patch :update
              end
            end
          end

          # Assignment V2 Routes
          resources :assignment_policies do
            resources :inboxes, only: [:index, :create, :destroy], module: :assignment_policies
          end

          resources :inboxes, only: [] do
            resource :assignment_policy, only: [:show, :create, :destroy], module: :inboxes
          end

          namespace :twitter do
            resource :authorization, only: [:create]
          end

          namespace :microsoft do
            resource :authorization, only: [:create]
          end

          namespace :google do
            resource :authorization, only: [:create]
          end

          namespace :instagram do
            resource :authorization, only: [:create]
          end

          namespace :tiktok do
            resource :authorization, only: [:create]
          end

          namespace :notion do
            resource :authorization, only: [:create]
          end

          namespace :whatsapp do
            resource :authorization, only: [:create]
          end

          resources :webhooks, only: [:index, :create, :update, :destroy]
          namespace :integrations do
            resources :apps, only: [:index, :show]
            resources :hooks, only: [:show, :create, :update, :destroy] do
              member do
                post :process_event
              end
            end
            resource :slack, only: [:create, :update, :destroy], controller: 'slack' do
              member do
                get :list_all_channels
              end
            end
            resource :dyte, controller: 'dyte', only: [] do
              collection do
                post :create_a_meeting
                post :add_participant_to_meeting
              end
            end
            resource :shopify, controller: 'shopify', only: [:destroy] do
              collection do
                post :auth
                get :orders
              end
            end
            resource :linear, controller: 'linear', only: [] do
              collection do
                delete :destroy
                get :teams
                get :team_entities
                post :create_issue
                post :link_issue
                post :unlink_issue
                get :search_issue
                get :linked_issues
              end
            end
            resource :notion, controller: 'notion', only: [] do
              collection do
                delete :destroy
              end
            end
          end
          resources :portals do
            member do
              patch :archive
              delete :logo
              post :send_instructions
              get :ssl_status
            end
            resources :categories do
              post :reorder, on: :collection
            end
            namespace :articles do
              resource :bulk_actions, only: [] do
                post :translate
                patch :update_status
                patch :update_category
                delete :delete_articles
              end
            end
            resources :articles do
              post :reorder, on: :collection
            end
          end

          resources :upload, only: [:create]
        end
      end
      # end of account scoped api routes
      # ----------------------------------

      namespace :integrations do
        resources :webhooks, only: [:create]
      end

      # Frontend API endpoint to trigger SAML authentication flow
      post 'auth/saml_login', to: 'auth#saml_login'

      resource :profile, only: [:show, :update] do
        delete :avatar, on: :collection
        member do
          post :availability
          post :auto_offline
          put :set_active_account
          post :resend_confirmation
          post :reset_access_token
        end

        # MFA routes
        scope module: 'profile' do
          resource :mfa, controller: 'mfa', only: [:show, :create, :destroy] do
            post :verify
            post :backup_codes
          end
          resources :sessions, only: [:index, :destroy]
        end
      end

      resource :notification_subscriptions, only: [:create, :destroy]

      namespace :widget do
        resource :direct_uploads, only: [:create]
        resource :config, only: [:create]
        resources :campaigns, only: [:index]
        resources :events, only: [:create]
        resources :messages, only: [:index, :create, :update]
        resources :conversations, only: [:index, :create] do
          collection do
            post :destroy_custom_attributes
            post :set_custom_attributes
            post :update_last_seen
            post :toggle_typing
            post :transcript
            get  :toggle_status
          end
        end
        resource :contact, only: [:show, :update] do
          collection do
            post :destroy_custom_attributes
            patch :set_user
          end
        end
        resources :inbox_members, only: [:index]
        resources :labels, only: [:create, :destroy]
        namespace :integrations do
          resource :dyte, controller: 'dyte', only: [] do
            collection do
              post :add_participant_to_meeting
            end
          end
        end
      end
    end

    namespace :v2 do
      resources :accounts, only: [:create] do
        scope module: :accounts do
          resources :summary_reports, only: [] do
            collection do
              get :agent
              get :team
              get :inbox
              get :label
              get :channel
            end
          end
          resources :reports, only: [:index] do
            collection do
              get :summary
              get :bot_summary
              get :agents
              get :inboxes
              get :labels
              get :teams
              get :conversations
              get :conversations_summary
              get :conversation_traffic
              get :bot_metrics
              get :inbox_label_matrix
              get :first_response_time_distribution
              get :outgoing_messages_count
            end
          end
          resource :year_in_review, only: [:show]
          resources :live_reports, only: [] do
            collection do
              get :conversation_metrics
              get :grouped_conversation_metrics
            end
          end
        end
      end
    end
  end

  if ChatwootApp.enterprise?
    namespace :enterprise, defaults: { format: 'json' } do
      namespace :api do
        namespace :v1 do
          resources :accounts do
            member do
              post :checkout
              post :subscription
              get :limits
              post :toggle_deletion
              post :topup_checkout
            end
          end
        end
      end

      post 'webhooks/stripe', to: 'webhooks/stripe#process_payload'
      post 'webhooks/firecrawl', to: 'webhooks/firecrawl#process_payload'
    end
  end

  # ----------------------------------------------------------------------
  # Routes for platform APIs
  namespace :platform, defaults: { format: 'json' } do
    namespace :api do
      namespace :v1 do
        resources :users, only: [:create, :show, :update, :destroy] do
          member do
            get :login
            post :token
          end
        end
        resources :agent_bots, only: [:index, :create, :show, :update, :destroy] do
          delete :avatar, on: :member
        end
        resources :accounts, only: [:index, :create, :show, :update, :destroy] do
          resources :account_users, only: [:index, :create] do
            collection do
              delete :destroy
            end
          end
          resources :email_channel_migrations, only: [:create]
        end
      end
    end
  end

  # ----------------------------------------------------------------------
  # Routes for inbox APIs Exposed to contacts
  namespace :public, defaults: { format: 'json' } do
    namespace :api do
      namespace :v1 do
        resources :inboxes do
          scope module: :inboxes do
            resources :contacts, only: [:create, :show, :update] do
              resources :conversations, only: [:index, :create, :show] do
                member do
                  post :toggle_status
                  post :toggle_typing
                  post :update_last_seen
                end

                resources :messages, only: [:index, :create, :update]
              end
            end
          end
        end

        resources :csat_survey, only: [:show, :update]

        # Ramon — captação de leads das landing pages (token via header X-Capture-Token;
        # a rota com token no path fica por compatibilidade até as LPs migrarem)
        post 'ramon_leads', to: 'ramon_leads#create'
        # ramon: legado mantido — token de captação é público (JS das LPs); remover só com log de acesso provando zero uso
        post 'ramon_leads/:capture_token', to: 'ramon_leads#create'

        # Ramon — .ics da reunião (token assinado; o token pode ter ponto, por isso a restrição em vez de :token.ics)
        get 'agenda/:token', to: 'agenda_ics#show', constraints: { token: %r{[^/]+\.ics} }, format: false

        # Ramon — webhook do Flowter/ADVBOX (Bearer estático — o Flowter não assina HMAC)
        post 'advbox_webhooks', to: 'advbox_webhooks#create'

        # Ramon — webhook do ZapSign (assinaturas do painel); segredo fixo no header X-Ramon-Secret
        post 'zapsign_webhooks', to: 'zapsign_webhooks#create'

        # Ramon — servidor MCP p/ os Claude Cowork (item 29): leitura e escrita
        # (AdvBox). GET/DELETE = 405 (sem stream SSE). Token pelo cabeçalho
        # X-Mcp-Token (runner do agente) ou via ?token= (conector do claude.ai,
        # que não manda cabeçalho; o filter_parameters mascara no log do Rails,
        # mas não no do proxy). A rota antiga com o token no PATH foi removida
        # 20/07 (vazava o token no log) — connectors migrados.
        post 'mcp', to: 'mcp#create'
        match 'mcp', to: 'mcp#not_allowed', via: [:get, :delete]

        # Ramon — API do agente do hub (Claude na VPS). Token pelo cabeçalho
        # X-Agente-Token; ?token= segue aceito para o runner antigo.
        get  'agente/contexto',  to: 'agente#contexto'
        post 'agente/nota',      to: 'agente#nota'
        post 'agente/arquivo',   to: 'agente#arquivo'
        post 'agente/execucoes', to: 'agente#execucoes'
        # Ramon — conteúdo do Instagram (rotina cloud + worker de montagem). Token no header X-Conteudo-Token.
        post 'conteudo/pecas', to: 'conteudo#criar'
        post  'conteudo/pecas/proxima',     to: 'conteudo#proxima'
        patch 'conteudo/pecas/:id/montada', to: 'conteudo#montada'
        patch 'conteudo/pecas/:id/falha',   to: 'conteudo#falha'
        patch 'conteudo/pecas/:slug/publicada', to: 'conteudo#publicada'
        get  'conteudo/calendario', to: 'conteudo#calendario'
        post 'conteudo/roteiros',   to: 'conteudo#roteiro'
        post 'conteudo/slots/temas', to: 'conteudo#reservar_temas'
        get  'conteudo/temas',      to: 'conteudo#temas'
        get  'conteudo/blogs',      to: 'conteudo#blogs'
        patch 'conteudo/pecas/:slug/blog', to: 'conteudo#blog'
        post 'conteudo/temas',      to: 'conteudo#registrar_temas'
        # Hook da esteira: pedidos de permissão (ADR 0014).
        post 'esteira/aprovacoes', to: 'esteira_aprovacoes#create'
        get 'esteira/aprovacoes/:id', to: 'esteira_aprovacoes#show'
      end
    end
  end

  # Ramon — Portal do cliente: página HTML pública com link mágico por lead
  # (fora do namespace :public, que força format json; a página é server-rendered ERB)
  # Retorno do OAuth do Google Agenda (público; segurança no state)
  get 'ramon/google_agenda/callback', to: 'ramon/google_agenda_callbacks#show'
  # Portão do painel dos agentes: forward_auth do Caddy (ADR 0013).
  get 'ramon_painel_agentes/portao', to: 'ramon/painel_agentes_portao#show'
  # Abrir no Drive a peça que a esteira gerou (link do Quadro do painel; mesma sessão do portão).
  get 'ramon_painel_agentes/peca', to: 'ramon/painel_agentes_peca#show'
  get 'portal/:token', to: 'public/portal#show', as: :ramon_portal
  post 'portal/:token/upload', to: 'public/portal#upload', as: :ramon_portal_upload
  # Revisão pública de peça/roteiro: só ver e comentar (token = credencial). Nenhuma outra rota em /r/.
  get 'r/:token', to: 'public/ramon_revisao#show', as: :ramon_revisao
  post 'r/:token/comentar', to: 'public/ramon_revisao#comentar', as: :ramon_revisao_comentar
  # Placar de TV pelo link só de leitura (só os dados da TV, só GET). O token vem no cabeçalho X-Tv-Token, nunca no
  # caminho (log); a página é /app/tv#t=<token>.
  get 'ramon_tv', to: 'public/ramon_tv#show', as: :ramon_tv_publica

  # Painel do Cliente (cliente.ramonantonio.adv.br → Caddy redir / → /cliente).
  # Fora do namespace :public (força JSON) e fora de Portal:: (help center).
  scope path: 'cliente', module: :cliente, as: :cliente do
    get '/', to: 'sessoes#new', as: :root
    post 'entrar', to: 'sessoes#create', as: :entrar
    get 'esqueci', to: 'sessoes#esqueci', as: :esqueci
    post 'codigo', to: 'sessoes#codigo', as: :codigo
    post 'entrar-codigo', to: 'sessoes#verificar', as: :entrar_codigo
    delete 'sair', to: 'sessoes#destroy', as: :sair
    resource :senha, only: [:edit, :update], controller: 'senhas'
    get 'inicio', to: 'painel#show', as: :inicio
    get 'documentos', to: 'painel#documentos', as: :documentos
    get 'equipe', to: 'painel#equipe', as: :equipe
    get 'conta', to: 'painel#conta', as: :conta
    post 'termos', to: 'painel#aceitar_termos', as: :termos
    post 'ia', to: 'painel#consentir_ia', as: :ia
    get 'boas-vindas', to: 'painel#boas_vindas', as: :boas_vindas
    post 'atualizar', to: 'painel#atualizar', as: :atualizar
    get 'processos/:lawsuit_id', to: 'painel#processo', as: :processo
    post 'processos/:lawsuit_id/envios', to: 'painel#enviar', as: :envios
    get 'assinaturas/:id', to: 'painel#assinatura', as: :assinatura
    get 'assinaturas/:id/baixar', to: 'painel#baixar_assinatura', as: :baixar_assinatura
    get 'envios/:id/arquivo', to: 'painel#baixar_envio', as: :baixar_envio
  end

  get 'hc/:slug', to: 'public/api/v1/portals#show'
  get 'hc/:slug/sitemap.xml', to: 'public/api/v1/portals#sitemap'
  get 'hc/:slug/:locale', to: 'public/api/v1/portals#show', as: :public_portal_locale
  get 'hc/:slug/:locale/search', to: 'public/api/v1/portals/search#index', as: :portal_search
  get 'hc/:slug/:locale/articles', to: 'public/api/v1/portals/articles#index'
  get 'hc/:slug/:locale/categories', to: 'public/api/v1/portals/categories#index'
  get 'hc/:slug/:locale/categories/:category_slug', to: 'public/api/v1/portals/categories#show', as: :public_portal_category
  get 'hc/:slug/:locale/categories/:category_slug/articles', to: 'public/api/v1/portals/articles#index'
  get 'hc/:slug/articles/:article_slug.png', to: 'public/api/v1/portals/articles#tracking_pixel'
  get 'hc/:slug/articles/:article_slug.md', to: 'public/api/v1/portals/articles#show_markdown', as: :public_portal_article_markdown,
                                            defaults: { format: :md }
  get 'hc/:slug/articles/:article_slug', to: 'public/api/v1/portals/articles#show', as: :public_portal_article

  # ----------------------------------------------------------------------
  # Used in mailer templates
  resource :app, only: [:index] do
    resources :accounts do
      resources :conversations, only: [:show]
    end
  end

  # ----------------------------------------------------------------------
  # Routes for channel integrations
  mount Facebook::Messenger::Server, at: 'bot'
  get 'webhooks/twitter', to: 'api/v1/webhooks#twitter_crc'
  post 'webhooks/twitter', to: 'api/v1/webhooks#twitter_events'
  post 'webhooks/line/:line_channel_id', to: 'webhooks/line#process_payload'
  post 'webhooks/telegram/:bot_token', to: 'webhooks/telegram#process_payload'
  post 'webhooks/sms/:phone_number', to: 'webhooks/sms#process_payload'
  get 'webhooks/whatsapp/:phone_number', to: 'webhooks/whatsapp#verify'
  post 'webhooks/whatsapp/:phone_number', to: 'webhooks/whatsapp#process_payload'
  get 'webhooks/instagram', to: 'webhooks/instagram#verify'
  post 'webhooks/instagram', to: 'webhooks/instagram#events'
  post 'webhooks/tiktok', to: 'webhooks/tiktok#events'
  post 'webhooks/shopify', to: 'webhooks/shopify#events'

  namespace :twitter do
    resource :callback, only: [:show]
  end

  namespace :linear do
    resource :callback, only: [:show]
  end

  namespace :shopify do
    resource :callback, only: [:show]
  end

  namespace :twilio do
    resources :callback, only: [:create]
    resources :delivery_status, only: [:create]

    if ChatwootApp.enterprise?
      post 'voice/call/:phone', to: 'voice#call_twiml', as: :voice_call
      post 'voice/status/:phone', to: 'voice#status', as: :voice_status
      post 'voice/conference_status/:phone', to: 'voice#conference_status', as: :voice_conference_status
      post 'voice/recording_status/:phone', to: 'voice#recording_status', as: :voice_recording_status
    end
  end

  get 'microsoft/callback', to: 'microsoft/callbacks#show'
  get 'google/callback', to: 'google/callbacks#show'
  get 'instagram/callback', to: 'instagram/callbacks#show'
  get 'tiktok/callback', to: 'tiktok/callbacks#show'
  get 'notion/callback', to: 'notion/callbacks#show'
  # ----------------------------------------------------------------------
  # Routes for external service verifications
  get '.well-known/assetlinks.json' => 'android_app#assetlinks'
  get '.well-known/apple-app-site-association' => 'apple_app#site_association'
  get '.well-known/microsoft-identity-association.json' => 'microsoft#identity_association'
  get '.well-known/cf-custom-hostname-challenge/:id', to: 'custom_domains#verify'

  # ----------------------------------------------------------------------
  # Internal Monitoring Routes
  require 'sidekiq/web'
  require 'sidekiq/cron/web'

  devise_for :super_admins, path: 'super_admin', controllers: { sessions: 'super_admin/devise/sessions' }
  devise_scope :super_admin do
    get 'super_admin/logout', to: 'super_admin/devise/sessions#destroy'
    namespace :super_admin do
      root to: 'dashboard#index'

      resource :app_config, only: [:show, :create]
      resource :push_diagnostics, only: [:show, :create] do
        post :destroy_subscriptions, on: :collection
      end

      # order of resources affect the order of sidebar navigation in super admin
      resources :accounts, only: [:index, :new, :create, :show, :edit, :update, :destroy] do
        post :seed, on: :member
        post :reset_cache, on: :member
      end
      resources :users, only: [:index, :new, :create, :show, :edit, :update, :destroy] do
        delete :avatar, on: :member, action: :destroy_avatar
      end

      resources :access_tokens, only: [:index, :show]
      resources :installation_configs, only: [:index, :new, :create, :show, :edit, :update]
      resources :agent_bots, only: [:index, :new, :create, :show, :edit, :update, :destroy] do
        delete :avatar, on: :member, action: :destroy_avatar
      end
      resources :platform_apps, only: [:index, :new, :create, :show, :edit, :update, :destroy]
      resources :platform_banners
      resource :instance_status, only: [:show]

      resource :settings, only: [:show] do
        get :refresh, on: :collection
      end

      # resources that doesn't appear in primary navigation in super admin
      resources :account_users, only: [:new, :create, :show, :destroy]
    end
    authenticated :super_admin do
      mount Sidekiq::Web => '/monitoring/sidekiq'
    end
  end

  namespace :installation do
    get 'onboarding', to: 'onboarding#index'
    post 'onboarding', to: 'onboarding#create'
  end

  # ---------------------------------------------------------------------
  # Routes for swagger docs
  get '/swagger/*path', to: 'swagger#respond'
  get '/swagger', to: 'swagger#respond'

  # ----------------------------------------------------------------------
  # Routes for testing
  resources :widget_tests, only: [:index] unless Rails.env.production?
end
