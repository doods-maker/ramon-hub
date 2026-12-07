# Visual LiderHub · P03 — Contagem de conversas por status (chips com número) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `GET conversations/meta` e `GET conversations` (lista) passam a devolver, junto das contagens de hoje, quantas conversas há em **Abertas · Pendentes · Adiadas · Resolvidas** no mesmo recorte da lista, e a store `conversationStats` guarda esses 4 números para os chips do P04.

**Architecture:** Tudo nasce no `ConversationFinder`, onde já vive o recorte da lista (caixas permitidas, `PermissionFilterService`/ADR 0004, time, etiquetas, busca, `source_id`). O `set_up` passa a aplicar `filter_by_status` **por último** e guarda o recorte de antes dele; um método privado conta os 4 status sobre esse recorte numa consulta só (`COUNT(*) FILTER`, o padrão de `set_count_for_all_conversations`). O resultado sai numa chave **irmã** de `count` (`status_counts`), para que as contagens de hoje e os specs que comparam `result[:count]` com `eq` não mudem. Controller e jbuilders só repassam; a mutação `SET_CONV_TAB_META` guarda `statusCounts`.

**Tech Stack:** Rails (fork Chatwoot v4.15.1), RSpec (só no CI), jbuilder, Vue 3 + Vuex, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` §10.1 (D14, resposta 12). Detalhe: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §4.1 (D14), §6.1.2 itens 2 e 4 (segmentado no topo da lista, pergunta 4 decidida em 07/12, conta dentro do chip; chips com número) e §9 "PR 2b" (aceite). As decisões de 07/12 sobre índigo, Closer de apoio e sino não tocam este pacote. Pacote de aprovação **C · Lista de conversas** (junto com o P04, que desenha os chips).

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (spec antes do código em cada task), `mattpocock-skills:codebase-design` (a costura é o `ConversationFinder`; controller, jbuilder e store só repassam), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano, nenhum teste fora delas):**
1. `ConversationFinder#perform` / `#perform_meta_only` — pega recorte errado, status esquecido, permissão vazando, consulta por linha. Não pega o formato do JSON.
2. HTTP `GET /api/v1/accounts/:id/conversations/meta` e `GET …/conversations` — pega a chave no JSON, o repasse do controller e o schema (`conform_schema(200)`). Não pega o recorte fino (fica na 1).
3. Mutação `SET_CONV_TAB_META` do `conversationStats` — pega o nome no estado e o "sem contagem" do filtro avançado. Não pega a tela (P04).

## Global Constraints

- **Status contados, nesta ordem e com estes nomes:** `open`, `pending`, `snoozed`, `resolved` (enum `Conversation.statuses`: open 0, resolved 1, pending 2, snoozed 3). Na tela (P04): Abertas · Pendentes · Adiadas · Resolvidas.
- **Recorte dos chips = recorte da lista sem o filtro de status e sem o de responsável** (os chips contam em "Todas"). Invariante: `status_counts[<status ativo>] == count[:all_count]` (mockup Comercial: chip ativo "Pendentes 9" = segmentado "Todas 9"; vista Abertas: "24" = "Todas 24"; Escritório: "Pendentes 8" = "Todas 8"; vazio "Pendentes · Minhas": lista 0 e o chip segue 9). Com `status: 'all'` (existe em `STATUS_TYPE.ALL`), `all_count` = soma dos 4.
- **As contagens de hoje não mudam:** `mine_count`, `assigned_count`, `unassigned_count`, `all_count` continuam contando **dentro** do status ativo (o segmentado conta dentro do chip ativo, prompt §6.1.2 item 2). `result[:count]` continua com exatamente essas 4 chaves.
- **Chave nova (proposta deste PR):** no finder, `status_counts: { open:, pending:, snoozed:, resolved: }` (Integer) ou `nil`; no JSON, `meta.status_counts` com as mesmas 4 chaves, **omitida** quando `nil`; na store, `statusCounts: { open, pending, snoozed, resolved } | null`.
- **Com busca (`params[:q]`) não há contagem por status** (`nil`): a busca não filtra status e o `joins(:messages)` duplicaria linhas. O front nunca manda `q` para `index`/`meta` (só `search`, que tem jbuilder próprio e não muda).
- **Uma consulta só, nenhuma por linha.** Sem migração: o índice `conv_acid_inbid_stat_asgnid_idx` (`account_id, inbox_id, status, assignee_id`) já cobre.
- **Fora deste PR:** `filter.json.jbuilder` e `search.json.jbuilder` (sem mudança; o filtro avançado chega à store sem `status_counts` → `statusCounts = null`), swagger (o schema não tem `additionalProperties: false`; `conform_schema(200)` segue verde), qualquer tela, string ou i18n (não há texto novo), foto do SDR/Closer no jbuilder.
- `ConversationFinder` está no limite do `Metrics/ClassLength` (175 linhas de corpo hoje, máx. 175): a linha `class ConversationFinder` ganha `# rubocop:disable Metrics/ClassLength`, como já faz o `conversations_controller.rb`.
- Sem Ruby local: specs rodam no CI; lint Ruby com `rubocop-vps <arquivos>` antes do commit (linha ≤ 150). JS: `npx vitest run <arquivo>` e `npx eslint <arquivos>`.
- Arquivo do Chatwoot tocado → linha na tabela "Arquivos do core editados" de `docs/FORK-PONTOS-DE-REGISTRO.md` (colunas Arquivo | Linhas/trecho | Motivo | Fase; fase `visual-liderhub P03`, como o P01). Par `enterprise/app/finders/enterprise/conversation_finder.rb` conferido (só sobrescreve `conversations_base_query`, que roda depois das contagens: nada a mudar).
- Conventional Commits; um worktree para o PR, a partir de `origin/ramon`; repo público (nenhum dado pessoal em spec, código ou smoke).

