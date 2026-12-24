# IA do escritório dentro de /api/v1/accounts/:account_id/captain. Carregado por `draw` em config/routes.rb,
# antes das rotas do Chatwoot: `playground` vale sobre a dele, e `assistants/stats` não pode cair em `assistants/:id`.
resources :assistants, only: [], controller: 'assistente_da_banca' do
  member do
    post :playground
    get :buscar_faq
    get :texto_final
  end
  get :stats, on: :collection
  resources :scenarios, only: [] do
    post :restaurar, on: :member # Desfazer (IA-02)
  end
  resources :passos_a_passo, only: [:index, :create, :destroy], param: :tema # Etapa Documentos: imagens, uma por tema
  # Casos de teste da IA
  resources :ia_casos, only: [:index, :create, :update, :destroy] do
    post :restaurar, on: :member # Desfazer (IA-02)
  end
  resources :ia_rodadas, only: [:index, :show, :create] do
    patch :noturno, on: :collection
  end
end
resources :ferramentas, only: [:index]
resource :tasks, only: [], controller: 'tasks' do
  post :advbox
end
