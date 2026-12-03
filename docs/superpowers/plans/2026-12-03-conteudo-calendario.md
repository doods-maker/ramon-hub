# Calendário de Conteúdo — Implementation Plan (PR 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** aba **Calendário** em Marketing: o mês com os horários planejados (formato + tema + roteiro) e as peças reais, plano subido por arquivo e editável na tela, roteiro aprovado + "gravado", leitura para o time `advogados`, API para a rotina e cartão "formato × dia" no Metabase.

**Architecture:** tabela `ramon_conteudo_slots` (modelo `ConteudoSlot`) + serviço `Ramon::CalendarioConteudo` (subir plano, montar o mês, achar o próximo horário livre, gravar roteiro) — controllers só delegam. `Peca` ganha `slot_id`; `Ramon::GradeConteudo` passa a perguntar ao Calendário antes do fallback seg–sex. Mesmo padrão das metas do modelo (`Ramon::MetasDoModelo`: 409 `precisa_confirmar` quando há edição à mão).

**Tech Stack:** Rails 7 (fork Chatwoot 4.15.1), RSpec, Vue 3 `<script setup>` + Vitest, Tailwind, Metabase (script Python).

**Spec:** `docs/superpowers/specs/2026-12-03-marketing-conteudo-final-design.md` §3.3, §3.4, §6 BD5–BD6.

## Global Constraints

- Sem Ruby local: RSpec/rubocop só no CI e em `rubocop-vps`; Vitest e ESLint rodam local (no worktree, Vitest precisa de config temporária com `server.fs.strict=false`, apagada antes do commit).
- RuboCop até 150 colunas. Vue: Composition API, eventos camelCase, só Tailwind, i18n em `en/ramon.json` **e** `pt_BR/ramon.json` (`RAMON.CALENDARIO`).
- `FORMATOS = %w[carrossel estatico reel trial_reel]`. Fuso `America/Sao_Paulo`. Grade fallback seg–sex 12h (já no ar).
- Subir plano substitui **só os horários futuros** (`inicio >= agora`); passado nunca é apagado. Com horário futuro editado à mão: 409 `{ precisa_confirmar: true, editados: N }` até `confirmar: true`.
- Acesso: admin tudo; time `advogados` (`Ramon::Papeis::JURIDICO`) só `index`; demais agentes nada.
- Roteiro chegando pela API nasce **não aprovado**; só admin aprova.
- `db/schema.rb` editado à mão junto da migração. Rotas novas registradas em `docs/FORK-PONTOS-DE-REGISTRO.md`.

## Review Focus

1. **Subir plano com horário passado no arquivo** → ignora o passado, não apaga nem duplica (teste na Task 1).
2. **Dois horários no mesmo instante com formatos diferentes** (ex.: Trial Reel e carrossel na mesma segunda 12h) → permitido; o mesmo formato no mesmo instante → arquivo recusado com erro claro (teste na Task 1).
3. **Novidade legislativa sem nenhum horário de Reel livre no futuro** → 404 com mensagem, nada gravado (teste na Task 4).
4. **Peça com `slot_id` de outra conta** na criação → 422 (teste na Task 2).
5. **Advogada tenta editar/aprovar/subir** → não autorizado (teste na Task 3).

---

### Task 1: Modelo + serviço do Calendário

**Files:**
- Create: `db/migrate/20261203200001_create_ramon_conteudo_slots.rb`, `app/models/conteudo_slot.rb`, `app/services/ramon/calendario_conteudo.rb`, `spec/factories/conteudo_slots.rb`
- Modify: `db/schema.rb`, `app/models/peca.rb` (`belongs_to :slot, class_name: 'ConteudoSlot', optional: true`), `app/models/account.rb` (`has_many :conteudo_slots, dependent: :destroy_async` — siga o padrão de `pecas`)
- Test: `spec/models/conteudo_slot_spec.rb`, `spec/services/ramon/calendario_conteudo_spec.rb`