## Review Focus

1. **Chip ativo diferente de "Todas" do segmentado** (ex.: "Pendentes 9" e "Todas 8") — a pessoa perde a confiança no número. Esperado: sempre iguais. Teste na Task 1 (`status ativo = all_count`).
2. **Advogada ou Recepção vendo número de conversa que não pode abrir** (caixa do escritório, ADR 0004) — chip conta conversa de caixa alheia. Esperado: conta só o que a lista mostraria, inclusive a atribuída a ela fora das caixas dela. Teste na Task 1 (`agente sem acesso à caixa`).
3. **Filtro avançado ou pasta aplicada** — os chips ficam com o número do recorte anterior. Esperado: sem número (`statusCounts = null`) até voltar à lista comum. Teste na Task 3.
4. **Conta com muitas resolvidas no histórico** (milhares) — o `meta` fica lento a cada evento de conversa. Esperado: uma consulta a mais (os 4 status juntos), sem consulta por status nem por linha. Teste na Task 1 (`conta os 4 status numa consulta só`).
5. **Busca com termo** — número inflado por mensagem duplicada no `joins(:messages)`. Esperado: sem contagem por status com `q`. Teste na Task 1 (`com busca`).

---

### Task 1: `ConversationFinder` conta os 4 status no recorte da lista

**Files:**
- Modify: `app/finders/conversation_finder.rb` (`perform`, `perform_meta_only`, `set_up`, método privado novo; `rubocop:disable` na linha da classe)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha nova na tabela "Arquivos do core editados")
- Test: `spec/finders/conversation_finder_spec.rb` (contexto novo; nenhum teste existente muda)

**Interfaces:**
- Produces:
  - `ConversationFinder#perform -> { conversations:, count: {4 chaves de hoje}, status_counts: Hash | nil }`
  - `ConversationFinder#perform_meta_only -> { count: {4 chaves de hoje}, status_counts: Hash | nil }`
  - `status_counts` = `{ open: Integer, pending: Integer, snoozed: Integer, resolved: Integer }`; `nil` quando `params[:q]` está presente.

- [ ] **Step 0: Worktree** (uma vez, para o PR inteiro)

```bash
cd C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin ramon
git worktree add ../ramon-hub-wt-p03-contagem -b feat/contagem-por-status origin/ramon
cd ../ramon-hub-wt-p03-contagem
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
```

Esperado: `node_modules/` criado (sem junção: junção quebra o vitest) e `git log -1` = HEAD de `origin/ramon`. Se algum spec do vitest acusar `postcss-import`, criar a junção `node_modules/postcss-import` → pasta dele no store `.pnpm` (lição do hub: o pnpm 10 não hoisteia).

