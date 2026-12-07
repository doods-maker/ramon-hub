# P08 · Prioridade única (opção B: um campo só) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Painel do lead, cartão do funil e conversa mostram e editam **uma prioridade só** (Urgente, Alta, Média, Baixa, Sem prioridade), guardada numa escala só, a da conversa. A lista configurável `lead_priorities` sai.

**Architecture:** O lead ganha a coluna `leads.priority`, com o mesmo enum de `conversations.priority` (`low 0 · medium 1 · high 2 · urgent 3`). Ela substitui `lead_priority_id` → `lead_priorities`. A conversa continua com a coluna dela: o Chatwoot ordena, filtra e automatiza por ela, e a conversa do Escritório não tem lead. Toda a regra mora num módulo profundo, `Ramon::PrioridadeUnica`: a cópia lead ↔ conversa (identidade, sem mapa), a regra de conflito, o rótulo gravado e o alinhamento dos dados de hoje. Dois ganchos finos levam a ele todos os pontos de escrita. Três PRs:
- **P08a** (backend + migração): a coluna, o módulo, a API, os fluxos e o rake;
- **P08b** (front): as telas passam a ler e gravar `priority`;
- **P08c** (limpeza, uma semana depois): sai `lead_priority_id`, sai a tabela `lead_priorities`.

P08a e P08b sobem juntos no deploy do pacote E.

**Tech Stack:** Rails 7.1 (fork do Chatwoot v4.15.1, branch `ramon`), RSpec no CI, rake; Vue 3 `<script setup>` + Vuex, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md`: §5.2 pergunta 3, §5.3 decisão **j** (decidida 07/12: opção B), §5.5 pendência 5 e §10.2. A especificação fina está em `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md`: §6.1.8 "Prioridade única" (linhas ~1404–1412), §6.3 sinal de prioridade do cartão (~1774–1778) e §9 "PR 2c" (~2789–2807).

**Decisão do Eduardo (07/12):**
- **Opção B: migrar para um campo só.** Ele escolheu sabendo que isso exige migração, comando na VPS e mais PRs.
- **Regra de conflito,** no alinhamento dos dados e ao ligar conversa a lead: **vale a do lead**. Lead sem prioridade herda a da conversa.
- **Desempate (07/12):** conversa com dois ou mais leads de prioridades diferentes → vale a do lead **atualizado por último**.
- **Quadros salvos do funil com filtro de prioridade (07/12):** são **convertidos automaticamente** para o valor novo. Ele recusou a opção "abrem sem o filtro e refaz à mão".
- **Na tela, uma prioridade só,** igual no painel, no cartão do funil e na conversa. A lista é fixa: 4 valores + vazio.

**Regra de engenharia (Eduardo):** em cada PR entram as skills do Matt:
- `mattpocock-skills:tdd`: spec antes do código, em cada task;
- `mattpocock-skills:codebase-design`: a costura é `Ramon::PrioridadeUnica`, e os ganchos não decidem nada;
- `mattpocock-skills:code-review` antes do merge, nunca revisão genérica;
- `mattpocock-skills:pr` no corpo do PR.

## O campo único (decisão de desenho)

São três desenhos possíveis. Os casos que decidem são a conversa do Escritório (sem lead) e o lead criado à mão no funil (sem conversa).

| Desenho | Escritório sem lead | Lead sem conversa | Custo |
|---|---|---|---|
| 1 · Só a conversa guarda (o lead lê `conversation.priority`) | ok | **não tem onde guardar** | — descartado |
| 2 · Só o lead guarda (a conversa lê do lead) | **sem prioridade**; e o Chatwoot (lista, ordenação, filtros, regras, Captain, relatórios) lê `conversations.priority` em SQL | ok | editar o core do Chatwoot em dezenas de pontos — descartado |
| **3 · Uma escala só, `leads.priority` = enum da conversa, copiado pelo `Ramon::PrioridadeUnica`** | ok (só a coluna da conversa) | ok (só a coluna do lead) | 1 coluna nova; sai a tabela, o mapa e a lista configurável |

**Escolhido: 3.** "Um campo só" quer dizer **um valor e uma escala**. Cada tabela guarda o mesmo valor, e um módulo só mantém os dois iguais.
- O lead é a fonte quando existe. É o que o funil, os filtros e o histórico leem, e a regra de conflito diz que o lead vence.
- A conversa sem lead se basta.

O que some em relação à opção A:
- o mapa peso ↔ enum;
- o caso "Urgente sem a linha Urgente" (urgent é valor do enum, não linha de tabela);
- a lista configurável e o seu Configurar funil;
- o JOIN em `lead_priorities` em toda leitura.

Profundidade (codebase-design): três funções de interface (`herdar_da_conversa`, `do_lead`, `da_conversa`) mais `rotulo` e `alinhar!`. Atrás delas ficam a igualdade que encerra o laço, a regra de conflito e a conversa com vários leads. Ninguém fora do módulo sabe que existem duas colunas.

## Mapa de leitura e escrita (conferido em `origin/ramon` `0ec32d4`)

Todos os pontos que leem ou escrevem `leads.lead_priority_id`, `lead_priorities` ou `conversations.priority` em código do fork (`git grep -n -e lead_priorit -e leadPriorit -e LeadPriorit -e getPriorities -e "'prioridade'"`):

| Ponto | Hoje | Depois | Task |
|---|---|---|---|
| `conversations.priority`: menu da conversa (`toggle_priority`), `PATCH conversations/:id`, regras e fluxos (`ActionService#change_priority`, `Ramon::Fluxos::AcaoChatwootService`), macros, ações em lote (`BulkActionsJob`), Captain (`enterprise/lib/captain/tools/update_priority_tool.rb`, `update!`) | grava a conversa | **não muda**: todos passam por `save`/`update!` e caem no gancho da conversa (`after_update_commit`). Nada em `enterprise/` | 3 |
| Chatwoot lendo `conversations.priority` (ordenação, `filter_helper.rb:104`, Copilot `search_conversations_service.rb`, relatórios) | lê a conversa | não muda | — |
| `lead.rb:16` `belongs_to :lead_priority` · `:79` `lead_priority_id:` e `:90` `lead_priority_name:` no `push_event_data` · `:235` `record_change('lead_priority_id', …)` | lê/grava o id | `priority:` no evento; histórico de `priority` com o rótulo; o `belongs_to` sai no P08c | 4, 13 |
| `_lead.json.jbuilder:4,66` | `lead_priority_id`, `lead_priority_name` | `priority` | 4 |
| `leads_controller.rb:166` (`includes :lead_priority`), `:183` (filtro), `:239` (permit) | id | `priority` | 4 |
| `Ramon::Fluxos::Contexto#dados_funil:98` (`'prioridade' => nome da linha`); `Passos::Externo::CAMPOS_WEBHOOK` lê o mesmo `dados` | nome livre | `ROTULO` fixo (`Alta`…); conversa sem lead também | 5 |
| `LeadFields.vue:246-264`, `NewLeadModal.vue:37,68,158,296-305` | select pelas linhas | 4 opções fixas, grava `priority` | 8 |
| `leads.js:11,40`, `KanbanBoard.vue:131`, `SavedViews.vue:80`, `KanbanFilters.vue:14,42-47`, `FilterChips.vue:19-20,42-46`, `SwimlaneBoard.vue:44`, `leadsCsv.js:8` | `leadPriorityId` / nome | `priority` / rótulo | 9 |
| `captain/automacoes/ConfigCondicoes.vue:25,33` (sugestões da condição `prioridade`) | nomes das linhas | os 4 rótulos fixos | 10 |
| `FunilConfig.vue:26,55-87,184-240`; `store/modules/leadConfig.js` (priorities, actions, mutations); `mutation-types.js:140-143`; `api/leadPriorities.js`; i18n `RAMON.FUNIL_CONFIG.PRIORITIES*`/`WEIGHT*`/`PRIORITY_PLACEHOLDER` | lista configurável | sai do front | 10 |
| `LeadPrioritiesController` + rota (`routes.rb:536`) + policy + jbuilders `lead_priorities/*`; `lead_config_controller.rb:8` + `lead_config/show.json.jbuilder:26-31`; `Account has_many :lead_priorities`; `Leads::SeedDefaultConfigService::PRIORITIES` + `seed_priorities`; factory `:lead_priority` | lista configurável | sai no P08c | 13 |
| Escritas que pulam callback | `LeadPriority has_many :leads, dependent: :nullify` (`update_all`) | some com a tabela (P08c) | 13 |
| Não escrevem prioridade | `LeadBulkActionJob::FIELD_KEYS`, `LeadsCsvImport`, MCP, seeders de demonstração (`lib/seeders/*`, não rodam em produção) | — | — |
| Quadros salvos do funil (`users.ui_settings` → `ramon_lead_boards[].filters.leadPriorityId` e o legado `ramon_lead_views`) | id de `lead_priorities` | convertido para `filters.priority` pelo rake (decisão de 07/12) | 6b |
| Fluxo de lead **sem conversa** com o passo `change_priority` | não acha conversa e não faz nada (`passos/ia.rb:78`, `AcaoChatwootService`) | igual: fica como hoje | — |

## Global Constraints