**Interfaces:**
- Produces: tabela `ramon_conteudo_slots` (`account_id` FK, `inicio:datetime not null`, `formato:string not null`, `tema:string`, `tese:string`, `roteiro:text`, `roteiro_aprovado:boolean default false`, `gravado:boolean default false`, `novidade:boolean default false`, `editado_em:datetime`, timestamps; índice único `[account_id, inicio, formato]`); `ramon_pecas.slot_id` (FK `on_delete: :nullify`, índice).
- `ConteudoSlot::FORMATOS`; `ConteudoSlot#reel?` (`%w[reel trial_reel]`).
- `Ramon::CalendarioConteudo` (módulo, `module_function`, erros `Erro` e `PrecisaConfirmar(editados)` como nas metas):
  - `importar(account, texto, confirmar: false) -> Integer` — JSON: lista de `{ "inicio": ISO8601, "formato", "tema", "tese"?, "roteiro"? }`; grava só os futuros; devolve quantos gravou.
  - `mes(account, ano, mes) -> { slots: [ConteudoSlot], pecas: [Peca] }` — slots do mês; peças `do_quadro` não reprovadas cujo `COALESCE(agendado_para, updated_at)` cai no mês.
  - `proximo_livre(account, formato, agora = Time.current) -> ConteudoSlot | nil` — primeiro slot futuro desse formato sem peça `agendado/publicando/publicado` no mesmo `inicio`.
  - `gravar_roteiro(account, slot_id: nil, tema: nil, roteiro:, novidade: false) -> ConteudoSlot` — com `slot_id`: grava roteiro (e tema, se veio) e zera `roteiro_aprovado`; com `novidade: true` e sem `slot_id`: próximo slot futuro de Reel (`reel`) com `gravado: false` → grava roteiro, tema, `novidade: true`, `roteiro_aprovado: false`; nenhum → `Erro, 'Nenhum horário de Reel livre no Calendário.'`.

- [ ] **Step 1: Testes que falham:** `importar substitui os futuros e preserva o passado`; `importar ignora horário passado do arquivo`; `importar com futuro editado à mão pede confirmação (PrecisaConfirmar com a contagem)`; `importar recusa formato inválido e o mesmo formato repetido no mesmo instante`; `aceita formatos diferentes no mesmo instante`; `mes traz slots e peças do mês, sem reprovadas nem stories`; `proximo_livre pula horário com peça agendada`; `gravar_roteiro no slot zera a aprovação`; `novidade vai para o próximo Reel não gravado`; `novidade sem Reel livre levanta Erro`.
- [ ] **Step 2:** `rubocop-vps` nos specs.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps` limpo.
- [ ] **Step 5: Commit** `feat(conteudo): calendário de conteúdo no modelo`

### Task 2: Grade pergunta ao Calendário; peça nasce ligada ao horário

**Files:**
- Modify: `app/services/ramon/grade_conteudo.rb`, `app/controllers/api/v1/accounts/ramon_conteudo_controller.rb` (sugestão usa a peça), `app/controllers/public/api/v1/conteudo_controller.rb` (`slot_id` no `criar`)
- Test: `spec/services/ramon/grade_conteudo_spec.rb`, `spec/requests/public/api/v1/conteudo_spec.rb`, `spec/requests/api/v1/accounts/ramon_conteudo_spec.rb`

**Interfaces:**
- Consumes: Task 1 (`proximo_livre`, `Peca#slot`).
- Produces: `GradeConteudo.sugestao(peca, agora = Time.current) -> Time | nil` — (1) `peca.slot` futuro e livre → `slot.inicio`; (2) `proximo_livre(account, formato_da(peca))` (`reel` + `trial` → `trial_reel`; `carrossel`/`estatico`/`reel` iguais) → `inicio`; (3) `proximo_horario(account, agora)` (seg–sex). `proximo_horario` continua existindo.
  `POST conteudo/pecas` aceita `slot_id` (do mesmo account; senão 422 `{ error: 'Horário do Calendário não encontrado.' }`).