- [ ] **Step 1: Escrever o spec** — `context 'with status_counts (chips de status, D14)'` dentro de `describe '#perform'` em `spec/finders/conversation_finder_spec.rb`, usando o `before` do topo (4 abertas: 2 do `user_1`, 1 do `user_2`, 1 sem responsável; 1 resolvida).

```ruby
context 'with status_counts (chips de status, D14)' do
  let(:team) { create(:team, account: account) }

  before do
    create(:conversation, account: account, inbox: inbox, status: :pending, team: team)
    create(:conversation, account: account, inbox: inbox, status: :snoozed, assignee: user_2)
    create(:conversation, account: account, inbox: inbox, status: :resolved, team: team).update_labels('vip')
    inbox.conversations.open.first.update_labels('vip')
  end

  it 'conta os 4 status sem o filtro de status nem o de responsável' do
    result = described_class.new(user_1, { status: 'open', assignee_type: 'me' }).perform
    expect(result[:status_counts]).to eq({ open: 4, pending: 1, snoozed: 1, resolved: 2 })
  end

  it 'cada número bate com a lista daquele status, com e sem caixa, time e etiqueta' do
    [{}, { inbox_id: inbox.id }, { team_id: team.id }, { labels: ['vip'] }].each do |recorte|
      contagem = described_class.new(user_1, recorte).perform_meta_only[:status_counts]
      %w[open pending snoozed resolved].each do |status|
        lista = described_class.new(user_1, recorte.merge(status: status, assignee_type: 'all')).perform[:conversations]
        expect(contagem[status.to_sym]).to eq(lista.length), "#{recorte} #{status}"
      end
    end
  end

  it 'recorta por time e por etiqueta' do
    expect(described_class.new(user_1, { team_id: team.id }).perform_meta_only[:status_counts])
      .to eq({ open: 0, pending: 1, snoozed: 0, resolved: 1 })
    expect(described_class.new(user_1, { labels: ['vip'] }).perform_meta_only[:status_counts])
      .to eq({ open: 1, pending: 0, snoozed: 0, resolved: 1 })
  end

  it 'agente sem acesso à caixa não conta; a atribuída a ele conta (ADR 0004)' do
    create(:conversation, account: account, inbox: restricted_inbox)
    create(:conversation, account: account, inbox: restricted_inbox, status: :pending)
    create(:conversation, account: account, inbox: restricted_inbox, status: :pending, assignee: user_1)

    expect(described_class.new(user_1, {}).perform_meta_only[:status_counts])
      .to eq({ open: 4, pending: 2, snoozed: 1, resolved: 2 })
    expect(described_class.new(admin, {}).perform_meta_only[:status_counts])
      .to eq({ open: 5, pending: 3, snoozed: 1, resolved: 2 })
  end

  it 'o número do status ativo é igual ao all_count (Todas do segmentado)' do
    result = described_class.new(user_1, { status: 'pending' }).perform
    expect(result[:status_counts][:pending]).to eq(result[:count][:all_count])
    expect(result[:count][:all_count]).to eq(1)
  end

  it 'perform_meta_only devolve os mesmos status_counts que perform' do
    finder_params = { inbox_id: inbox.id, status: 'snoozed' }
    expect(described_class.new(user_1, finder_params).perform_meta_only[:status_counts])
      .to eq(described_class.new(user_1, finder_params).perform[:status_counts])
  end

  it 'caixa sem conversas devolve zeros' do
    vazia = create(:inbox, account: account)
    expect(described_class.new(admin, { inbox_id: vazia.id }).perform_meta_only[:status_counts])
      .to eq({ open: 0, pending: 0, snoozed: 0, resolved: 0 })
  end

  it 'com busca (q) não conta por status' do
    expect(described_class.new(user_1, { q: 'oi' }).perform[:status_counts]).to be_nil
  end

  it 'conta os 4 status numa consulta só (nenhuma por status nem por linha)' do
    sqls = []
    ActiveSupport::Notifications.subscribed(->(*, payload) { sqls << payload[:sql] }, 'sql.active_record') do
      described_class.new(user_1, { inbox_id: inbox.id }).perform_meta_only
    end
    expect(sqls.grep(/FILTER \(WHERE conversations\.status/).size).to eq(1)
  end
end
```