- **Escala única:** `Lead` declara `enum :priority, Conversation.priorities, prefix: true, validate: { allow_nil: true }`. Fica no concern `LeadPrioridade` (`lead.rb` está em 172 de 175 linhas do `Metrics/ClassLength`). Valores: `'urgent' | 'high' | 'medium' | 'low' | nil`. `nil` = "Sem prioridade".
- **Rótulo gravado** (dado, não texto de tela). É comparado com condições já salvas nos fluxos e com o histórico antigo, por isso não depende do idioma: `Ramon::PrioridadeUnica::ROTULO = { 'urgent' => 'Urgente', 'high' => 'Alta', 'medium' => 'Média', 'low' => 'Baixa' }`. No front, o espelho é `ROTULO_PRIORIDADE` em `ramon/helpers/prioridade.js` (`'M\u00E9dia'` com escape, como o `leadsCsv.js` faz). É o mesmo precedente das constantes PT no Ruby do P17.
- **Rótulo de tela:** chaves nativas do Chatwoot `CONVERSATION.PRIORITY.OPTIONS.{URGENT,HIGH,MEDIUM,LOW}`. Já existem em `en/conversation.json` e `pt_BR/conversation.json` ("Urgente", "Alta", "Média", "Baixa"). **Nenhuma chave i18n nova** neste plano. "Sem prioridade" é do P09.
- **Ordem da tela:** Urgente, Alta, Média, Baixa = `Object.keys(CONVERSATION_PRIORITY_ORDER)` (`shared/constants/messages.js`).
- **Regra de conflito** (decidida): ao ligar conversa a lead e no alinhamento, **vale a do lead**; lead sem prioridade herda a da conversa. Desempate, **decidido pelo Eduardo em 07/12**: conversa com dois ou mais leads de prioridades diferentes (só no alinhamento) → vale o lead com prioridade de maior `updated_at` (o atualizado por último), e os outros acompanham. Fora disso, vale a última escrita, de qualquer lado.
- **O laço termina por igualdade:** cada lado só grava se o valor do outro for diferente.
- **Conversa sem lead e lead sem conversa** funcionam sem erro. Conversa com vários leads: todos acompanham a conversa.
- **Histórico:** autor = `Current.user`, como o `record_change` de hoje (`lead.rb:240`). Troca vinda de regra, fluxo ou IA fica com o autor vazio, como hoje. `from_value`/`to_value` = `ROTULO`, igual às linhas antigas, que guardam o nome.
- **JSON do lead** (`_lead.json.jbuilder` e `Lead#push_event_data`): `priority` = `'urgent' | 'high' | 'medium' | 'low' | null`. `lead_priority_id` e `lead_priority_name` **saem** no P08a. API: `PATCH/POST /leads` aceita `priority`; `GET /leads?priority=high` filtra.
- **Quadros salvos do funil** (decisão de 07/12): o filtro antigo é **convertido**, não descartado. Fica em `users.ui_settings` (jsonb, por usuário), nas chaves `ramon_lead_boards` (`[{ id, name, color, filters: { leadPriorityId, agentId, q, … }, collapsed, view, groupBy }]`) e na legada `ramon_lead_views` (`[{ name, filters }]`, que o front converte em quadros no 1º acesso, `helpers/leadBoards.js#legacyToBoards`). `filters.leadPriorityId` (id de `lead_priorities`, string ou número) vira `filters.priority` pelo mesmo `ENUM_POR_PESO` do alinhamento. Id que não existe (ou de outra conta) → só esse filtro sai, com log; o resto do quadro fica.
- **Alinhamento** sem histórico, sem mensagem na conversa e sem websocket: `update_columns`, dentro de uma transação. O ensaio roda o mesmo código e faz rollback.
- **Migração:** `db/migrate/20261208000001_add_priority_to_leads.rb` (timestamp maior que o último em `db/migrate` do `origin/ramon`, hoje `20261206000001_planner_marketing.rb`; conferir na hora). `db/schema.rb` só pela scratch DB na VPS, **nunca à mão** (CLAUDE.md do hub). Na produção, `rails db:migrate` à mão: o entrypoint não migra.
- **Ordem do deploy:** P08a/b: **migração antes do `up`** (coluna nova e anulável; o código velho ignora). P08c: **`up` antes da migração** (o código novo já ignora a coluna velha com `ignored_columns`).
- **ssh de escrita é barrado ao Claude:** todo comando que altera a VPS vai pronto para o Eduardo rodar com `!`. Leitura da VPS: `rails runner` com `SET TRANSACTION READ ONLY`, nunca `psql` (o usuário do Postgres é o `POSTGRES_USERNAME` do `chatwoot.env`; lição de 14/09).
- Ruby sem ambiente local: specs no CI (o CI só roda em `pull_request`: abrir o PR em rascunho cedo). Lint: `rubocop-vps <arquivos>` (linha ≤ 150). JS: `TZ=UTC npx vitest run <arquivo>` e `npx eslint <arquivos>`. Conventional Commits, escopo `lead`.
- Worktree próprio por PR a partir de `origin/ramon` (o checkout principal está atrás: HEAD `095ed91` × `origin/ramon` `0ec32d4` em 07/12). No P08b: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (índice §4). Nunca pular hook.
- Repo **público**: nenhum dado pessoal real em spec, rake, saída colada ou corpo de PR. Usar nomes fictícios ou a "Maria das Dores" da factory.
- Nada de editar `enterprise/`.

## Review Focus

1. **Conversa do Escritório (sem lead) muda de prioridade:** nada quebra, nenhum lead é tocado, e o fluxo enxerga a prioridade dela. Testes na Task 3 (`ramon_conversa_spec`, "conversa sem lead muda a prioridade sem erro") e na Task 5 ("conversa sem lead também tem prioridade").
2. **Lead criado à mão no funil, sem conversa, muda de prioridade:** salva, sem erro, e registra o histórico uma vez. Testes na Task 3 ("lead sem conversa") e na Task 4 ("histórico uma vez só").
3. **Alguém marca "Urgente" antes de existir a linha Urgente** (a conta 2 tem hoje 3 linhas, sem Urgente): na opção B urgent é valor da escala, então funciona desde o primeiro minuto, nos dois lados e no alinhamento. Teste na Task 3 ("Urgente funciona sem nenhuma linha em lead_priorities").
4. **Cliente antigo volta a escrever** (conversa nova ligada ao lead aberto que já tinha prioridade) **ou lead novo nasce de conversa que já tinha prioridade:** fica um valor só, pela regra de conflito, e o histórico ganha uma linha. Testes na Task 3 ("ligar conversa…: o lead vence", "lead novo herda…").
5. **Admin abre Configurar funil:** a seção de prioridades não aparece mais (a lista é fixa; nada a configurar). O resto da tela segue igual. Teste na Task 10 (`FunilConfig.spec.js`, "não mostra a lista de prioridades").

**Riscos da migração** (cada um com teste ou conferência):

- **R1 · Janela entre o deploy e o rake aplicado:** por alguns minutos, os leads aparecem "Sem prioridade". O que alguém gravar nessa janela vence o valor antigo, porque o rake só preenche `priority` vazio. Teste na Task 6 ("prioridade gravada na janela vence a legada"). Mitigação: rodar ensaio e aplicar logo depois do `up` (Task 12).
- **R2 · Fluxos publicados com condição ou escolha por prioridade** (`prioridade igual Alta`): continuam casando porque `dados['prioridade']` mantém o rótulo. Teste na Task 5. Se a leitura da Task 1 mostrar condição com nome fora dos 4 rótulos (ex.: uma linha renomeada "Quente"), o Eduardo edita o fluxo **antes** do aplicar (portão da Task 1).
- **R3 · Quadros salvos do funil com o filtro antigo** (`filters.leadPriorityId` em `ui_settings.ramon_lead_boards`/`ramon_lead_views`): o rake os **converte** para `filters.priority`, sem perder os outros filtros; id inexistente descarta só esse filtro, com log (Task 6b). A Task 1 conta quantos são e quantos ids já não existem. Restos:
  - **aba aberta durante o deploy:** o `updateUISettings` regrava os `ui_settings` que a tela tem em memória e pode devolver um quadro antigo. Por isso o rake é idempotente e a Task 12 roda o ensaio de novo no dia seguinte (aplica de novo se `quadros` > 0);
  - **filtro corrente guardado no navegador** (`localStorage` `ramon_lead_filters`, não salvo em quadro): o servidor não alcança. Ele perde o filtro de prioridade uma vez, sem erro. A Task 9 prova que a chave velha não vai à API.
- **R4 · Deploy fora de ordem:** imagem do P08a no ar sem a migração = 500 em toda tela de lead (coluna `priority` não existe). Mitigação: o comando da Task 12 roda `db:migrate` **antes** do `up`, e o P08a só é mergeado colado ao P08b, sem outro deploy no meio (Task 7).
- **R5 · Remoção cedo demais:** o P08c só entra com as condições da Task 13, com backup e com o código novo no ar antes da migração que remove.

---

## Parte A — P08a: backend e migração (um PR)

### Task 1: Leitura da VPS (só leitura) e portão — sem código

**Files:** nenhum no repo. Script `<scratchpad>/p08-leitura.rb`.

**Interfaces:**
- Produces: os números reais (linhas de `lead_priorities`, leads por peso, conversas por prioridade, divergências, conversas com 2+ leads, fluxos que usam `prioridade`, quadros salvos com o filtro e quantos apontam para id que não existe). Vão colados no corpo do PR do P08a (seção "Antes"), sem nome de cliente, e servem de conferência ao ensaio da Task 12.

- [ ] **Step 1: Gravar o script** (transação READ ONLY: qualquer escrita estoura)

```ruby
ActiveRecord::Base.transaction do
  c = ActiveRecord::Base.connection
  c.execute('SET TRANSACTION READ ONLY')
  {
    '1 linhas de lead_priorities' => 'SELECT account_id, id, name, weight, position FROM lead_priorities ORDER BY account_id, position',
    '2 leads por linha' => 'SELECT lp.name, lp.weight, count(l.id) FROM leads l LEFT JOIN lead_priorities lp ON lp.id = l.lead_priority_id ' \
                           'WHERE l.account_id = 2 GROUP BY 1, 2 ORDER BY 2 DESC NULLS LAST',
    '3 conversas (0 low 1 medium 2 high 3 urgent)' => 'SELECT priority, count(*) FROM conversations WHERE account_id = 2 GROUP BY 1 ORDER BY 1 NULLS FIRST',
    '4 peso do lead x enum da conversa' => 'SELECT lp.weight, c.priority, count(*) FROM leads l JOIN conversations c ON c.id = l.conversation_id ' \
                                           'LEFT JOIN lead_priorities lp ON lp.id = l.lead_priority_id WHERE l.account_id = 2 GROUP BY 1, 2 ORDER BY 1, 2',
    '5 conversas com 2+ leads (e se discordam)' => 'SELECT conversation_id, count(*), count(DISTINCT lead_priority_id) FROM leads ' \
                                                   'WHERE account_id = 2 AND conversation_id IS NOT NULL GROUP BY 1 HAVING count(*) > 1'
  }.each { |titulo, sql| puts "== #{titulo}"; c.select_rows(sql).each { |r| puts r.inspect } }
  puts '== 6 fluxos com condição/escolha pela prioridade'
  Account.find(2).fluxos.find_each do |f|
    { 'rascunho' => f.rascunho, 'publicado' => f.versao_publicada&.grafo }.each do |onde, g|
      Array(g&.dig('nos')).each do |n|
        cfg = n['config'].to_h
        vals = Array(cfg['condicoes']).select { |x| x['campo'] == 'prioridade' }.map { |x| x['valor'] }
        vals += Array(cfg['casos']).flat_map { |x| Array(x['valores']) } if cfg['campo'] == 'prioridade'
        puts "fluxo ##{f.id} #{onde} no=#{n['id']} valores=#{vals.inspect}" if vals.any?
      end
    end
  end
  ids = LeadPriority.where(account_id: 2).pluck(:id).map(&:to_s)
  filtros = User.joins(:account_users).where(account_users: { account_id: 2 }).flat_map do |u|
    %w[ramon_lead_boards ramon_lead_views].flat_map { |k| Array(u.ui_settings&.dig(k)) }
                                           .filter_map { |b| b.is_a?(Hash) && b.dig('filters', 'leadPriorityId').presence&.to_s }
  end
  puts "== 7 quadros salvos com filtro de prioridade: #{filtros.size} (id que não existe: #{filtros.count { |id| ids.exclude?(id) }})"
end
```

- [ ] **Step 2: Pedir ao Eduardo que rode com `!` e cole a saída**

`! cat <scratchpad>/p08-leitura.rb | ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)"'`

Esperado:
- Bloco 1: 3 linhas por conta (`Alta` 3, `Média` 2, `Baixa` 1).
- Blocos 2–5: números, que vão para o PR.
- Bloco 6: vazio, ou só valores entre os 4 rótulos (sem acento e sem caixa também casam).
- Bloco 7: dois números (quadros com filtro; quantos apontam para id que não existe).

