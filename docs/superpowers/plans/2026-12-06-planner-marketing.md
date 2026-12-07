# Planner do Marketing — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** as abas Conteúdo (quadro) e Calendário (mês) viram uma tela só, **Planner**, que mostra o que falta produzir, a fila de dias cobertos, datas comemorativas, revisão com notas/@/versões/link sem login, e ferramentas do planner no MCP do agente.

**Architecture:** um módulo profundo só de leitura, `Ramon::Planner.periodo`, guarda todas as regras (peça do slot, vazio, dia coberto, fila) atrás de uma interface pequena; a tela e o MCP só leem o Hash dele. Escrita nova fica em módulos pequenos com interface própria (`Ramon::Notas`, `Ramon::RevisaoLink`, `Ramon::NovaPeca`, `Ramon::PlannerMcp`); mudança de status continua só em `Peca#transicionar!` pelas rotas que já existem. Front: `pages/Planner.vue` + um componente por visão em `components/planner/`, regras puras em `helpers/planner.js` e `helpers/diffPalavras.js`.

**Tech Stack:** Rails 7 (fork Chatwoot v4.15.1), RSpec + FactoryBot; Vue 3 `<script setup>`, Tailwind, Vitest (@vue/test-utils), i18n `RAMON.*`.

**Spec:** `docs/superpowers/specs/2026-12-06-planner-marketing-design.md` (aprovado). Alvo visual: mockup Opção A `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-planner-a-b\planner.html` (abra no navegador, botão "Opção A", claro e escuro).

Abreviação de caminho: `ramon/` = `app/javascript/dashboard/routes/dashboard/ramon/`.

## Global Constraints