- [ ] **Step 2: Conferir o vermelho (lido, sem Ruby local)** — toda expectativa nova lê `result[:status_counts]`, que ainda não existe (`nil` → `eq` falha; `nil[:pending]` → `NoMethodError`), e a de consulta única acha 0 SQL com `FILTER (WHERE conversations.status` (≠ 1). Os contextos antigos (`returns the correct meta`, `with perform_meta_only`) comparam só `result[:count]` e seguem verdes depois da mudança. O vermelho/verde de verdade é o CI do PR.

- [ ] **Step 3: Implementar no `app/finders/conversation_finder.rb`**

- `set_up`: `filter_by_status unless params[:q]` sai do meio e vai para **depois** de `filter_by_source_id`, precedido de `@recorte_sem_status = @conversations # ramon: recorte dos chips de status (D14)`. Os outros filtros são `where`/`joins` e comutam com o de status; o `where(status:)` sai qualificado (`conversations.status`).
- `perform` e `perform_meta_only`: hash de retorno ganha `status_counts: contagem_por_status` (irmã de `count`, nunca dentro).
- Constante nova logo abaixo de `DEFAULT_STATUS`: `STATUS_DOS_CHIPS = %w[open pending snoozed resolved].freeze # ramon: chips de status (D14)`.
- Método privado novo, logo depois de `legacy_count_for_all_conversations`:

```ruby
# ramon: Abertas · Pendentes · Adiadas · Resolvidas dos chips (D14), sem status nem responsável, numa consulta só
def contagem_por_status
  return if params[:q]

  filtros = STATUS_DOS_CHIPS.map { |s| Arel.sql("COUNT(*) FILTER (WHERE conversations.status = #{Conversation.statuses[s]})") }
  STATUS_DOS_CHIPS.map(&:to_sym).zip(@recorte_sem_status.unscope(:order).pick(*filtros) || [0, 0, 0, 0]).to_h
end
```

O `|| [0, 0, 0, 0]` cobre `Conversation.none` (papel customizado sem permissão no `Enterprise::Conversations::PermissionFilterService`), onde `pick` devolve `nil`. `conversations.status` qualificado porque `participating_conversations` (has_many through) junta outra tabela.
- Linha da classe: `class ConversationFinder # rubocop:disable Metrics/ClassLength`.

- [ ] **Step 4: Conferir o par enterprise**

Run: `grep -rn "def \|set_up\|filter_by_status" enterprise/app/finders/enterprise/conversation_finder.rb`
Expected: só `def conversations_base_query` (roda depois das contagens) → nada a mudar; registrar isso no corpo do PR.

- [ ] **Step 5: Linha no `docs/FORK-PONTOS-DE-REGISTRO.md`** (tabela "Arquivos do core editados", depois da última linha dela):

`| app/finders/conversation_finder.rb (set_up, perform, perform_meta_only, contagem_por_status) | filter_by_status passa a ser o último filtro do set_up; @recorte_sem_status; chave irmã status_counts (open/pending/snoozed/resolved, COUNT FILTER numa consulta; nil com q); rubocop:disable Metrics/ClassLength | chips de status com número (D14) | visual-liderhub P03 |`

- [ ] **Step 6: Lint**

Run: `rubocop-vps app/finders/conversation_finder.rb spec/finders/conversation_finder_spec.rb`
Expected: `no offenses detected`.

- [ ] **Step 7: Commit**

```bash
git add app/finders/conversation_finder.rb spec/finders/conversation_finder_spec.rb docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): finder conta abertas, pendentes, adiadas e resolvidas no recorte da lista"
```

---

### Task 2: `meta` e lista devolvem `meta.status_counts`

**Files:**
- Modify: `app/controllers/api/v1/accounts/conversations_controller.rb` (`index` e `meta`: +1 linha cada)
- Modify: `app/views/api/v1/accounts/conversations/meta.json.jbuilder`
- Modify: `app/views/api/v1/accounts/conversations/index.json.jbuilder`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (uma linha para os três)
- Test: `spec/controllers/api/v1/accounts/conversations_controller_spec.rb` (request spec; os `it` atuais não mudam)