- [ ] **Step 3: Portão** (para antes do aplicar da Task 12, não antes do código). Levar ao Eduardo, com a recomendação, qualquer um destes:
  - **peso fora de 1–4, peso repetido ou nome a mais no bloco 1:** o `alinhar!` recusa sem gravar (Task 6). Perguntar que valor cada linha estranha vira.
  - **valor de condição fora dos 4 rótulos no bloco 6:** mostrar o fluxo e a troca ("Quente" → "Alta"); ele edita pela tela antes do aplicar.
  - **bloco 5 com `count(DISTINCT …) > 1`:** citar a regra (vale o lead atualizado por último) e quantas conversas são.
  - **bloco 7 com id que não existe > 0:** avisar que nesses quadros só o filtro de prioridade sai (os outros ficam), porque não há para onde convertê-lo. Os demais quadros são convertidos sozinhos (Task 6b).

---

### Task 2: A coluna `leads.priority` na escala da conversa (migração + schema)

**Files:**
- Create: `db/migrate/20261208000001_add_priority_to_leads.rb`
- Create: `app/models/concerns/lead_prioridade.rb` (só o enum nesta task)
- Modify: `app/models/lead.rb` (`include LeadPrioridade` **depois da linha 70**, `enqueue_drive_export`, com um comentário de uma linha; motivo na Task 3)
- Modify: `db/schema.rb` (pela scratch DB, Step 5)
- Test: `spec/models/lead_spec.rb`

**Interfaces:**
- Produces: `Lead#priority` (`'urgent' | 'high' | 'medium' | 'low' | nil`), `Lead.priorities` (= `Conversation.priorities`), predicados `priority_high?` etc. (prefixo, porque `Lead.high` como escopo seria ambíguo). Valor fora da escala → registro inválido (422 na API), nunca `ArgumentError`.

- [ ] **Step 1: Escrever o spec** (`lead_spec.rb`, `describe 'prioridade na escala da conversa'`)

```ruby
it 'usa a mesma escala da conversa' do
  expect(Lead.priorities).to eq('low' => 0, 'medium' => 1, 'high' => 2, 'urgent' => 3)
  expect(Lead.priorities).to eq(Conversation.priorities)
end

it 'valor fora da escala deixa o lead inválido, sem estourar' do
  expect(build(:lead, priority: 'altissima')).not_to be_valid
end

it 'vazio é válido (Sem prioridade)' do
  expect(build(:lead, priority: nil)).to be_valid
end
```

- [ ] **Step 2: Confirmar o vermelho por leitura.** Sem Ruby local: conferir que `leads` não tem `priority` em `db/schema.rb` (linha ~1178) e que `Lead` não declara enum. A prova é o CI.
- [ ] **Step 3: Implementar.**
  - Migração `AddPriorityToLeads < ActiveRecord::Migration[7.1]` com `add_column :leads, :priority, :integer`. Sem índice: os filtros do funil já vêm por conta e o volume é de milhares. Deixar um comentário `ponytail:` com esse limite: índice em `(account_id, priority)` se o filtro ficar lento.
  - `LeadPrioridade` (`extend ActiveSupport::Concern`) com `included { enum :priority, Conversation.priorities, prefix: true, validate: { allow_nil: true } }`.
- [ ] **Step 4: Abrir o PR em rascunho** (o CI só roda em `pull_request`). `git push -u origin feat/prioridade-unica-a` e `gh pr create --draft --base ramon --title "feat(lead): prioridade única — um campo só (backend)"`. O CI fica vermelho no `db:schema:load` até o Step 5.
- [ ] **Step 5: Regenerar `db/schema.rb` pela scratch DB na VPS** (procedimento da F2.1a, memória `arquivo/ramon-hub-frentes-historico-ate-0707.md`). Três comandos para o Eduardo rodar com `!`, nesta ordem:

```bash
! ssh root@185.194.216.67 'set -e; rm -rf /opt/scratch/ramon-hub; git clone -q --depth 1 -b feat/prioridade-unica-a https://github.com/doods-maker/ramon-hub.git /opt/scratch/ramon-hub; cd /opt/intranet-ramon; U=$(grep -E "^POSTGRES_USERNAME=" chatwoot.env | cut -d= -f2-); PW=$(grep -E "^POSTGRES_PASSWORD=" chatwoot.env | cut -d= -f2-); docker compose exec -T postgres createdb -U "$U" ramon_schema_scratch; docker compose run --rm --no-deps -v /opt/scratch/ramon-hub:/scratch-src -e DATABASE_URL="postgres://$U:$PW@postgres:5432/ramon_schema_scratch" -w /scratch-src --entrypoint sh chatwoot-web -c "bundle exec rake db:schema:load db:migrate db:schema:dump"'
! scp root@185.194.216.67:/opt/scratch/ramon-hub/db/schema.rb <worktree>/db/schema.rb
! ssh root@185.194.216.67 'cd /opt/intranet-ramon; U=$(grep -E "^POSTGRES_USERNAME=" chatwoot.env | cut -d= -f2-); docker compose exec -T postgres dropdb -U "$U" ramon_schema_scratch; rm -rf /opt/scratch/ramon-hub'
```

Esperado: `git diff db/schema.rb` mostra só `version: 2026_12_08_000001` e `t.integer "priority"` em `create_table "leads"`. Diferença a mais (ordem de colunas, extensão do Postgres) → não commitar; investigar antes.
- [ ] **Step 6: Lint.** `rubocop-vps db/migrate/20261208000001_add_priority_to_leads.rb app/models/concerns/lead_prioridade.rb app/models/lead.rb spec/models/lead_spec.rb` → sem ofensa.
- [ ] **Step 7: Commit**

```bash
git add db/migrate/20261208000001_add_priority_to_leads.rb db/schema.rb app/models/concerns/lead_prioridade.rb app/models/lead.rb spec/models/lead_spec.rb
HUSKY=0 git commit -m "feat(lead): coluna priority na escala da conversa"
```

(O commit não tem `.js/.vue/.scss`: `HUSKY=0` sem `pnpm install`, memória "Worktree sem node_modules".)

---

### Task 3: `Ramon::PrioridadeUnica` — o mesmo valor no lead e na conversa

