# Fork Ramon Hub — Pontos de registro tocados no core

> Toda edição em arquivo que **já existe no Chatwoot upstream** entra AQUI.
> Antes de cada rebase numa nova release, conferir esta lista é a checagem rápida.
> Regra de ouro: **adicionar (namespace `ramon/`), quase nunca editar.** Nunca tocar `enterprise/`.

## Base do fork
- Upstream: `chatwoot/chatwoot`
- Versão fixada: **v4.15.1** (commit `97bb8ec`)
- Branch de trabalho: `ramon`
- Imagem publicada: `ghcr.io/<owner>/ramon-hub:v4.15.1-ramon`

## Arquivos do core editados (manter mínimo)
| Arquivo | Linhas/trecho | Motivo | Fase |
|---|---|---|---|
| `app/javascript/dashboard/assets/scss/_woot.scss` | +1 `@import 'ramon-brand'` após `next-colors` | rebrand fork-safe | 1A |
| `app/javascript/dashboard/helper/themeHelper.js` | default `'auto'` → `'dark'` (linha 6) | marca é dark por padrão | 1A |
| `tailwind.config.js` | +chave `cormorant` em `theme.fontFamily` | fonte de títulos | 1A |
| `app/models/account.rb` | `has_many :benefit_types/:lead_priorities/:lead_stages/:leads` (após `:labels`) + `after_create :seed_lead_config` + método privado `seed_lead_config` | associações + seed automático do funil de leads | 2A |
| `config/routes.rb` | `resource :lead_config, only: [:show]` dentro do bloco `namespace :accounts do` (ao lado de `resources :labels`) | endpoint de leitura da config do funil | 2A |
| `config/routes.rb` | `resources :leads` dentro do bloco `namespace :accounts do` (após `resource :lead_config`) | API CRUD de leads (index/show/create/update/destroy) | 2A |
| `config/routes.rb` | collection route `for_conversation` em `leads` | painel do lead na conversa acha-ou-cria | 1a |
| `app/javascript/dashboard/components/widgets/conversation/ConversationSidebar.vue` | renderiza `LeadConversationPanel` no lugar do `ContactPanel` quando não-descartado (`discardedConversations` Set por conversationId) + largura ~metade (`md:w-[420px] 2xl:w-[480px]` vs `md:w-[320px] 2xl:w-[360px]`) | painel do lead na conversa | 1a |
| `app/javascript/dashboard/components/widgets/conversation/ConversationSidebar.vue` (1 linha) | `:key="currentChat.id"` no `<LeadConversationPanel>` — remonta o painel ao trocar de conversa e mata estado obsoleto (Simulador/Copilot/History do lead anterior) | fix estado obsoleto | revisão UX 20/07 |
| `app/javascript/dashboard/store/index.js` | `import leads/leadConfig` após `labels`; `leads, leadConfig,` no objeto `modules` | registra módulos Vuex do funil de leads | 2A |
| `app/javascript/dashboard/store/mutation-types.js` | bloco `// Ramon — Leads` (SET_LEAD_UI_FLAG, SET_LEADS, ADD_LEAD, EDIT_LEAD, DELETE_LEAD, SET_LEAD_CONFIG) após bloco Labels | mutation types dos módulos leads/leadConfig | 2A |
| `app/javascript/dashboard/routes/dashboard/dashboard.routes.js` | import `ramonRoutes` + `...ramonRoutes` no array children | seção Intranet | 1A |
| `config/routes.rb` | `resource :ramon_painel_agentes` e `resources :ramon_aprovacoes_agente` em `accounts`; `get 'ramon_painel_agentes/portao'` e `get 'ramon_painel_agentes/peca'` (abrir no Drive a peça da esteira) na raiz; `esteira/aprovacoes` em `public/api/v1` | painel dos agentes e aprovações (ADR 0013 e 0014) | agentes |
| `config/llm.yml` | modelos `deepseek-*` e `claude-*` por função; `claude-haiku-5-5` só em `copilot` | provedor e modelo por função, tela Uso e custo | ia |
| `lib/llm/config.rb` | credenciais DeepSeek e Anthropic; `json_params(model)` | Anthropic recusa `response_format` | ia |
| `enterprise/app/services/captain/llm/{faq_generator,conversation_faq,contact_notes,contact_attributes}_service.rb`, `enterprise/app/helpers/captain/chat_helper.rb` | `with_params(**Llm::Config.json_params(@model))` | idem | ia |
| `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` | item Ramon do `menuItems` **revertido** na 1B (trilho substitui o item) | o WorldRail faz a troca de mundo agora | 1B |
| `app/javascript/dashboard/i18n/locale/en/settings.json` | +`"RAMON": "Intranet"` dentro de `"SIDEBAR"` | i18n sidebar (inofensivo, mantido) | 1A |
| `app/javascript/dashboard/i18n/locale/pt_BR/settings.json` | +`"RAMON": "Intranet"` dentro de `"SIDEBAR"` | i18n sidebar (inofensivo, mantido) | 1A |
| `app/javascript/dashboard/i18n/locale/en/index.js` | +import e spread de `ramon.json` | registra locale ramon | 1A |
| `app/javascript/dashboard/i18n/locale/pt_BR/index.js` | +import e spread de `ramon.json` | registra locale ramon | 1A |
| `app/javascript/dashboard/routes/dashboard/Dashboard.vue` | +imports `WorldRail`/`IntranetSidebar`; +computed `isIntranetWorld`; template: `WorldRail` antes de `NextSidebar` (v-if) + `IntranetSidebar` (v-else) | trilho de dois níveis | 1B |
| `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` | item `KanbanBoard` no `menuItems` inserido após `Conversation` (icon `i-lucide-columns-3`, rota `kanban_board`) — ordem: Inbox → Conversation → Kanban Board | Kanban Board no mundo Conversas | 2A |
| `app/javascript/dashboard/routes/dashboard/conversation/conversation.routes.js` | +rota `{ path: frontendURL('accounts/:accountId/kanban'), name: 'kanban_board', meta: { permissions: CONVERSATION_PERMISSIONS }, component: () => import('./KanbanView.vue') }` | Kanban Board no mundo Conversas | 2A |
| `app/javascript/dashboard/i18n/locale/pt_BR/settings.json` | +`"KANBAN_BOARD": "Kanban Board"` dentro de `"SIDEBAR"` | rótulo do item de menu | 2A |
| `app/javascript/dashboard/i18n/locale/en/settings.json` | +`"KANBAN_BOARD": "Kanban Board"` dentro de `"SIDEBAR"` | rótulo do item de menu | 2A |
| `lib/events/types.rb` | +`LEAD_CREATED`/`LEAD_UPDATED` (bloco `# Ramon — leads` antes de `# contact events`) | constantes de evento para o canal realtime de leads | 2B |
| `app/listeners/action_cable_listener.rb` | +`lead_created`/`lead_updated` após `contact_merged` — broadcast account-wide com `lead.push_event_data` | realtime de leads via ActionCable | 2B |
| `app/dispatchers/async_dispatcher.rb` | +`RamonLeadListener.instance` no array `listeners` (após `WebhookListener.instance`) | registra listener de auto-criação de leads | 2B |
| `app/dispatchers/async_dispatcher.rb` | +`RamonEscritorioListener.instance` no fim do array `listeners` (após `RamonFluxoListener.instance`) | menu Recepção / Meu processo na caixa do escritório | menu-escritorio PR 1 |
| `app/controllers/api/v1/accounts/inboxes_controller.rb` | `:auto_create_lead` adicionado ao array de `inbox_attributes` (método `inbox_attributes`, ~linha 160) | expõe parâmetro para o update da inbox | 2D |
| `app/models/account.rb` | +`has_many :lead_activities, dependent: :destroy_async` (junto de `:lead_priorities`/`:lead_stages`/`:leads`) | timeline de atividades do lead | 1b-i |
| `app/models/lead.rb` | +`has_many :lead_activities, dependent: :destroy_async` (junto das demais associações) | timeline de atividades do lead | 1b-i |
| `app/models/lead.rb` | +callbacks `after_create_commit :record_created_activity` / `after_update_commit :record_change_activities` + métodos privados `record_created_activity`/`record_change_activities`/`record_change` | grava `lead_activities` (com autor via `Current.user`) na criação e em mudanças de `lead_stage_id`/`sdr_id`/`closer_id`/`lead_priority_id`/`value` | 1b-i |
| `config/routes.rb` | `resources :activities, only: [:index], controller: 'lead_activities'` dentro do bloco `resources :leads` (após `collection { post :for_conversation }`) | endpoint read-only de timeline de atividades do lead | 1b-i |
| `app/views/api/v1/models/_inbox.json.jbuilder` | +`json.auto_create_lead resource.auto_create_lead` após `json.business_name` (~linha 21) | serializa flag para o frontend | 2D |
| `app/models/account.rb` | +`has_many :lead_notes, dependent: :destroy_async` (junto de `:lead_activities`, alfabético) | notas discretas do lead | 1b-ii |
| `app/models/lead.rb` | +`has_many :lead_notes, dependent: :destroy_async` (junto de `:lead_activities`) | notas discretas do lead | 1b-ii |
| `app/javascript/dashboard/routes/dashboard/settings/inbox/Settings.vue` | +`autoCreateLead` em `data()`, `syncInboxData()`, payload de `updateInbox()` e template (`SettingsToggleSection` sem `v-if`) | toggle UI da flag em todas as inboxes | 2D |
| `app/javascript/dashboard/i18n/locale/en/inboxMgmt.json` e `pt_BR/inboxMgmt.json` | +`AUTO_CREATE_LEAD.LABEL`/`SUB_TEXT` dentro de `SETTINGS_POPUP` | i18n do toggle | 2D |
| `app/views/api/v1/accounts/leads/_lead.json.jbuilder` | -`json.notes lead.notes` (removida, coluna dropada; notas viraram `lead_notes`) | fim do blob `leads.notes` | 1b-ii |
| `app/controllers/api/v1/accounts/leads_controller.rb` | -`:notes` removido de `permitted_params` | fim do blob `leads.notes` | 1b-ii |
| `config/routes.rb` | `post 'ramon_leads/:capture_token'` no namespace `public/api/v1` (ao lado de `csat_survey`) | captação de leads das landing pages | A-leads |
| `config/initializers/rack_attack.rb` | throttle `public/ramon_leads` (5 POST/min por IP) | anti-abuso do endpoint público | A-leads |
| `app/models/notification.rb` | `ramon_lead_created: 9` no enum NOTIFICATION_TYPES + título/corpo em `push_message_title`/`push_message_body` (branch para `Lead`, não `Conversation`) | notificação nativa do tipo lead | A-notif |
| `config/locales/en.yml` | +`ramon_lead_created: 'New lead from landing page: %{name}'` no bloco `notifications.notification_title` | título da notificação (inglês) | A-notif |
| `config/locales/pt_BR.yml` | +`ramon_lead_created: 'Novo lead da landing page: %{name}'` no bloco `notifications.notification_title` | título da notificação (português) | A-notif |
| `app/javascript/dashboard/routes/dashboard/notifications/components/NotificationTable.vue` | `meta.assignee` → `meta?.assignee` (safe navigation operator) | guarda `meta?` para tipo Lead sem `assignee` | A-notif |
| `app/javascript/dashboard/routes/dashboard/notifications/components/NotificationsView.vue` | +branch `if (notificationType === 'ramon_lead_created')` que navega `name: 'kanban_board'` | rota para o Kanban Board ao clicar na notificação | A-notif |
| `app/javascript/dashboard/i18n/locale/en/generalSettings.json` | +`"ramon_lead_created": "New lead (LP)"` no bloco `NOTIFICATIONS_PAGE.TYPE_LABEL` | rótulo do tipo de notificação (inglês) | A-notif |
| `app/javascript/dashboard/i18n/locale/pt_BR/generalSettings.json` | +`"ramon_lead_created": "Lead novo (LP)"` no bloco `NOTIFICATIONS_PAGE.TYPE_LABEL` | rótulo do tipo de notificação (português) | A-notif |
| `config/routes.rb` | `resources :theses do ... resources :thesis_items ... end` dentro do bloco `namespace :accounts do` (após `lead_stages`) | API CRUD de teses e itens de playbook | F2.1a |
| `app/models/account.rb` | +`has_many :theses, dependent: :destroy_async` (junto das demais associações) | associação teses → account | F2.1a |
| `app/models/lead.rb` | +`belongs_to :thesis, optional: true` + `thesis_id` em `push_event_data` + `thesis_name` em `push_event_data` + `record_change('thesis_id', 'thesis_changed')` | tese no lead; eventos realtime enriquecidos | F2.1a |
| `app/services/leads/seed_default_config_service.rb` | +método `seed_theses` chamado em `seed_default_config`; seed das 5 teses de incapacidade nativas | seed automático das 5 teses padrão | F2.1a |
| `app/controllers/api/v1/accounts/leads_controller.rb` | +`:thesis_id` em `permitted_params` | parâmetro thesis_id aceitável no update de lead | F2.1a |
| `app/views/api/v1/accounts/leads/_lead.json.jbuilder` | +`json.thesis_id lead.thesis_id` e `json.thesis_name lead.thesis&.name` | serializa tese no lead (JSON) | F2.1a |
| `app/javascript/dashboard/store/index.js` | +import e spread de `modules/theses` (após `leadConfig`) | registra módulo Vuex de teses | F2.1a |
| `app/javascript/dashboard/store/mutation-types.js` | +bloco `// Ramon — Teses` com 5 tipos (SET_THESES_UI_FLAG, SET_THESES, ADD_THESIS, EDIT_THESIS, DELETE_THESIS) | mutation types do módulo teses | F2.1a |
| `app/javascript/dashboard/i18n/locale/en/ramon.json` | +blocos/strings para Playbooks (tela, labels, erros, placeholders) | i18n inglês para UI de teses e playbooks | F2.1a |
| `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` | +blocos/strings para Playbooks (tela, labels, erros, placeholders) | i18n português para UI de teses e playbooks | F2.1a |
| `config/routes.rb` | `resources :tasks, only: [:index, :create, :update, :destroy], controller: 'lead_tasks' do member { post :complete } end` dentro do bloco `resources :leads` (após `resources :notes`) | API de tarefas (próxima ação) aninhada ao lead + rota member `complete` | PR-A t2 |
| `config/routes.rb` | `resources :lead_tasks, only: [:index], as: :account_lead_tasks` no nível da conta (após o bloco `resources :leads`; `as:` evita colisão de named route com o nested `tasks` do lead) | coleção de tarefas da conta com `scope=open\|overdue\|today` (agenda) | PR-A t2 |
| `app/models/lead.rb` | +`inverse_of: :lead` no `has_many :lead_tasks` | evita N+1 de `task.lead.name` no index escopado ao lead | PR-A t2 |
| `app/javascript/dashboard/store/index.js` | +import e registro de `modules/leadTasks` (após `leadConfig`) | registra módulo Vuex de tarefas do lead | PR-A t4 |
| `app/javascript/dashboard/store/mutation-types.js` | +bloco `// Ramon — Tarefas do lead (cadência)` (SET_LEAD_TASKS_UI_FLAG, MERGE_LEAD_TASKS, MERGE_LEAD_TASK, DELETE_LEAD_TASK) antes do bloco Teses | mutation types do módulo leadTasks | PR-A t4 |
| `app/javascript/dashboard/store/modules/leadConfig.js` | +`lostReasons` no state, no `SET_LEAD_CONFIG` (`data.lost_reasons`) e getter `getLostReasons`; stages já guardam o objeto inteiro → `probability`/`stalled_after_days` fazem pass-through | motivos de perda + campos novos de stage no config | PR-A t4 |
| `app/javascript/dashboard/store/modules/leads.js` | +filtros de cadência no state (`leadStageId`, `createdAfter`, `createdBefore`, `stalled`, `noOpenTask`) e no `toParams` (mapeia p/ `lead_stage_id`/`created_after`/`created_before`/`stalled`/`no_open_task`, booleanos só quando true) | filtros de cadência no Kanban | PR-A t4 |
| `app/javascript/dashboard/store/index.js` | +import e registro de `modules/ramonDashboard` (após `leadTasks`) | registra módulo Vuex do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/store/mutation-types.js` | +bloco `// Ramon — Centro de Comando (dashboard agregado)` (SET_RAMON_DASHBOARD_UI_FLAG, SET_RAMON_DASHBOARD) antes do bloco Teses | mutation types do módulo ramonDashboard | PR-B t3 |
| `app/javascript/dashboard/routes/dashboard/ramon/ramon.routes.js` | `ramon_index` passa a renderizar `CommandCenter.vue` (import estático) no lugar de `RamonOverview.vue` | Centro de Comando substitui o placeholder | PR-B t3 |
| `app/javascript/dashboard/i18n/locale/en/ramon.json` e `pt_BR/ramon.json` | bloco `OVERVIEW` (órfão) trocado por `COMMAND.*` (EYEBROW, TITLE, RELOAD, TODAY, FUNNEL, WEEK) | i18n do Centro de Comando | PR-B t3 |
| `config/routes.rb` | `resource :ramon_copilot, only: [:create], controller: 'ramon_copilot'` dentro do `scope module: :conversations` (após `resource :draft_messages`) | endpoint do Copilot da conversa (resumo + rascunho sugerido) | copilot |
| `app/javascript/dashboard/i18n/locale/en/ramon.json` e `pt_BR/ramon.json` | +bloco `COPILOT.*` dentro de `RAMON` | i18n do Copilot da conversa | copilot |
| `app/services/whatsapp/oneoff_campaign_service.rb` | +guard LGPD em `process_contact` (pula contato sem `custom_attributes.consent_marketing.granted == true`) + contador `@skipped_without_consent` logado em `process_audience` + método privado `marketing_consent_granted?` | campanha em massa respeita consentimento LGPD | consent |
| `spec/services/whatsapp/oneoff_campaign_service_spec.rb` | contatos existentes ganham trait `:with_marketing_consent`; +3 exemplos (pula sem consent + log de contagem, pula revogado, envia só p/ consentido) | cobertura do guard LGPD | consent |
| `spec/factories/contacts.rb` | +trait `:with_marketing_consent` (custom_attributes.consent_marketing granted) | factory p/ specs de consentimento | consent |
| `app/controllers/api/v1/accounts/contacts_controller.rb` | `destroy` (~linha 108): `@contact.destroy!` → `Ramon::ContactAnonymizer.new(@contact).perform` (guard de presença online mantido) | LGPD: delete da UI anonimiza em vez de destruir; merge de contatos e demais fluxos internos seguem com destroy físico | 7c |
| `config/routes.rb` | `get 'contacts/:contact_id/titular_export', to: 'titular_exports#show'` (logo após a rota `linha_da_vida`) | endpoint de export LGPD (art. 18) do titular | 7c |
| `app/models/concerns/ramon_pessoa.rb` (arquivo do fork, mas muda comportamento do model core `Contact`) | +`audited only: %w[name email phone_number identifier cpf data_nascimento sexo blocked], associated_with: :account` | trilha de auditoria de PII do Contact (gem `audited` já no Gemfile; tabela `audits` já existia — SEM migração) | 7c |
| `app/javascript/dashboard/api/contacts.js` | +método `exportTitular(contactId)` (GET `contacts/:id/titular_export`) | client do export LGPD | 7c |
| `app/javascript/dashboard/components-next/Contacts/Pages/ContactDetails.vue` | +import `ContactAPI`; +handler `exportTitularData` (download blob JSON); +seção "Exportar dados do titular" no bloco admin, antes da seção de delete | botão de export LGPD no painel do contato | 7c |
| `app/javascript/dashboard/i18n/locale/en/contact.json` e `pt_BR/contact.json` | +bloco `CONTACTS_LAYOUT.DETAILS.TITULAR_EXPORT`; textos `DELETE_CONTACT*`/`DELETE_DIALOG` reescritos para "anonimizar" | i18n do export + wording honesto do delete | 7c |
| `config/routes.rb` | `resource :ramon_google_agenda` (+ `post :autorizacao`), `get 'ramon_agenda/google'` e `leads/:id/horarios_livres` (namespace accounts); `get 'agenda/:token'` (.ics, public/api/v1); `get 'ramon/google_agenda/callback'` (fora do namespace) | Agenda no hub: conectar Google, oferta de horários e convite .ics | agenda-no-hub |
| `enterprise/lib/captain/tools/horarios_livres_tool.rb` + entrada `horarios_livres` em `config/agents/tools.yml` | tool de leitura: horários livres do advogado (5 dias úteis) | Agenda no hub | agenda-no-hub |
| `config/schedule.yml` | `ramon_google_agenda_pull_job` (a cada 5 min, `scheduled_jobs`) | reunião movida/cancelada no Google volta ao hub | agenda-no-hub |
| `config/routes.rb` | `resource :ramon_esteira, only: [:show] do post :done; post :snooze end` (após `resource :ramon_dashboard`) | fila do dia (Esteira) + ações Feito/Adiar | Esteira |
| `config/routes.rb` | `resource :simulacao, only: [:create], controller: 'lead_simulacoes'` dentro do bloco `resources :leads` (após `resources :triages`) | endpoint do Simulador ao vivo (Sala de Fechamento) | Onda 2 |
| `config/routes.rb` | `member { get :dossie, to: 'lead_dossies#show' }` dentro do bloco `resources :leads` (após o `collection`) | endpoint agregador do Dossiê de 30 segundos | dossiê |
| `config/routes.rb` | `resource :elegibilidade, only: [:create], controller: 'lead_elegibilidades'` dentro do bloco `resources :leads` (após `resource :painel`) | endpoint de elegibilidade (qualidade de segurado, pendências, lacunas) | elegibilidade-ui |
| `config/routes.rb` | `resource :pensao`/`resource :maternidade`/`resource :planejamento` (com `post :gerar`, `get :geracao`, `get :arquivo`) dentro do bloco `resources :leads` (após `resource :elegibilidade`) | endpoints de pensão por morte, salário-maternidade e planejamento de aposentadoria (+ PDF consultivo) | ui-motor-pensao-maternidade-planejamento |
| `tailwind.config.js` | chave `fontFamily.cormorant` passa a apontar para `['Fraunces', 'Georgia', 'serif']` (nome da chave mantido de propósito) | fonte de títulos trocada | Onda A |
| `app/javascript/dashboard/helper/specs/themeHelper.spec.js` | expects do default atualizados para `'light'` (corrige teste que já checava o valor errado) | cobertura do default do tema | Onda A |
| `app/services/message_templates/hook_execution_service.rb` | `trigger_templates`: `... if !inbox.portaria_enabled? && should_send_out_of_office_message?` (ausência nativa calada na caixa do escritório; sai pelo menu). Os caminhos de handoff (`OutOfOffice.perform_if_applicable`, enterprise) ficam DE PROPÓSITO sem guarda: no PR 2, quando a IA passa a conversa fora do horário, a ausência sai (decisão Q29) | ausência só pelo `Ramon::MenuEscritorio` | menu-escritorio PR 1 |
| `theme/colors.js` | `n.canvas/sunken/selected/ia/whats` (apelidos dos tokens LiderHub, sem valor novo de fundo) | fundação visual | visual-liderhub P01 |
| `theme/colors.js` | `n.badge` (#DC2626, contador vermelho do sino, igual nos dois temas) | contador do sino | visual-liderhub P02 |
| `theme/colors.js` | `n.hover` (`rgb(var(--ramon-hover))`: preto 4% no claro, branco 5% no escuro; valor de `_ramon-brand.scss`) | hover leve de item/botão da casca (`n-hover`) | visual-liderhub P02 |
| `tailwind.config.js` | coleção `lucide` do `iconsPlugin` passa por `lucideTraco175()` (`stroke-width="2"` → `"1.75"`) | traço 1,75 dos ícones | visual-liderhub P01 |
| `app/finders/conversation_finder.rb` (set_up, perform, perform_meta_only, contagem_por_status) | filter_by_status passa a ser o último filtro do set_up; @recorte_sem_status; chave irmã status_counts (open/pending/snoozed/resolved, COUNT FILTER numa consulta; nil com q); rubocop:disable Metrics/ClassLength | chips de status com número (D14) | visual-liderhub P03 |
| app/controllers/api/v1/accounts/conversations_controller.rb (index, meta) + app/views/api/v1/accounts/conversations/{meta,index}.json.jbuilder | @status_counts = result[:status_counts]; json.status_counts no bloco meta (omitido quando nil) | chips de status com número (D14) | visual-liderhub P03 |
| app/javascript/dashboard/store/modules/conversationStats.js | estado statusCounts (null por padrão); SET_CONV_TAB_META lê status_counts (ausente → null) | chips de status com número (D14) | visual-liderhub P03 |
| `app/finders/conversation_finder.rb` (set_up, perform, perform_meta_only, contagem_por_status) | filter_by_status passa a ser o último filtro do set_up; @recorte_sem_status; chave irmã status_counts (delegada a `Ramon::ContagemPorStatus`; nil com q); rubocop:disable Metrics/ClassLength | chips de status com número (D14) | visual-liderhub P03 |
| `app/controllers/api/v1/accounts/conversations_controller.rb` (index, meta) | `@status_counts = result[:status_counts]` | chips de status com número (D14) | visual-liderhub P03 |
| `app/views/api/v1/accounts/conversations/meta.json.jbuilder` | `json.status_counts` no bloco meta (omitido quando nil) | chips de status com número (D14) | visual-liderhub P03 |
| `app/views/api/v1/accounts/conversations/index.json.jbuilder` | `json.status_counts` no bloco meta (omitido quando nil) | chips de status com número (D14) | visual-liderhub P03 |
| `app/javascript/dashboard/store/modules/conversationStats.js` | estado statusCounts (null por padrão); SET_CONV_TAB_META lê status_counts (ausente → null) | chips de status com número (D14) | visual-liderhub P03 |
| `spec/models/account_spec.rb` | bloco `ramon(fase2a)` "semeia a configuração de leads": contagem de etapas do seed 8 → 9 (Assinatura) | cobertura do seed | visual-liderhub P14 |

### Decisão: Tipo NÃO exposto em Perfil → Notificações

**`settings/profile/constants.js` intocado de propósito.** O novo tipo `ramon_lead_created` é **intencionalmente excluído** do toggles de e-mail e push no painel de configurações (Perfil → Notificações). Razão: `Lead` é um `primary_actor` diferente de `Conversation`, e as notificações push/e-mail do Chatwoot upstream esperam sempre `Conversation` (leem `primary_actor.display_id`, `.inbox.name`, `.messages`, etc.). Deixar o tipo exposto quebraria o envio de e-mail e push; mantém-se invisível no UI de propósito — o sino renderiza, clique navega ao Kanban Board (UI nativa nova), e a entrega limita-se a **realtime (ActionCable) no painel**.
| `app/models/notification.rb` (linha de changes) | +`ramon_sla_breach: 13` no enum + título (branch `start_with?('ramon_meeting_', 'ramon_sla_')`) + corpo | alerta de 1ª resposta no sino do SDR/gestor | comercial 02/10 |
| `app/controllers/api/v1/accounts/bulk_actions_controller.rb` | `lead_params`: `sdr_id` só entra pra administrador | papéis: só o gestor troca o SDR em lote | comercial 02/10 |

## Arquivos NOVOS (namespace `ramon/` — não conflitam no rebase)
| Arquivo | Responsabilidade | Fase |
|---|---|---|
| `app/services/ramon/menu_escritorio.rb` + `app/listeners/ramon_escritorio_listener.rb` | menu `input_select` na 1ª mensagem de conversa nova da caixa com `portaria_enabled`, roteia pela escolha (estado em `additional_attributes['ramon_escritorio']`, etiqueta `andamento-ia`; `ramon_escritorio_menu_id` e `ramon_escritorio_corte` cobrem rajada e reabertura); `conversation_resolved` reinicia. PR 2: o listener também trata `assignee_changed` e `conversation_bot_handoff`; liga/desliga a IA de andamento (`para_recepcao`) e `texto_do_handoff` junta o texto da IA à mensagem de handoff. O assistente é identificado pelo NOME `Andamento do escritório` (`NOME_ASSISTENTE`): renomear na interface desliga o recurso | menu-escritorio PR 1 + andamento-ia PR 2 |
| `.github/workflows/ramon-publish.yml` | build + publish da imagem do fork no GHCR | 0 |
| `docs/FORK-PONTOS-DE-REGISTRO.md` | esta lista | 0 |
| `app/javascript/dashboard/assets/scss/_ramon-brand.scss` | tokens de cor bronze (dark) e creme/bronze (light) | 1A |
| `app/javascript/dashboard/routes/dashboard/ramon/ramon.routes.js` | rotas da seção Intranet (inclui `ramon_index` + `ramon_external_shortcuts`) | 1A/1B |
| ~~`app/javascript/dashboard/routes/dashboard/ramon/pages/RamonOverview.vue`~~ | **REMOVIDO na PR-B t3** — placeholder substituído pelo `CommandCenter.vue` | 1A → PR-B t3 |
| `app/javascript/dashboard/api/ramonDashboard.js` | client account-scoped (ApiClient, endpoint singular `ramon_dashboard`, método `get()`) | API client do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/store/modules/ramonDashboard.js` | módulo Vuex: state `{ data, uiFlags }`, action `fetch`, getters `getData`/`getUIFlags` | estado do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/routes/dashboard/ramon/pages/CommandCenter.vue` | tela do Centro de Comando: blocos Hoje (5 StatBlocks), Funil (etapas clicáveis) e Semana; skeleton + recarregar | UI do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/routes/dashboard/ramon/components/command/StatBlock.vue` | cartão de número grande + rótulo + slot da lista | componente do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/routes/dashboard/ramon/components/command/LeadList.vue` | lista clicável de itens (task usa `lead_id`, lead usa `id`) → emite `select` | componente do Centro de Comando | PR-B t3 |
| `app/javascript/dashboard/store/modules/specs/ramonDashboard/{actions,mutations}.spec.js` | specs vitest: fetch popula data e cicla isFetching; mutations | cobertura do módulo ramonDashboard | PR-B t3 |
| `app/javascript/dashboard/routes/dashboard/ramon/pages/ExternalShortcuts.vue` | tela de gestão de atalhos externos (ui_settings) | 1B |
| `app/javascript/dashboard/routes/dashboard/ramon/externalShortcutsDefaults.js` | atalhos padrão (rail + tela) | 1B |
| `app/javascript/dashboard/routes/dashboard/ramon/components/WorldRail.vue` | rail externo 78px (mundos + externos + perfil) | 1B |
| `app/javascript/dashboard/routes/dashboard/ramon/components/IntranetSidebar.vue` | sidebar secundária do mundo Intranet | 1B |
| `app/javascript/dashboard/i18n/locale/en/ramon.json` | textos das telas ramon (inglês) — blocos OVERVIEW, NAV, RAIL, SHORTCUTS | 1A/1B |
| `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` | textos das telas ramon (português) — blocos OVERVIEW, NAV, RAIL, SHORTCUTS | 1A/1B |
| `public/brand-assets/ramon-logo.jpeg` | logo do escritório (apontar via Super Admin) | 1A |
| `public/brand-assets/ramon-monogram.png` | monograma/favicon (apontar via Super Admin) | 1A |
| `public/brand-assets/ramon-logo-dark.png` | logo alpha (texto claro) p/ dark mode — LOGO_DARK | branding 17/07 |
| `enterprise/config/premium_installation_config.yml` | valores da marca da banca como fonte do ReconcilePlanConfigService (o "reset premium" do plano community passa a reforçar o branding próprio) — specs do serviço ajustados junto | branding 17/07 |
| `enterprise/config/premium_features.yml` | `captain_integration` REMOVIDO da lista — sem isso o reconcile diário do plano community desliga o Captain todo dia; spec do serviço ajustado junto (a asserção da conta com Captain foi invertida, não apagada) | área de IA 25/07 |
| `config/initializers/ai_agents.rb` | +`Llm::Config.initialize!` no `after_initialize` — o `Agents::Runner` lê a config GLOBAL do RubyLLM, e o `Agents.configure` daqui só roda se `CAPTAIN_OPEN_AI_API_KEY` existir; sem a chamada, nem o registry commitado nem a credencial do DeepSeek chegam ao runner | área de IA 25/07 |
| `enterprise/app/models/concerns/agentable.rb` | `agent_model` passa a preferir a env `RAMON_CAPTAIN_MODEL`. **Motivo:** nesta instalação o `CAPTAIN_OPEN_AI_MODEL` NÃO é do Captain — guarda `Systran/faster-whisper-medium` do whisper local, lido por `Messages::AudioTranscriptionService`; apontá-lo para um LLM de chat quebra a transcrição de áudio. Sem a env, comportamento idêntico ao upstream. Cobre Assistant e Scenario (os dois incluem o concern) | área de IA 25/07 |
| `enterprise/app/services/messages/audio_transcription_service.rb` | **RAIZ do conflito acima:** a transcrição deixa de ler as `CAPTAIN_OPEN_AI_*` — `uri_base` e `setup_model` sobrescritos com destino próprio (`WHISPER_ENDPOINT`/`WHISPER_MODEL`, envs opcionais `RAMON_WHISPER_ENDPOINT`/`RAMON_WHISPER_MODEL`). Com isso as `CAPTAIN_OPEN_AI_*` voltam a ser do chat do Captain e param de mandar auto-resolver/copiloto/tradução/tagline/Agents SDK pro container de transcrição. A `CAPTAIN_OPEN_AI_API_KEY` segue compartilhada (o base monta o client no `initialize`; o speaches ignora o token) | whisper-config 25/07 |
| `config/agents/tools.yml` + `enterprise/lib/captain/tools/{buscar_processo,consultar_dossie}_advbox_tool.rb` | duas tools nativas de LEITURA no AdvBox para o agente do Captain (busca de processo por nome/CPF e dossiê por id). Ids em singular por causa do `classify` do carregador | área de IA 25/07 |
| `app/javascript/dashboard/routes/dashboard/conversation/KanbanView.vue` | arquivo NOVO dentro de diretório core (não em `ramon/`) — wrapper que monta o `KanbanBoard` no mundo Conversas | 2A |
| `db/migrate/20260628000002_add_auto_create_lead_to_inboxes.rb` | migration: coluna `auto_create_lead` (boolean, default false) em `inboxes` | flag de auto-criação de lead por inbox | 2B |
| `app/listeners/ramon_lead_listener.rb` | listener de auto-criação de lead em `conversation_created`; dedup por contato | funil de leads automático | 2B |
| `spec/listeners/ramon_lead_listener_spec.rb` | specs: cria / inbox-off / dedup-relink | cobertura do RamonLeadListener | 2B |
| `db/migrate/20260828000001_add_portaria_enabled_to_inboxes.rb` | migration: coluna `portaria_enabled` (boolean, default false) em `inboxes` | Portaria (menu de Setores) ligada por caixa | portaria 28/08 |
| `app/controllers/api/v1/accounts/inboxes_controller.rb` + `app/views/api/v1/models/_inbox.json.jbuilder` + `settings/inbox/Settings.vue` + `inboxMgmt.json` en/pt_BR | `:portaria_enabled` em `inbox_attributes`, no jbuilder, `portariaEnabled` em data/sync/payload e toggle `SETTINGS_POPUP.PORTARIA` (só WhatsApp) — mesmo padrão de `auto_create_lead` | toggle da Portaria na caixa | portaria 28/08 |
| `app/services/whatsapp/incoming_message_base_service.rb` | `message_content_attributes` grava `interactive_reply_id` (id do `button_reply`/`list_reply`; o core só guardava o título no `content`) | roteamento da Portaria pelo id do botão | portaria 28/08 |
| ~~`app/listeners/ramon_portaria_listener.rb` + `async_dispatcher.rb`~~ | **REMOVIDO 02/10 (ADR 0004)** — menu da Portaria saiu | — | portaria 28/08 |
| ~~`config/locales/{en,pt_BR}.yml`~~ | **REMOVIDO 02/10 (ADR 0004)** — menu da Portaria saiu | — | portaria 28/08 |
| `app/controllers/api/v1/accounts/leads_controller.rb` + `config/routes.rb` | `for_conversation` vira readonly em caixa com Portaria (abrir a conversa não cria lead); nova collection route `encaminhar_comercial` (time `comercial` + `find_or_create_lead_for` + canal `indicacao`) | Encaminhar ao comercial | portaria 28/08 |
| `app/services/conversations/permission_filter_service.rb` + `app/policies/conversation_policy.rb` | agente vê caixas de que é membro **ou** conversa atribuída a ele **ou** de um time dele (`.or`; policy ganhou `assigned_to_user?`) | atendimento por atribuição | ADR 0004, 02/10 |
| `app/listeners/action_cable_listener.rb` | `conversation.inbox.members` → `conversation_agents(conversation)` (membros + responsável + membros do time) em todos os broadcasts | tempo real p/ quem não é membro | ADR 0004, 02/10 |
| `app/models/inbox.rb` + `assignable_agents_controller.rb` | caixa do escritório: `assignable_agents` = todos os usuários da conta; controller passou a usar `inbox.assignable_agents` | Recepção atribui a não-membro | ADR 0004, 02/10 |
| `app/policies/inbox_policy.rb` + `app/finders/conversation_finder.rb` | `Scope#resolve` = caixas do usuário + caixa do escritório (o front precisa dela pra responder); finder com `inbox_id` usa o mesmo escopo | caixa do escritório visível | ADR 0004, 02/10 |
| `api/leads.js` + `store/modules/leads.js` + `ramon/components/conversation/LeadConversationPanel.vue` + `ramon.json` en/pt_BR | `ensureForConversation` trata 204 (não mescla vazio); action `encaminharComercial`; estado "sem lead" no painel com botão só na triagem da Recepção (conversa sem responsável e sem time — ADR 0004) | Encaminhar ao comercial (UI) | portaria 28/08 |
| `db/migrate/20260701000001_create_lead_activities.rb` | migration: tabela `lead_activities` (account_id, lead_id, user_id opcional, kind, from_value, to_value, created_at; sem updated_at) | timeline de atividades do lead | 1b-i |
| `app/models/lead_activity.rb` | model `LeadActivity` — validação de `kind`, `default_scope` por `created_at` asc | timeline de atividades do lead | 1b-i |
| `spec/models/lead_activity_spec.rb` | specs: válido sem user, exige kind, belongs_to user opcional | cobertura do LeadActivity | 1b-i |
| `app/controllers/api/v1/accounts/lead_activities_controller.rb` | controller read-only `index` (fetch_lead + authorize via LeadPolicy#show?) | endpoint de timeline de atividades do lead | 1b-i |
| `app/policies/lead_activity_policy.rb` | policy com `index?` (evita `Pundit::NotDefinedError`) | autorização do endpoint de atividades | 1b-i |
| `app/views/api/v1/accounts/lead_activities/index.json.jbuilder` e `_lead_activity.json.jbuilder` | serialização `{ payload: [...] }` da timeline | resposta JSON do endpoint de atividades | 1b-i |
| `spec/controllers/api/v1/accounts/lead_activities_controller_spec.rb` | request spec: lista atividades em ordem cronológica, autor e valores | cobertura do endpoint de atividades | 1b-i |
| `db/migrate/20260701000003_create_lead_notes.rb` | migration: tabela `lead_notes` (account_id, lead_id, user_id opcional, body:text, timestamps) + índice `[lead_id, created_at]` | notas discretas do lead | 1b-ii |
| `app/models/lead_note.rb` | model `LeadNote` — validação de `body`, `default_scope` por `created_at` asc | notas discretas do lead | 1b-ii |
| `spec/models/lead_note_spec.rb` | specs: válido com lead+body, exige body, belongs_to user opcional | cobertura do LeadNote | 1b-ii |
| `config/routes.rb` | `resources :notes, only: [:index, :create], controller: 'lead_notes'` dentro do bloco `resources :leads` (após `resources :activities`) | endpoints index/create de notas discretas do lead | 1b-ii |
| `app/controllers/api/v1/accounts/lead_notes_controller.rb` | controller `index`/`create` (fetch_lead + authorize via LeadPolicy#show? em cada action, sem `check_authorization`) | endpoints de notas discretas do lead | 1b-ii |
| `app/policies/lead_note_policy.rb` | policy com `index?`/`create?` (defensiva, mesmo sem `check_authorization` declarado) | autorização do endpoint de notas | 1b-ii |
| `app/views/api/v1/accounts/lead_notes/index.json.jbuilder`, `_lead_note.json.jbuilder` e `create.json.jbuilder` | serialização `{ payload: [...] }` da listagem e da nota criada (render implícito) | resposta JSON do endpoint de notas | 1b-ii |
| `spec/controllers/api/v1/accounts/lead_notes_controller_spec.rb` | request spec: lista notas em ordem cronológica com autor; cria nota autorada pelo usuário atual | cobertura do endpoint de notas | 1b-ii |
| `db/migrate/20260701000004_backfill_lead_notes_from_blob.rb` | migration idempotente: copia `leads.notes` (blob) → 1 `LeadNote` por lead (user nil, `created_at = lead.created_at`); `down` no-op | migração do blob para notas discretas | 1b-ii |
| `db/migrate/20260701000005_remove_notes_from_leads.rb` | migration: `remove_column :leads, :notes, :text` | remoção definitiva do blob `leads.notes` | 1b-ii |
| `app/controllers/public/api/v1/ramon_leads_controller.rb` | endpoint público de captação: honeypot, token ENV (`RAMON_LEAD_CAPTURE_TOKEN` + `RAMON_LEAD_CAPTURE_ACCOUNT_ID`), contact find-or-create por telefone, dedup de lead aberto → nota | leads das LPs nascem no funil | A-leads |
| `spec/requests/public/api/v1/ramon_leads_controller_spec.rb` | request spec do endpoint (criação, honeypot, 401, 422, dedup, won/lost) | cobertura CI | A-leads |
| `db/migrate/20260703000001_create_ramon_theses.rb` | migration: tabelas `theses` (account_id, name, description, area, active, position) e `thesis_items` (thesis_id FK cascade, section, title, content, position) + `leads.thesis_id` (FK `on_delete: :nullify`) + backfill de seed via `Account.find_each` | teses (playbooks de venda) e itens | F2.1a |
| `app/models/thesis.rb` | `belongs_to :account`, `has_many :thesis_items` (ordenado, destroy) e `:leads` (nullify); name único por conta; default_scope por position | tese/playbook | F2.1a |
| `app/models/thesis_item.rb` | `belongs_to :thesis`; `SECTIONS = abertura/apresentacao/qualificacao/objecao/documento` (inclusion); content obrigatório; default_scope por position | item de playbook | F2.1a |
| `app/policies/thesis_policy.rb` | leitura (`index?`/`show?`) admin+agent; escrita (`create?`/`update?`/`destroy?`/`reorder?`) só administrator | autorização de teses | F2.1a |
| `app/policies/thesis_item_policy.rb` | escrita só administrator (leitura simbólica p/ simetria; itens só existem no show da tese) | autorização de itens | F2.1a |
| `app/controllers/api/v1/accounts/theses_controller.rb` | CRUD + `reorder` (transação, `ids` ordenados); index leve, show com `items`; escopo `Current.account.theses` | API de teses | F2.1a |
| `app/controllers/api/v1/accounts/thesis_items_controller.rb` | `create`/`update`/`destroy` + `reorder`, aninhado e escopado pela tese | API de itens | F2.1a |
| `app/views/api/v1/accounts/theses/{index,show}.json.jbuilder` | index: id/name/description/area/active/position (SEM items); show: idem + `items` (id/section/title/content/position) | JSON de teses | F2.1a |
| `app/views/api/v1/accounts/thesis_items/{index,show}.json.jbuilder` | show do item (id/section/title/content/position/thesis_id) | JSON de itens | F2.1a |
| `app/javascript/dashboard/api/theses.js` | client HTTP account-scoped: CRUD/reorder de teses + `createItem/updateItem/deleteItem/reorderItems` aninhados | API client frontend | F2.1a |
| `app/javascript/dashboard/store/modules/theses.js` | módulo Vuex (molde leadConfig): `SET_THESES` faz MERGE por id (payload leve do reorder/index não trunca description/items enriquecidos pelo show) | estado de teses | F2.1a |
| `app/javascript/dashboard/routes/dashboard/ramon/pages/Playbooks.vue` | tela mestre-detalhe (Intranet, admin): lista de teses (add/remover/mover) + detalhe com campos e itens por seção, CRUD inline sem modais | UI de gestão de playbooks | F2.1a |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadPlaybook.vue` | aba "Playbook" do painel do lead: consulta das seções qualificacao/objecao/documento da tese do lead, botão copiar por item | consulta na conversa | F2.1a |
| `db/seeds/ramon/theses_seed.yml` | seed idempotente: 5 teses de incapacidade / 67 itens (B31, B32, auxílio-acidente, BPC/LOAS deficiência, 25%) | dados default | F2.1a |
| `spec/factories/{theses,thesis_items}.rb` + specs (models, requests, store, páginas) | cobertura CI da fatia | specs | F2.1a |
| `spec/models/thesis_spec.rb` | specs do model `Thesis` (validações, associações, posição default, dedup name) | cobertura do model Thesis | F2.1a |
| `spec/models/thesis_item_spec.rb` | specs do model `ThesisItem` (validações, belongs_to, posição, content sanitizado) | cobertura do model ThesisItem | F2.1a |
| `spec/controllers/api/v1/accounts/theses_controller_spec.rb` | request specs: index, show, create, update, destroy, reorder; autorização | cobertura do controller de teses | F2.1a |
| `spec/controllers/api/v1/accounts/thesis_items_controller_spec.rb` | request specs: create, update, destroy, reorder dentro de tese; autorização | cobertura do controller de itens | F2.1a |
| `app/javascript/dashboard/store/modules/specs/theses/actions.spec.js` | specs: fetch teses, criar, editar, deletar, reorder; sync realtime | cobertura de actions | F2.1a |
| `app/javascript/dashboard/store/modules/specs/theses/getters.spec.js` | specs: getters (list, by id, count, etc.) | cobertura de getters | F2.1a |
| `app/javascript/dashboard/store/modules/specs/theses/mutations.spec.js` | specs de mutations (SET_THESES, ADD_THESIS, EDIT_THESIS, DELETE_THESIS, UI_FLAG) | cobertura de mutations | F2.1a |
| `app/javascript/dashboard/routes/dashboard/ramon/pages/specs/Playbooks.spec.js` | component specs: render listagem, criar/editar modals, reorder interação | cobertura de Playbooks.vue | F2.1a |
| `app/javascript/dashboard/ramon/components/conversation/specs/LeadPlaybook.spec.js` | component specs: seletor de tese, preview playbook expand-collapse, integração com lead | cobertura de LeadPlaybook.vue | F2.1a |
| `app/javascript/dashboard/routes/dashboard/ramon/components/specs/IntranetSidebar.spec.js` (linha de changes) | — já existia; 6 linhas de contexto p/ novo menu item "Playbooks" | sidebar item novo | F2.1a |
| `spec/controllers/api/v1/accounts/leads_controller_spec.rb` (linha de changes) | — já existia; 29 linhas p/ novo atributo `thesis_id` em lead | cobertura do novo campo | F2.1a |
| `spec/models/lead_spec.rb` (linha de changes) | — já existia; lines para `belongs_to :thesis`, validação, activity record | cobertura do model | F2.1a |
| `app/javascript/dashboard/routes/dashboard/conversation/specs/LeadConversationPanel.spec.js` (linha de changes) | — já existia; 29 linhas p/ novo componente `LeadPlaybook` na lista | cobertura de integração | F2.1a |
| `app/javascript/dashboard/routes/dashboard/lead/specs/LeadFields.spec.js` (linha de changes) | — já existia; 19 linhas p/ novo campo `thesis_id` (dropdown) | cobertura do campo | F2.1a |
| `app/javascript/dashboard/components/kanban/specs/LeadDrawer.spec.js` (linha de changes) | — já existia; 4 linhas de contexto | drawer: sem mudança funcional | F2.1a |
| `spec/factories/leads.rb` (não listado no diff?) | — possivelmente ya existía; confirmar se tem `thesis: association` | factory de lead com tese | F2.1a |
| `spec/services/leads/seed_default_config_service_spec.rb` (linha de changes) | — já existia; 18 linhas p/ cobertura de seed de teses | cobertura de seed | F2.1a |
| `app/controllers/api/v1/accounts/lead_tasks_controller.rb` | controller CRUD + `complete` (fetch_lead condicional, fetch_task, `authorize(LeadTask)`); index escopado ao lead ou à conta (`account_scope` com `includes(:lead)` + filtros open/overdue/today) | API de tarefas do lead | PR-A t2 |
| `app/policies/lead_task_policy.rb` | policy `index?/create?/update?/complete?/destroy?` = admin+agent (molde `lead_note_policy`) | autorização das tarefas | PR-A t2 |
| `app/views/api/v1/accounts/lead_tasks/{index,create,update}.json.jbuilder` + `_lead_task.json.jbuilder` | serialização `{ payload: [...] }` / task única; partial com `id lead_id user_id title kind due_at completed_at created_at` + `lead_name` (via `task.lead.name`) | resposta JSON das tarefas | PR-A t2 |
| `spec/controllers/api/v1/accounts/lead_tasks_controller_spec.rb` | request spec: lista ordenada, cria (autor), atualiza, completa (`completed_at`), remove, nega estranho (401/404), coleção da conta `scope=overdue` | cobertura da API de tarefas | PR-A t2 |
| `app/javascript/dashboard/api/leadTasks.js` | client axios (base `leads` account-scoped): `get/create/update/complete/delete(leadId, ...)` nas rotas `/leads/:id/tasks` + `getAccountScope(scope)` em `/lead_tasks` | API client de tarefas do lead | PR-A t4 |
| `app/javascript/dashboard/store/modules/leadTasks.js` | módulo Vuex: state `{ records, uiFlags }`; actions `fetchForLead/fetchAccountScope/create/complete/destroy`; getters `getByLead` (só abertas, due_at asc) e `getAccountTasks`; mutations fazem MERGE por id (upsert sem truncar records de outros leads) | estado das tarefas do lead | PR-A t4 |
| `app/javascript/dashboard/store/modules/specs/leadTasks/{actions,getters,mutations}.spec.js` | specs vitest: merge por id no upsert, `getByLead` só abertas ordenadas, actions com axios mockado | cobertura do módulo leadTasks | PR-A t4 |
| `app/javascript/dashboard/store/modules/specs/leadConfig/getters.spec.js` | specs vitest: `getLostReasons`, pass-through de probability/stalled_after_days | cobertura de leadConfig (novos campos) | PR-A t4 |
| `app/javascript/dashboard/store/modules/specs/leads/filters.spec.js` (linha de changes) | +teste dos filtros de cadência (omite booleanos false) | cobertura dos filtros novos | PR-A t4 |
| `app/services/ramon/prioridade_unica.rb` + `app/models/concerns/lead_prioridade.rb` + gancho em `RamonConversa` | prioridade única: `leads.priority` na escala da conversa, cópia nos dois sentidos, rótulo gravado, alinhamento | visual-liderhub P08a |

| `db/migrate/20260703000003_create_ramon_triage.rb` + tabelas `triage_agents`/`lead_triages` | migração própria (não conflita com core) — colunas kit/kit_status já reservadas | dados da triagem/kit | F2.1b |
| `app/models/{triage_agent,lead_triage}.rb` + `lib/ramon/llm_client.rb` + `app/services/leads/triage_service.rb` + `app/jobs/leads/triage_job.rb` | arquivos NOVOS em namespace próprio: agente de IA (provider/model/prompt/sensitive), triagem assíncrona via RubyLLM, trava LGPD | triagem IA nativa | F2.1b |
| `config/routes.rb` (linha ~296) | `resources :triages` aninhado em leads + `resources :triage_agents`; **F2.1c**: `member { post :kit }` em triages | rotas da triagem/kit | F2.1b/c |
| `app/controllers/api/v1/accounts/{lead_triages,triage_agents}_controller.rb` + jbuilders + policies | API da triagem (sweep de órfãs no create) e CRUD de agentes; **F2.1c**: action `kit` (guarda status done, enfileira KitJob) e `kit`/`kit_status` no partial | API triagem/kit | F2.1b/c |
| `app/models/lead.rb` (`push_event_data`) | `latest_triage:` slice compacto no broadcast; **F2.1c**: inclui `:kit_status`; (fix #25: `value&.to_f` — BigDecimal quebra strict_args) | realtime do painel | F2.1b/c |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadTriage.vue` + `pages/TriageAgents.vue` + store `triageAgents` + `db/seeds/ramon/triage_agents_seed.yml` | aba Triagem (markdown via MessageFormatter, fix #26) e tela Agentes de IA (toggle LGPD) | UI da triagem | F2.1b |
| `app/services/leads/kit_service.rb` + `app/jobs/leads/kit_job.rb` | NOVOS: 2ª passada de IA (prompt fixo portado da intranet, parse tolerante de JSON com cercas), grava `kit` jsonb + `kit_status` | Kit do Closer | F2.1c |
| `app/javascript/dashboard/routes/dashboard/ramon/helpers/kitBlocks.js` | NOVO helper puro: `stageMode(lead)` (won/lost→encerrado; reuniões→closer; default sdr) e `kitBlocks(mode)` | blocos por etapa | F2.1c |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadKit.vue` | NOVO: aba "Kit" no painel do lead — gerar/regerar, blocos por modo com copiar | UI do kit | F2.1c |
| `app/javascript/dashboard/api/leads.js` (linha de changes) | já existia; `getTriages/createTriage` (F2.1b) + `createKit` (F2.1c) | API client | F2.1b/c |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue` (linha de changes) | já existia; abas Triagem (b) e Kit (c); X de fechar + discard no rodapé (#26) | painel do lead | F2.1b/c |
| specs das fatias (services, controllers, models, componentes, helper) | cobertura CI de triagem e kit | specs | F2.1b/c |
| `spec/requests/ramon/contact_marketing_consent_spec.rb` | NOVO: request spec do toggle manual de consentimento via `contacts#update` (merge de `custom_attributes.consent_marketing`, preserva demais chaves) | cobertura do consentimento manual | consent |
| `app/services/ramon/contact_anonymizer.rb` | anonimiza o titular (nome → "Titular anonimizado #id", zera email/phone/identifier/cpf/data_nascimento/sexo/attrs, purga avatar), redige PII de mensagens e notas via `Ramon::Pseudonymizer` e purga a trilha do audited | LGPD art. 16 | 7c |
| `app/services/ramon/contact_anonymizer.rb` (12/11) + `app/services/ramon/rastros_do_titular.rb` | não cliente: transação; leads (nome, CNIS, link mágico, motivos; só `meta_referral` fica), notas/tarefas/reuniões/histórico mascarados, cálculos e sugestões apagados, todos os anexos, IA, fluxos cancelados, audits de Lead (motivos); pasta do Drive → lixeira depois do commit. Cliente ou contato com petição: recusa (#355) | LGPD art. 16, decisões de 12/11 | #357 |
| `app/services/ramon/titular_export.rb` | dump JSON completo do titular: dados cadastrais, leads (atividades/notas/tarefas/triagens), notas do contato, conversas com mensagens | LGPD art. 18 | 7c |
| `app/controllers/api/v1/accounts/titular_exports_controller.rb` | GET show → `render json` do `Ramon::TitularExport` | endpoint do export | 7c |
| `app/policies/titular_export_policy.rb` | `show?` só administrator | autorização do export | 7c |
| `spec/services/ramon/{contact_anonymizer,titular_export}_spec.rb` + `spec/controllers/api/v1/accounts/titular_exports_controller_spec.rb` + `spec/models/concerns/ramon_pessoa_spec.rb` | cobertura: anonimização + redação + purge de audits; export com conversas/mensagens; endpoint (admin ok / agent 401); audited grava PII e ignora não-PII | specs | 7c |
| `app/javascript/dashboard/routes/dashboard/ramon/pages/Agenda.vue` | visão calendário semanal (7 colunas) das lead_tasks abertas; card → Funil + drawer do lead | aba Agenda | 9c-agenda |
| `ramon.routes.js` + `IntranetSidebar.vue` + `ramon.json` (en/pt_BR) | rota `ramon_agenda`, item de menu e i18n (NAV.AGENDA, AGENDA.*, KIND.MEETING_*) | aba Agenda | 9c-agenda |
| `lib/ramon/motor_client.rb` | NOVO: cliente HTTP (HTTParty) do motor de cálculos (`ENV MOTOR_CALCULOS_URL`, timeouts 5s/15s, `UnavailableError`/`ValidationError`) | integração hub↔motor | Onda 2 |
| `app/controllers/api/v1/accounts/lead_simulacoes_controller.rb` | NOVO: `POST /leads/:id/simulacao` — monta payload do motor (12 competências do salário médio), estima atrasados (mensal × meses DER→hoje) e aplica honorário da tese; 422/503 com mensagem | Simulador ao vivo | Onda 2 |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadSimulador.vue` | NOVO: seção "Simulador" do painel do lead (form mínimo, cartão de resultado, disclaimer OAB fixo, estado motor-fora-do-ar) | Simulador ao vivo | Onda 2 |
| `app/javascript/dashboard/api/leads.js` (linha de changes) | já existia; +`simulate(leadId, payload)` | API client | Onda 2 |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue` (linha de changes) | já existia; +AccordionItem "Simulador" (recolhido por padrão, após o Kit) | painel do lead | Onda 2 |
| `spec/controllers/api/v1/accounts/lead_simulacoes_controller_spec.rb` + `.../specs/LeadSimulador.spec.js` | specs: sucesso (WebMock), 422 do motor, motor fora do ar/sem ENV, honorário da tese, pré-preenchimento e estados do form | cobertura CI | Onda 2 |
| `db/migrate/20260710000001_add_cnis_to_leads.rb` | NOVO: coluna `cnis` (jsonb) no Lead — CNIS parseado por caso | CNIS no Simulador | Onda 3b |
| `app/controllers/api/v1/accounts/lead_cnis_controller.rb` | NOVO: `POST/DELETE /leads/:id/cnis` — proxy multipart pro motor `/cnis`, guarda entrada+vínculos+avisos no lead | CNIS no Simulador | Onda 3b |
| `lib/ramon/motor_client.rb` (linha de changes) | já existia; +`cnis(arquivo, sexo:)` multipart, read_timeout 60s | cliente do motor | Onda 3b |
| `app/models/lead.rb` (linha de changes) | já existia; +`cnis_resumo` (JSON nativo, entra no `push_event_data`) | CNIS no Simulador | Onda 3b |
| `app/controllers/api/v1/accounts/lead_simulacoes_controller.rb` (linha de changes) | já existia; +`usar_cnis` — segurado e competências reais do CNIS substituem a estimativa 12× salário | CNIS no Simulador | Onda 3b |
| `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadSimulador.vue` (linha de changes) | já existia; +bloco CNIS (upload PDF, chip com resumo/avisos, remover; esconde campos manuais) | CNIS no Simulador | Onda 3b |
| `spec/controllers/api/v1/accounts/lead_cnis_controller_spec.rb` | specs: upload/resumo/422/503/sem arquivo/DELETE | cobertura CI | Onda 3b |
| `db/migrate/20260710120001_create_advbox_events.rb` + `app/models/advbox_event.rb` | tabela `advbox_events` (payload cru jsonb + event_key único = idempotência/replay) | webhook ADVBOX | Flowter |
| `app/controllers/public/api/v1/advbox_webhooks_controller.rb` | `POST /public/api/v1/advbox_webhooks` — Bearer estático (Flowter não assina HMAC), captura payload cru, enfileira job | webhook ADVBOX | Flowter |
| `app/jobs/ramon/advbox_event_job.rb` + `app/services/ramon/advbox_event_processor.rb` | roteia evento por nome de etapa/tarefa (normalizado sem acento) → won/atividade/follow-up/rascunho; match por CPF→telefone | webhook ADVBOX | Flowter |
| `app/jobs/ramon/ntfy_push_job.rb` (linha de changes) | já existia; +kwargs `title:`/`body:` opcionais p/ push custom (retrocompatível) | notificação ADVBOX | Flowter |
| `config/routes.rb` + `config/initializers/rack_attack.rb` (linhas de changes) | rota pública advbox_webhooks + throttle 60/min | webhook ADVBOX | Flowter |
| `config/routes.rb` | `resource :ramon_relatorios, only: [:show]` na seção ramon (junto de `ramon_watchdog`) | página Relatórios (embed Metabase) | BI |
| `spec/requests/public/api/v1/advbox_webhooks_spec.rb` + `spec/services/ramon/advbox_event_processor_spec.rb` | specs: auth/idempotência/captura + roteamento dos fluxos | cobertura CI | Flowter |
| `lib/ramon/motor_client.rb` + `app/controllers/api/v1/accounts/lead_cnis_controller.rb` (linhas de changes) | `/cnis` repassa `excluir_seqs`/`mensalidades` crus ao motor (validação lá) e guarda em `cnis['parametros']`; +GET show p/ a UI de ajustes; PDF NÃO fica no servidor (reaplicar = reenviar) | Simulador ajustes CNIS | Parâmetros motor |
| `app/controllers/api/v1/accounts/lead_simulacoes_controller.rb` (linha de changes) | repassa `memoria_calculo` (opt-in) ao motor — relatório competência-a-competência | Simulador memória | Parâmetros motor |
| `app/javascript/dashboard/components-next/Contacts/Pages/ContactDetails.vue` | +botão "Linha da Vida" no cabeçalho do contato (router → `ramon_linha_da_vida`) | atalho contato→lifeline | polimento-2 |
| `app/javascript/dashboard/i18n/locale/{en,pt_BR}/contact.json` | +`CONTACTS_LAYOUT.DETAILS.LIFELINE_BUTTON` | i18n do botão | polimento-2 |
| `.../ramon/components/conversation/LeadSimulador.vue` (linhas de changes) | painel "Ajustar vínculos" (checkbox fora-da-média + mensalidade real), duas médias (RMI 100% × descartes) e tabela de memória de cálculo | Simulador | Parâmetros motor |
| `public/dashboard-apps/{espelho,dossie}.html` | páginas estáticas p/ Dashboard Apps nativos (mesmo host → herda sessão, passa no SAMEORIGIN); espelho imprime o appContext, dossie renderiza o Dossiê 30s via APIs existentes | Dashboard Apps | F3 Chatwoot 14/07 |
| `app/controllers/api/v1/accounts/leads_controller.rb` (1 linha) | `for_conversation` resolve por `display_id` (o que a SPA manda), não pela PK global — bug latente enquanto id==display_id por conta única | fix | F3 Chatwoot 14/07 |
| `app/javascript/dashboard/components/widgets/conversation/ConversationHeader.vue` (2 linhas) | +`LeadPanelToggle` (botão rotulado "Painel do lead" nas ações do cabeçalho) | acesso claro ao painel do lead | painel-lead 20/07 |
| `app/javascript/dashboard/components-next/Conversation/SidepanelSwitch.vue` | prop `hideContact` — ConversationView esconde a pílula flutuante (só Copilot a mantém viva) | painel do lead saiu da pílula | painel-lead 20/07 |
| `app/javascript/dashboard/routes/dashboard/conversation/ConversationView.vue` (1 linha) | `hide-contact` no SidepanelSwitch | idem | painel-lead 20/07 |
| `app/javascript/dashboard/i18n/locale/pt_BR/conversation.json` (1 linha) | `CONVERSATION.SIDEBAR.CONTACT`: "Contatos" → "Painel do lead" | rótulo real do painel | painel-lead 20/07 |
| `app/services/search_service.rb` (1 token) | `filter_leads` (bloco já do fork) ganhou `.funil` — caso de cálculo fora do Cmd+K | Cálculos-AdvBox 20/07 | calculos-advbox 20/07 |
| `app/models/contact.rb` (2 guards) | `dispatch_create/update_event` respeitam `Current.suppress_import_events` (import CSV em massa não estoura 1 broadcast/linha) | import 10k | hardening-2 21/07 |
| `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` (1 bloco `md:hidden`) | atalho "Intranet" no topo do nav mobile — a rail de mundos é `hidden` no celular | troca de mundo no celular | hardening-2 21/07 |
| `inboxes.first_response_sla_minutes` (migração + `inboxes_controller`/`_inbox.json.jbuilder`/`Settings.vue` — linhas de changes nos mesmos pontos do `auto_create_lead`) | SLA de 1ª resposta por inbox: campo numérico junto do toggle, `Lead#sla_info` no índice/broadcast, timer no card, badge de coluna e motivo `SLA_BREACH` na Esteira | SLA 1º contato (mock 3a) | redesign 23/07 |
| `lib/ramon/motor_client.rb` (linha de changes) | já existia; +`pensao(payload)`/`maternidade(payload)`/`planejamento_previdenciario(payload)` via `post_json` (`read_timeout: 60`) + `planejamento_previdenciario_pdf(dados)` espelhando `liquidacao_pdf` (bytes crus, `read_timeout: 60`) | cliente do motor — fatias 2-3 (pensão/maternidade/planejamento) | ui-motor-pensao-maternidade-planejamento |
| `app/controllers/api/v1/accounts/lead_pensoes_controller.rb` | NOVO: `POST /leads/:id/pensao` — mirror `lead_elegibilidades_controller` (CNIS do lead, fallback pro contato); valida `data_obito`/`dependentes` (min 1, repassado cru); `decisoes` (desemprego/facultativo/uniao_2_anos, false explícito) | proxy pensão por morte | ui-motor-pensao-maternidade-planejamento |
| `app/controllers/api/v1/accounts/lead_maternidades_controller.rb` | NOVO: `POST /leads/:id/maternidade` — mirror `lead_elegibilidades_controller`; valida `data_evento` + `categoria` (empregada/ci_facultativa/especial) | proxy salário-maternidade | ui-motor-pensao-maternidade-planejamento |
| `app/controllers/api/v1/accounts/lead_planejamentos_controller.rb` | `POST /leads/:id/planejamento` (calcular, sem histórico) + `POST .../gerar` (histórico + `Ramon::PlanejamentoGerarJob`) + `GET .../geracao` + `GET .../arquivo`; corpo/nomes/arquivos em `Ramon::PlanejamentoPrevidenciario`; `dados` via `to_unsafe_h` | proxy planejamento de aposentadoria + PDF consultivo | ui-motor-pensao-maternidade-planejamento |
| `spec/controllers/api/v1/accounts/{lead_pensoes,lead_maternidades,lead_planejamentos}_controller_spec.rb` | cobertura: 401, sucesso (CNIS/fallback contato, payload montado), campos obrigatórios ausentes → 422, `ValidationError` → 422, `UnavailableError` → 503; planejamento: calcular/gerar/geracao/arquivo (PDF do Redis, expirado → 404) | specs CI | ui-motor-pensao-maternidade-planejamento |
| `app/services/ramon/planejamento_previdenciario.rb`, `app/jobs/ramon/planejamento_gerar_job.rb` | NOVOS: corpo do motor, nomes dos arquivos, geração de PDF + memória (Redis 1 h + Drive do cliente) | planejamento previdenciário | planejamento-previdenciario-hub |
| `lib/ramon/drive_client.rb` | `substituir(name:, io:, content_type:, parent_id:)` — troca arquivo de mesmo nome na pasta | reenvio do planejamento sem duplicar | planejamento-previdenciario-hub |
| `lib/ramon/drive_client.rb` | `lixeira(pasta_id)` — manda à lixeira só pasta dentro da raiz, nunca a raiz | eliminação LGPD de não cliente | #357 |
| `app/controllers/concerns/registra_calculo.rb` | `registrar_calculo` devolve o registro (ou `nil`) | `gerar` precisa do id | planejamento-previdenciario-hub |
| `app/javascript/dashboard/helper/themeHelper.js` | default `'dark'` → `'light'` (linha 6) | marca é light por padrão (Onda A) | Onda A |
| `db/migrate/20260814000002_add_lead_to_ramon_reunioes.rb` | migration: `add_reference :lead` (FK simples, coluna nullable) em `ramon_reunioes`; o nullify na exclusão vem do `has_many :reunioes, dependent: :nullify` no model `Lead` | associação reunião → lead para contexto da ficha | Onda A |
| `app/javascript/dashboard/routes/dashboard/ramon/components/ficha/EsteiraEtapas.vue` | NOVO: componente visual das etapas da esteira na ficha (barra com status) | UI da ficha — Onda A | Onda A |
| `app/javascript/dashboard/routes/dashboard/ramon/components/ficha/specs/EsteiraEtapas.spec.js` | specs vitest: render das etapas, marcação de ativa, rótulos | cobertura do componente EsteiraEtapas | Onda A |
| `spec/models/reuniao_spec.rb` (linha de changes) | já existia; +specs da associação com lead / `dependent: :nullify` (Onda A) | cobertura do model Reuniao | Onda A |
| `spec/services/ramon/dossie_service_spec.rb` (linha de changes) | já existia; +specs de esteira/docs/calculos/reuniões agregados na ficha (Onda A) | cobertura do serviço de agreg. da ficha | Onda A |
| `enterprise/lib/captain/tools/{playbook_da_tese,simular_honorario,historico_do_contato,agenda_do_escritorio,funil_hoje,publicacoes_advbox}_tool.rb` (+ specs em `spec/enterprise/lib/captain/tools/`) | 6 tools de LEITURA para o Assistente (playbook/honorário/histórico/agenda do dia/placar do funil/publicações AdvBox); todas devolvem String e `rescue` de indisponibilidade | Inteligência Onda 2 | inteligencia 16/08 |
| `enterprise/lib/captain/tools/advbox_mcp_escrita_tool.rb` + filhas `criar_{tarefa,movimentacao,cliente}_advbox_tool.rb` + `configuracoes_advbox_tool.rb` (+ spec) | escrita no AdvBox pelo Copiloto em 2 tempos: sem `codigo` = prévia + hash dos dados; com o código (após ok do humano) = grava via MCP; só tarefa/movimentação/cliente (`PERMITIDAS`); base ganhou `escrita?` + coerção de boolean | Trilha 1b (escrita com confirmação) | copiloto 18/08 |
| `enterprise/lib/captain/tools/advbox_mcp_tool.rb` + 9 filhas `{processo,movimentacoes,historico_tarefas,ultimas_movimentacoes,tarefas,buscar_cliente,cliente,documentos,link_documento}_advbox_tool.rb` (+ `spec/enterprise/lib/captain/tools/advbox_mcp_tool_spec.rb`) | ponte Copiloto→MCP do AdvBox: `mcp_tool 'advbox_x'` herda descrição/params/execução de `Ramon::AdvboxMcpService` (só LEITURA; escrita recusada na classe); `buscar_processo_advbox` ganhou `numero_processo`; +9 ids em `tools.yml`; skill "Consultas no AdvBox" no seed do Copiloto | Trilha 1 (mais tools ADVBOX no Copiloto) | copiloto 18/08 |
| `config/agents/tools.yml` (linha de changes) | +7 ids acima; `faq_lookup` descrito como "Busca textual nas FAQs aprovadas" (Onda 1); **`resolve_conversation` REMOVIDO** do catálogo (D11: o assistente não fecha conversa sozinho — a classe `ResolveConversationTool` fica no repo, só sai do catálogo) | Inteligência Ondas 1+2 | inteligencia 16/08 |
| `app/models/message.rb` | `before_create :ramon_carimbar_rascunho, if: -> { Ramon::RascunhoCarimbo.candidata?(self) }` (após `after_create_commit :execute_after_create_commit_callbacks`) → `Ramon::RascunhoCarimbo` | carimbo "veio de rascunho da IA" na mensagem humana | inteligencia 17/08 |
| `app/views/layouts/vueapp.html.erb` (1 linha) | +`ramonCopilotoModoDefault` em `window.chatwootConfig` (`Ramon::CopilotoModo.default` se enterprise, senão `'rascunho'`) | expor o default do copiloto (env `RAMON_COPILOTO_MODO_DEFAULT`) pro front | inteligencia 17/08 |
| `app/services/ramon/papeis.rb` + `app/models/concerns/lead_comercial.rb` (+ specs) | papéis SDR/Closer = Times nativos `sdr`/`closer`, gestor = administrador; lead novo → SDR com menos leads abertos (conversa sem responsável vira dele); reunião marcada → Closer; SLA padrão 5 min + escalada 60 min aos gestores; reunião qualificada (`POST /leads/:id/reuniao`, `LeadPolicy#reuniao?`); carimbo `docs_completos_em` | operação SDR+Closer (playbook 05 §13 itens 1–5) | comercial 02/10 |
| `app/jobs/ramon/contrato_limpo_job.rb` (cron horário) + `app/models/meta_comercial.rb` + `app/services/ramon/extrato_variavel.rb` + `RamonExtratoController`/`RamonExtratoPolicy` + `pages/Extrato.vue` | contrato limpo = GREATEST(assinatura + 7d, docs completos), carimbado 1x; extrato mensal por pessoa nas duas grades de 09/11/2026 (A separado: valor até a meta e acima × fator; B híbrido: comissão da tese + Programa de Metas `ProgramaMetas`), com DSR; gestor lança grade/meta/fator e o Programa (`get :programas`/`post :programa` em `config/routes.rb`), agente vê só o seu | playbook 05 §13 itens 5–6 | comercial 02/10 |
| `config/routes.rb` (`post :apto` no member de `leads` + `resources :lead_aptos` com `validar_lote`) + `config/schedule.yml` (`ramon_contrato_apto_job`, minuto 15) + `app/services/ramon/contrato_apto.rb` + `LeadAptoController` + `Ramon::ContratoAptoJob` + `LeadApto.vue` + `ValidacaoApto.vue` (lista em lote) + `Ramon::ResponsavelAdvbox` + colunas em `leads`/`theses` (migração 20261109120000) | contrato apto: o advogado da tese valida ou devolve com motivo; 5 dias úteis sem resposta = apto sozinho; depois de apto a comissão é devida | briefing 2026-11-09 extrato duas grades §4 | comercial 09/11 |
| `app/dispatchers/async_dispatcher.rb` (guard + `publish_equipe`) | evento da caixa Equipe (`Ramon::Equipe.evento?`: conversa/mensagem/contato/caixa) vai só ao `NotificationListener` — hub surdo | chat da equipe como caixa (ADR 0011) | equipe-chat-caixa 31/10 |
| `app/services/conversations/permission_filter_service.rb` + `app/policies/conversation_policy.rb` (`agent_can_view_conversation?`) | na caixa Equipe só quem participa vê (+ admin); atribuição, time e membro de caixa não dão acesso | ADR 0011 | equipe-chat-caixa 31/10; equipe-whatsapp 02/11 |
| `app/policies/inbox_policy.rb` (`Scope#resolve`) + `app/models/inbox.rb` (`assignable_agents`) | caixa Equipe listada para todos; qualquer usuário pode participar | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/finders/conversation_finder.rb` (`find_conversation_by_inbox`) | conversa da Equipe só aparece dentro da caixa Equipe (fora de "Todas") | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/listeners/action_cable_listener.rb` (`conversation_agents`) | na caixa Equipe só participantes recebem o tempo real (admins via `user_tokens`) | ADR 0011 | equipe-chat-caixa 31/10; equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/conversations_controller.rb` (`update_last_seen`, 1 linha) + `_conversation.json.jbuilder` (`unread_count`) + `presenters/conversations/ramon_event_data.rb` | não-lida por pessoa na Equipe (`conversation_participants.last_seen_at`); broadcast sem `unread_count` | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/jobs/conversations/resolution_job.rb` | auto-resolver da conta pula a caixa Equipe | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/models/team_member.rb` + `app/models/account_user.rb` (1 `after_commit` cada) | `Ramon::Equipe.sincronizar(account)` — canal do setor/Geral acompanha time e conta | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/views/api/v1/models/_inbox.json.jbuilder` (`equipe`) + migração `20261031100002_equipe_caixa` (`inboxes.equipe`, `conversation_participants.last_seen_at`) | flag da caixa Equipe no front | ADR 0011 | equipe-chat-caixa 31/10 |
| front: `components/ChatList.vue` (seletor 1:1, aba "Todas"), `ConversationView.vue` (sem painel de contato), `components-next/sidebar/Sidebar.vue` (badge), `store/modules/conversations/actions.js` + `actions/messageReadActions.js` (não-lida local), `helper/actionCable.js` (aviso) | caixa Equipe na tela de Conversas | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/controllers/public/api/v1/inboxes_controller.rb` (`set_inbox_channel`, 1 linha) + `app/controllers/api/v1/accounts/leads_controller.rb` (`for_conversation` readonly) | API pública recusa a caixa Equipe; painel do lead nunca cria lead nela | ADR 0011 | equipe-chat-caixa 31/10 |
| NOVOS: `app/services/ramon/equipe.rb`, `RamonEquipeController` (`resource :ramon_equipe` + `post :conversa` em `config/routes.rb`), `stores/equipe.js`, `api/ramonEquipe.js`, `ramon/components/equipe/EquipeNova1a1.vue`; migração `20261031100001_drop_ramon_chat` (sai o módulo do #303) | chat da equipe como caixa | ADR 0011 | equipe-chat-caixa 31/10 |
| `app/models/notification.rb` (+`ramon_pasta_pronta: 18`, título e `push_message_title`) + `config/locales/{en,pt_BR}.yml` (`notification_title.ramon_pasta_pronta`, `pasta_sem_titulo`) | notificação nova: sino do responsável quando a esteira deixa uma pasta pronta; título interno, nunca no push público | ADR 0012 | peticionamento-pasta 02/11 |
| `app/models/account.rb` (1 `has_many :pastas_prontas`) + `config/schedule.yml` (`ramon_pastas_prontas_job`, */5) + `config/routes.rb` (`pela_pasta`, `pastas_prontas`, `reler_pasta`, `confirmar` em `ramon_peticoes`) + `app/policies/ramon_peticao_policy.rb` (+4 ações) | peticionamento pela pasta; migrações `20261102120000` e `20261102120001` | ADR 0012 | peticionamento-pasta 02/11 |
| `routes/dashboard/notifications/components/NotificationsView.vue` (branch `ramon_pasta_pronta`) + `ramon/components/SinoNotificacoes.vue` (branch `PastaPronta`) + `i18n/locale/{en,pt_BR}/generalSettings.json` (`TYPE_LABEL.ramon_pasta_pronta`) | clique na notificação de pasta pronta abre Protocolos na conferência; rótulo do tipo | ADR 0012 | peticionamento-pasta 02/11 |
| `Gemfile` (+`pdf-reader`, com `Gemfile.lock`) + `.github/workflows/run_foss_spec.yml` (`ubuntu-latest` → `ubuntu-24.04`) | texto do PDF para as recusas por marcador; imagem do CI fixada | ADR 0012 | peticionamento-pasta 02/11 |

## Checklist de rebase (a cada nova release upstream)
1. `git fetch upstream --tags`
2. `git switch ramon && git rebase vX.Y.Z`
3. Resolver conflitos **apenas** nos arquivos da tabela "core editados".
4. Atualizar a versão fixada acima + a tag da imagem no workflow.
5. Push → Actions builda → smoke test na VPS (Task 0.5).

## Equipe com cara de WhatsApp (02/11/2026)

Tudo ramifica em `inbox.equipe`; fora da caixa Equipe o comportamento nativo não muda. Ramos novos levam `FORK(ramon)` / `# ramon:`.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `app/services/messages/mention_service.rb` | na Equipe: menção só entre participantes, `@todos` só em grupo, não adiciona participante nem vira "Menções"; vale também em mensagem pública | marcação com aviso "te marcou" | equipe-whatsapp 02/11 |
| `app/models/notification.rb` | título da notificação de marcação via `Ramon::Equipe.titulo_marcacao` (+ rubocop:disable de complexidade), também no `push_message_title` do cable | "Ana te marcou em Geral", no toast do sino | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/conversations/messages_controller.rb` | `before_action` `equipe_pode_escrever!` (create/retry) e `equipe_pode_apagar!` (destroy) | admin de fora só lê; apagar só autor ou admin participante | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/conversations_controller.rb` | `toggle_typing_status` recusa quem não pode escrever na Equipe (+ `update_last_seen` já registrado); `conversation` aplica `Ramon::Equipe.http_permitido?`; `create` recusa a caixa Equipe; `rubocop:disable Metrics/ClassLength` | admin de fora não digita; lista permitida | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/conversations/base_controller.rb` (`conversation`, 1 linha) | `Ramon::Equipe.http_permitido?`: aninhados só com a lista permitida (cobre `RamonCopilotController` e `FaqsController` sem tocar neles) | lista permitida | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/macros_controller.rb` (`execute`) + `bulk_actions_controller.rb` (`create`) | recusam lote que inclua conversa da Equipe (`Ramon::Equipe.inclui_conversa?`) | lista permitida | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/bulk_actions_controller.rb` (`enqueue_lead_job`) + `leads_controller.rb` (`permitted_params`) | lote só leva os leads que a pessoa pode alterar (`LeadPolicy#update?`); `custom_attributes` do PATCH só com as chaves da tela (`ATRIBUTOS_DA_TELA`) | vendedor só altera o lead dele; chave de serviço não vem do cliente | revisão 10/11 |
| `app/controllers/api/v1/accounts/captain/tasks_controller.rb` (`recusar_equipe`) | nada na caixa Equipe aciona IA | hub surdo | equipe-whatsapp 02/11 |
| `enterprise/app/models/copilot_message.rb` (`enqueue_response_job`) | o painel global do copiloto não leva conversa da Equipe para a IA | hub surdo | equipe-whatsapp 02/11 |
| `enterprise/app/services/captain/tools/copilot/get_conversation_service.rb` + `search_conversations_service.rb` | ferramentas do copiloto não leem conversa da Equipe (`Ramon::Equipe.fora_da_caixa`) | hub surdo | equipe-whatsapp 02/11 |
| `enterprise/lib/captain/tools/ramon_base_tool.rb` (`resolver_contato`) | `historico_do_contato` e `linha_da_vida` recusam o contato sintético | hub surdo | equipe-whatsapp 02/11 |
| `enterprise/lib/captain/tools/base_public_tool.rb` (`execute`, `so_equipe?`, `atendimento?`) | tool que se declara `so_equipe?` (pontes do AdvBox, `agenda_do_escritorio`, `funil_hoje`) devolve `SO_EQUIPE` sem executar quando a chamada vem do atendimento ao cliente (conversa no state, sem source); `atendimento?` subiu da `ramon_base_tool` | cliente não pede dado de terceiro | revisão 10/11 |
| `app/controllers/api/v1/accounts/integrations/dyte_controller.rb` + `linear_controller.rb` (1 linha cada) | 403 em conversa da Equipe (`http_permitido?`) | lista permitida | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/ramon_fluxos_controller.rb` (`alvo`) | rodar/ensaiar não alcançam conversa da Equipe | lista permitida | equipe-whatsapp 02/11 |
| `app/services/messages/new_message_notification_service.rb` (`notify_conversation_assignee`, 1 linha) | atribuído de fora não recebe o aviso com o texto | só participantes + admin | equipe-whatsapp 02/11 |
| `app/services/search_service.rb` (`accessable_inbox_ids`) | membro da caixa Equipe não acha conversa por aqui; admin segue achando | só participantes + admin | equipe-whatsapp 02/11 |
| `app/controllers/api/v1/accounts/ramon_equipe_controller.rb` + `config/routes.rb` (`get :participantes`, `post :reacao`) | participantes com `last_seen_at` (vistos) e reação em `content_attributes` | ✓✓ por pessoa e reações | equipe-whatsapp 02/11 |
| `app/views/api/v1/conversations/partials/_conversation.json.jbuilder` + `app/presenters/conversations/ramon_event_data.rb` | `equipe_marcado`, `equipe_tipo`, `equipe_pessoas` por pessoa; fora do push_data | lista/cabeçalho e selo @ | equipe-whatsapp 02/11 |
| `config/locales/{en,pt_BR}.yml` | textos de servidor da marcação | notificação | equipe-whatsapp 02/11 |
| `components-next/message/Message.vue` | lado/autor/marcação, citação, reações (`EquipeReacoes`), toque abre o menu; mensagem de atividade não aparece | bolhas de WhatsApp | equipe-whatsapp 02/11 |
| `components-next/message/MessageList.vue` | blocos por autor e dia, separador de dia, margem da caixa | idem | equipe-whatsapp 02/11 |
| `components-next/message/MessageMeta.vue` + `MessageStatus.vue` + `assets/scss/_ramon-brand.scss` (`.ramon-tooltip-equipe`) | só a hora; ✓/✓✓ por `last_seen_at`, sem ✓ para admin de fora; tooltip "Visto por" legível nos dois temas | vistos | equipe-whatsapp 02/11 |
| `components-next/message/bubbles/Base.vue` + `bubbles/Text/Index.vue` + `bubbles/Audio.vue` | @ azul, fundo da marcação, nome do autor, hora na última linha, padding do mockup, player dentro da bolha | bolhas de WhatsApp | equipe-whatsapp 02/11 |
| `components-next/message/provider.js` | +`isEquipe`, `mostrarAutor`, `marcadoEquipe`, `primeiroDoAutor` no contexto | repasse às bolhas | equipe-whatsapp 02/11 |
| `modules/conversations/components/MessageContextMenu.vue` | separador condicional (`enabledOptions.equipe`) | menu enxuto na Equipe | equipe-whatsapp 02/11 |
| `components/widgets/WootWriter/Editor.vue` + `ReplyBottomPanel.vue` | campo em pílula, Enter envia, `@` em mensagem pública, sem `/` e `{{`; só emoji, anexo, áudio e enviar | caixa de escrever de WhatsApp | equipe-whatsapp 02/11 |
| `components/widgets/conversation/ReplyBox.vue` + `TagAgents.vue` + `ReplyToMessage.vue` | sem nota privada; lista do @ = participantes (+ `@todos` em grupo); citação do mockup | idem | equipe-whatsapp 02/11 |
| `components/widgets/conversation/MessagesView.vue` | carrega participantes, sem IA/etiquetas, marca lida ao voltar à aba, sem pílula de não lidas | hub surdo e vistos | equipe-whatsapp 02/11 |
| `components/widgets/conversation/ConversationHeader.vue` | topo: foto, nome, participantes ou quem digita | cabeçalho de WhatsApp | equipe-whatsapp 02/11 |
| `components/ConversationItem.vue` + `widgets/conversation/ConversationCard.vue` + `MessagePreview.vue` | card sempre condensado; linha: foto, hora, prévia, selos; botão direito só com abrir em nova aba e copiar link | lista de WhatsApp | equipe-whatsapp 02/11 |
| `composables/commands/useConversationHotKeys.js` | Cmd+K não oferece nada numa conversa da Equipe | sem atendimento nem IA | equipe-whatsapp 02/11 |
| `components/widgets/conversation/ConversationBox.vue` | Dashboard Apps não abrem na Equipe (o frame recebe o contexto da conversa) | só participantes + admin | equipe-whatsapp 02/11 |
| `store/modules/conversations/{actions.js,index.js,actions/messageReadActions.js}` | não-lida e selo @ locais; reação/apagar de mensagem não carregada não entra no fim; aba escondida não marca lida | tempo real e vistos | equipe-whatsapp 02/11 |
| `helper/actionCable.js` | evento `ramon.equipe.lida` → `useEquipeStore().atualizarLeitura` | ✓✓ ao vivo | equipe-whatsapp 02/11 |
| `shared/helpers/markdownIt/link.js` | regex de menção aceita `todos` | `@todos` | equipe-whatsapp 02/11 |
| `i18n/locale/{en,pt_BR}/ramon.json` | textos `RAMON.EQUIPE` | telas | equipe-whatsapp 02/11 |

## Assistente por etapa — Etapa Documentos · PR 2 (07/11/2026)

Toda leitura de `inbox.captain_assistant` no atendimento passa por `Captain::AssistenteDaConversa.para(conversa)` (núcleo, `app/services/captain/`): o assistente da etapa do lead (`lead_stages.captain_assistant_id`), senão o da caixa; caixa sem IA = nil. Sem etapa com assistente, comportamento idêntico ao upstream.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `enterprise/app/services/enterprise/message_templates/hook_execution_service.rb` | `assistente` (memo) no lugar de `inbox.captain_assistant` em resposta, handoff por cota e `captain_handling_conversation?` | a IA da etapa responde | etapa-documentos PR 2 |
| `enterprise/app/jobs/captain/inbox_pending_conversations_resolution_job.rb` | `assistente(conversation)` por conversa (executed_by, remetente, textos de resolução/handoff) | idem | etapa-documentos PR 2 |
| `enterprise/app/listeners/captain_listener.rb` · `enterprise/app/controllers/enterprise/api/v1/accounts/conversations_controller.rb` (`inbox_assistant`) · `enterprise/lib/enterprise/captain/reply_suggestion_service.rb` | 1 linha cada | idem | etapa-documentos PR 2 |
| `enterprise/app/listeners/captain_listener.rb` (`conversation_resolved`) | guarda `return unless assistant && captain_active?` (o assistente pode ser nil na caixa do escritório) | sem a guarda, `assistant.config` estoura em nil | andamento-ia PR 2 |
| `config/agents/tools.yml` (entrada `consulta_andamento`) | descrição editada: na caixa do escritório, sem CPF, usa o telefone do contato | a IA de andamento sabe quando dispensar o CPF | andamento-ia PR 2 |
| `enterprise/app/models/enterprise/concerns/lead_stage.rb` (novo) + `LeadStage.include_mod_with` | `belongs_to :captain_assistant` (optional, sem FK) | etapa → assistente | etapa-documentos PR 2 |

## Marcação direta, avisos e gatilhos — Etapa Documentos · PR 3 (07/11/2026)

Tudo só age com a chave `RAMON_ETAPA_DOCUMENTOS` ligada e o lead na etapa Documentos (`Ramon::EtapaDeGanho.conduzida?`).
Exceções: a tela das imagens aparece no assistente ligado à etapa (o "Documentos", criado pela rake), e a mensagem do
portal do cliente deixa de abrir a janela do canal para todo mundo.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `app/listeners/ramon_lead_listener.rb` | +`conversation_bot_handoff` (evento nativo `conversation.bot_handoff`) → `Ramon::Documentos::Handoff` | handoff em Documentos vai para o SDR/closer, com nota e aviso | etapa-documentos PR 3 |
| `enterprise/app/models/captain/assistant.rb` | +`has_many_attached :passos_a_passo` | imagens do passo a passo, uma por tema (fora do git); a mensagem leva cópia | etapa-documentos PR 3 |
| `enterprise/app/controllers/api/v1/accounts/captain/passos_a_passo_controller.rb` (novo) + rota `resources :passos_a_passo` dentro de `captain/assistants` em `config/routes.rb` | listar, subir (troca) e remover a imagem de um tema; só admin | tela do assistente em Inteligência | etapa-documentos PR 3 |
| `enterprise/lib/captain/tools/enviar_passo_a_passo_tool.rb` (novo) + entrada em `config/agents/tools.yml` (nível rascunho: fala com o cliente) | casca de `Ramon::Documentos::PassoAPasso.preparar`: guarda a imagem no estado do turno (uma por turno) | o agente de Documentos manda a imagem | etapa-documentos PR 3 |
| `enterprise/app/services/captain/assistant/agent_runner_service.rb` (`process_agent_result`) | +`response['passo_a_passo']` (estado do turno) | a imagem chega ao envio da resposta | etapa-documentos PR 3 |
| `enterprise/app/jobs/captain/conversation/response_builder_job.rb` (`create_outgoing_message`) + `app/jobs/ramon/resposta_ia_atrasada_job.rb` | `passo_a_passo:` no envio atrasado; a resposta sai com a imagem anexada (texto = legenda), nunca no aviso de handoff | uma mensagem por resposta | etapa-documentos PR 3 |
| `enterprise/lib/captain/tools/handoff_tool.rb` | nota do motivo com `content_attributes.ramon_handoff` | o handoff de Documentos lê o motivo só dessa nota | etapa-documentos PR 3 |
| `app/services/conversations/message_window_service.rb` (`last_incoming_message`) + `app/controllers/public/portal_controller.rb` | upload do portal marcado `ramon_origem = portal` e fora da conta da janela | upload pelo portal não abre a janela do WhatsApp | etapa-documentos PR 3 |
| `app/javascript/dashboard/api/captain/assistant.js` | +`passosAPasso`, `subirPassoAPasso`, `removerPassoAPasso` | tela das imagens | etapa-documentos PR 3 |
| `app/javascript/dashboard/routes/dashboard/captain/assistants/settings/Settings.vue` | +`PassoAPasso` (só admin; só aparece no assistente da etapa conduzida) | tela das imagens | etapa-documentos PR 3 |
| `enterprise/lib/captain/tools/documentacao_faltante_tool.rb` | +`alertas` (`Ramon::DocMatchService.alertas`) | o agente pede o CNIS completo quando chegou o resumido | etapa-documentos PR 3 |
## Área Marketing — tráfego, custos e metas (07/11/2026)

Spec: `docs/superpowers/specs/2026-11-07-marketing-trafego-design.md`.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `config/schedule.yml` | `ramon_peca_metricas_job` (6h30 BRT, `scheduled_jobs`; desligado por `RAMON_IG_INSIGHTS`) | desempenho das peças publicadas | marketing PR 1 |
| `config/routes.rb` | `resource :ramon_marketing` (show + `custos`, `custos/:custo_id`, `importar_gasto`, `importar_metas`) em `accounts` | aba Custos e metas | marketing PR 2 |

## Cobrança e janelas — Etapa Documentos · PR 5 (07/11/2026)

Só age com a chave `RAMON_ETAPA_DOCUMENTOS` ligada. Lógica em `app/` (`Ramon::Documentos::{Relogio,Envio,CobrancaJob}`);
ritmo, horário, textos aprovados e modelo em `config/ramon/documentos_cobranca.yml`.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `config/schedule.yml` | `ramon_documentos_cobranca_job` (*/15, `scheduled_jobs`) | abertura, lembretes, acompanhamento, silêncio e travado | etapa-documentos PR 5 |
| `app/models/concerns/lead_docs.rb` | +`before_save` → `Ramon::Documentos::Cobranca.antes_de_salvar` (relê `documentos_cobranca` do banco com FOR UPDATE; soma o documento novo) | save comum (DocMatch) não apaga marca; documento novo (conversa, Painel, pessoa) alimenta o relógio | etapa-documentos PR 5 |
| `lib/ramon/llm_uso.rb` | +`registrar_whatsapp` (função `whatsapp_documentos`, custo fixo por mensagem) | custo da Meta em Uso e custo | etapa-documentos PR 5 |
| `config/routes.rb` | `metas_ativas`, `metas/:meta_id`, `metas` (liga/desliga, edita, apaga) em `resource :ramon_marketing` | metas sob controle do Eduardo | marketing metas 07/11 |
| `enterprise/app/models/captain/assistant.rb` | `agent_tools` + tools das skills quando uma etapa aponta para o assistente (`lead_stages.captain_assistant_id`); `Captain::Scenario#agent_tools` virou público | o assistente de Documentos manda o passo a passo em vez de passar para a equipe | documentos pós-teste 07/11 |
| `app/services/message_templates/template/out_of_office.rb` | `perform` não cria o aviso de fora do horário com o lead na etapa Documentos (chave ligada) | os três caminhos (hook, handoff da IA, resolução de pendentes) passam por aqui | documentos pós-teste 07/11 |
| `enterprise/app/models/captain/scenario.rb` | `agent_tools` saiu de `private` (o assistente de etapa leva as tools das skills) | ver a linha do `assistant.rb` acima | documentos pós-teste 07/11 |

## Colheita por tese (09/11/2026)

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `enterprise/app/services/messages/audio_transcription_service.rb` | `update_transcription` enfileira `Ramon::ColheitaExtractionJob` a cada áudio transcrito, em qualquer tese (o service filtra lead sem tese/conversa) | ficha atualizada a cada áudio (decisão do Eduardo 09/11) | colheita por tese |
## Senha gov.br fora da IA (09/11/2026)

Lógica em `Ramon::SenhaForaDaIa` (`app/services/ramon/senha_fora_da_ia.rb`) e `Ramon::Pseudonymizer.sem_senha` (`lib/ramon/`).

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `app/models/message.rb` | `content_for_llm` novo delega a `Ramon::SenhaForaDaIa.para_llm`; o corpo original virou `ramon_content_for_llm_original` (sem outra mudança) | todo transcript para LLM (copiloto, colheita, resumo, Captain BaseTaskService) passa aqui | senha fora da IA #334 |
| `enterprise/app/services/captain/open_ai_message_builder_service.rb` | `generate_content` e a transcrição de áudio passam pelo filtro de senha | a IA que atende monta o histórico com `content` cru, sem `content_for_llm` | senha fora da IA #334 |

## Chave de cache vencida (11/11/2026)

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `app/helpers/cache_keys_helper.rb` | `fetch_value_for_key` grava e devolve uma chave nova quando a do Redis venceu, em vez do `'0000000000'` fixo | o navegador que guardou a lista de caixas sob o zero fixo antes da caixa Equipe existir voltava a achá-la válida quando a chave vencia (72h), e a Equipe sumia do menu | cache de caixas, times e etiquetas |
| `config/initializers/filter_parameter_logging.rb` | +`:senha, :codigo, :confirmacao, :cpf` em `filter_parameters` (casam por trecho da chave, no hub todo) | login do Painel do Cliente ia em claro para o log de requisições | revisão 10/11 |
| `config/routes.rb` | só comentário nas rotas `mcp` e `agente/*`: token agora também por cabeçalho (`X-Mcp-Token`, `X-Agente-Token`) | token fora da URL (log de proxy) | revisão 10/11 #348 |
| `app/controllers/api/v1/accounts/contacts_controller.rb` (`destroy`), `app/services/contacts/bulk_delete_service.rb`, `store/modules/contacts/actions.js` (`delete`), `components-next/Contacts/ContactsForm/ConfirmContactDeleteDialog.vue`, `modules/contact/ContactDeleteModal.vue` | `destroy` responde 422 `{ error: "cliente_ganho" }` quando `Ramon::ContactAnonymizer` levanta `ClienteGanho`; a exclusão em massa pula esse contato; a action repassa o código e os dois diálogos mostram `RAMON.CONTATO.CLIENTE_GANHO` | cliente com contrato (lead ganho ou caso de cálculo) não é eliminado pela tela: o pedido fica no histórico do lead e a gestão é avisada | guarda do cliente 11/11 |

## Coexistência completa do WhatsApp (20/11/2026)

Spec: `docs/superpowers/specs/2026-11-20-coexistencia-completa-design.md`. Lógica nova em `Whatsapp::Coexistencia`
(`app/services/whatsapp/coexistencia.rb` + `coexistencia/`, `app/jobs/whatsapp/coexistencia/`) e `Ramon::Silencio`.

| Arquivo | Mudança | Por quê | Onde |
|---|---|---|---|
| `app/dispatchers/dispatcher.rb` (`dispatch`) | `return if Current.importacao_silenciosa` | importação silenciosa: nenhum listener ouve (lead, fluxo, IA, automação, webhook, notificação, ActionCable) | coexistência 20/11 |
| `app/models/message.rb` (`execute_after_create_commit_callbacks`) | `return if Current.importacao_silenciosa` | mensagem importada não reabre conversa, não reenvia (`SendReplyJob`), não roda template nem mexe na atividade | coexistência 20/11 |
| `app/models/concerns/auto_assignment_handler.rb` (`run_auto_assignment`) | `return if Current.importacao_silenciosa` | conversa importada não entra na distribuição | coexistência 20/11 |
| `lib/current.rb` | +`importacao_silenciosa` (e no `reset`) | flag do `Ramon::Silencio` | coexistência 20/11 |
| `app/jobs/webhooks/whatsapp_events_job.rb` (`perform`) | `account_update` roteia antes da busca pelo número; `history` e `smb_app_state_sync` vão aos importadores, sem lock | sincronização do app em silêncio; desconexão | coexistência 20/11 |
| `app/services/whatsapp/webhook_setup_service.rb` (`subscribed_fields`) + `facebook_api_client.rb` (`WEBHOOK_DEFAULT_FIELDS`, `request_smb_app_data`) | +`account_update history smb_app_state_sync`; POST `smb_app_data` | campos e pedido único da coexistência | coexistência 20/11 |
| `app/services/whatsapp/embedded_signup_service.rb` (`perform`) | enfileira `Whatsapp::Coexistencia::SincronizarJob` em canal novo com coexistência, depois do `setup_webhooks` | contatos e histórico do app (uma vez, até 24 h) | coexistência 20/11 |
| `config/locales/en.yml` | `conversations.messages.whatsapp.historico_midia` e `historico_nao_importado` | texto de mídia/tipo não importado | coexistência 20/11 |
| `app/javascript/dashboard/routes/dashboard/captain/captain.routes.js` (rota pai) | `meta: { world: 'intranet' }` — a área de IA abre no layout da Intranet, com as abas de `navIntranet.js` | Inteligência num lugar só (#362) | inteligencia 22/11 |
| `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` | blocos `Captain`, `Reports` (+ `newReportRoutes`), `Campaigns` e `Portals` removidos do `menuItems` — o mundo Conversas fica só com o atendimento; rotas continuam | IA, relatórios e campanhas na Intranet; Central de ajuda sem uso (0 portais) | inteligencia + menu 22/11 |
| `app/javascript/dashboard/routes/dashboard/settings/reports/reports.routes.js` (rota pai) | `meta: { world: 'intranet' }` — relatórios nativos viram o item "Atendimento" da Intranet | relatórios do atendimento na Intranet | menu 22/11 |
| `app/javascript/dashboard/routes/dashboard/campaigns/campaigns.routes.js` (rota pai) | `meta: { world: 'intranet' }` + redirect de `/campaigns` → `campaigns_whatsapp_index` (SMS e chat do site seguem existindo, sem menu; 0 campanhas em 22/11) | só Campanhas do WhatsApp, em Intranet → Marketing | menu 22/11 |
| `app/models/account.rb` | `has_one_attached :ramon_bi` (após `:contacts_export`) | BI do escritório: HTML único em Active Storage, sem migração | BI no hub 23/11 |
| `config/routes.rb` | `resource :ramon_bi, only: [:show, :update]` (após `ramon_relatorios`) | ver/enviar o BI do escritório (só admin) | BI no hub 23/11 |
| `components/widgets/WootWriter/ReplyBottomPanel.vue` | monta `BotaoAndamento` (só caixa do escritório) e `BotaoSugerirHorarios` (fora de nota/equipe) ao lado do emoji | botões do hub na caixa de escrever | andamento PR 3 (+ lacuna do sugerir horários) |
| `components/widgets/WootWriter/ReplyTopPanel.vue` | `ModoDaResposta` no lugar do `EditorModeToggle`; Copiloto neutro e fora da nota; Ampliar sempre; linha de 28 | pele da caixa (6.1.7) | visual P07 |
| `components/buttons/ResolveAction.vue` (`resolverDireto`) | conversa Pendente da caixa do escritório (`portaria_enabled`) mostra "Resolver" no lugar de "Abrir" | conferir o que a IA respondeu (pasta "Conferir andamento") era 2 cliques: Abrir → Resolver (Eduardo 03/12) | andamento-ia |
| `config/routes.rb` | `get 'ramon_andamento/:conversation_id'`, `get 'ramon_andamento/:conversation_id/clientes'` e `get 'ramon_andamento/:conversation_id/cliente'` (após `ramon_ia_atendimento`) | rascunho do andamento + busca de cliente do botão Andamento + painel de cliente ADVBOX | andamento PR 3, visual-liderhub P10 |
| `config/routes.rb` | `get 'ramon_ia_conversas/:conversation_id', to: 'ramon_ia_conversas#show'` (após `ramon_ia_atendimento`) | painel da IA na conversa (lacuna antiga de registro) | inteligência |
| `enterprise/app/services/enterprise/message_templates/hook_execution_service.rb` (`trigger_templates`, `ia_disponivel?`) | `return perform_handoff unless ia_disponivel?` no lugar de `inbox.captain_active?` (há assistente para a conversa + respostas disponíveis) | a caixa do escritório não tem `CaptainInbox`: sem isso o hook passaria a conversa de andamento à equipe na hora | andamento-ia PR 2 |
| `app/models/notification.rb` (`push_message_title`, ramo `ramon_fluxo_`/…) | `name:` = `primary_actor.try(:name) \|\| primary_actor.try(:contact)&.name` — aceita `Conversation` como ator (sem `name`) | aviso "andamento sem conferir" tem a conversa como ator | andamento-ia PR 2 |
| `config/schedule.yml` (`ramon_escritorio_conferir_aviso_job`, de hora em hora) + `Ramon::EscritorioConferirAvisoJob` | conversa Pendente em "meu_processo" na caixa do escritório parada há 24h → sino dos membros da caixa (1 por silêncio, marcador `ramon_escritorio_aviso`); sem ntfy | andamento da IA sem conferir | andamento-ia PR 2 |
| `enterprise/app/jobs/captain/conversation/response_builder_job.rb` (`create_handoff_message`) + `Ramon::MenuEscritorio.texto_do_handoff` | o texto do turno da IA de andamento sai junto da mensagem de handoff, numa só (só para o assistente `Andamento do escritório`) | sem isso o texto da IA no turno de handoff (ex.: "saiu uma decisão") se perdia | andamento-ia PR 2 |
| `enterprise/app/jobs/captain/conversation/response_builder_job.rb` (`v1_handoff_requested?`) + `Ramon::MenuEscritorio.passagem_obrigatoria?` | resposta da IA de andamento com a frase da fase delicada (`Mensagem::DECISAO_DELICADA`) força a passagem para a Recepção | a IA às vezes escrevia "saiu uma decisão…" sem chamar a passagem e a conversa ficava Pendente (reteste 03/12) | andamento-ia #380 |
| `enterprise/app/models/captain/assistant.rb` (`tools_das_skills_da_etapa`) | `... || name == Ramon::MenuEscritorio::NOME_ASSISTENTE` | a consulta de andamento precisa estar no agente do topo, como no assistente de etapa | andamento-ia PR 2 |
| `config/routes.rb` | `resources :ramon_conteudo, only: [:index, :show]` + `member` (`aprovar`, `reprovar`, `atualizar_legenda`, `refazer`, `agendar`, `publicar_agora`, `cancelar_agendamento`, `tentar_de_novo`, `voltar_prontas`, `marcar_publicada`) dentro do bloco `namespace :accounts do`; em `public/api/v1`: `conteudo/pecas`, `conteudo/pecas/proxima`, `conteudo/pecas/:id/montada`, `conteudo/pecas/:id/falha`, `conteudo/pecas/:slug/publicada`, `conteudo/calendario`, `conteudo/roteiros`, `conteudo/slots/temas` (reserva de temas) | quadro de Conteúdo do Instagram (reel, story de chamada, "publicada fora do hub") e API do motor/worker | conteudo-reels-stories |
| `config/routes.rb` | `resources :ramon_calendario, only: [:index, :update]` + `member` (`aprovar_roteiro`, `marcar_gravado`) + `collection` (`importar`) dentro do bloco `namespace :accounts do` | tela Calendário do Conteúdo (horários, roteiros dos Reels, plano do motor) | conteudo-calendario |
| `config/routes.rb` | `member` `get :notas` + `post :notas, action: :criar_nota` + `get :versoes` em `ramon_conteudo` e `ramon_calendario` (notas e versões de revisão por peça/roteiro; + `post :revisao_link`) | Planner do Marketing: notas da equipe e selo de "nova" | planner-marketing |
| `config/routes.rb` + `config/initializers/rack_attack.rb` | `get 'r/:token'` e `post 'r/:token/comentar'` (`public/ramon_revisao`) junto de `portal/:token`; throttles `public/revisao` e `public/revisao_comentar` | link público de revisão do Planner (só ver e comentar, sem login) | planner-marketing |
| `config/routes.rb` | `resources :ramon_planner, only: [:index]` + `collection` (`vincular`, `desvincular`, `eventos` POST/PATCH/DELETE) dentro do bloco `namespace :accounts do` | tela Planner do Marketing (período, vincular peça a horário, datas comemorativas) | planner-marketing |
| `config/routes.rb` | `resources :ramon_temas, only: [:index, :create, :update, :destroy]` dentro do bloco `namespace :accounts do`; em `public/api/v1`: `get`/`post conteudo/temas` | memória de temas do Conteúdo (entregues + fila, saindo do Notion) e API da rotina | conteudo-memoria-temas |
| `app/models/account.rb` | +`has_many :conteudo_temas, class_name: 'ConteudoTema', dependent: :destroy_async` (logo abaixo de `conteudo_slots`) | memória de temas por conta | conteudo-memoria-temas |
| `config/routes.rb` | `resources :ramon_conteudo_teses, only: [:index, :create, :update, :destroy]` dentro do bloco `namespace :accounts do` | teses do conteúdo (assuntos e pesos da varredura semanal) | teses-do-conteudo |
| `app/models/account.rb` | +`has_many :conteudo_teses, class_name: 'ConteudoTese', dependent: :destroy_async` (logo abaixo de `conteudo_temas`) | teses do conteúdo por conta | teses-do-conteudo |
| `app/models/account.rb` | +`has_many :conteudo_eventos, class_name: 'ConteudoEvento', dependent: :destroy_async` (logo abaixo de `conteudo_temas`) | datas comemorativas do planner por conta | planner-marketing |
| `app/models/account.rb` | +`has_many :pecas, class_name: 'Peca', dependent: :destroy_async` (Conteúdo do Instagram, nunca registrado antes) e +`has_many :conteudo_slots, class_name: 'ConteudoSlot', dependent: :destroy_async` (logo abaixo) | peças do quadro de Conteúdo e horários do Calendário por conta | conteudo-instagram + conteudo-calendario |
| `components-next/sidebar/` (`SidebarGroupLeaf`, `SidebarGroupHeader`, `SidebarGroupSeparator`, `SidebarSubGroup`, `SidebarGroup`, `SidebarUnreadBadge`, `ChannelLeaf`, `Sidebar.vue`) + `SidebarCollapsedPopover` (só efeito: `badgeCount` ausente agora é `null`, sem "0" falso) | pele LiderHub do item e dos títulos do menu de Conversas (constantes `*_LATERAL`/`CONTADOR_MENU` de `ramon/helpers/ui.js`); saem as linhas de árvore (`showTreeLine`, `hideTreeLine`, `thinTreeLine`) e o ícone do título de grupo; contador mostra o zero quando o item é contado (`null` = sem contagem) | menu de Conversas no padrão do mockup (prompt 6.1.1) | visual-liderhub P02 |
| `app/javascript/dashboard/routes/dashboard/Dashboard.vue` | sai o `SinoNotificacoes` (import + componente) e a faixa `h-10` do topo; template achatado (o sino mora no `WorldRail`) | sino no trilho (pergunta 10) | visual-liderhub P02 |
| `components-next/sidebar/Sidebar.vue` (bloco `md:hidden`) | atalho "Notificações" → `inbox_view` ao lado do de Intranet (o sino saiu do canto); classes por `ATALHO_CELULAR`, monograma por `MONOGRAMA_LATERAL`, contador por `CONTADOR_LATERAL` (`ramon/helpers/ui.js`) | sino no celular, pele no módulo do fork | visual-liderhub P02 |
| `components-next/sidebar/specs/SidebarGroupLeaf.spec.js`, `SidebarSubGroup.spec.js`, `ChannelLeaf.spec.js` (+ `SidebarUnreadBadge.spec.js`) | testes de linha de árvore apagados; teste do zero invertido (zero aparece, `badgeCount` nulo esconde) | specs do upstream acompanham a pele nova | visual-liderhub P02 (07/12) |
| `app/javascript/dashboard/store/modules/conversations/{index.js,getters.js,actions.js}` + `store/mutation-types.js` | estado listLoadError/listLoadedAt; CLEAR_LIST_LOADING_STATUS grava a hora; SET_LIST_LOAD_ERROR no catch de fetchAll/fetchFilteredConversations; getter getChatListLoadError | aviso "Não foi possível atualizar a lista" (prompt 6.1.2 item 7) | visual-liderhub P04 |
| `components/widgets/conversation/ConversationCard.vue` | ramo LinhaConversa (`v-if="!equipe && !compact"`); o cartão de hoje fica no v-else (Equipe e painel do contato) | lista no padrão LiderHub (cartão de 88) | visual-liderhub P04 |
| `components/ConversationList.vue` | provide('agoraDaLista') com 1 relógio (useIntervalFn 1 s) para o selo de prazo; sai a classe do Virtualizer que apagava a borda antes do ativo (D13); deixa de passar show-expanded (cartão expandido desligado, prompt 6.1.3; o ConversationItem não muda) | lista no padrão LiderHub | visual-liderhub P04 |
| `components/ChatListHeader.vue` | topo da lista: título + chip da caixa, slot do segmentado, BuscaDaLista, ChipsStatus (números de conversationStats.statusCounts), list-filter na linha dos chips, ghost 28; sai o SwitchLayout | lista no padrão LiderHub (6.1.2) | visual-liderhub P04 |
| `components/widgets/ChatTypeTabs.vue` | template: woot-tabs → segmentado (RAMON.LISTA.SEGMENTO.*); props, chatTabChange e Alt+N iguais | Minhas/Não atribuídas/Todas no topo (resposta 4) | visual-liderhub P04 |
| `components/widgets/conversation/ConversationBasicFilter.vue` | botão de ordenar faded → ghost 28; tooltip RAMON.LISTA.ORDENAR | lista no padrão LiderHub | visual-liderhub P04 |
| `components/ChatList.vue` | largura 320 / 2xl 380; ChatTypeTabs dentro do ChatListHeader | lista no padrão LiderHub | visual-liderhub P04 |
| `components-next/sidebar/Sidebar.vue` | v-if no bloco busca + Nova conversa do cabeçalho do menu: some nas rotas de lista (isAConversationRoute base + estendidas), onde o topo da lista tem os dois | prompt 6.1.1 "Busca" | visual-liderhub P04 |
| `components/widgets/conversation/EmptyState/EmptyState.vue` (+ `ConversationBox.vue`, sem a prop `isOnExpandedLayout` que o EmptyState não usa mais) | "Selecione uma conversa" pelo EstadoVazio do kit; sai o spinner central | estado vazio 6.1.6 | visual-liderhub P04 |
| `components/ChatList.vue` (estado) | EstadoDaLista (aviso/vazio/carregando/erro) no lugar do CHAT_LIST.LIST.404; limparFiltros/tentarDeNovo; ConversationList em `v-show` | estados da lista 6.1.2 itens 6–8 | visual-liderhub P04 |
| `tailwind.config.js` | keyframes/animation ramon-pulso | esqueleto (prompt §7) | visual-liderhub P04 |
| `store/modules/specs/conversations/{actions,getters,mutations}.spec.js` | actions: o teste do `fetchFilteredConversations` passa `dispatch` e confere só os 3 primeiros commits (+ `CLEAR_LIST_LOADING_STATUS`); novos testes da falha de rede (`SET_LIST_LOAD_ERROR`) em fetchAll/fetchFiltered, do getter `getChatListLoadError` e das mutations (hora da carga boa) | specs do upstream acompanham a falha visível da lista | visual-liderhub P04 |
| `components/ChatList.vue` (rodada final) | "Tentar de novo" = `fetchNextPage` (o miolo do `loadMoreConversations`, extraído) sem esvaziar nem limpar o filtro; hora do aviso por `horaDaCarga`; `podeLimpar` por `podeLimparFiltros` (listaConversas.js); sai o computed `pageTitle` (o topo mostra "Conversas" + chip só da caixa: passa `nome-da-caixa` = nome da caixa e `equipe`); sai o `is-on-expanded-layout` do ConversationList e o `is-compact` do ChatTypeTabs | spec 6.1.2 itens 1 e 7 | visual-liderhub P04 |
| `components/ChatListHeader.vue` (rodada final) | prop `pageTitle` → `nomeDaCaixa` (chip só com caixa e sem filtro avançado) + `equipe` (sem a linha dos chips); troca de status pelo `useStatusDaLista` (ramon) | spec 6.1.2 item 1; D14 | visual-liderhub P04 |
| `components/widgets/conversation/ConversationBasicFilter.vue` (rodada final) | sai o select de Status do menu do botão ordenar (e a opção "Todos os status"); trocar a ordem guarda o status atual; sai o `last:mt-4` da linha única | status só nos chips (D14) | visual-liderhub P04 |
| `components/widgets/ChatTypeTabs.vue` (rodada final) | rótulos por tabela `{ me, unassigned, all }` (useI18n) no lugar do ternário | limpeza | visual-liderhub P04 |
| `components/ConversationList.vue` (rodada final) | sai a prop morta `isOnExpandedLayout` | limpeza | visual-liderhub P04 |
| `components/specs/ChatList.spec.js`, `components/specs/ChatListHeader.spec.js`, `components/widgets/conversation/specs/ConversationBasicFilter.spec.js` (novos) | specs do fork em pasta do core: "Tentar de novo", hora do aviso, chip da caixa, linha dos chips/Equipe, menu de ordenar sem status | testes da rodada final | visual-liderhub P04 |