**Interfaces:**
- Consumes: `ConversationFinder#perform` / `#perform_meta_only` → `result[:status_counts]` (Task 1).
- Produces: JSON `meta.status_counts = { "open": n, "pending": n, "snoozed": n, "resolved": n }` em `GET …/conversations/meta` e em `data.meta` de `GET …/conversations`; chave ausente quando `nil`. `search` e `filter` não mudam.

- [ ] **Step 1: Escrever o spec** — um `it` novo em cada `describe` (lista e meta), dentro de `context 'when it is an authenticated user'`:

```ruby
# em describe 'GET /api/v1/accounts/{account.id}/conversations'
it 'devolve status_counts junto das contagens de hoje' do
  create(:conversation, account: account, inbox: conversation.inbox, status: :pending)
  create(:conversation, account: account, inbox: conversation.inbox, status: :resolved)
  get "/api/v1/accounts/#{account.id}/conversations", headers: agent.create_new_auth_token, as: :json

  expect(response).to conform_schema(200)
  meta = JSON.parse(response.body, symbolize_names: true)[:data][:meta]
  expect(meta[:status_counts]).to eq({ open: 1, pending: 1, snoozed: 0, resolved: 1 })
  expect(meta[:all_count]).to eq(1)
end

# em describe 'GET /api/v1/accounts/{account.id}/conversations/meta'
it 'devolve status_counts contando todos os status, com o all_count no status pedido' do
  inbox = agent.inboxes.first
  create(:conversation, account: account, inbox: inbox, status: :snoozed)
  get "/api/v1/accounts/#{account.id}/conversations/meta",
      headers: agent.create_new_auth_token, params: { status: 'snoozed' }, as: :json

  meta = JSON.parse(response.body, symbolize_names: true)[:meta]
  expect(meta[:status_counts]).to eq({ open: 1, pending: 0, snoozed: 1, resolved: 0 })
  expect(meta[:all_count]).to eq(1)
  expect(meta.keys).to include(:all_count, :mine_count, :assigned_count, :unassigned_count)
end
```

- [ ] **Step 2: Conferir o vermelho (lido)** — `meta[:status_counts]` é `nil` antes da mudança → os dois `eq` falham; os `it` antigos só olham as 4 chaves de hoje.

- [ ] **Step 3: Implementar**
- Controller: em `index` e em `meta`, `@status_counts = result[:status_counts]` logo depois de `@conversations_count = result[:count]`. `search` e `filter` não mudam.
- `meta.json.jbuilder` e `index.json.jbuilder` (dentro do bloco `json.meta`, depois de `all_count`): `json.status_counts @status_counts if @status_counts # ramon: chips de status (D14)`.

- [ ] **Step 4: Linha no `docs/FORK-PONTOS-DE-REGISTRO.md`**:

`| app/controllers/api/v1/accounts/conversations_controller.rb (index, meta) + app/views/api/v1/accounts/conversations/{meta,index}.json.jbuilder | @status_counts = result[:status_counts]; json.status_counts no bloco meta (omitido quando nil) | chips de status com número (D14) | visual-liderhub P03 |`

- [ ] **Step 5: Lint**

Run: `rubocop-vps app/controllers/api/v1/accounts/conversations_controller.rb app/views/api/v1/accounts/conversations/meta.json.jbuilder app/views/api/v1/accounts/conversations/index.json.jbuilder spec/controllers/api/v1/accounts/conversations_controller_spec.rb`
Expected: `no offenses detected`.

- [ ] **Step 6: Commit**

```bash
git add app/controllers/api/v1/accounts/conversations_controller.rb app/views/api/v1/accounts/conversations/meta.json.jbuilder app/views/api/v1/accounts/conversations/index.json.jbuilder spec/controllers/api/v1/accounts/conversations_controller_spec.rb docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): meta e lista devolvem status_counts"
```

---

### Task 3: `conversationStats` guarda `statusCounts`

