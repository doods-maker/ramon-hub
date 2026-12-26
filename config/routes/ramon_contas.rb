# Rotas do escritório dentro de /api/v1/accounts/:account_id. Carregado por `draw` em config/routes.rb.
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
resource :ramon_prescription_radar, only: [], controller: 'ramon_prescription_radar' do
  post :resgate
end
resource :ramon_filas, only: [:show], controller: 'ramon_filas'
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
resource :ramon_conexoes, only: [:show], controller: 'ramon_conexoes' do
  post :testar
end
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
get 'ramon_agenda/feriados', to: 'ramon_agenda#feriados'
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