**Files:**
- Create: `app/services/ramon/prioridade_unica.rb`
- Modify: `app/models/concerns/lead_prioridade.rb` (2 ganchos)
- Modify: `app/models/concerns/ramon_conversa.rb` (1 gancho no `included`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (tabela "Arquivos NOVOS": 1 linha)
- Test: `spec/models/concerns/lead_prioridade_spec.rb` (novo), `spec/models/concerns/ramon_conversa_spec.rb`

**Interfaces:**
- Consumes: `Lead#priority` (Task 2).
- Produces (`module_function`):
  - `Ramon::PrioridadeUnica.herdar_da_conversa(lead) -> void`: `before_save` do lead. Se `lead.will_save_change_to_conversation_id?`, o lead está sem prioridade e a conversa tem uma, copia no **mesmo save**. Nada de `update!` aninhado no próprio lead (comentário em `lead.rb:55-58`).
  - `Ramon::PrioridadeUnica.do_lead(lead) -> void`: `after_commit` do lead em create e update, quando mudou `priority` ou `conversation_id`. Sem conversa → sai. Senão, `conversation.update!(priority: lead.priority)` **só se for diferente**. Lead com prioridade ligado a conversa diferente = o lead vence.
  - `Ramon::PrioridadeUnica.da_conversa(conversation) -> void`: `after_update_commit` da conversa, se `saved_change_to_priority?`. Para cada `Lead.where(conversation_id: conversation.id)` com `priority` diferente → `lead.update!(priority: conversation.priority)`.
  - **Para o P09 e o P12 (contrato da opção B):**
    - leitura `lead.priority`;
    - escrita, com lead, `leads/update { id, priority }`; conversa sem lead, `toggle_priority` (os dois convergem);
    - opções e rótulos de `ramon/helpers/prioridade.js` (Task 8);
    - cor do sinal: `'urgent'` → `--rh-danger-fg`, `'high'` → `--rh-warning-fg`, o resto não aparece no cartão.

- [ ] **Step 1: Escrever o spec do lado do lead** (`lead_prioridade_spec.rb`; `def described_class = Lead`, lição do Zeitwerk no CI)

```ruby
let(:account) { create(:account) }
let(:conversation) { create(:conversation, account: account) }

it 'mudar a prioridade do lead muda a da conversa' do
  lead = create(:lead, account: account, conversation: conversation)
  lead.update!(priority: 'high')
  expect(conversation.reload.priority).to eq('high')
end

it 'tirar a prioridade do lead tira a da conversa' do
  lead = create(:lead, account: account, conversation: conversation, priority: 'high')
  lead.update!(priority: nil)
  expect(conversation.reload.priority).to be_nil
end

it 'lead sem conversa salva a prioridade sem erro' do
  lead = create(:lead, account: account)
  expect { lead.update!(priority: 'low') }.not_to raise_error
  expect(lead.reload.priority).to eq('low')
end

it 'lead novo de conversa com prioridade herda a da conversa' do
  conversation.update!(priority: :urgent)
  lead = create(:lead, account: account, conversation: conversation)
  expect(lead.reload.priority).to eq('urgent')
end

it 'ligar conversa a lead que já tem prioridade: o lead vence (regra de conflito)' do
  lead = create(:lead, account: account, priority: 'high')
  nova = create(:conversation, account: account, priority: :low)
  lead.update!(conversation: nova)
  expect([nova.reload.priority, lead.reload.priority]).to eq(%w[high high])
end

it 'ligar conversa com prioridade a lead sem prioridade: o lead herda (regra de conflito)' do
  lead = create(:lead, account: account)
  nova = create(:conversation, account: account, priority: :medium)
  lead.update!(conversation: nova)
  expect(lead.reload.priority).to eq('medium')
end

it 'prioridade trocada no mesmo save que ganha o lead ainda chega à conversa' do
  # o ganhou faz update! aninhado no lead; se o gancho rodasse depois dele, veria o saved_changes do aninhado
  allow(Ramon::Fluxos::LeadGanho).to receive(:ganhou) { |l| l.update!(value: 1) }
  lead = create(:lead, account: account, conversation: conversation)
  lead.update!(priority: 'high', won_at: Time.current)
  expect(conversation.reload.priority).to eq('high')
end

it 'Urgente funciona sem nenhuma linha em lead_priorities' do
  account.lead_priorities.delete_all
  lead = create(:lead, account: account, conversation: conversation)
  lead.update!(priority: 'urgent')
  expect(conversation.reload.priority).to eq('urgent')
end
```

- [ ] **Step 2: Escrever o spec do lado da conversa** (`ramon_conversa_spec.rb`, `describe 'prioridade única'`)

```ruby
it 'mudar a da conversa muda a do lead' do
  lead = create(:lead, account: account, conversation: conversation)
  conversation.update!(priority: :high)
  expect(lead.reload.priority).to eq('high')
end

it 'tirar a da conversa tira a do lead' do
  lead = create(:lead, account: account, conversation: conversation, priority: 'high')
  conversation.update!(priority: nil)
  expect(lead.reload.priority).to be_nil
end

it 'conversa com dois leads: os dois acompanham' do
  leads = create_list(:lead, 2, account: account, conversation: conversation)
  conversation.update!(priority: :urgent)
  expect(leads.map { |l| l.reload.priority }).to eq(%w[urgent urgent])
end

it 'conversa sem lead muda a prioridade sem erro' do
  expect { conversation.update!(priority: :urgent) }.not_to raise_error
end
```

- [ ] **Step 3: Confirmar o vermelho por leitura** (o módulo e os ganchos não existem). A prova é o CI.
- [ ] **Step 4: Implementar** as três funções das Interfaces e os ganchos:
  - `LeadPrioridade`:
    - `before_save { Ramon::PrioridadeUnica.herdar_da_conversa(self) }`;
    - `after_commit -> { Ramon::PrioridadeUnica.do_lead(self) }, on: %i[create update], if: -> { saved_change_to_priority? || saved_change_to_conversation_id? }`.

    Uma declaração só, com lambda: dois `after_*_commit` com o mesmo símbolo se sobrescrevem.
  - **Onde fica o `include`** (já posto na Task 2): depois da linha 70 do `lead.rb`. O `after_commit` roda na ordem inversa da declaração, e o `ganhou` (linha 63) e o `reabrir_roteiro` (linha 59) fazem `update!` aninhado no lead, o que troca o `saved_changes`. Incluído no topo, o gancho rodaria por último e perderia a troca feita no mesmo save. É o mesmo motivo do comentário da linha 68 (`MetaConversoes`) e o mesmo padrão do `include LeadValorEstimado` (linha 52). O exemplo "mesmo save que ganha o lead" prova isso.
  - `RamonConversa`: `after_update_commit -> { Ramon::PrioridadeUnica.da_conversa(self) }, if: :saved_change_to_priority?`.
  - Comentário `ponytail:` em `da_conversa`: "o laço termina por igualdade; nenhum lado grava valor igual". A troca vinda do lead gera a mensagem de atividade nativa do Chatwoot na conversa ("… definiu a prioridade para Alta"), como qualquer troca pelo menu. Fica assim.
  - Linha nova no FORK-PONTOS, tabela "Arquivos NOVOS":

    `app/services/ramon/prioridade_unica.rb` + `app/models/concerns/lead_prioridade.rb` + gancho em `RamonConversa` | prioridade única: `leads.priority` na escala da conversa, cópia nos dois sentidos, rótulo gravado, alinhamento | visual-liderhub P08a

    Nenhum arquivo do upstream é tocado: `conversation.rb` só inclui `RamonConversa`, que já existe.
- [ ] **Step 5: Lint.** `rubocop-vps app/services/ramon/prioridade_unica.rb app/models/concerns/lead_prioridade.rb app/models/concerns/ramon_conversa.rb spec/models/concerns/lead_prioridade_spec.rb spec/models/concerns/ramon_conversa_spec.rb` → sem ofensa.
- [ ] **Step 6: Commit**

```bash
git add app/services/ramon/prioridade_unica.rb app/models/concerns/lead_prioridade.rb app/models/concerns/ramon_conversa.rb docs/FORK-PONTOS-DE-REGISTRO.md spec/models/concerns/lead_prioridade_spec.rb spec/models/concerns/ramon_conversa_spec.rb
HUSKY=0 git commit -m "feat(lead): prioridade única entre lead e conversa"
```

---

### Task 4: Contrato da API e histórico

**Files:**
- Modify: `app/services/ramon/prioridade_unica.rb` (+`ROTULO`, +`rotulo`)
- Modify: `app/models/lead.rb`:
  - `push_event_data`: `lead_priority_id:` (linha 79) e `lead_priority_name:` (linha 90) saem, entra `priority: priority`;
  - linha 235: `record_change('priority', 'priority_changed') { |p| Ramon::PrioridadeUnica.rotulo(p) }`.
- Modify: `app/views/api/v1/accounts/leads/_lead.json.jbuilder` (linhas 4 e 66 saem; entra `json.priority lead.priority` no lugar da linha 4)
- Modify: `app/controllers/api/v1/accounts/leads_controller.rb` (`:lead_priority` sai do `includes` da linha 166; `lead_priority_id` → `priority` no filtro da linha 183 e no permit da linha 239)
- Test: `spec/models/lead_spec.rb:46`, `spec/controllers/api/v1/accounts/leads_controller_spec.rb`, `spec/models/concerns/lead_prioridade_spec.rb`, `spec/models/concerns/ramon_conversa_spec.rb`

**Interfaces:**
- Consumes: Tasks 2–3.
- Produces:
  - `Ramon::PrioridadeUnica::ROTULO` (Global Constraints) e `Ramon::PrioridadeUnica.rotulo(priority) -> String | nil` (nil para nil).
  - JSON do lead e evento de websocket com `priority`. `PATCH`/`POST /leads` com `priority`; `GET /leads?priority=<enum>`.

- [ ] **Step 1: Escrever os specs**
  - `lead_spec.rb:46`: a lista esperada troca `:lead_priority_name` por `:priority`. Mais um exemplo: lead com `priority: 'high'` → `push_event_data[:priority] == 'high'` e `push_event_data` sem as chaves `:lead_priority_id` e `:lead_priority_name`.
  - `leads_controller_spec.rb`, `describe 'prioridade única'`, com `let(:admin) { create(:user, account: account, role: :administrator) }`, `let(:conversation) { create(:conversation, account: account) }` e `let!(:lead) { create(:lead, account: account, conversation: conversation) }`:

```ruby
it 'PATCH priority no lead muda a conversa e devolve priority' do
  patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: { priority: 'high' }, headers: admin.create_new_auth_token
  expect(conversation.reload.priority).to eq('high')
  expect(response.parsed_body['priority']).to eq('high')
  expect(response.parsed_body).not_to have_key('lead_priority_id')
end

it 'PATCH com prioridade fora da escala responde 422' do
  patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: { priority: 'altissima' }, headers: admin.create_new_auth_token
  expect(response).to have_http_status(:unprocessable_entity)
end

it 'POST cria o lead com a prioridade (Novo lead do funil)' do
  post "/api/v1/accounts/#{account.id}/leads",
       params: { name: 'Maria das Dores', lead_stage_id: account.lead_stages.find_by(name: 'Novo').id, priority: 'urgent' },
       headers: admin.create_new_auth_token, as: :json
  expect(Lead.find(response.parsed_body['id']).priority).to eq('urgent')
end

it 'filtra por priority' do
  create(:lead, account: account, priority: 'low')
  lead.update!(priority: 'high')
  get "/api/v1/accounts/#{account.id}/leads", params: { priority: 'high' }, headers: admin.create_new_auth_token
  expect(response.parsed_body['payload'].pluck('id')).to eq([lead.id])
end

it 'toggle_priority na conversa muda a prioridade do lead' do
  post "/api/v1/accounts/#{account.id}/conversations/#{conversation.display_id}/toggle_priority",
       params: { priority: 'urgent' }, headers: admin.create_new_auth_token
  expect(lead.reload.priority).to eq('urgent')
end
```

  (O `index` devolve em `payload`, como os exemplos das linhas 68–82 do mesmo spec; o `create` exige `lead_stage_id`, como na linha 10.)
  - `lead_prioridade_spec.rb`:

```ruby
it 'registra a troca no histórico uma vez só, com o rótulo' do
  lead = create(:lead, account: account, conversation: conversation)
  expect { lead.update!(priority: 'high') }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
  expect(lead.lead_activities.where(kind: 'priority_changed').last.to_value).to eq('Alta')
end

it 'lead sem conversa também registra o histórico uma vez' do
  lead = create(:lead, account: account)
  expect { lead.update!(priority: 'low') }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
end
```

  - `ramon_conversa_spec.rb`:

```ruby
it 'histórico do lead registra a troca vinda da conversa uma vez só' do
  lead = create(:lead, account: account, conversation: conversation)
  expect { conversation.update!(priority: :high) }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
end
```

- [ ] **Step 2: Confirmar o vermelho por leitura** (`ROTULO` não existe, o JSON não tem `priority`, o permit não aceita).
- [ ] **Step 3: Implementar** como em Files. O rescue de `ActiveRecord::RecordInvalid` → 422 é do `Api::BaseController`, que já existe. `Metrics/ClassLength` do `lead.rb`: 172 → 172 (include +1, `push_event_data` −1).
- [ ] **Step 4: Lint.** `rubocop-vps app/services/ramon/prioridade_unica.rb app/models/lead.rb app/controllers/api/v1/accounts/leads_controller.rb spec/models/lead_spec.rb spec/controllers/api/v1/accounts/leads_controller_spec.rb spec/models/concerns/lead_prioridade_spec.rb spec/models/concerns/ramon_conversa_spec.rb` → sem ofensa.
- [ ] **Step 5: Commit**

```bash
git add app/services/ramon/prioridade_unica.rb app/models/lead.rb app/views/api/v1/accounts/leads/_lead.json.jbuilder app/controllers/api/v1/accounts/leads_controller.rb spec/models/lead_spec.rb spec/controllers/api/v1/accounts/leads_controller_spec.rb spec/models/concerns/lead_prioridade_spec.rb spec/models/concerns/ramon_conversa_spec.rb
HUSKY=0 git commit -m "feat(lead): API e histórico com a prioridade única"
```

---

### Task 5: Fluxos — `{prioridade}` e condições salvas continuam casando

**Files:**
- Modify: `app/services/ramon/fluxos/contexto.rb:98`
- Test: `spec/services/ramon/fluxos/contexto_spec.rb`

**Interfaces:**
- Consumes: `Ramon::PrioridadeUnica.rotulo` (Task 4).
- Produces: `dados['prioridade']` = `rotulo((lead || conversa)&.priority)`. Lead → o do lead; conversa sem lead → o da conversa; nada → `nil`. `CAMPOS_WEBHOOK` e `NO_PUSH` não mudam: leem o mesmo `dados`.

- [ ] **Step 1: Escrever o spec**

```ruby
it 'prioridade sai com o rótulo de sempre: condição salva por nome continua casando' do
  lead.update!(priority: 'high')
  dados = described_class.new(execucao(lead)).dados
  expect(dados['prioridade']).to eq('Alta')
  expect(Ramon::Fluxos::Condicao.teste({ 'campo' => 'prioridade', 'operador' => 'igual', 'valor' => 'alta' }, dados)).to be(true)
end

it 'conversa sem lead também tem prioridade' do
  outra = create(:conversation, account: account, priority: :urgent)
  expect(described_class.new(execucao(outra)).dados['prioridade']).to eq('Urgente')
end

it 'sem prioridade nenhuma fica vazio' do
  expect(described_class.new(execucao(lead)).dados['prioridade']).to be_nil
end
```

- [ ] **Step 2: Confirmar o vermelho por leitura** (hoje lê `l&.lead_priority&.name` e ignora a conversa).
- [ ] **Step 3: Implementar** a linha do `dados_funil`: `'prioridade' => Ramon::PrioridadeUnica.rotulo((l || conversa)&.priority)`. Lead e conversa respondem a `priority`. Se o `Metrics/AbcSize` do método passar, levar a linha para um método privado `prioridade`.
- [ ] **Step 4: Lint** (`rubocop-vps app/services/ramon/fluxos/contexto.rb spec/services/ramon/fluxos/contexto_spec.rb`) e **commit**

```bash
git add app/services/ramon/fluxos/contexto.rb spec/services/ramon/fluxos/contexto_spec.rb
HUSKY=0 git commit -m "feat(fluxos): prioridade única nas condições e variáveis"
```

---

### Task 6: Alinhar os dados de hoje (rake, ensaio antes)

**Files:**
- Modify: `app/services/ramon/prioridade_unica.rb` (+`ENUM_POR_PESO`, +`alinhar!`)
- Modify: `lib/tasks/ramon_funil.rake` (task nova no `namespace :funil`)
- Test: `spec/services/ramon/prioridade_unica_spec.rb` (novo; `def described_class = Ramon::PrioridadeUnica`)

**Interfaces:**
- Consumes: `Lead#priority`, `lead_priority_id`/`LeadPriority` (legado, ainda no banco até o P08c).
- Produces:
  - `Ramon::PrioridadeUnica::ENUM_POR_PESO = { 1 => 'low', 2 => 'medium', 3 => 'high', 4 => 'urgent' }`. Usado só aqui; sai no P08c.
  - `Ramon::PrioridadeUnica.alinhar!(account, aplicar: false) -> Hash`, com as chaves `pesos_invalidos: [String]`, `leads: Integer`, `conversas: Integer`, `conflitos: Integer` e `aplicado: Boolean`; a Task 6b acrescenta `quadros` e `filtros_descartados`.
  - `rake "ramon:funil:prioridade_unica[account_id]"` = ensaio; `rake "ramon:funil:prioridade_unica[account_id,aplicar]"` = grava. Os dois imprimem o hash.

- [ ] **Step 1: Escrever o spec** (`describe '.alinhar!'`; a conta já vem semeada com `Alta` 3, `Média` 2, `Baixa` 1; os valores de hoje entram por `update_columns`, como estão no banco)

```ruby
let(:account) { create(:account) }
let(:legada) { ->(peso) { account.lead_priorities.find_by!(weight: peso).id } }
let(:conversa) { create(:conversation, account: account) }

def com_legado(lead, peso) = lead.update_columns(lead_priority_id: legada.(peso)) # rubocop:disable Rails/SkipsModelValidations

it 'em ensaio só conta e não grava nada' do
  lead = create(:lead, account: account)
  com_legado(lead, 3)
  r = described_class.alinhar!(account)
  expect([r[:leads], r[:aplicado], lead.reload.priority]).to eq([1, false, nil])
end

it 'lead recebe o valor antigo pelo peso (Alta → high)' do
  lead = create(:lead, account: account)
  com_legado(lead, 3)
  described_class.alinhar!(account, aplicar: true)
  expect(lead.reload.priority).to eq('high')
end

it 'lead com prioridade vence a conversa divergente (regra de conflito)' do
  lead = create(:lead, account: account, conversation: conversa)
  com_legado(lead, 3)
  conversa.update_columns(priority: 0) # rubocop:disable Rails/SkipsModelValidations
  r = described_class.alinhar!(account, aplicar: true)
  expect([conversa.reload.priority, r[:conflitos], r[:conversas]]).to eq(['high', 1, 1])
end

it 'lead sem prioridade (nem antiga) herda a da conversa' do
  lead = create(:lead, account: account, conversation: conversa)
  conversa.update_columns(priority: 3) # rubocop:disable Rails/SkipsModelValidations
  described_class.alinhar!(account, aplicar: true)
  expect(lead.reload.priority).to eq('urgent')
end

it 'prioridade gravada na janela depois do deploy vence a antiga' do
  lead = create(:lead, account: account, conversation: conversa)
  com_legado(lead, 3)
  lead.update_columns(priority: 0) # rubocop:disable Rails/SkipsModelValidations
  described_class.alinhar!(account, aplicar: true)
  expect([lead.reload.priority, conversa.reload.priority]).to eq(%w[low low])
end

it 'conversa com dois leads que discordam: vence o atualizado por último e o outro acompanha' do
  velho, novo = create_list(:lead, 2, account: account, conversation: conversa)
  velho.update_columns(lead_priority_id: legada.(1), updated_at: 2.days.ago) # rubocop:disable Rails/SkipsModelValidations
  novo.update_columns(lead_priority_id: legada.(3), updated_at: 1.hour.ago) # rubocop:disable Rails/SkipsModelValidations
  described_class.alinhar!(account, aplicar: true)
  expect([conversa.reload.priority, velho.reload.priority]).to eq(%w[high high])
end

it 'não grava histórico nem mensagem na conversa' do
  lead = create(:lead, account: account, conversation: conversa)
  com_legado(lead, 2)
  expect { described_class.alinhar!(account, aplicar: true) }
    .not_to(change { [LeadActivity.where(kind: 'priority_changed').count, conversa.messages.count] })
end

it 'peso fora de 1 a 4 ou repetido: lista o nome e não aplica nada' do
  account.lead_priorities.find_by!(weight: 1).update_columns(weight: 7) # rubocop:disable Rails/SkipsModelValidations
  lead = create(:lead, account: account)
  com_legado(lead, 3)
  r = described_class.alinhar!(account, aplicar: true)
  expect([r[:pesos_invalidos], r[:aplicado], lead.reload.priority]).to eq([['Baixa'], false, nil])
end

it 'rodar duas vezes: a segunda não muda nada' do
  lead = create(:lead, account: account, conversation: conversa)
  com_legado(lead, 3)
  described_class.alinhar!(account, aplicar: true)
  expect(described_class.alinhar!(account, aplicar: true).values_at(:leads, :conversas, :conflitos)).to eq([0, 0, 0])
end
```

- [ ] **Step 2: Confirmar o vermelho por leitura** (`alinhar!` não existe).
- [ ] **Step 3: Implementar `alinhar!`**, dentro de `ActiveRecord::Base.transaction(requires_new: true)`. No fim, `raise ActiveRecord::Rollback unless aplicar`: o ensaio roda o mesmo código e conta igual. O `requires_new` é obrigatório: sem savepoint, o `Rollback` dentro da transação do RSpec (fixtures transacionais) é engolido sem desfazer nada, e o exemplo "em ensaio só conta" passaria a gravar.
  1. `pesos_invalidos` = nomes das linhas da conta com peso fora de `ENUM_POR_PESO` ou repetido. Havendo algum, devolve o hash com `aplicado: false`, sem gravar.
  2. **Valor antigo:** cada lead com `priority` vazio e `lead_priority_id` preenchido recebe `ENUM_POR_PESO[peso]`.
  3. **Por conversa** (não por lead): para cada conversa da conta com lead, o valor que vale é o do lead com prioridade de maior `updated_at`; sem nenhum, o da conversa. A conversa e **todos** os leads dela recebem esse valor. Laço por lead deixaria o resultado na ordem do laço, e a segunda rodada mudaria de novo.
  4. Contagens: `leads` e `conversas` = linhas gravadas; `conflitos` = conversas com mais de um valor não vazio entre os leads e a conversa.

  Gravação por `update_columns`: alinhamento não é troca de usuário (sem histórico, sem mensagem, sem websocket). Deixar um comentário `ponytail:` com o motivo e o limite: as telas abertas só veem o valor alinhado depois de recarregar.
- [ ] **Step 4: Rake** no padrão de `etapas_pos_venda`: `account_id` obrigatório (`raise ArgumentError`), `aplicar: args[:aplicar] == 'aplicar'` e `puts` do hash.
- [ ] **Step 5: Lint** (`rubocop-vps app/services/ramon/prioridade_unica.rb lib/tasks/ramon_funil.rake spec/services/ramon/prioridade_unica_spec.rb`). A `CyclomaticComplexity` conta blocos (lição de 02/10): se passar, quebrar os passos 2 e 3 em funções privadas.
- [ ] **Step 6: Commit**

```bash
git add app/services/ramon/prioridade_unica.rb lib/tasks/ramon_funil.rake spec/services/ramon/prioridade_unica_spec.rb
HUSKY=0 git commit -m "feat(lead): rake que alinha a prioridade de leads e conversas"
```

---

### Task 6b: Quadros salvos do funil — o filtro antigo vira o novo (no mesmo rake)

Decisão do Eduardo (07/12): converter automaticamente, nunca "abrem sem o filtro".

**Files:**
- Modify: `app/services/ramon/prioridade_unica.rb` (o `alinhar!` chama uma função privada nova, dentro da mesma transação)
- Test: `spec/services/ramon/prioridade_unica_spec.rb` (`describe '.alinhar! — quadros salvos'`)

**Interfaces:**
- Consumes: `ENUM_POR_PESO`, `alinhar!` e o portão `pesos_invalidos` (Task 6); `users.ui_settings` (jsonb, por usuário), nas chaves `ramon_lead_boards` e `ramon_lead_views` (formatos em Global Constraints).
- Produces:
  - o hash do `alinhar!` ganha `quadros: Integer` (filtros convertidos) e `filtros_descartados: Integer` (id que não existe), e o rake os imprime sem mudança;
  - cada `filters.leadPriorityId` dos usuários da conta vira `filters.priority` (`'low'|'medium'|'high'|'urgent'`), ou some, se o id não existe. Nada mais no `ui_settings` muda.
  - O P08b (Task 9) já lê `filters.priority` ao aplicar o quadro (`SavedViews.vue#applyBoard` espalha `board.filters` sobre `EMPTY_FILTERS`).

- [ ] **Step 1: Escrever o spec**

```ruby
describe '.alinhar! — quadros salvos' do
  let(:account) { create(:account) }
  let(:usuario) { create(:user, account: account) }
  let(:alta_id) { account.lead_priorities.find_by!(weight: 3).id }

  def quadros_de(u) = u.reload.ui_settings['ramon_lead_boards']

  it 'converte pelo peso e mantém os outros filtros, o resto do quadro e o resto dos ui_settings' do
    usuario.update!(ui_settings: { 'tema' => 'escuro', 'ramon_lead_boards' => [
      { 'id' => 1, 'name' => 'Quentes', 'color' => 'red', 'groupBy' => 'priority',
        'filters' => { 'leadPriorityId' => alta_id.to_s, 'agentId' => 3, 'q' => 'ana' } }
    ] })
    r = described_class.alinhar!(account, aplicar: true)
    expect(quadros_de(usuario)).to eq([{ 'id' => 1, 'name' => 'Quentes', 'color' => 'red', 'groupBy' => 'priority',
                                        'filters' => { 'priority' => 'high', 'agentId' => 3, 'q' => 'ana' } }])
    expect([usuario.ui_settings['tema'], r[:quadros]]).to eq(['escuro', 1])
  end

  it 'aceita o id como número e converte também a chave legada ramon_lead_views' do
    usuario.update!(ui_settings: { 'ramon_lead_views' => [{ 'name' => 'Antiga', 'filters' => { 'leadPriorityId' => alta_id } }] })
    described_class.alinhar!(account, aplicar: true)
    expect(usuario.reload.ui_settings['ramon_lead_views'].first['filters']).to eq('priority' => 'high')
  end

  it 'id de prioridade que não existe mais: descarta só esse filtro e loga' do
    allow(Rails.logger).to receive(:warn)
    usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 9, 'filters' => { 'leadPriorityId' => '999999', 'source' => 'lp-meta' } }] })
    r = described_class.alinhar!(account, aplicar: true)
    expect([quadros_de(usuario).first['filters'], r[:filtros_descartados]]).to eq([{ 'source' => 'lp-meta' }, 1])
    expect(Rails.logger).to have_received(:warn).with(/quadro 9/)
  end

  it 'leadPriorityId nulo só perde a chave velha, sem contar' do
    usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 2, 'filters' => { 'leadPriorityId' => nil, 'q' => '' } }] })
    r = described_class.alinhar!(account, aplicar: true)
    expect([quadros_de(usuario).first['filters'], r[:quadros]]).to eq([{ 'q' => '' }, 0])
  end

  it 'em ensaio conta e não grava' do
    usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
    r = described_class.alinhar!(account)
    expect([r[:quadros], quadros_de(usuario).first['filters']]).to eq([1, { 'leadPriorityId' => alta_id }])
  end

  it 'rodar duas vezes: a segunda não converte nada' do
    usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
    described_class.alinhar!(account, aplicar: true)
    expect(described_class.alinhar!(account, aplicar: true).values_at(:quadros, :filtros_descartados)).to eq([0, 0])
  end

  it 'usuário que não é da conta não é tocado' do
    fora = create(:user)
    fora.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
    described_class.alinhar!(account, aplicar: true)
    expect(quadros_de(fora).first['filters']).to eq('leadPriorityId' => alta_id)
  end
end
```

- [ ] **Step 2: Confirmar o vermelho por leitura** (o hash não tem `quadros`; nada lê `ui_settings`).
- [ ] **Step 3: Implementar** uma função privada `converter_quadros(account) -> [Integer, Integer]` (convertidos, descartados), chamada pelo `alinhar!` **depois** do portão `pesos_invalidos` e dentro da mesma transação. Assim o ensaio desfaz junto, e peso inválido não converte nada.
  - Mapa: `account.lead_priorities.pluck(:id, :weight).to_h { |id, peso| [id.to_s, ENUM_POR_PESO[peso]] }`. Id de outra conta não está nele, e conta como inexistente.
  - Usuários: `User.joins(:account_users).where(account_users: { account_id: account.id }).distinct` (só `distinct` do `id`, nunca `.distinct` sobre `users.*`, lição de 03/07: `users.tokens` é `json`). Alternativa equivalente: `User.where(id: account.account_users.select(:user_id))`.
  - Para cada quadro (`Hash`) das duas chaves que tenha a chave `leadPriorityId` em `filters`:
    - tira a chave;
    - valor vazio → só isso;
    - valor no mapa → `filters['priority'] = enum` (+1 convertido);
    - fora do mapa → +1 descartado e `Rails.logger.warn("[prioridade_unica] usuario #{id} quadro #{quadro['id'] || "legado #{i}"}: prioridade #{valor} não existe; filtro descartado")`. Sem o nome do quadro (texto livre do usuário).
  - Grava `user.update_columns(ui_settings: novo)` só se mudou, sobre uma cópia funda (`deep_dup`). Comentário `ponytail:` com o limite: aba aberta durante o deploy pode regravar o quadro antigo, e a Task 12 roda o ensaio no dia seguinte.
- [ ] **Step 4: Lint** (`rubocop-vps app/services/ramon/prioridade_unica.rb spec/services/ramon/prioridade_unica_spec.rb`; se a complexidade passar, separar "converter um quadro" numa função própria) e **commit**

```bash
git add app/services/ramon/prioridade_unica.rb spec/services/ramon/prioridade_unica_spec.rb
HUSKY=0 git commit -m "feat(lead): rake converte o filtro de prioridade dos quadros salvos"
```

---

### Task 7: Revisão e PR do P08a

**Files:** nenhum novo. O corpo do PR fica no scratchpad, fora do repo.

- [ ] **Step 1: CI.** `git push`. Esperar o CI pelo `databaseId` (`gh run list --branch feat/prioridade-unica-a --json databaseId --jq '.[0].databaseId'`; conferir que não veio vazio; depois `gh run watch <id>`). Conferir pelos check-runs do commit exato, N/N `completed` e nenhuma conclusão fora de `success`/`skipped` (lição de 03/07). Spec nova mexe nos shards: se cair spec alheio por Zeitwerk, aplicar `def described_class = …` nele (lição de 01/12).
- [ ] **Step 2: `mattpocock-skills:code-review`** desde `origin/ramon`, nos dois eixos: Standards (CLAUDE.md do hub e Global Constraints) e Spec (§10.2 e prompt §9 "PR 2c"). Conferir em especial:
  - nenhum `update!` aninhado no próprio lead dentro de `after_commit`;
  - `include LeadPrioridade` depois dos `after_update_commit` do `lead.rb`;
  - os dois ganchos só disparam com mudança real;
  - `git grep -n "lead_priority" -- app/models/lead.rb app/views/api/v1/accounts/leads app/controllers/api/v1/accounts/leads_controller.rb app/services/ramon/fluxos` só acha o `belongs_to` (sai no P08c);
  - os 5 itens do Review Focus e R1/R2/R3 com teste (R3 = Task 6b: converte, mantém os outros filtros, descarta só o id inexistente com log, idempotente).

  Achado confirmado se corrige antes do merge.
- [ ] **Step 3: Corpo do PR com `mattpocock-skills:pr`.** Título `feat(lead): prioridade única — um campo só (backend)`. Seções:
  - "Decisão j" (opção B e regra de conflito do Eduardo, 07/12) e "O campo único" (a tabela dos 3 desenhos, resumida);
  - "Antes" (saída da Task 1, sem nomes de cliente);
  - "Contrato novo": `priority` no JSON, no PATCH/POST e no filtro; `lead_priority_id`/`lead_priority_name` saem;
  - "Depois do deploy": migração antes do `up`, backup, rake (leads, conversas e quadros salvos);
  - "Fica para o P08c";
  - Review Focus marcado.

  Fecha com a linha de atribuição do hub.
- [ ] **Step 4: Merge, colado ao P08b.** Com CI verde e revisão feita, **esperar o P08b ficar verde e revisado**. Então mergear o P08a e, logo em seguida, o P08b (`gh pr merge --squash`), sem deploy de outro pacote no meio (R4). O deploy é o do pacote E (Task 12).

---

## Parte B — P08b: telas (um PR)

Worktree `feat/prioridade-unica-b` a partir de `origin/ramon`, que não depende do branch do P08a (os testes de front não chamam o backend). Instalar `node_modules` como no índice §4.

### Task 8: `helpers/prioridade.js`, painel do lead e Novo lead

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/prioridade.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/prioridade.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadFields.vue` (`:22` sai o getter; select `:248-264`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/NewLeadModal.vue` (`:37` `priorityId` → `priority`, `:50`, `:68` sai o getter, `:158` payload, `:298-305` opções)
- Test: `components/lead/specs/LeadFields.spec.js`, `components/kanban/specs/NewLeadModal.spec.js`

**Interfaces:**
- Consumes (P08a): JSON `lead.priority`; `leads/update` e `leads/create` aceitam `priority`.
- Produces (usados pelas Tasks 9–10, pelo **P09** Task 9 e pelo **P12** Task 2):
  - `PRIORIDADES: string[]` = `Object.keys(CONVERSATION_PRIORITY_ORDER)` → `['urgent', 'high', 'medium', 'low']` (ordem da tela).
  - `chavePrioridade(p: string) -> string` = `` `CONVERSATION.PRIORITY.OPTIONS.${p.toUpperCase()}` `` (rótulo de tela, i18n nativa).
  - `ROTULO_PRIORIDADE: Record<string, string>` = o espelho de `Ramon::PrioridadeUnica::ROTULO` (dado gravado: CSV e condições dos fluxos).

- [ ] **Step 1: Escrever os testes**

```js
// prioridade.spec.js
it('a escala e a ordem da tela: Urgente → Baixa', () => {
  expect(PRIORIDADES).toEqual(['urgent', 'high', 'medium', 'low']);
});
it('rótulo de tela pela chave nativa do Chatwoot', () => {
  expect(chavePrioridade('high')).toBe('CONVERSATION.PRIORITY.OPTIONS.HIGH');
});
it('rótulo gravado igual ao do backend (Ramon::PrioridadeUnica::ROTULO)', () => {
  expect(ROTULO_PRIORIDADE).toEqual({ urgent: 'Urgente', high: 'Alta', medium: 'M\u00E9dia', low: 'Baixa' });
});

// LeadFields.spec.js (fixture: lead_priority_id → priority: null; sai o getter getPriorities do stub)
it('prioridade: 4 opções fixas e grava priority', async () => {
  const update = vi.fn();
  const wrapper = mountFields(update);
  const select = wrapper.find('[data-testid="lead-priority"]');
  expect(select.findAll('option').map(o => o.element.value)).toEqual(['', 'urgent', 'high', 'medium', 'low']);
  await select.setValue('high');
  expect(update).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ priority: 'high' }));
  await select.setValue('');
  expect(update).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ priority: null }));
});

// NewLeadModal.spec.js (sai 'leadConfig/getPriorities' do stub)
it('envia priority ao criar', async () => {
  const { wrapper, dispatch } = mountModal();
  await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
  await wrapper.find('[data-testid="new-lead-priority"]').setValue('urgent');
  await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
  await flushPromises();
  expect(dispatch).toHaveBeenCalledWith('leads/create', expect.objectContaining({ name: 'Maria', priority: 'urgent' }));
});
```

- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/prioridade.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadFields.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/NewLeadModal.spec.js` → FAIL.
- [ ] **Step 3: Implementar.**
  - `prioridade.js` com as três exportações.
  - Nos dois selects: `<option v-for="p in PRIORIDADES" :key="p" :value="p">{{ $t(chavePrioridade(p)) }}</option>`; o vazio fica como hoje ("—" no painel, o rótulo de hoje no modal).
  - `LeadFields`: `:value="lead.priority || ''"`, `data-testid="lead-priority"` (novo) e `saveSelect('priority', e.target.value)` (o `saveSelect` já troca `''` por `null`).
  - `NewLeadModal`: `const priority = ref(null)`, `v-model="priority"` e `priority: priority.value || null` no payload.
- [ ] **Step 4: Rodar e ver passar** (mesmo comando) → PASS.
- [ ] **Step 5: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/helpers/prioridade.js $R/helpers/specs/prioridade.spec.js $R/components/lead/LeadFields.vue $R/components/lead/specs/LeadFields.spec.js $R/components/kanban/NewLeadModal.vue $R/components/kanban/specs/NewLeadModal.spec.js"
npx eslint $F
git add $F
git commit -m "feat(lead): prioridade única no painel e no Novo lead"
```

---

### Task 9: Funil — filtro, chips, raias, quadros salvos e CSV

**Files:**
- Modify: `app/javascript/dashboard/store/modules/leads.js:11,40` (`lead_priority_id: filters.leadPriorityId` → `priority: filters.priority`; `EMPTY_FILTERS.priority: null`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue:131` (`'leadPriorityId'` → `'priority'`)
- Modify: `…/kanban/SavedViews.vue:80` (`priority: null`; o `FILTER_KEYS` dele já vem de `EMPTY_FILTERS`)
- Modify: `…/kanban/KanbanFilters.vue:14,42-48` (opções fixas, `filters.priority`, `emitUpdate({ priority })`)
- Modify: `…/kanban/FilterChips.vue:19-21,42-46` (chip `priority`, valor `t(chavePrioridade(f.priority))`)
- Modify: `…/kanban/SwimlaneBoard.vue:44` (`[lead.priority ?? 'none', lead.priority ? t(chavePrioridade(lead.priority)) : none]`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/leadsCsv.js:8` (`l => ROTULO_PRIORIDADE[l.priority]`)
- Test: `store/modules/specs/leads/filters.spec.js`, `…/kanban/specs/KanbanFilters.spec.js`, `…/kanban/specs/FilterChips.spec.js`, `…/kanban/specs/SwimlaneBoard.spec.js`, `…/kanban/specs/KanbanBoard.spec.js` (fixture `leadPriorityId` → `priority`; sai `getPriorities`), `…/kanban/specs/LeadCard.spec.js:11` (fixture `lead_priority_name` → `priority: 'high'`), `ramon/helpers/specs/leadsCsv.spec.js`

**Interfaces:**
- Consumes: `PRIORIDADES`, `chavePrioridade`, `ROTULO_PRIORIDADE` (Task 8); `GET /leads?priority=` (P08a).
- Produces: chave de filtro `priority` no estado `leads/getFilters`, que o P12 consome como as outras chaves do `EMPTY_FILTERS`.

- [ ] **Step 1: Escrever os testes**

```js
// filters.spec.js — os três exemplos com leadPriorityId: 5 passam a priority: 'high', e a query esperada a { priority: 'high', q: 'ana' }
it('chave antiga (leadPriorityId, resto no localStorage) não vai à API', () => {
  expect(toParams({ leadPriorityId: 5, q: 'ana' })).toEqual({ q: 'ana' });
});

// KanbanFilters.spec.js (sai 'leadConfig/getPriorities' do stub; filters.priority: null)
it('emite update ao escolher uma prioridade', async () => {
  const wrapper = mountFilters();
  await wrapper.find('[data-testid="filter-priority"]').setValue('high');
  expect(wrapper.emitted().update[0][0]).toEqual({ priority: 'high' });
});

// FilterChips.spec.js
it('chip de prioridade com o rótulo e o ✕ que limpa só ele', async () => {
  const wrapper = mountChips({ priority: 'urgent' });
  expect(wrapper.find('[data-testid="filter-chip-priority"]').text()).toContain('CONVERSATION.PRIORITY.OPTIONS.URGENT');
  await wrapper.find('[data-testid="filter-chip-remove-priority"]').trigger('click');
  expect(wrapper.emitted().update[0][0]).toEqual({ priority: null });
});

// SwimlaneBoard.spec.js
it('agrupar por prioridade: uma raia por valor e "Sem grupo" por último', () => {
  const wrapper = mountBoard({ groupBy: 'priority' }); // dar priority 'high', 'urgent' e null a três leads da fixture
  const nomes = wrapper.findAll('[data-testid="swimlane-name"]').map(n => n.text());
  expect(nomes).toEqual(expect.arrayContaining(['CONVERSATION.PRIORITY.OPTIONS.HIGH', 'CONVERSATION.PRIORITY.OPTIONS.URGENT']));
  expect(nomes.at(-1)).toBe('RAMON.KANBAN.LANES.NO_GROUP');
});

// leadsCsv.spec.js — a fixture troca lead_priority_name: null por priority: null (linha continua ";;"); mais um caso:
it('prioridade sai com o rótulo gravado', () => {
  expect(leadsToCsv([{ name: 'Joao', priority: 'high' }]).split('\n')[1].split(';')[4]).toBe('Alta');
});
```

(`filter-chip-<key>` e `filter-chip-remove-<key>` são os testids de hoje, `FilterChips.vue:146,152`. O `t` do spec devolve a chave, como nos testes existentes.)
- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/store/modules/specs/leads/ app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/ app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/leadsCsv.spec.js` → FAIL nos novos.
- [ ] **Step 3: Implementar** como em Files.
- [ ] **Step 4: Rodar e ver passar** (mesmo comando) → PASS, inclusive os testes que só trocaram de fixture.
- [ ] **Step 5: Lint e commit**

```bash
npx eslint $(git diff --name-only -- '*.js' '*.vue')
git add -u app/javascript
git commit -m "feat(funil): filtro, raias e CSV pela prioridade única"
```

---

### Task 10: Condições das automações, Configurar funil e o legado do front

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/ConfigCondicoes.vue:25,33` (sai o getter; `prioridade: Object.values(ROTULO_PRIORIDADE)`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/pages/FunilConfig.vue`:
  - saem o `priorities` (`:26`), `newPriority`/`newWeight`/`addPriority`/`removePriority`/`confirmRemovePriority` (`:~50-87`) e a `<section>` das prioridades (`:184-240`);
  - sai o modal de confirmação da remoção de prioridade, se for exclusivo dela.
- Modify: `app/javascript/dashboard/store/modules/leadConfig.js`: saem `priorities` do state e do `SET_LEAD_CONFIG`, `getPriorities`, as actions `createPriority`/`updatePriority`/`deletePriority`/`reorderPriorities` e as 4 mutations.
- Modify: `app/javascript/dashboard/store/mutation-types.js:140-143` (saem as 4)
- Delete: `app/javascript/dashboard/api/leadPriorities.js`
- Modify: `en/ramon.json` e `pt_BR/ramon.json`: saem `RAMON.FUNIL_CONFIG.PRIORITIES`, `PRIORITIES_EMPTY`, `PRIORITY_PLACEHOLDER`, `WEIGHT`, `WEIGHT_OF`. Antes de tirar cada chave, conferir com `git grep -n "<CHAVE>" -- app/javascript` que ninguém mais a usa.
- Modify (stories, só a fixture): `Funil.story.vue:370`, `LeadPanelBody.story.vue:280`, `PlaybooksConfig.story.vue:202-205`, `Automacoes.story.vue:344`
- Test: `pages/specs/FunilConfig.spec.js`, `store/modules/specs/leadConfig/getters.spec.js` e `actions.spec.js`, `captain/automacoes/specs/PainelPasso.spec.js:14` (sai o stub)

**Interfaces:**
- Consumes: `ROTULO_PRIORIDADE` (Task 8).
- Produces: nenhum consumidor de `getPriorities`, `leadPriorities.js` ou `leadPriorityId` no front. A API `lead_priorities` e o `priorities` do `lead_config` continuam no backend até o P08c, sem leitor.

- [ ] **Step 1: Escrever os testes**

```js
// FunilConfig.spec.js (sai getPriorities do stub)
it('não mostra a lista de prioridades (a lista é fixa)', () => {
  const wrapper = mountConfig();
  expect(wrapper.find('[data-testid="priority-new-input"]').exists()).toBe(false);
  expect(wrapper.find('[data-testid="priority-remove"]').exists()).toBe(false);
});
// PainelPasso.spec.js ou o spec mais próximo do ConfigCondicoes: as sugestões da condição "prioridade" são os 4 rótulos gravados
it('sugere os 4 rótulos fixos na condição de prioridade', () => {
  // montar ConfigCondicoes com { condicoes: [{ campo: 'prioridade', operador: 'igual', valor: '' }] }
  // as <option> do datalist da linha = ['Urgente', 'Alta', 'Média', 'Baixa']
});
```

  (Os testes de `getters.spec.js`/`actions.spec.js` que cobriam prioridades saem junto com o código que testavam.)
- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/pages/specs/FunilConfig.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/` → FAIL.
- [ ] **Step 3: Implementar** como em Files.
- [ ] **Step 4: Rodar a suíte tocada e a varredura**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/ app/javascript/dashboard/routes/dashboard/captain/automacoes/ app/javascript/dashboard/store/modules/specs/`
Expected: PASS.

Run: `git grep -n -e leadPriorit -e LeadPriorit -e getPriorities -e lead_priority -e PRIORITIES_EMPTY -e WEIGHT_OF -- app/javascript`
Expected: nada.
- [ ] **Step 5: Lint e commit**

```bash
npx eslint $(git diff --name-only -- '*.js' '*.vue')
git add -A app/javascript
git commit -m "feat(funil): lista fixa de prioridades; sai a configuração"
```

---

### Task 11: Revisão e PR do P08b

- [ ] **Step 1: Push e CI** (`git push -u origin feat/prioridade-unica-b`; mesmo método de CI da Task 7).
- [ ] **Step 2: `mattpocock-skills:code-review`** desde `origin/ramon`. Standards: CLAUDE.md do hub (i18n sem string solta, eventos camelCase, Tailwind) e Global Constraints. Spec: este plano e o prompt §6.1.8. Conferir em especial:
  - nenhuma chave i18n nova;
  - os rótulos de tela vêm de `CONVERSATION.PRIORITY.OPTIONS.*`;
  - `ROTULO_PRIORIDADE` só no CSV e nas condições.
- [ ] **Step 3: Corpo do PR** (`mattpocock-skills:pr`). Título `feat(funil): prioridade única nas telas`. Seções:
  - o que muda por tela;
  - "Configurar funil perde a lista de prioridades";
  - "Quadros salvos com filtro de prioridade: o rake do P08a converte" (com o número da Task 1);
  - "Depende do P08a".

  Fecha com a linha de atribuição do hub.
- [ ] **Step 4: Merge em sequência:** P08a e, logo depois, P08b (Task 7, Step 4).

---

## Pacote E — deploy, alinhamento e smoke

### Task 12: Deploy com migração, backup, alinhamento e smoke

O P08 não tem linha no `comparar.html` do pacote E: a prova visual é do P09 (linha Prioridade) e do P12 (sinal do cartão). Este é **o** comando de deploy do pacote E; o P09 Task 10 Step 9 aponta para cá.

- [ ] **Step 1: Roteiro de smoke.** Acrescentar as linhas do P08 à seção "Pacote E · Painel do lead" de `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (criar a seção se o P09 ainda não criou), em bloco único com checkbox (memória "Smoke em bloco por seção"):
  1. Conversa do Comercial com lead → no painel, Prioridade = **Alta** → sem recarregar, o menu de prioridade da conversa mostra Alta, e o Funil (filtro Prioridade / raias por prioridade) mostra o lead em Alta.
  2. Na conversa, prioridade **Urgente** → o painel e o Funil mostram Urgente.
  3. Aba Atividade do lead: **uma** linha de prioridade por troca (itens 1 e 2 = 2 linhas, "Alta" e "Urgente").
  4. Conversa do Escritório (sem lead): trocar a prioridade funciona e nada aparece no Funil.
  5. Lead criado à mão no Funil com prioridade Baixa (sem conversa): salva e aparece no filtro Baixa.
  6. Configurar funil: não há mais a seção Prioridades; o resto da tela igual.
  7. Exportar CSV do funil: coluna `prioridade` com Urgente/Alta/Média/Baixa.
  8. Um fluxo com condição por prioridade (se a Task 1 achou algum): "Testar com um lead…" passa pela saída certa.
  9. Um quadro salvo do funil que tinha filtro de prioridade antes do deploy (recarregar a página antes): abre já filtrado pela prioridade certa (chip "Prioridade: Alta", por exemplo), com os outros filtros iguais aos de antes.
- [ ] **Step 2: Deploy**, para o Eduardo rodar com `!` depois que ele aprovar o `comparar.html` do pacote E, com P08a, P08b e P09 mergeados e o workflow "Publica imagem do fork" verde no último merge. A migração roda **antes** do `up` (R4):

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose run --rm --no-deps chatwoot-web bundle exec rails db:migrate && docker compose up -d chatwoot-web chatwoot-worker'
! ssh root@185.194.216.67 'docker inspect intranet-ramon-chatwoot-web-1 --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}"'
! curl -s -o /dev/null -w "%{http_code}\n" https://chat.ramonantonio.adv.br/app/login
```

Esperado:
- o `db:migrate` imprime `AddPriorityToLeads: migrated`;
- a label = SHA do squash do último PR do pacote (se outro merge publicou imagem depois, puxar `ghcr.io/doods-maker/ramon-hub:sha-<sha>` e retagear, como nos deploys anteriores);
- o login responde `200` cerca de 2 min depois do `up`.
- [ ] **Step 3: Backup antes de alinhar** (só leitura; ids e números, sem dado pessoal). Gravar `<scratchpad>/p08-backup.rb`:

```ruby
ActiveRecord::Base.transaction do
  ActiveRecord::Base.connection.execute('SET TRANSACTION READ ONLY')
  puts 'tabela,id,lead_priority_id,priority'
  Lead.unscoped.where(account_id: 2).pluck(:id, :lead_priority_id, :priority).each { |r| puts ['lead', *r].join(',') }
  Conversation.where(account_id: 2).where.not(priority: nil).pluck(:id, :priority).each { |id, p| puts ['conversation', id, '', p].join(',') }
end
```

O arquivo é gravado na VPS (o redirecionamento roda lá, sem a conversão de encoding do PowerShell) e depois copiado para cá:

```bash
! cat <scratchpad>/p08-backup.rb | ssh root@185.194.216.67 'mkdir -p /opt/backups && cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)" > /opt/backups/2026-12-prioridade-antes.csv && wc -l /opt/backups/2026-12-prioridade-antes.csv'
! scp root@185.194.216.67:/opt/backups/2026-12-prioridade-antes.csv C:/Users/dudsl/RAdvogados/comercial/docs/backups/
```

(Criar `comercial\docs\backups\` antes, se não existir.) Esperado: o `wc -l` dá uma linha por lead da conta 2, mais uma por conversa com prioridade, mais o cabeçalho.
- [ ] **Step 4: Alinhar**, logo depois do backup (R1). Primeiro o ensaio; o Eduardo confere os números contra a Task 1. Depois o aplicar:

```bash
! ssh root@185.194.216.67 'docker exec intranet-ramon-chatwoot-web-1 bundle exec rake "ramon:funil:prioridade_unica[2]"'
! ssh root@185.194.216.67 'docker exec intranet-ramon-chatwoot-web-1 bundle exec rake "ramon:funil:prioridade_unica[2,aplicar]"'
! ssh root@185.194.216.67 'docker exec intranet-ramon-chatwoot-web-1 bundle exec rake "ramon:funil:prioridade_unica[2]"'
```

Esperado:
- no ensaio: `pesos_invalidos: []`, `leads` ≈ a soma das linhas com nome do bloco 2 da Task 1 mais os leads que herdam da conversa, e `aplicado: false`;
- no aplicar: os mesmos números e `aplicado: true`;
- `quadros` = o 1º número do bloco 7 da Task 1 menos o 2º; `filtros_descartados` = o 2º;
- no ensaio de novo: `leads: 0`, `conversas: 0`, `conflitos: 0`, `quadros: 0`, `filtros_descartados: 0`.
- **No dia seguinte,** ensaio de novo (R3: aba aberta durante o deploy pode ter regravado um quadro antigo). Se `quadros` > 0, rodar o aplicar mais uma vez.

`pesos_invalidos` não vazio → parar e voltar ao portão da Task 1.
- [ ] **Step 5: Smoke do Step 1 em produção** e anotar "NO AR" na seção do consolidado.
- [ ] **Step 6: Registro.** Atualizar a memória `ramon-hub-plano-mestre-e-frentes.md` com os PRs, o SHA na VPS, a migração `20261208000001` aplicada, o rake aplicado (números), o caminho do backup e "P08c liberado a partir de <data + 7 dias>".

---

## Parte C — P08c: limpeza do legado (PR próprio, depois)

**Quando:** só com **todas** estas condições, conferidas pela leitura do Step 1 da Task 13:
1. pacote E no ar há **7 dias corridos** ou mais, sem retorno de problema de prioridade;
2. rake aplicado, com o segundo ensaio em zeros (Task 12, Step 4);
3. smoke do pacote E feito;
4. backup da Task 12, Step 3 guardado.

Não depende de outro pacote: pode entrar antes ou depois de F/H/G.

### Task 13: Sai `lead_priority_id`, sai `lead_priorities`, sai o alinhamento

**Files:**
- Create: `db/migrate/<timestamp>_remove_lead_priorities.rb` (timestamp maior que o último do `origin/ramon` na hora)
- Modify: `db/schema.rb` (scratch DB, como na Task 2, Step 5, com o branch `chore/prioridade-unica-c`)
- Modify: `app/models/lead.rb`: sai `belongs_to :lead_priority` (linha 16); entra `self.ignored_columns += %w[lead_priority_id]`, com um comentário `ponytail:` dizendo que a linha pode sair no próximo PR que tocar o lead.
- Modify: `app/models/account.rb:101` (sai `has_many :lead_priorities`)
- Delete: `app/models/lead_priority.rb`, `app/controllers/api/v1/accounts/lead_priorities_controller.rb`, `app/policies/lead_priority_policy.rb`, `app/views/api/v1/accounts/lead_priorities/` (index e show)
- Modify: `config/routes.rb:536` (sai `resources :lead_priorities`), `app/controllers/api/v1/accounts/lead_config_controller.rb:8` e `app/views/api/v1/accounts/lead_config/show.json.jbuilder:26-31` (sai `priorities`)
- Modify: `app/services/leads/seed_default_config_service.rb` (saem `PRIORITIES`, `seed_priorities` e a chamada na linha 40)
- Modify: `app/services/ramon/prioridade_unica.rb` (saem `ENUM_POR_PESO`, `alinhar!` e a conversão dos quadros da Task 6b), `lib/tasks/ramon_funil.rake` (sai a task `prioridade_unica`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (a linha do P08a perde "alinhamento")
- Test:
  - Delete: `spec/controllers/api/v1/accounts/lead_priorities_controller_spec.rb`; factory `:lead_priority` em `spec/factories/leads.rb`; `describe '.alinhar!'` (o `prioridade_unica_spec.rb` some, se ficar vazio).
  - Modify: `spec/controllers/api/v1/accounts/lead_config_controller_spec.rb:13` (`priorities` → `expect(body).not_to have_key('priorities')`); `spec/services/leads/seed_default_config_service_spec.rb:6,11` (nome sem "e 3 prioridades"; sai a linha da contagem); `spec/models/account_spec.rb:341` (sai a linha); `spec/migrate/create_ramon_leads_spec.rb:8` (conferir: se ele roda a migração de criação isolada, fica; se lê o schema atual, a linha de `lead_priorities` sai).
  - Spec do Lead: `it 'lead_priority_id não existe mais no modelo'` com `expect(Lead.column_names).not_to include('lead_priority_id')`.

**Interfaces:**
- Consumes: P08a e P08b no ar.
- Produces: nenhum `lead_priorit` no código fora de `db/migrate/` e `docs/`.

- [ ] **Step 1: Leitura de liberação (só leitura)**, pelo mesmo comando da Task 1, Step 2, com este script:

```ruby
ActiveRecord::Base.transaction do
  c = ActiveRecord::Base.connection
  c.execute('SET TRANSACTION READ ONLY')
  puts "leads com valor antigo e sem o novo: #{c.select_value('SELECT count(*) FROM leads WHERE lead_priority_id IS NOT NULL AND priority IS NULL')}"
  puts "views que dependem das colunas: #{c.select_values("SELECT viewname FROM pg_views WHERE definition ILIKE '%lead_priorit%'").inspect}"
  puts "leads por prioridade nova: #{Lead.unscoped.where(account_id: 2).group(:priority).count.inspect}"
end
```

Esperado: `0`, `[]` e números coerentes com o rake aplicado. Se `leads com valor antigo…` > 0, alguém escreveu no campo antigo depois do deploy, ou o peso era inválido: parar e investigar. Se houver view, ela sai ou é refeita na mesma migração.
- [ ] **Step 2: Escrever/ajustar os specs** de Test e confirmar o vermelho por leitura.
- [ ] **Step 3: Implementar.** Migração reversível:
  - `remove_reference :leads, :lead_priority, index: true`;
  - `drop_table :lead_priorities do |t| … end`, com o bloco copiando as colunas de `db/migrate/20260628000001_create_ramon_leads.rb:22-29` (account, name, weight, position, timestamps e o índice único `[account_id, name]`).
- [ ] **Step 4: Schema pela scratch DB** (Task 2, Step 5, com `-b chore/prioridade-unica-c`). Esperado no `git diff db/schema.rb`: some `create_table "lead_priorities"`, some `lead_priority_id` e o índice dela em `leads`, e muda a `version`.
- [ ] **Step 5: Varredura e lint.** `git grep -n -i -e lead_priorit -e LeadPriorit -- app lib config spec enterprise` → só `ignored_columns` e nada mais. `rubocop-vps` nos arquivos Ruby tocados → sem ofensa.
- [ ] **Step 6: Commit, PR e merge.** `chore(lead): sai a lista antiga de prioridades`; PR com `mattpocock-skills:code-review` e `mattpocock-skills:pr` (leitura do Step 1 colada; "deploy: `up` antes da migração").

### Task 14: Deploy do P08c (`up` antes da migração)

- [ ] **Step 1: Deploy**, para o Eduardo rodar com `!`. O código novo sobe primeiro: ele já ignora `lead_priority_id`, e o velho, com a coluna sumida, quebraria no INSERT do lead.

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && sleep 120 && docker compose run --rm --no-deps chatwoot-web bundle exec rails db:migrate'
! curl -s -o /dev/null -w "%{http_code}\n" https://chat.ramonantonio.adv.br/app/login
```

Esperado: `RemoveLeadPriorities: migrated`; login `200`.
- [ ] **Step 2: Smoke curto** (consolidado, letra livre): criar lead com prioridade no Funil, trocar a prioridade na conversa, abrir Configurar funil e exportar o CSV, tudo sem erro.
- [ ] **Step 3: Registro** na memória `ramon-hub-plano-mestre-e-frentes.md` (PR, SHA, migração).

---

## Autorrevisão (07/12)

- **Spec:**
  - §10.2: "um valor que painel, cartão e conversa mostram e editam" → Tasks 3–4 e 8–10, mais P09 T9 e P12 T5;
  - "um caminho de escrita que mantém o outro igual, sem laço" → Task 3 (igualdade);
  - "pontos de escrita reais" → Mapa;
  - "nomes e pesos reais no banco da VPS" → Task 1;
  - a frase "nada de migração antes" foi superada pela decisão j (opção B, com migração).
- **Decisões de 07/12 (2):** o desempate entra nas Global Constraints e no teste "dois leads que discordam" (Task 6). Os quadros salvos são convertidos (Task 6b), com R3, a leitura da Task 1 e o smoke da Task 12 ajustados. Conferido no código: `users.ui_settings` é jsonb (`db/schema.rb`, tabela users); os quadros são gravados por `SavedViews.vue` (`updateUISettings({ ramon_lead_boards })`, `filters: { ...currentFilters }`); o legado vem de `helpers/leadBoards.js#legacyToBoards`; o filtro chega como string do `<select>` (`KanbanFilters.vue:44`).
- **Contrato** usado pelos consumidores: P09 T9 e P12 T2/T5 leem `lead.priority` e `helpers/prioridade.js`; nenhum lê `prioridade` nem `lead_priority_name`.
- **Proporção:** os blocos de código são specs e comandos. As implementações vão por assinatura, salvo o algoritmo do `alinhar!`, que os testes não determinam sozinhos.