**Files:**
- Modify: `app/javascript/dashboard/store/modules/conversationStats.js` (estado inicial + `SET_CONV_TAB_META`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `app/javascript/dashboard/store/modules/specs/conversationStats/mutations.spec.js` (2 testes novos + **uma** linha no teste existente: o estado passa a ter `statusCounts`)
- Sem mudança: `app/javascript/dashboard/api/inbox/conversation.js` (o `meta()` já manda `status`, `inbox_id`, `team_id`, `labels`, `conversation_type`), `getters.spec.js` (`getStats` devolve o estado inteiro, inclusive `statusCounts`), `actions.spec.js` (a action repassa o `meta` inteiro; o teste `sends correct mutations if API is success` já prova o repasse, e um teste novo ali passaria antes do código).

**Interfaces:**
- Consumes: `meta.status_counts` (Task 2), que chega por `conversationStats/get` (meta) e por `conversationStats/set` (lista, via `buildConversationList`; também o filtro avançado, sem a chave).
- Produces (o P04 usa): `store.getters['conversationStats/getStats'].statusCounts` → `{ open: number, pending: number, snoozed: number, resolved: number } | null`. As chaves são os valores de `wootConstants.STATUS_TYPE` (`app/javascript/dashboard/constants/globals.js`) (`'open'`, `'pending'`, `'snoozed'`, `'resolved'`), então o chip lê `statusCounts?.[status]`. `null` = sem contagem (filtro avançado/pasta): o P04 decide como o chip fica sem número. Falha do `meta` não muda nada (a action engole o erro): os chips ficam com o último número bom, como pede `conversas.html#erro`. Já existente e fora deste PR: `deleteConversation` chama `conversationStats/get` com `{}` (status `open`, todas as caixas), o que já hoje troca `allCount` pelo recorte padrão até o próximo evento da lista; o `statusCounts` segue o mesmo caminho.

- [ ] **Step 1: Escrever os testes**

```js
// mutations.spec.js — no teste existente 'set conversation stats correctly', o toEqual ganha só:
//   statusCounts: null,
it('guarda a contagem por status quando o meta traz status_counts', () => {
  const state = {};
  mutations[types.SET_CONV_TAB_META](state, {
    mine_count: 0,
    unassigned_count: 8,
    all_count: 9,
    status_counts: { open: 24, pending: 9, snoozed: 3, resolved: 31 },
  });
  expect(state.statusCounts).toEqual({ open: 24, pending: 9, snoozed: 3, resolved: 31 });
  expect(state.allCount).toBe(9);
});

it('volta a null quando o meta chega sem status_counts (filtro avançado)', () => {
  const state = { statusCounts: { open: 24, pending: 9, snoozed: 3, resolved: 31 } };
  mutations[types.SET_CONV_TAB_META](state, { mine_count: 1, unassigned_count: 0, all_count: 1 });
  expect(state.statusCounts).toBeNull();
});
```

Números = os do mockup (Comercial 24/9/3/31, segmentado com Pendentes ativo 0/8/9).

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/store/modules/specs/conversationStats/`
Expected: FAIL nos 2 testes de mutação novos e no existente (`statusCounts` ausente / `undefined` ≠ `null`); getters e actions seguem PASS.

- [ ] **Step 3: Implementar em `conversationStats.js`**
- Estado inicial: `statusCounts: null` depois de `allCount`.
- `SET_CONV_TAB_META`: desestruturar também `status_counts: statusCounts = null` e gravar `$state.statusCounts = statusCounts`. Não desestruturar `state` cru (regra do hub: `$state`).

- [ ] **Step 4: Rodar e ver passar + lint**

Run: `npx vitest run app/javascript/dashboard/store/modules/specs/conversationStats/ && npx eslint app/javascript/dashboard/store/modules/conversationStats.js app/javascript/dashboard/store/modules/specs/conversationStats/`
Expected: todos PASS (getters, actions, mutations); eslint sem saída.

- [ ] **Step 5: Linha no `docs/FORK-PONTOS-DE-REGISTRO.md`** + regressão rápida da lista

`| app/javascript/dashboard/store/modules/conversationStats.js | estado statusCounts (null por padrão); SET_CONV_TAB_META lê status_counts (ausente → null) | chips de status com número (D14) | visual-liderhub P03 |`

Run: `npx vitest run app/javascript/dashboard/store/modules/conversations/`
Expected: PASS (o `buildConversationList` repassa o `meta` sem mexer nele; `ChatList.vue` e `ChatListHeader.vue` só leem `mineCount`/`unAssignedCount`/`allCount`, que não mudam).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/store/modules/conversationStats.js app/javascript/dashboard/store/modules/specs/conversationStats/ docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): conversationStats guarda a contagem por status"
```

---

### Task 4: PR, revisão, merge; smoke e deploy com o pacote C

O P03 não tem tela nem print próprio: o número só aparece nos chips do P04. A prova dele é o smoke da API; a aprovação visual e o deploy são os do **pacote C · Lista de conversas**.

**Files:**
- Modify: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, próxima letra livre na hora do PR: hoje a última é `BC`, e os smokes dos P01/P02 entram antes; abaixo, `<letra>`)
- Modify (quando o P04 montar): `comparar.html` do pacote C em `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\C-lista\` (nome no padrão `A-fundacao`/`B-casca` dos P01/P02; se o P04 usar outro, seguir o dele)
- Scratchpad (fora do repo): `smoke-p03.rb`

- [ ] **Step 1: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub + regras deste plano; Spec: §10.1 do spec e "PR 2b" do prompt). Corrigir o que for confirmado; commits `fix(conversas): …`.

- [ ] **Step 2: Push e PR** — `git push -u origin feat/contagem-por-status` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(conversas): contagem por status para os chips da lista`; corpo com `mattpocock-skills:pr`, contendo: chave proposta (`meta.status_counts`), invariante chip ativo = "Todas", o que fica fora (filter/search/swagger), par enterprise conferido, e a lista de aceite do "PR 2b" marcada:
  - [ ] spec do finder: os 4 números batem com a lista filtrada por cada status, com e sem caixa, time e etiqueta;
  - [ ] agente sem acesso à caixa não conta;
  - [ ] o `meta` antigo segue igual (specs de hoje verdes, sem edição);
  - [ ] nenhuma consulta por linha.
  CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 3: Merge** com CI verde (merge contínuo do hub). **Sem deploy próprio**: o P03 sobe no deploy do pacote C, depois que o Eduardo aprovar o `comparar.html` do P04. No `comparar.html` do pacote C, uma linha de texto: "P03 · contagem por status — sem print; prova = smoke <letra> (API)". Se outro pacote subir antes do C, o P03 vai junto na imagem do `ramon`: é inofensivo (chave nova no JSON, que nada lê até o P04).