- [ ] **Step 1: Testes que falham:** grade: `usa o horário do slot da peça`; `sem slot, usa o próximo horário livre do formato`; `trial reel procura slot trial_reel`; `sem Calendário, cai na grade seg–sex`. API pública: `cria pauta ligada ao slot`; `slot de outra conta → 422`. API da tela: `detalhe sugere o horário do slot`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): sugestão de horário segue o calendário`

### Task 3: API da tela do Calendário

**Files:**
- Create: `app/controllers/api/v1/accounts/ramon_calendario_controller.rb`, `app/policies/conteudo_slot_policy.rb`
- Modify: `config/routes.rb` (`resources :ramon_calendario, only: [:index, :update], controller: 'ramon_calendario'` com member `post :aprovar_roteiro`, `post :marcar_gravado` e collection `post :importar`), `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `spec/requests/api/v1/accounts/ramon_calendario_spec.rb`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `GET ramon_calendario?mes=AAAA-MM` (padrão: mês atual) → `{ slots: [{ id, inicio, formato, tema, tese, roteiro, roteiro_aprovado, gravado, novidade, editado }], pecas: [{ id, gancho, tipo, trial, status, agendado_para, capa, permalink, slot_id }], pode_editar }`.
  - `PATCH ramon_calendario/:id` `{ tema, tese, formato, roteiro }` → slot; grava `editado_em`; mudar `roteiro` zera `roteiro_aprovado`.
  - `POST :id/aprovar_roteiro` (422 se roteiro vazio) · `POST :id/marcar_gravado { gravado: bool }`.
  - `POST importar { arquivo: texto, confirmar }` → `{ gravados: N }`; 409 `{ precisa_confirmar: true, editados: N }`; 422 `{ error }`.
  - `ConteudoSlotPolicy`: `index?` admin ou membro do time `advogados`; demais só admin.

- [ ] **Step 1: Testes que falham:** `admin vê o mês com slots e peças`; `advogada vê o mês com pode_editar false`; `advogada não edita, não aprova, não sobe`; `agente fora do time não acessa`; `editar marca editado e zera aprovação ao mudar roteiro`; `aprovar roteiro vazio → 422`; `marcar gravado`; `importar 409 com editado e confirma depois`; `importar JSON inválido → 422`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): API do calendário`

### Task 4: API pública para a rotina

**Files:**
- Modify: `app/controllers/public/api/v1/conteudo_controller.rb`, `config/routes.rb` (`get 'conteudo/calendario'`, `post 'conteudo/roteiros'`), `docs/FORK-PONTOS-DE-REGISTRO.md` (linha das rotas de conteúdo)
- Test: `spec/requests/public/api/v1/conteudo_spec.rb`

**Interfaces:**
- Consumes: Task 1 (`gravar_roteiro`).
- Produces (o motor usa no PR 3):
  - `GET conteudo/calendario?de=AAAA-MM-DD&ate=AAAA-MM-DD` → `{ slots: [{ id, inicio, formato, tema, tese, roteiro_aprovado, gravado, novidade, tem_roteiro }], recentes: [{ gancho, tese, tipo, trial, status, quando }] }` — `recentes` = peças `do_quadro` não reprovadas dos últimos 60 dias (base anti-repetição). Sem `de`/`ate`: hoje → +28 dias.
  - `POST conteudo/roteiros { slot_id?, tema?, roteiro, novidade? }` → 201 `{ slot_id }`; `Erro` → 404 `{ error }`; roteiro vazio → 422.

- [ ] **Step 1: Testes que falham:** `calendario devolve slots do período e os recentes`; `roteiro no slot indicado`; `novidade vai para o próximo Reel`; `novidade sem Reel livre → 404 e nada gravado`; `token errado → 401`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): rotina lê o calendário e manda roteiros`