- **Anti-objetivo 1:** nenhum caminho novo aprova, agenda, publica, reprova ou apaga peça sem o clique do admin. Link de revisão = só ler e comentar; MCP = só rascunho/roteiro/nota; arrastar = só `slot_id`. Status muda só por `Peca#transicionar!`, pelas rotas que já existem (`aprovar`, `agendar`…).
- **Anti-objetivo 2:** não copiar código de TryPost, BrightBean, Postiz (AGPL) — só o formato.
- **Anti-objetivo 3:** não quebrar o que está no ar: API do motor `conteudo/*` (incl. `conteudo/calendario` que segue em `Ramon::CalendarioConteudo.mes`), worker de montagem, `PublicarPecasJob`, espelho do Notion. `spec/requests/public/api/v1/conteudo_spec.rb` fica verde sem mudar asserção.
- **`Peca#quando` cai em `updated_at`** (peça publicada fora do hub): escrita do planner que não é do usuário editando a peça (notas lidas, token de link, vincular/desvincular) usa `update_columns` — nunca mexe no `updated_at`.
- Fuso `Ramon::GradeConteudo::FUSO` (`America/Sao_Paulo`) para "dia". `LIMITE_AVISO = 5` com comentário `# ponytail:` (calibrar).
- Acesso: ver = admin ou time `advogados` (`Ramon::Papeis::JURIDICO`); editar/vincular/eventos/link = admin; nota = admin e `advogados`.
- **Skills do Matt em todo PR:** `mattpocock-skills:tdd` (teste pela interface do módulo, fatia vertical), `mattpocock-skills:codebase-design` (módulo profundo, costura), `mattpocock-skills:code-review` no diff do PR antes do merge, `mattpocock-skills:pr` para o corpo. PR contra `ramon`.
- **Sem Ruby/Postgres local:** RSpec e RuboCop rodam no CI. Antes do push: `rubocop-vps` (memória rubocop-vps; linha ≤ 150); se indisponível, o CI. Passo "vermelho" de Ruby = escrever o spec antes do código e conferir que ele chama o que ainda não existe; o "verde" é o CI do PR.
- **JS:** eslint pelo checkout principal, arquivo a arquivo: `cd ../ramon-hub && cat ../ramon-hub-wt-planner/<arq> | node_modules/.bin/eslint --stdin --stdin-filename <arq>` → saída vazia. Vitest pelo `node_modules` do checkout principal se rodar (junção `cmd //c mklink /J node_modules ..\ramon-hub\node_modules` + `tmp/vitest.local.config.ts` com `server.fs.strict=false`, nada disso commitado): `TZ=UTC npx vitest run --config tmp/vitest.local.config.ts <spec>`; se não rodar, o CI valida.
- **Migração:** `db/schema.rb` editado à mão junto, coerente com a migração (tabelas em ordem alfabética, colunas novas no fim da tabela, `add_foreign_key` na ordem do dump, `version:` = timestamp da migração). Anotar no PR: "schema.rb à mão; se o CI acusar divergência em `db:schema:load`, regenerar via scratch DB na VPS (comando pronto para o Eduardo rodar)".
- **Commits:** Conventional Commits, `HUSKY=0 git commit` (worktree sem hooks; JS já passado no eslint), com o trailer:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01GsKQeh87XHRo6Hs52DZK9x
  ```
- **Vue:** `<script setup>`, eventos custom camelCase, só classes Tailwind (kit `ramon/helpers/ui.js`: `CARTAO`, `CHIP`, `TOM`, `AVISO`, `ABA*`, `CAMPO`, `JANELA`…), sem string solta no template. i18n: chaves novas em `RAMON.PLANNER.*` em **`en/ramon.json` e `pt_BR/ramon.json` juntos** (é a prática do arquivo: #381/#384 editaram os dois). Página pública ERB: texto literal em PT (prática de `app/views/public/portal/`).
- Cores por formato (mockup): carrossel `n-blue`, estático `n-slate`, reel `n-violet`, trial_reel `n-amber`, story `n-teal`; fundo sempre translúcido (`/10`–`/15`), buraco = borda tracejada da cor. Visual segue `docs/regras-de-design.md` (cartão 16px, `slate-10` mínimo para texto, `font-mono` em horário/número, toque 44px e campo 16px no celular).
- Rotas novas, associações em `Account` e regras do `rack_attack` registradas em `docs/FORK-PONTOS-DE-REGISTRO.md`.
- Merge com CI 100% verde (regra do repo); deploy por pacote fica com o Eduardo, com roteiro de smoke PL1–PL12 do spec §8.

## Review Focus

1. **Peça às 22h de Brasília (01h UTC do dia seguinte)** → aparece no dia de Brasília, não no seguinte (teste na Task 2).
2. **Peça publicada fora do hub (sem `agendado_para`)** → abrir notas, gerar link ou vincular não muda o dia dela no planner (`updated_at` intacto; testes nas Tasks 4, 12, 14).
3. **Subir o plano apaga um horário futuro que tem notas** (FK cascade) → pede a confirmação 409 como trabalho feito (teste na Task 12).
4. **Trocar de mês/visão rápido** → resposta de período que já não está na tela é descartada (teste na Task 8).
5. **Link de revisão antigo depois de publicar/reprovar ou de 14 dias** → 404 "link não está mais disponível", sem formulário (teste na Task 14).

---

## PR 1 — dados e regras (branch `feat/planner-marketing`)

### Task 1: Migração única, `db/schema.rb` e `ConteudoEvento`

**Files:**
- Create: `db/migrate/20261206000001_planner_marketing.rb`, `app/models/conteudo_evento.rb`, `spec/models/conteudo_evento_spec.rb`, `spec/factories/conteudo_eventos.rb`
- Modify: `db/schema.rb`, `app/models/account.rb` (abaixo de `conteudo_temas`), `docs/FORK-PONTOS-DE-REGISTRO.md`

**Interfaces:**
- Produces (migração `PlannerMarketing < ActiveRecord::Migration[7.1]`, `change`):
  - `ramon_conteudo_eventos`: `account` FK `on_delete: :cascade` (index: false), `data` date not null, `titulo` string not null, `nota` text, `editado_em` datetime, timestamps; índice único `[account_id, data, titulo]`.
  - `ramon_peca_notas`: `account` FK cascade (index: false), `peca` FK→`ramon_pecas` cascade (null ok), `slot` FK→`ramon_conteudo_slots` cascade (null ok), `user` FK→`users` `on_delete: :nullify` (null ok), `autor_nome` string not null, `origem` string not null default `'hub'`, `texto` text not null, `created_at` not null (sem `updated_at`).
  - `ramon_peca_versoes`: `peca` FK cascade (null ok), `slot` FK cascade (null ok), `campo` string not null, `antes` text, `depois` text, `user` FK nullify (null ok), `origem` string not null default `'hub'`, `created_at` not null.
  - Em `ramon_pecas` **e** `ramon_conteudo_slots`: `notas_lidas_em` datetime, `revisao_token` string (índice único), `revisao_expira_em` datetime.
  - "Exatamente um de peca/slot" fica na validação do modelo (Tasks 11/13), sem check constraint.
- Produces: `ConteudoEvento` (`self.table_name = 'ramon_conteudo_eventos'`, `belongs_to :account`, valida `data`, `titulo` presentes, `titulo` ≤ 120, único por `[account_id, data]`); `Account has_many :conteudo_eventos, class_name: 'ConteudoEvento', dependent: :destroy_async`.

- [ ] **Step 1: Spec do modelo** — `spec/models/conteudo_evento_spec.rb`:
  ```ruby
  it 'exige data e título e não repete o mesmo título no mesmo dia da conta' do
    create(:conteudo_evento, account: account, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')
    expect(build(:conteudo_evento, account: account, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')).not_to be_valid
    expect(build(:conteudo_evento, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')).to be_valid # outra conta
    expect(build(:conteudo_evento, titulo: '')).not_to be_valid
  end
  ```
  Factory: `account`, `data { Date.new(2027, 1, 24) }`, `sequence(:titulo) { |n| "Data comemorativa #{n}" }`.
- [ ] **Step 2: Migração + modelo + associação.**
- [ ] **Step 3: `db/schema.rb` à mão** — `version: 2026_12_06_000001`; `create_table "ramon_conteudo_eventos"` antes de `ramon_conteudo_slots`; `ramon_peca_notas` e `ramon_peca_versoes` antes de `ramon_pecas`; as 3 colunas novas no fim de `ramon_pecas` e de `ramon_conteudo_slots` + `t.index ["revisao_token"], name: "index_ramon_pecas_on_revisao_token", unique: true` (idem `index_ramon_conteudo_slots_on_revisao_token`); índices das references (`index_ramon_peca_notas_on_peca_id`, `_on_slot_id`, `_on_user_id`; idem versoes); `add_foreign_key` novos nas posições alfabéticas (`ramon_conteudo_eventos`→`accounts` cascade; `ramon_peca_notas`→`accounts` cascade, →`ramon_conteudo_slots` column `slot_id` cascade, →`ramon_pecas` column `peca_id` cascade, →`users` nullify; idem versoes sem accounts).
- [ ] **Step 4:** `rubocop-vps` limpo nos arquivos Ruby novos.
- [ ] **Step 5: Commit** `feat(planner): tabelas do planner e datas comemorativas`.

### Task 2: `Ramon::Planner.periodo` — dias, slots, avulsas, sem data, ideias

**Files:**
- Create: `app/services/ramon/planner.rb`, `spec/services/ramon/planner_spec.rb`

**Interfaces:**
- Consumes: `Ramon::GradeConteudo.formato_da(peca)`, `Ramon::CalendarioConteudo::PECAS_NO_CALENDARIO`, `Peca::QUANDO_SQL`, `Peca#quando`, `ConteudoTema.fila`, `ConteudoEvento`.
- Produces: `Ramon::Planner.periodo(account, de:, ate:, agora: Time.current) -> Hash` (`module_function`):
  ```ruby
  { dias: [{ data: Date, slots: [SLOT], avulsas: [PECA], eventos: [{ id:, titulo:, nota: }] }],  # todo dia de..ate, inclusive
    sem_data: [PECA], ideias: [{ id:, texto:, tese:, status: }], fila: FILA }                      # FILA na Task 3
  SLOT = { id:, inicio: Time, formato:, tema:, tese:, roteiro:, roteiro_aprovado:, gravado:, novidade:, editado: Bool,
           peca: PECA | nil, vazio: Bool }
  PECA = { id:, gancho:, formato:, status:, capa:, permalink:, agendado_para:, story: { status: } | nil }
  ```
  `formato` da peça = `formato_da`. Regra interna reutilizável (privada): casar peças com slots — 1) `slot_id`; 2) `agendado_para == slot.inicio` e formato igual; 3) `quando` no mesmo dia de SP, status em `PECAS_NO_CALENDARIO` e formato igual. Uma peça casa um slot só; entre várias por `slot_id`, a não reprovada mais recente. `vazio` = sem peça ou peça `reprovado`. Não casada com data no dia → `avulsas`. `sem_data` = `do_quadro`, `slot_id` e `agendado_para` nulos, status `rascunho aprovado montando montado`, mais recente primeiro, até 50. `ideias` = `ConteudoTema.fila`, `pronto-para-pauta` primeiro, depois mais recente, até 30. Pré-carregar `:story`.

- [ ] **Step 1: Specs** (`agora = Time.zone.parse('2027-01-05 09:00 -03:00')`, terça; helper `slot(dia, formato = 'carrossel', hora: 12)` cria em `Time.find_zone(FUSO).local(2027, 1, dia, hora)`; `dia(n)` pega o dia do Hash):
  - `'slot sem peça vem vazio'` → `slot[:vazio] == true`, `slot[:peca].nil?`.
  - `'peça pelo slot_id'` (rascunho) → `slot[:peca][:id] == peca.id`, `vazio == false`.
  - `'peça pelo horário exato e formato'` (agendado, `agendado_para == inicio`, sem slot_id).
  - `'peça no mesmo dia e formato (publicada fora às 18h)'` (`publicado_fora`, sem `agendado_para`, criada com `travel_to` às 18h do dia 5) → casada.
  - `'peça com data sem slot compatível vira avulsa'` (estático agendado num dia só com carrossel) → `dia(6)[:avulsas].pluck(:id) == [peca.id]`, slot vazio.
  - `'reprovada deixa o slot vazio'`.
  - `'uma peça aparece num slot só'` (carrossel 12h e 18h no dia 7; uma peça publicada às 15h) → aparece 1 vez somando slots e avulsas.
  - `'peça às 22h de Brasília fica no dia de Brasília'` (agendada `2027-01-06 22:00 -03:00`, slot estático só no dia 7) → em `dia(6)[:avulsas]`, nada em `dia(7)`.
  - `'sem_data: do quadro, sem slot e sem data, rascunho..montado'` → contém rascunho/montado soltos; não contém reprovado, agendado, story, nem peça com slot.
  - `'ideias: fila com pronto-para-pauta primeiro'`; `'eventos no dia'`; `'dias cobrem de..ate inclusive, com fim de semana'` (`de: 4/1, ate: 10/1` → 7 dias).
- [ ] **Step 2: Implementar `periodo` sem `fila`** (chave `fila: nil` até a Task 3).
- [ ] **Step 3:** `rubocop-vps`; **Commit** `feat(planner): visão do período (peça do slot, avulsas, sem data, ideias)`.

### Task 3: `Ramon::Planner` — fila de dias cobertos

**Files:**
- Modify: `app/services/ramon/planner.rb`, `spec/services/ramon/planner_spec.rb`

**Interfaces:**
- Produces: `FILA = { dias_cobertos: Integer, ate: Date | nil, faltam: { 'carrossel' => n, ... }, aviso: Bool, sem_plano: Bool }`, calculada a partir de `agora`, independente de `de/ate`.
  - `LIMITE_AVISO = 5` (`# ponytail: calibrar com a grade de 2027`), `HORIZONTE_FILA = 60` dias (`# ponytail: olhar mais longe só se a fila passar disso`), `DIAS_UTEIS = 10`.
  - Dia coberto = todo slot do dia com peça em `montado agendado publicando publicado` **e** story em `montado agendado publicado`, exceto peça trial (`formato_da == 'trial_reel'`) e `publicado_fora`.
  - Dias sem slot são pulados; hoje é pulado se todos os slots de hoje já passaram; conta seguidos até o primeiro dia não coberto; `ate` = último coberto.
  - Janela de 10 dias úteis = seg–sex a partir de hoje (inclusive se útil) até o fim do 10º. `faltam` = slots vazios com `inicio >= agora` nessa janela, por formato, só formatos com n > 0. `sem_plano` = nenhum slot futuro na janela. `aviso = dias_cobertos < LIMITE_AVISO`.

- [ ] **Step 1: Specs** (`agora` terça 05/01 09h; helper `coberto(dia, formato = 'carrossel')` = slot + peça montada com `slot_id` + story montado):
  - `'conta dias cobertos seguidos e para no primeiro buraco'` (5, 6, 7 cobertos; 8 com slot vazio) → `{ dias_cobertos: 3, ate: Date.new(2027, 1, 7), aviso: true }`.
  - `'story faltando quebra a fila'` (dia 5: peça montada sem story) → 0, `ate: nil`.
  - `'trial reel e publicada fora não exigem story'` → cobre.
  - `'aprovado e montando não cobrem'`.
  - `'dia sem slot é pulado'` (5 e 7 cobertos, 6 sem slot) → 2, `ate` dia 7.
  - `'hoje com slot já passado é pulado'` (`agora` 05/01 13h, slot 12h vazio; 6 coberto) → 1.
  - `'sem_plano quando os próximos 10 dias úteis não têm slot'` → `sem_plano: true, dias_cobertos: 0`.
  - `'faltam conta vazios por formato nos 10 dias úteis'` (vazios: carrossel 6 e 14, reel 12, carrossel 19 fora da janela que acaba em 18/01) → `{ 'carrossel' => 2, 'reel' => 1 }`.
  - `'aviso some com 5 dias cobertos'` (5, 6, 7, 8, 11) → `aviso: false`.
- [ ] **Step 2: Implementar** reaproveitando o casamento da Task 2 sobre `[hoje, hoje + HORIZONTE_FILA]`.
- [ ] **Step 3:** `rubocop-vps`; **Commit** `feat(planner): fila de dias cobertos e o que falta`.

### Task 4: `RamonPlannerController` (período, vincular, desvincular, eventos) + `PlannerPolicy`

**Files:**
- Create: `app/controllers/api/v1/accounts/ramon_planner_controller.rb`, `app/policies/planner_policy.rb`, `spec/requests/api/v1/accounts/ramon_planner_spec.rb`
- Modify: `app/services/ramon/planner.rb` (+ `vincular!`, `desvincular!`), `config/routes.rb` (depois de `ramon_temas`), `docs/FORK-PONTOS-DE-REGISTRO.md`

**Interfaces:**
- Consumes: `Ramon::Planner.periodo` (Tasks 2–3).
- Produces:
  - `Ramon::Planner.vincular!(peca, slot) -> Peca` e `Ramon::Planner.desvincular!(peca) -> Peca`; erros `Ramon::Planner::Ocupado` (→ 409) e `Ramon::Planner::Invalido` (→ 422), mensagens `'Horário já tem peça.'`, `'Formato diferente do horário.'`, `'Só peça sem data entra no horário.'`, `'Peça agendada ou publicada não sai do horário.'`. `vincular!`: dentro de `slot.with_lock`; peça em `rascunho..montado` sem `agendado_para`; formato da peça (`formato_da`) igual ao do slot; slot vazio pela mesma regra do `periodo`; grava com `update_columns(slot_id:)` (não muda status, agenda nem `updated_at`). `desvincular!`: recusa `agendado publicando publicado`; `update_columns(slot_id: nil)`.
  - Rotas (`namespace :accounts`):
    ```ruby
    resources :ramon_planner, only: [:index], controller: 'ramon_planner' do
      collection do
        post :vincular
        post :desvincular
        post :eventos, action: :criar_evento
        patch 'eventos/:evento_id', action: :atualizar_evento
        delete 'eventos/:evento_id', action: :apagar_evento
      end
    end
    ```
  - `GET ramon_planner?de=AAAA-MM-DD&ate=AAAA-MM-DD` → `periodo(...).merge(pode_editar:, formatos: ConteudoSlot::FORMATOS)`; sem datas = semana atual de SP; `ate < de` ou mais de 92 dias ou data inválida → 422 `'Período inválido.'`.
  - `POST vincular { peca_id, slot_id }`, `POST desvincular { peca_id }` → `{ ok: true }`; eventos `{ data, titulo, nota }` → JSON do evento (`id, data, titulo, nota`), sempre gravando `editado_em: Time.current`; inválido → 422 com `errors.full_messages.to_sentence`.
  - `PlannerPolicy`: `index?` admin ou `advogados`; `vincular? desvincular? criar_evento? atualizar_evento? apagar_evento?` só admin. Controller: `authorize(:planner, :"#{action_name}?")` (padrão do `RamonCalendarioController`).

- [ ] **Step 1: Request specs** (padrão de `ramon_calendario_spec.rb`):
  - `'admin vê o período com pode_editar e formatos'`; `'agente fora do time → 401'`; `'advogada vê com pode_editar false e não vincula nem mexe em evento'` (401 nos POST/PATCH/DELETE).
  - `'período inválido ou maior que 92 dias → 422'`.
  - `'vincular liga peça sem data a buraco do mesmo formato sem mudar status, agenda nem updated_at'` (peça `aprovado` → `status == 'aprovado'`, `agendado_para.nil?`, `updated_at` igual, `slot_id == slot.id`).
  - `'vincular recusa formato diferente (422) e horário ocupado (409)'` (segundo vincular no mesmo slot → 409).
  - `'trial_reel aceita reel com trial'`.
  - `'desvincular solta; agendada → 409'`.
  - `'eventos: cria, edita e apaga, com editado_em; repetido → 422'`.
- [ ] **Step 2: Implementar** policy, `vincular!/desvincular!`, controller, rotas.
- [ ] **Step 3:** `rubocop-vps`; **Commit** `feat(planner): API do planner (período, vincular, eventos)`.

### Task 5: Subir o plano com eventos

**Files:**
- Modify: `app/services/ramon/calendario_conteudo.rb` (`importar`, `aplicar`, `conflitos`, `gravar`), `spec/services/ramon/calendario_conteudo_spec.rb`

**Interfaces:**
- Produces: `importar(account, texto, confirmar: false) -> Integer` (nº de slots, como hoje) aceita lista (formato atual) **ou** `{ "slots": [...], "eventos": [{ "data": "AAAA-MM-DD", "titulo":, "nota"? }] }`. Só com a chave `eventos` presente os eventos futuros (`data >= hoje` em SP) são substituídos: casa por `(data, titulo)` (casado mantém `editado_em`; `nota` do arquivo só preenche vazio), os futuros fora do arquivo saem, passados ficam. Evento futuro com `editado_em` que sairia soma em `PrecisaConfirmar#editados`. Validação antes de gravar: data inválida → `Erro "data inválida: …"`, título vazio → `Erro 'título do evento obrigatório'`. Tudo na mesma transação.

- [ ] **Step 1: Specs** (padrão do arquivo, `agora` 10/12/2026):
  - `'aceita objeto com slots e eventos'` → retorna 1; evento gravado.
  - `'eventos futuros fora do arquivo saem; passados ficam'`.
  - `'evento editado à mão que sairia pede confirmação junto com os slots'` → `editados == 1`; com `confirmar: true` segue.
  - `'lista pura não mexe nos eventos'`.
  - `'evento sem título ou com data inválida → Erro, nada gravado'`.
- [ ] **Step 2: Implementar.** (Remover o `rubocop:disable Metrics/ModuleLength` só se couber; senão manter com o mesmo comentário.)
- [ ] **Step 3:** `rubocop-vps`; **Commit** `feat(planner): plano do motor traz datas comemorativas`.

### Task 6: Revisão e PR 1

- [ ] **Step 1:** `mattpocock-skills:code-review` desde `origin/ramon` (Standards + Spec contra o spec §6.1, §6.2, §6.6). Corrigir o que for real; commit `fix(planner): …`.
- [ ] **Step 2:** corpo com `mattpocock-skills:pr` (inclui nota do schema.rb à mão e "sem tela ainda").
- [ ] **Step 3:** `git push -u origin feat/planner-marketing` e `gh pr create --base ramon --title "feat(planner): dados e regras do planner do Marketing"`. CI verde → merge.

---

## PR 2 — tela P1 (branch `feat/planner-tela` a partir de `origin/ramon` atualizado)

### Task 7: API do front e regras puras do planner

**Files:**
- Create: `app/javascript/dashboard/api/ramonPlanner.js`, `ramon/helpers/planner.js`, `ramon/helpers/specs/planner.spec.js`

**Interfaces:**
- Produces:
  - `RamonPlannerAPI` (`ApiClient('ramon_planner', { accountScoped: true })`): `periodo(de, ate)`, `vincular(pecaId, slotId)`, `desvincular(pecaId)`, `criarEvento({ data, titulo, nota })`, `atualizarEvento(id, dados)`, `apagarEvento(id)`.
  - `helpers/planner.js`:
    - `VISOES = ['mes', 'semana', 'lista', 'quadro', 'grid']`
    - `visaoInicial(visaoDaUrl, largura) -> string` (válida → ela; senão `largura < 768` → `'lista'`, senão `'mes'`)
    - `periodoDaVisao(visao, ancoraIso) -> { de, ate }` (mês/lista = semanas inteiras seg–dom do mês; semana = seg–dom; grid = âncora −45 a +30 dias)
    - `deslocar(visao, ancoraIso, delta) -> ancoraIso` (mês ±1 mês; semana ±7 dias)
    - `semanas(de, ate) -> string[][]` (linhas de 7 datas ISO)
    - `textoFila(t, fila, rotuloFormato) -> string | null`
    - `TOM_FORMATO = { carrossel, estatico, reel, trial_reel, story }` → `{ cheio, vazio }` classes Tailwind (cheio translúcido, vazio `border-dashed` da cor).

- [ ] **Step 1: Specs** (datas reais de 2027: 01/01 é sexta, 31/01 domingo):
  ```js
  expect(periodoDaVisao('mes', '2027-01-05')).toEqual({ de: '2026-12-28', ate: '2027-01-31' });
  expect(periodoDaVisao('semana', '2027-01-13')).toEqual({ de: '2027-01-11', ate: '2027-01-17' });
  expect(periodoDaVisao('grid', '2027-01-05')).toEqual({ de: '2026-11-21', ate: '2027-02-04' });
  expect(deslocar('mes', '2027-01-31', 1)).toBe('2027-02-28');
  expect(semanas('2026-12-28', '2027-01-31')).toHaveLength(5);
  expect(visaoInicial('xyz', 390)).toBe('lista'); expect(visaoInicial('grid', 390)).toBe('grid');
  expect(textoFila(t, { aviso: false, sem_plano: false })).toBeNull();
  expect(textoFila(t, { sem_plano: true, aviso: true })).toBe('RAMON.PLANNER.FILA.SEM_PLANO');
  expect(textoFila(t, { aviso: true, dias_cobertos: 3, ate: '2027-01-07', faltam: { carrossel: 2, reel: 1 } }, f => f))
    .toBe('RAMON.PLANNER.FILA.ACABANDO {"n":3,"ate":"07/01"} RAMON.PLANNER.FILA.FALTAM {"lista":"2 × carrossel · 1 × reel"}');
  ```
  (`t` do teste = `(k, a) => a ? \`${k} ${JSON.stringify(a)}\` : k`.)
- [ ] **Step 2: Rodar** Vitest → FAIL (módulo não existe).
- [ ] **Step 3: Implementar** (datas por string ISO + `Date.UTC`, sem lib nova).
- [ ] **Step 4: Rodar** Vitest → PASS; eslint nos 3 arquivos.
- [ ] **Step 5: Commit** `feat(planner): API do front e regras de período e fila`.

### Task 8: Tela Planner — Mês, faixa, painel lateral com arrastar, gaveta

**Files:**
- Create: `ramon/pages/Planner.vue`, `ramon/components/planner/VisaoMes.vue`, `FaixaFila.vue`, `PainelLateral.vue`, `GavetaPeca.vue`, `ramon/pages/specs/Planner.spec.js`
- Modify: `ramon/ramon.routes.js` (rota `ramon_marketing_planner`, `accounts/:accountId/ramon/marketing/planner`, `permissions: ['administrator', 'agent']`, `world: 'intranet'`), `ramon/helpers/navIntranet.js` (aba `PLANNER` com `adminOnly` + `soJuridico`, primeira de Marketing), `ramon/helpers/specs/navIntranet.spec.js`, i18n en + pt_BR (`RAMON.NAV.PLANNER`, `RAMON.PLANNER.*`)

**Interfaces:**
- Consumes: `RamonPlannerAPI`, `helpers/planner.js` (Task 7), `SlotPainel.vue` (props `horario`, `formatos`, `podeEditar`), `PecaPainel.vue` (props `pecaId`, `podeEditar`).
- Produces:
  - `Planner.vue`: estado `visao` em `?visao=`, `ancora` (hoje em SP), `dados` do `periodo`; recarrega ao mudar visão/âncora e **descarta resposta de período que já não está na tela** (padrão do `Calendario.vue`); `?peca=<id>` / `?slot=<id>` abre a gaveta. Layout do mockup: cabeçalho (título, abas, ‹ período ›), filtros por formato (chips; filtro só no front), `FaixaFila`, corpo `grid lg:grid-cols-[1fr_260px]` com a visão + `PainelLateral`.
  - `VisaoMes` props `{ dias, mesAtual: 'AAAA-MM', hoje, podeEditar, filtro }`, emits `abrir({ tipo: 'peca'|'slot', id })`, `vincular({ pecaId, slotId })`. 7 colunas (sáb/dom estreitos, só eventos), eventos no topo do dia, hoje destacado, slot vazio `data-testid="slot-vazio"` tracejado, slot cheio `data-testid="slot-cheio"` com chip de status, linha "Story 12h30" (status do story ou "—") em slot não trial. Buraco aceita drop nativo (`@dragover.prevent`, `@drop`) só se `podeEditar` e o formato arrastado = `slot.formato`.
  - `FaixaFila` props `{ fila }`: `AVISO` + `TOM.amber`, texto de `textoFila`; não renderiza com `null`.
  - `PainelLateral` props `{ semData, ideias, podeEditar }`: "Sem data" com `draggable` só se `podeEditar` (`dataTransfer` com `{ pecaId, formato }` em JSON), emite `abrir`; "Ideias" só leitura.
  - `GavetaPeca` props `{ alvo: { tipo, id }, dados, formatos, podeEditar }`, emits `changed`, `close`: `tipo === 'peca'` → `PecaPainel`; `'slot'` → `SlotPainel` com o SLOT do `dados` (que já traz `tema, tese, roteiro, editado…`). Ponto de extensão da Task 16: slot padrão `<slot />` no fim do `<aside>` de `PecaPainel` e `SlotPainel`.

- [ ] **Step 1: Specs de página** (`RamonPlannerAPI` e `vue-router` mockados; resposta fictícia com 1 slot vazio carrossel, 1 slot com peça montada, `sem_data` com 1 carrossel e 1 reel):
  - `'mostra buraco tracejado e slot cheio com status'`.
  - `'faixa aparece com fila.aviso e some sem'`.
  - `'soltar peça do Sem data num buraco do mesmo formato chama vincular e recarrega; formato diferente não chama'` (dispara `drop` com `dataTransfer` falso).
  - `'advogada (pode_editar false) não arrasta'` → nenhum `[draggable="true"]`.
  - `'clicar no slot abre a gaveta; ?peca=9 abre a gaveta da peça'`.
  - `'resposta de um mês que já saiu da tela é descartada'` (duas promessas, resolve a velha por último → tela mostra a nova).
  - `navIntranet.spec.js`: Marketing do admin começa por `ramon_marketing_planner` (7 abas); jurídico vê `['ramon_marketing_planner', 'ramon_conteudo', 'ramon_marketing_calendario', 'ramon_marketing_temas']` (o Calendário sai na Task 9).
- [ ] **Step 2: Rodar** → FAIL.
- [ ] **Step 3: Implementar** conferindo contra o mockup (Opção A, visão Mês, claro e escuro).
- [ ] **Step 4: Rodar** Vitest (Planner + navIntranet + PecaPainel + SlotPainel) → PASS; eslint em cada arquivo.
- [ ] **Step 5: Commit** `feat(planner): tela Planner com mês, faixa da fila e arrastar do Sem data`.

### Task 9: Semana, Lista, eventos, "+ Peça", subir plano; sai o Calendário

**Files:**
- Create: `ramon/components/planner/VisaoSemana.vue`, `VisaoLista.vue`, `EventoJanela.vue`
- Modify: `ramon/pages/Planner.vue`, `ramon/pages/specs/Planner.spec.js`, `ramon/ramon.routes.js` (`ramon_marketing_calendario` vira `redirect: to => ({ name: 'ramon_marketing_planner', params: to.params, query: { visao: 'mes' } })`), `ramon/helpers/navIntranet.js` (sai a aba `CALENDARIO`), `navIntranet.spec.js`, i18n en + pt_BR (sai `RAMON.CALENDARIO.TITLE/SUBIR_PLANO/…` que ninguém mais usa; `FORMATO`/`STATUS`/`DIA_SEMANA` ficam — `helpers/calendario.js` e `SlotPainel` usam)
- Delete: `ramon/pages/Calendario.vue`, `ramon/pages/specs/Calendario.spec.js`

**Interfaces:**
- Produces:
  - `VisaoSemana` props `{ dias, podeEditar, filtro }`, emits `abrir`, `vincular`: 5 colunas seg–sex, cartão grande com capa, buraco "arraste uma peça do Sem data" (drop igual ao Mês), linha "12h30 Story de chamada".
  - `VisaoLista` props `{ dias, filtro }`, emit `abrir`: tabela Dia · Hora (`font-mono`) · Formato · Tema · Status; linha de toque `min-h-11`; padrão no celular (`visaoInicial`).
  - `EventoJanela` props `{ evento | null, data }`, emits `salvar({ data, titulo, nota })`, `apagar(id)`, `close` (casca `FUNDO_JANELA`/`JANELA`, sem `window.confirm`). Admin abre pelo "+" no cabeçalho do dia (Mês) ou clicando no evento.
  - "+ Peça" (admin) = cria **ideia**: janela com texto + tese → `RamonTemasAPI.criar({ texto, tese })` → recarrega (spec §9).
  - "Subir plano (.json)" (admin) no cabeçalho, com o fluxo 409 → `ConfirmModal` → `importar(texto, true)` movido do `Calendario.vue` (`RamonCalendarioAPI.importar`).

- [ ] **Step 1: Specs** (em `Planner.spec.js`):
  - `'aba Semana mostra 5 colunas'`; `'trocar de aba grava ?visao'`; `'Lista é a visão padrão no celular'` (`window.innerWidth = 390`).
  - `'admin cria evento no dia'` → `criarEvento({ data: '2027-01-24', titulo: 'Dia do Aposentado', nota: '' })`.
  - `'+ Peça cria ideia na fila de temas'`.
  - `'subir plano com trabalho pede confirmação e reenvia com confirmar'`.
  - `'rota antiga do Calendário redireciona para o planner em Mês'` (importa `routes`, chama o `redirect`).
  - `navIntranet.spec.js`: jurídico vê `['ramon_marketing_planner', 'ramon_conteudo', 'ramon_marketing_temas']`; admin 6 abas.
- [ ] **Step 2: Rodar** → FAIL. **Step 3: Implementar.** **Step 4: Rodar** → PASS; eslint.
- [ ] **Step 5: Commit** `feat(planner): semana, lista, datas comemorativas e plano no planner; sai o Calendário`.

### Task 10: Prints, revisão e PR 2

**Files:**
- Create: `ramon/pages/Planner.story.vue` (Histoire, sem rede: `window.axios` responde dados fictícios de janeiro/2027 como no mockup — padrão de `ConteudoTvRelatorios.story.vue`)

- [ ] **Step 1:** story + prints claro/escuro (Mês, Semana, Lista, celular 390px) pelo `pnpm story:dev` do checkout principal; página de aprovação do pacote com os prints.
- [ ] **Step 2:** `mattpocock-skills:code-review` desde `origin/ramon` (Spec: §6.7 P1, §2 P1, Global Constraints de visual).
- [ ] **Step 3:** corpo `mattpocock-skills:pr`; `gh pr create --base ramon --title "feat(planner): tela Planner (mês, semana, lista)"`; CI verde → merge.

---

## PR 3 — revisão P2, back (branch `feat/planner-revisao-back`)

### Task 11: `PecaNota` + `Ramon::Notas` (aviso das @menções na Equipe)

**Files:**
- Create: `app/models/peca_nota.rb`, `app/services/ramon/notas.rb`, `spec/services/ramon/notas_spec.rb`, `spec/factories/peca_notas.rb`
- Modify: `app/models/peca.rb`, `app/models/conteudo_slot.rb` (`has_many :notas, class_name: 'PecaNota', …, dependent: nil` — o banco apaga em cascata)

**Interfaces:**
- Consumes: `Ramon::Equipe.caixa(account)`, `Ramon::Equipe.conversa_1a1(account, a, b)`.
- Produces:
  - `PecaNota` (`ramon_peca_notas`; `ORIGENS = %w[hub link]`; `belongs_to :account, :peca (optional), :slot (ConteudoSlot, optional), :user (optional)`; valida exatamente um de `peca_id`/`slot_id`, `autor_nome` presente ≤ 80, `texto` presente ≤ 2000, `origem` em `ORIGENS`).
  - `Ramon::Notas.criar(alvo, texto:, autor:) -> PecaNota` — `alvo` = `Peca` ou `ConteudoSlot`; `autor` = `User` (origem `hub`, `autor_nome = available_name`) ou `{ nome:, origem: 'link' | 'hub' }` (sem usuário). Inválido → `ActiveRecord::RecordInvalid`.
  - Menções só com autor `User`: tokens `@palavra` comparados (`I18n.transliterate.downcase`) com o 1º nome de `available_name` de cada usuário da conta; todos os homônimos (`# ponytail: homônimo recebe também; nome completo se incomodar`), menos o autor. Para cada um, mensagem `outgoing` do autor na `conversa_1a1`:
    `"💬 Nota na peça «#{gancho}»: #{texto} — #{FRONTEND_URL}/app/accounts/#{account_id}/ramon/marketing/planner?peca=#{id}"` (slot: `"💬 Nota no roteiro «#{tema}»: … ?slot=#{id}"`). Sem caixa Equipe: grava a nota e não avisa.

- [ ] **Step 1: Specs** (`with_modified_env(FRONTEND_URL: 'https://hub.test')`, `Ramon::Equipe.sincronizar(account, criar: true)`):
  - `'nota do hub guarda autor_nome e origem hub'`.
  - `'@Tamires avisa no 1:1 da Equipe com gancho e link do planner'` → `content` exato acima.
  - `'casa sem acento e sem caixa'` (`@tamíres`, `@TAMIRES`).
  - `'não avisa o próprio autor'`; `'nota pelo link não menciona ninguém'`; `'sem caixa Equipe grava e não avisa'`.
  - `'nota no roteiro do slot usa o tema e ?slot='`; `'texto vazio levanta RecordInvalid'`.
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `feat(planner): notas por peça com aviso das @menções na Equipe`.

### Task 12: API de notas, "nova" no cartão e notas protegidas no plano

**Files:**
- Create: `app/controllers/concerns/ramon_revisao_do_alvo.rb`, `spec/requests/api/v1/accounts/ramon_notas_spec.rb`
- Modify: `ramon_conteudo_controller.rb`, `ramon_calendario_controller.rb` (`include RamonRevisaoDoAlvo`, `revisao_alvo` = `@peca`/`@slot`, `fetch_slot` também nas ações novas), `app/policies/peca_policy.rb`, `conteudo_slot_policy.rb`, `config/routes.rb`, `app/services/ramon/planner.rb`, `planner_spec.rb`, `app/models/conteudo_slot.rb` (`com_trabalho?`), `calendario_conteudo_spec.rb`

**Interfaces:**
- Produces:
  - Rotas (member em `ramon_conteudo` e `ramon_calendario`): `get :notas`, `post :notas, action: :criar_nota` (+ `get :versoes`, `post :revisao_link` das Tasks 13–14, que usam o mesmo concern).
  - `GET …/:id/notas` → `{ notas: [{ id, autor, origem, texto, created_at }], mencionaveis: [{ id, nome }] }` (mais antiga primeiro; `nome` = 1º nome); se admin, `alvo.update_columns(notas_lidas_em: Time.current)`.
  - `POST …/:id/notas { texto }` → 201 com a nota; inválida → 422.
  - Policies: `notas?`, `criar_nota?`, `versoes?` = admin ou `advogados`; `revisao_link?` = admin (nas duas).
  - `Planner` PECA e SLOT ganham `notas: Integer` e `notas_novas: Integer` (notas sem `user_id` — link e agente — depois de `notas_lidas_em`, ou todas se nulo). Contagem em lote (sem N+1).
  - `ConteudoSlot#com_trabalho?` também é verdade com notas.

- [ ] **Step 1: Specs:**
  - `'advogada lê e escreve nota na peça e no roteiro'`; `'agente fora do time → 401'`.
  - `'admin abrir as notas zera as novas sem mexer no updated_at da peça'`.
  - `'mencionaveis traz o primeiro nome de quem é da conta'`.
  - Planner: `'notas e notas_novas no cartão da peça e do slot'`.
  - CalendarioConteudo: `'horário futuro com notas que sairia pede confirmação'` → `PrecisaConfirmar` com `editados == 1`.
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `feat(planner): API de notas e selo de nota nova`.

### Task 13: `PecaVersao` — versões de legenda e roteiro

**Files:**
- Create: `app/models/peca_versao.rb`, `spec/models/peca_versao_spec.rb`
- Modify: `app/models/peca.rb`, `app/models/conteudo_slot.rb`, `app/controllers/concerns/ramon_revisao_do_alvo.rb` (`versoes`), `config/routes.rb`, `app/services/ramon/planner.rb`, `planner_spec.rb`, `ramon_notas_spec.rb` (ou spec irmão de versões)

**Interfaces:**
- Produces:
  - `PecaVersao` (`ramon_peca_versoes`, `CAMPOS = %w[legenda roteiro]`, `ORIGENS = %w[hub motor]`, exatamente um de peca/slot).
  - `Peca after_update :registrar_versao, if: :saved_change_to_legenda?` (não em story); `ConteudoSlot after_update … if: :saved_change_to_roteiro?`. `antes, depois = saved_change_to_…`; `user_id: Current.user&.id`, `origem: Current.user ? 'hub' : 'motor'`.
  - `GET …/:id/versoes` → `[{ id, campo, antes, depois, autor, origem, created_at }]`, mais recente primeiro, até 20.
  - `Planner` PECA ganha `versao: Integer` (= versões + 1).

- [ ] **Step 1: Specs:**
  - `'mudar a legenda grava antes e depois com origem hub'` (`Current.user = admin`); `'sem usuário a origem é motor'`.
  - `'mudar o roteiro do slot grava versão'`; `'criar peça e mudar status não gravam'`; `'story não grava'`.
  - Request: `'versões mais recentes primeiro; advogada lê'`. Planner: `'versao conta as mudanças'`.
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `feat(planner): versões de legenda e roteiro`.

### Task 14: `Ramon::RevisaoLink` + página pública só de comentário + rack_attack

**Files:**
- Create: `app/services/ramon/revisao_link.rb`, `app/controllers/public/ramon_revisao_controller.rb`, `app/views/public/ramon_revisao/show.html.erb`, `invalid.html.erb`, `spec/services/ramon/revisao_link_spec.rb`, `spec/requests/public/ramon_revisao_spec.rb`
- Modify: `app/controllers/concerns/ramon_revisao_do_alvo.rb` (`revisao_link`), `config/routes.rb` (fora do `namespace :public`, junto de `portal/:token`), `config/initializers/rack_attack.rb`, `docs/FORK-PONTOS-DE-REGISTRO.md`

**Interfaces:**
- Consumes: `Ramon::Notas.criar` (Task 11).
- Produces:
  - `Ramon::RevisaoLink.gerar(alvo) -> String` — `SecureRandom.urlsafe_base64(32)`, `update_columns(revisao_token:, revisao_expira_em: 14.days.from_now)`; devolve `"#{ENV.fetch('FRONTEND_URL')}/r/#{token}"`. Gerar de novo troca o token.
  - `Ramon::RevisaoLink.achar(token) -> Peca | ConteudoSlot | nil` — nil se token em branco, não achado (busca exata no índice único, peça e slot), expirado, ou peça em `publicado`/`reprovado`.
  - `POST ramon_conteudo/:id/revisao_link`, `POST ramon_calendario/:id/revisao_link` → `{ url }` (admin).
  - Rotas: `get 'r/:token', to: 'public/ramon_revisao#show', as: :ramon_revisao` e `post 'r/:token/comentar', to: 'public/ramon_revisao#comentar', as: :ramon_revisao_comentar`. **Nenhuma outra rota em `/r/`.**
  - `Public::RamonRevisaoController < ActionController::Base` (CSRF ligado, `layout 'ramon_portal'`, que já tem `noindex`): `show` mostra capa/imagens e legenda (peça) ou tema e roteiro (slot) e as notas (`autor_nome`, texto, hora — nada de e-mail/telefone); formulário nome + comentário → `comentar` → `Ramon::Notas.criar(alvo, texto:, autor: { nome:, origem: 'link' })` → redirect para `show` com aviso "Comentário enviado."; inválido → `show` 422 com a mensagem; token inválido → `invalid` 404 "Este link não está mais disponível".
  - rack_attack: `throttle('public/revisao', limit: 30, period: 5.minutes) { |req| req.ip if req.path.start_with?('/r/') }` e `throttle('public/revisao_comentar', limit: 10, period: 1.minute) { |req| req.ip if req.post? && req.ramon_path.match?(%r{\A/r/[^/]+/comentar\z}) }`.

- [ ] **Step 1: Specs:**
  - Serviço: `'gera link com token de 43 caracteres e prazo de 14 dias'`; `'gerar de novo troca o token (o antigo não acha)'`; `'achar é nil para vazio, expirado, peça publicada ou reprovada'`; `'gerar não mexe no updated_at da peça'`.
  - Página: `'abre sem login, com noindex, legenda e notas, sem e-mail de ninguém'`; `'não tem como aprovar, agendar nem publicar'` (corpo sem `/aprovar|agendar|publicar/i` — fixture sem essas palavras — e `Rails.application.routes.routes.map { |r| r.path.spec.to_s }.grep(%r{\A/r/})` == `['/r/:token(.:format)', '/r/:token/comentar(.:format)']`); `'comentar grava nota origem link e volta com aviso'`; `'nome ou comentário vazio → 422'`; `'token expirado → 404'`.
  - rack_attack: `'limita comentários a 10 por minuto por IP'` (`Rack::Attack.throttles['public/revisao_comentar'].limit == 10`).
  - API: `'admin gera o link; advogada → 401'`.
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `feat(planner): link de revisão sem login, só comentário`.

### Task 15: Revisão e PR 3

- [ ] **Step 1:** `mattpocock-skills:code-review` desde `origin/ramon` (Spec: §6.3–§6.5; anti-objetivo 1 nas rotas públicas).
- [ ] **Step 2:** corpo `mattpocock-skills:pr` (lembrete: proxy da VPS precisa servir `/r/*` pelo Rails — conferir no smoke PL7).
- [ ] **Step 3:** `gh pr create --base ramon --title "feat(planner): notas, versões e link de revisão (back)"`; CI verde → merge.

---

## PR 4 — revisão P2, front (branch `feat/planner-revisao-front`)

### Task 16: Gaveta com Notas, Versões e Link de revisão

**Files:**
- Create: `ramon/helpers/diffPalavras.js`, `ramon/helpers/specs/diffPalavras.spec.js`, `ramon/components/planner/RevisaoPeca.vue`, `ramon/components/planner/specs/RevisaoPeca.spec.js`
- Modify: `app/javascript/dashboard/api/ramonConteudo.js` e `ramonCalendario.js` (`notas(id)`, `criarNota(id, texto)`, `versoes(id)`, `revisaoLink(id)`), `ramon/components/conteudo/PecaPainel.vue` e `SlotPainel.vue` (`<slot />` no fim do `<aside>`), `ramon/components/planner/GavetaPeca.vue`, `ramon/helpers/planner.js` (+ `mencaoAtual`), `planner.spec.js`, i18n en + pt_BR

**Interfaces:**
- Produces:
  - `diffPalavras(antes, depois) -> [{ tipo: 'igual' | 'saiu' | 'entrou', texto }]` — LCS por palavra (`split(/\s+/)`), blocos vizinhos do mesmo tipo juntados com espaço, `saiu` antes de `entrou` (`// ponytail: quebra de linha vira espaço no diff`).
  - `mencaoAtual(texto, cursor) -> string | null` — o pedaço depois do `@` sob o cursor (`'oi @Tam'`, 7 → `'Tam'`; sem `@` → null).
  - `RevisaoPeca` props `{ tipo: 'peca' | 'slot', id, podeEditar }`: **Notas** (lista; campo `text-base sm:text-sm` com autocompletar de `mencionaveis` que insere `@Nome `), **Versões** (`diffPalavras` da versão mais recente; saiu riscado `TOM.ruby`, entrou `TOM.teal`), **Link de revisão** (admin: gerar → `navigator.clipboard.writeText(url)` + texto "quem abre só lê e comenta; aprovar continua sendo só o seu clique"). `GavetaPeca` põe `RevisaoPeca` no slot do painel e emite `changed` ao gravar nota.

- [ ] **Step 1: Specs:**
  ```js
  expect(diffPalavras('o INSS sempre erra na análise', 'é comum haver erro na análise')).toEqual([
    { tipo: 'saiu', texto: 'o INSS sempre erra' }, { tipo: 'entrou', texto: 'é comum haver erro' },
    { tipo: 'igual', texto: 'na análise' }]);
  expect(diffPalavras('igual', 'igual')).toEqual([{ tipo: 'igual', texto: 'igual' }]);
  expect(mencaoAtual('oi @Tam', 7)).toBe('Tam'); expect(mencaoAtual('oi Tam', 6)).toBeNull();
  ```
  `RevisaoPeca.spec.js`: `'lista as notas e envia nova'` (`criarNota(9, 'oi @Tamires ')`); `'@ sugere quem é da conta e completa'`; `'mostra o diff da última versão'`; `'admin gera o link e copia; advogada não vê o botão'`.
- [ ] **Step 2: Rodar** → FAIL. **Step 3: Implementar** (seções da gaveta do mockup). **Step 4: Rodar** → PASS (+ `PecaPainel.spec.js`, `SlotPainel.spec.js`); eslint.
- [ ] **Step 5: Commit** `feat(planner): gaveta com notas, versões e link de revisão`.

### Task 17: Quadro dentro do Planner (aprovar no cartão); sai o Conteúdo

**Files:**
- Create: `ramon/components/planner/VisaoQuadro.vue`, `ramon/components/planner/specs/VisaoQuadro.spec.js`
- Modify: `ramon/pages/Planner.vue`, `ramon/ramon.routes.js` (`ramon_conteudo` → `redirect` para o planner com `visao: 'quadro'`), `ramon/helpers/navIntranet.js` (Marketing final: Planner · Temas · Tráfego · Custos e metas · Campanhas WhatsApp), `navIntranet.spec.js`, `ramon/pages/ConteudoTvRelatorios.story.vue` (troca `Conteudo` por `Planner` em `?visao=quadro`), i18n en + pt_BR
- Delete: `ramon/pages/Conteudo.vue`, `ramon/pages/specs/Conteudo.spec.js`

**Interfaces:**
- Consumes: `RamonConteudoAPI.get()` (index: `payload`, `token_ig`, `pode_editar`), `.show(id)` (`sugestao_horario`), `.aprovar(id)`, `.agendar(id, iso)`, `.revisaoLink(id)`; `ConfirmModal`.
- Produces: `VisaoQuadro` props `{ podeEditar }`, emit `abrir`: as 5 colunas e o contador do `Conteudo.vue` (Pauta · Montando · Prontas · Agendadas · Publicadas), aviso de token, recarga de 30 s com peça agendada/publicando. Cartão: chip de formato, 💬 `notas` (selo "nova" com `notas_novas`). Admin: Pauta → "Aprovar pauta" (`aprovar`); Prontas → "Aprovar e agendar" = `show` → `ConfirmModal` "Agendar para {quando}" → `agendar(id, sugestao_horario)` (sem token IG ou sem sugestão: sem o botão); 🔗 = gerar e copiar o link.

- [ ] **Step 1: Specs:** `'Pauta aprova no cartão'`; `'Prontas pede confirmação com o horário sugerido e agenda'` (nada é agendado antes do clique em confirmar); `'sem token do IG não oferece agendar'`; `'advogada vê o quadro sem botões'`; `'rota antiga do Conteúdo redireciona para o Quadro'`; navIntranet: jurídico vê `['ramon_marketing_planner', 'ramon_marketing_temas']`.
- [ ] **Step 2: Rodar** → FAIL. **Step 3: Implementar** (lógica do `Conteudo.vue` migrada, depois apagar). **Step 4: Rodar** → PASS; eslint.
- [ ] **Step 5: Commit** `feat(planner): quadro no planner com aprovar no cartão; sai a aba Conteúdo`.

### Task 18: Grid do Instagram e ajustes de celular

**Files:**
- Create: `ramon/components/planner/VisaoGrid.vue`
- Modify: `ramon/helpers/planner.js` (+ `gradeInstagram`), `planner.spec.js`, `ramon/pages/Planner.vue`, `Planner.spec.js`, componentes `planner/*` (toque/fonte)

**Interfaces:**
- Produces:
  - `gradeInstagram(dias, hojeIso) -> [{ peca, planejada: Bool }]` — peças de slots e avulsas com data (`agendado_para` ou dia), sem reprovadas, data mais nova primeiro; `planejada` = não publicada.
  - `VisaoGrid` props `{ dias, hoje }`, emit `abrir`: 3 colunas `aspect-[4/5]`, planejada tracejada com "planejada", publicada com capa e link (`permalink`, cor + sublinhado). Usa `periodoDaVisao('grid', hoje)`.
  - Celular: gaveta em tela cheia (`w-full`), campos 16px, toque `min-h-11` nos cartões, Lista padrão; nada só no hover.

- [ ] **Step 1: Specs:** `gradeInstagram` — `'planejadas primeiro (mais nova no topo) e publicadas depois, sem reprovadas'`; Planner: `'aba Grid pede 45 dias para trás e 30 para frente'` (`periodo('2026-11-21', '2027-02-04')` com âncora 05/01).
- [ ] **Step 2: Rodar** → FAIL. **Step 3: Implementar.** **Step 4: Rodar** → PASS; eslint.
- [ ] **Step 5: Commit** `feat(planner): prévia do grid e ajustes de celular`.

### Task 19: Prints, revisão e PR 4

- [ ] **Step 1:** atualizar `Planner.story.vue` (Quadro, Grid, gaveta com notas/versões/link) e prints claro/escuro + celular na página de aprovação do pacote.
- [ ] **Step 2:** `mattpocock-skills:code-review` desde `origin/ramon` (Spec §6.7 P2; anti-objetivo 1: nenhum agendar sem confirmação).
- [ ] **Step 3:** corpo `mattpocock-skills:pr`; `gh pr create --base ramon --title "feat(planner): quadro, grid e revisão na gaveta"`; CI verde → merge.

---

## PR 5 — MCP P5 (branch `feat/planner-mcp`)

### Task 20: `Ramon::NovaPeca` — criação de peça num lugar só

**Files:**
- Create: `app/services/ramon/nova_peca.rb`, `spec/services/ramon/nova_peca_spec.rb`
- Modify: `app/controllers/public/api/v1/conteudo_controller.rb` (`criar` delega; saem `exigir_reel_completo`, `exigir_slot_da_conta`, `peca_params`/`reel_params` viram montagem do Hash `dados`)

**Interfaces:**
- Produces: `Ramon::NovaPeca.criar(conta, dados) -> Peca` (persistida ou com `errors`), `Ramon::NovaPeca::Erro`. `dados` (chaves símbolo): `slug, rodada, tipo, gancho, estilo, tese, notion_page_id, slot_id, conteudo` e, no reel, `video_url, capa, legenda, trial, story_imagem`. Regras movidas sem mudar texto: slot de outra conta → `Erro 'Horário do Calendário não encontrado.'`; reel sem vídeo/capa → `Erro 'video_url e capa são obrigatórios no reel'`; não-reel sem `conteudo` Hash não vazio → `Erro 'conteudo obrigatório'`. Reel nasce `montado` com story (`gravar_story!`) na mesma transação. O controller mantém `require` de `slug/rodada/tipo/gancho`, a idempotência por slug (`reenviar`) e mapeia `Erro` → 422.

- [ ] **Step 1: Specs:** `'cria carrossel em rascunho ligado ao slot'`; `'reel nasce montado com story'`; `'slot de outra conta, reel incompleto e conteúdo vazio levantam Erro com o texto de hoje'`. `conteudo_spec.rb` inteiro fica verde sem mudar.
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `refactor(conteudo): criação de peça num módulo só`.

### Task 21: `Ramon::PlannerMcp` + registro no MCP do hub

**Files:**
- Create: `app/services/ramon/planner_mcp.rb`, `spec/services/ramon/planner_mcp_spec.rb`
- Modify: `app/services/ramon/advbox_mcp_service.rb` (`TOOLS = ([…].each { … } + Ramon::PlannerMcp::TOOLS).freeze`; 1ª linha de `executar`: `return Ramon::PlannerMcp.executar(name, args) if name.to_s.start_with?('planner_')`; `SERVER_INFO` versão `'1.6.0'`; `INSTRUCTIONS` + frase sobre `planner_*`; comentário de cabeçalho v1.6), `spec/requests/public/api/v1/mcp_spec.rb`

**Interfaces:**
- Consumes: `Ramon::Planner.periodo`, `Ramon::NovaPeca.criar`, `Ramon::CalendarioConteudo.gravar_roteiro`, `Ramon::Notas.criar`.
- Produces: `Ramon::PlannerMcp::TOOLS` (cada `inputSchema` com `additionalProperties: false`) e `Ramon::PlannerMcp.executar(name, args) -> Hash`. Conta = `Account.find_by(id: ENV['RAMON_CONTEUDO_ACCOUNT_ID'])` ou `ArgumentError`. `RecordNotFound`, `RecordInvalid` e `NovaPeca::Erro` viram `ArgumentError` (o serviço MCP já transforma em `isError`).
  - `planner_periodo { de, ate }` (até 31 dias) → resumo: dias com slots `{ id, inicio, formato, tema, vazio, peca: { id, gancho, status } }`, eventos (título), `sem_data` (`id, gancho, formato, status`), `fila` — sem capa, permalink nem token.
  - `planner_slots_livres { formato?, dias? }` (padrão 14, máx. 60) → `[{ slot_id, inicio, formato, tema, tese }]` futuros e vazios.
  - `planner_criar_rascunho { slot_id, gancho, conteudo, tese?, estilo? }` → slot futuro, vazio e `carrossel`/`estatico` (senão `ArgumentError 'Reel continua pelo motor.'` / `'Horário já tem peça.'`); `NovaPeca.criar(conta, slug: "#{hoje_sp}-#{gancho.parameterize.first(40)}-#{SecureRandom.hex(3)}", rodada: hoje_sp, tipo: slot.formato, …)` → `{ id, status: 'rascunho', link_planner: "#{FRONTEND_URL}/app/accounts/#{conta.id}/ramon/marketing/planner?peca=#{id}" }`.
  - `planner_gravar_roteiro { slot_id, roteiro, tema? }` → `gravar_roteiro` (fica não aprovado) → `{ slot_id }`.
  - `planner_nota { peca_id | slot_id, texto }` (exatamente um) → `Notas.criar(alvo, texto:, autor: { nome: 'Agente', origem: 'hub' })` → `{ id }`.

- [ ] **Step 1: Specs:**
  ```ruby
  it 'nenhuma ferramenta do planner aprova, agenda, publica, reprova ou apaga' do
    nomes = Ramon::AdvboxMcpService::TOOLS.pluck(:name).grep(/\Aplanner_/)
    expect(nomes).to match_array(%w[planner_periodo planner_slots_livres planner_criar_rascunho planner_gravar_roteiro planner_nota])
    expect(nomes.join(' ')).not_to match(/aprov|agend|public|reprov|apag|exclu|delet|remov/)
  end
  ```
  + `'criar_rascunho cria rascunho no slot e nunca outro status'`; `'criar_rascunho recusa reel, slot ocupado e conteúdo vazio'`; `'gravar_roteiro deixa o roteiro não aprovado'`; `'nota do agente não menciona ninguém'`; `'slots_livres só traz futuros vazios do formato'`; request (`mcp_spec.rb`): `'tools/list anuncia as ferramentas do planner'` e `'tools/call planner_slots_livres responde pelo MCP'` (com `RAMON_CONTEUDO_ACCOUNT_ID`).
- [ ] **Step 2: Implementar.** **Step 3:** `rubocop-vps`; **Commit** `feat(planner): ferramentas do planner no MCP do hub`.

### Task 22: Revisão e PR 5

- [ ] **Step 1:** `mattpocock-skills:code-review` desde `origin/ramon` (Spec §6.8; anti-objetivo 1; `conteudo_spec.rb` intocado).
- [ ] **Step 2:** corpo `mattpocock-skills:pr`; `gh pr create --base ramon --title "feat(planner): ferramentas do planner no MCP"`; CI verde → merge.
- [ ] **Step 3:** doc de deploy do pacote para o Eduardo: o que subiu (5 PRs), smoke PL1–PL12 do spec §8 em bloco, e lembrete de `/sincronizar-sede` se o agente do hub precisar das ferramentas novas.

---

## Decisões tomadas onde o spec deixou aberto

| # | Ponto | Decisão |
|---|---|---|
| 1 | PR 2 redireciona as duas abas antigas, mas o Quadro só chega no PR 4 | PR 2 redireciona só o Calendário; o Conteúdo continua no menu até o PR 4 (nenhum deploy intermediário fica sem aprovar peça) |
| 2 | Menu do mockup (Custos · Metas separados, sem Campanhas) | mantém a aba atual "Custos e metas" e "Campanhas WhatsApp"; só entra Planner e saem Conteúdo/Calendário |
| 3 | SLOT do spec não traz o que o `SlotPainel` usa | SLOT ganha `tese`, `roteiro`, `editado`; resposta ganha `formatos`; evento ganha `nota` |
| 4 | Formato do `peca_resumo` | um formato só (PECA) para slot, avulsas e sem data |
| 5 | Contadores de nota/versão dependem de modelos do PR 3 | entram no `Planner` no PR 3 (Tasks 12–13) |
| 6 | O que é nota "nova" e quando deixa de ser | nota sem usuário (link ou agente) depois de `notas_lidas_em`; admin abrir as notas carimba, com `update_columns` |
| 7 | Como casar `@nome` | 1º nome de `available_name`, sem acento/caixa; homônimos todos avisados; sem caixa Equipe, só grava |
| 8 | Lista do autocompletar de @ | vem no `GET notas` (`mencionaveis`), sem depender da store de agentes |
| 9 | `RevisaoLink.gerar(alvo, por:)` | `por:` sai (nada usa); expiração conferida no `achar`, sem callback; link de roteiro expira só pelos 14 dias |
| 10 | Quem gera link / quem escreve nota | link só admin; nota admin e `advogados` |
| 11 | Onde mora a regra do vincular | `Ramon::Planner.vincular!/desvincular!` (mesma regra de "vazio" do período), trava no slot, `update_columns` |
| 12 | Horizonte da fila e "10 dias úteis" | 60 dias de horizonte; 10 dias seg–sex a partir de hoje; `faltam` só com n > 0; `sem_plano` dentro de `fila` |
| 13 | Teto do período da API | 92 dias (Grid pede 76) |
| 14 | Tamanho das listas laterais | Sem data até 50, Ideias até 30 |
| 15 | Eventos no plano | só com a chave `eventos` presente; casa por (data, título); `importar` continua devolvendo o nº de slots |
| 16 | Origem da versão | `Current.user` presente = `hub`, senão `motor`; story não versiona |
| 17 | Notas de slot somem em cascata ao subir o plano | `ConteudoSlot#com_trabalho?` conta notas → entra na confirmação 409 |
| 18 | "Exatamente um de peca_id/slot_id" | validação do modelo, sem check constraint (schema.rb à mão) |
| 19 | Uma ou várias migrações | uma só, `20261206000001_planner_marketing.rb` |
| 20 | "Aprovar e agendar" no cartão | `show` → confirmação com o horário sugerido → `agendar`; sem token IG não aparece |
| 21 | Fonte do Grid | `Planner.periodo` de hoje−45 a hoje+30, mais nova no topo |
| 22 | Arrastar | drag nativo do HTML5, sem lib; sem arrastar por toque (no celular: Lista + gaveta) |
| 23 | Texto da faixa | montado de `fila`: dias cobertos, até quando e "2 × Carrossel · 1 × Reel"; sem a frase "sex 08/01 espera aprovação" do mockup |
| 24 | Diff | quebra de linha vira espaço |
| 25 | "Pedir ajuste" do mockup | fora (não está no spec); o Reprovar do `PecaPainel` continua |
| 26 | Subir plano sem a tela Calendário | o campo vai para o cabeçalho do Planner (admin) |
| 27 | MCP: rodada, slug, tipo | rodada = hoje em SP; slug `data-gancho-hex`; tipo = formato do slot; slot tem de ser futuro e vazio |
| 28 | "Semana: arraste ou crie" | só arrastar ("crie" = "+ Peça", que cria ideia) |