- [ ] **Step 4: Smoke `<letra>` no consolidado** — título `## <letra>. Contagem por status nos chips (P03, PR #<n> — sobe com o pacote C, sem migração)`. Roteiro:
  1. **API (Claude prepara, Eduardo roda com `!`, só leitura):** gravar no scratchpad `smoke-p03.rb`:

```ruby
Current.account = conta = Account.find(2)
[conta.account_users.administrator.first, conta.account_users.agent.first].compact.map(&:user).each do |u|
  ([nil] + conta.inboxes.where(equipe: false).pluck(:id)).each do |caixa|
    base = { inbox_id: caixa }.compact
    chips = ConversationFinder.new(u, base).perform_meta_only[:status_counts]
    lista = %w[open pending snoozed resolved].to_h do |s|
      [s.to_sym, ConversationFinder.new(u, base.merge(status: s)).perform_meta_only[:count][:all_count]]
    end
    puts "user=#{u.id} caixa=#{caixa || 'todas'} #{chips == lista ? 'OK' : "DIFERENTE #{chips} x #{lista}"} #{chips}"
  end
end
```

     `! cat <scratchpad>/smoke-p03.rb | ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)"'`
     Esperado: toda linha `OK` (só ids e números, nenhum nome).
  2. **Tela (depois do P04):** na caixa Comercial, o chip ativo mostra o mesmo número que "Todas" do segmentado; trocar de chip muda a lista e o número bate com as linhas; resolver uma conversa aberta → Abertas −1 e Resolvidas +1 em até ~10 s (debounce de hoje).
  3. **Advogada (não admin):** na caixa do Escritório, os chips só contam o que a lista dela mostra (ADR 0004).
  4. **Filtro avançado aplicado:** os chips ficam sem número; ao limpar o filtro, o número volta.

- [ ] **Step 5: Deploy (no pacote C, comando para o Eduardo rodar com `!` depois de aprovar o comparar do P04)** — sem migração, sem env nova:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Esperado: a revisão impressa = o squash do último PR do pacote C. Depois de ~2 min: `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Então rodar o item 1 do smoke `<letra>`.

- [ ] **Step 6: Limpar** — depois do merge, `git worktree remove ../ramon-hub-wt-p03-contagem`.