### Task 5: Tela do Calendário

**Files:**
- Create: `app/javascript/dashboard/api/ramonCalendario.js`, `app/javascript/dashboard/routes/dashboard/ramon/pages/Calendario.vue`, `.../components/conteudo/SlotPainel.vue`
- Modify: `ramon.routes.js` (rota `ramon_marketing_calendario`, `['administrator', 'agent']`), `helpers/navIntranet.js` (aba `CALENDARIO` com `soJuridico`, logo depois de Conteúdo), i18n en + pt_BR
- Test: `pages/specs/Calendario.spec.js`, `pages/specs/SlotPainel.spec.js`, `helpers/specs/navIntranet.spec.js`

**Interfaces:**
- Consumes: Task 3 endpoints.
- Produces: tela com cabeçalho (mês por extenso + setas ‹ ›), grade de 5 colunas (seg–sex) × semanas do mês; cada dia mostra os slots (`data-testid="slot"`: chip do formato, tema, selos "Roteiro aprovado"/"Gravado"/"Novidade") e as peças (`data-testid="peca-dia"`: gancho + status, link "Ver no Instagram" quando houver). Botão `subir-plano` (só editor) com `<input type="file" accept=".json">` e o mesmo fluxo de confirmação 409 do `MetasModelo.vue` (ConfirmModal). Clique no slot abre `SlotPainel`: editor vê campos tema/tese/formato e o roteiro (textarea) com `salvar-slot`, `aprovar-roteiro`, `marcar-gravado`; leitura (advogada) vê os mesmos dados em texto, sem botões.

- [ ] **Step 1: Testes que falham (Vitest):** `Calendario` monta 5 colunas e põe slot e peça no dia certo; trocar de mês chama a API com `mes`; `pode_editar: false` esconde `subir-plano`; subir com 409 abre a confirmação e reenvia com `confirmar: true`. `SlotPainel`: editor salva tema; aprovar roteiro; marcar gravado; leitura sem botões. `navIntranet`: advogada vê Conteúdo e Calendário, não vê Tráfego/Custos.
- [ ] **Step 2:** Vitest → FAIL nos novos.
- [ ] **Step 3: Implementar.** Textos (pt_BR): "Calendário", "Subir plano (.json)", "Roteiro", "Aprovar roteiro", "Roteiro aprovado", "Gravado", "Novidade", "Tema", "Tese", "Formato", "Carrossel", "Estático", "Reel", "Trial Reel", "Nenhum horário planejado".
- [ ] **Step 4:** Vitest verde + eslint sem erro.
- [ ] **Step 5: Commit** `feat(conteudo): tela do calendário`

### Task 6: Metabase + entrega

**Files:**
- Modify: `scripts/metabase_marketing_cards.py` (cartão `Peças: desempenho por formato × dia da semana` — SQL sobre `ramon_pecas` publicadas não-story: formato (`trial_reel` quando `trial`), dia da semana BRT de `COALESCE(agendado_para, updated_at)`, contagem, alcance/salvamentos/compartilhamentos médios), `docs/superpowers/specs/2026-12-03-marketing-conteudo-final-design.md` (nada, salvo divergência)
- Create: `RAdvogados\comercial\docs\2026-12-03-conteudo-calendario-entrega.md` (fora do repo: o que subiu, migração, comando do Metabase para o Eduardo, smoke BD5–BD6)

- [ ] **Step 1:** rodar o script em modo leitura (sem `--apply`) só se o ambiente tiver a chave; senão, conferir o SQL com `python -c "import ast; ast.parse(open('scripts/metabase_marketing_cards.py').read())"`.
- [ ] **Step 2: Commit** `feat(conteudo): cartão formato x dia no metabase`
- [ ] `mattpocock-skills:code-review` na branch → correções → `mattpocock-skills:pr` → PR → CI verde → merge → deploy do pacote (PR 1 + PR 2: migrações `20261203100001` e `20261203200001`).
