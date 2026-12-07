# Planner: 3 opções por horário — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** um horário de carrossel/estático pode ter até 3 rascunhos ("opções"); o Planner, o Quadro e a gaveta mostram as opções, e aprovar uma reprova as irmãs.

**Architecture:** opção = `Peca` em `rascunho` com `slot_id` (sem tabela nova). A regra mora em `Ramon::Planner` (casamento, `opcoes` no slot, `aceita_opcao?`) e em `Peca#aprovar!`; controladores e telas só leem `opcoes`.

**Tech Stack:** Rails (RSpec só no CI, sem Ruby local), Vue 3 `<script setup>` + Tailwind, Vitest, vue-i18n.

**Spec:** `docs/superpowers/specs/2026-12-07-planner-opcoes-acervo-design.md` (base: `2026-12-06-planner-marketing-design.md`).

## Global Constraints

- Limite: `Ramon::Planner::MAX_OPCOES = 3`.
- Nota da opção não escolhida (literal): `Outra opção deste horário foi escolhida.`
- Erro de horário cheio (MCP e API pública, literal): `Horário já tem 3 opções ou peça em andamento.`
- Erro ao arrastar para horário com opções (literal): `Horário já tem opções.`
- Só clique do Eduardo aprova; nada novo espelha no Notion; opção não escolhida é **reprovada**, nunca apagada.
- Reel e trial_reel não têm opções (o MCP já recusa Reel; a API pública mantém o fluxo do Reel como está).
- i18n: chaves novas em `en/ramon.json` **e** `pt_BR/ramon.json`; nenhum `@` solto em tradução. Chaves: `RAMON.PLANNER.OPCOES` ("{n} options" / "{n} opções"), `RAMON.PLANNER.OPCOES_DO_HORARIO` ("Options for this slot" / "Opções deste horário"), `RAMON.CONTEUDO.ESCOLHER_APROVAR` ("Choose this one and approve" / "Escolher esta e aprovar").
- Eventos Vue custom em camelCase; só classes Tailwind; RuboCop linha ≤ 150 (`rubocop-vps` antes do push).
- Commits Conventional, terminando com:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01GsKQeh87XHRo6Hs52DZK9x`.

## Review Focus

1. Duas opções do mesmo horário aprovadas ao mesmo tempo (Quadro + gaveta) → no fim só uma fica `aprovado`: `aprovar!` trava o **slot** antes de transicionar (teste: aprovar a 2ª depois da 1ª levanta `Peca::TransicaoInvalida`, porque ela já foi reprovada).
2. Reprovar opções à mão até sobrar 1 → o horário volta a mostrar a peça normal, sem `opcoes` (teste no planner_spec).
3. Opção desligada do horário (desvincular) → aparece no Sem data, não some (teste).
4. Horário com peça em outra etapa ligada + rascunho antigo ligado → a peça em outra etapa casa, o rascunho não vira "opção" sozinho e `aceita_opcao?` é falso (teste).
5. Quadro: com 3 opções no horário aparece **um** cartão com `opcoes: 3`; as outras não somem do sistema (detalhe da peça lista as 3) (teste de request).

---

### Task 1: Opções no `Ramon::Planner`

**Files:**
- Modify: `app/services/ramon/planner.rb`
- Test: `spec/services/ramon/planner_spec.rb`

**Interfaces:**
- Produces: `Ramon::Planner::MAX_OPCOES` (3); `Ramon::Planner.aceita_opcao?(slot) -> Boolean` (pública, `module_function`); `Ramon::Planner.opcoes_do_slot(slot_id) -> ActiveRecord::Relation<Peca>` (rascunhos `do_quadro` ligados ao slot, ordem `id`; pública); slot hash do `periodo` ganha `opcoes: [{id:, gancho:, status:}]` (vazio quando < 2 rascunhos ligados).

- [ ] **Step 1: testes que falham** em `planner_spec.rb`:
  - `periodo` com 3 rascunhos ligados ao mesmo slot → `slot[:opcoes].pluck(:id) == [menor, meio, maior]` e `slot[:peca][:id] == menor`, `sem_data` não contém nenhum dos 3.
  - 1 rascunho ligado → `opcoes == []`, `peca[:id]` é ele.
  - slot com uma peça `aprovado` ligada + 1 rascunho ligado → `peca[:id]` é a aprovada; `opcoes == []`; o rascunho aparece no `sem_data` (não casou).
  - 3 rascunhos, 2 reprovados → `opcoes == []`, `peca[:id]` é o que sobrou.
  - desvincular uma de 3 opções → ela entra no `sem_data`, `opcoes` tem 2.
  - `aceita_opcao?`: slot vazio → true; 2 rascunhos ligados → true; 3 → false; 1 `aprovado` ligado → false; peça `agendado` do mesmo formato e dia casando sem `slot_id` → false.
  - `vincular!` peça sem data num slot com 2 opções → levanta `Ramon::Planner::Ocupado` com `Horário já tem opções.`
- [ ] **Step 2:** sem Ruby local — os testes rodam no CI; confira a sintaxe com `rubocop-vps` (ver memória do repo) e siga.
- [ ] **Step 3: implementar.**
  - `casar`, regra 1: entre as peças com `slot_id == s.id`, a que **não** é rascunho ganha (a mais recente, como hoje); sem nenhuma, o rascunho de **menor id**.
  - `slot_hash` recebe as opções do slot (rascunhos ligados entre as `pecas` já carregadas — sem consulta por slot) e grava `opcoes` só quando forem ≥ 2 **e** a peça casada for rascunho.
  - `sem_data`: das peças ligadas aos slots do período que não casaram, tire os rascunhos que são opções (`opcoes` de algum slot); o resto continua caindo lá.
  - `aceita_opcao?(slot)`: ligadas = `Peca.do_quadro.where(account_id: slot.account_id, slot_id: slot.id).where.not(status: 'reprovado')`; verdadeiro se todas forem rascunho, `count < MAX_OPCOES` e (`ligadas.exists?` ou `slot_vazio?(slot)`).
  - `vincular!`: antes do `Ocupado` atual, se `opcoes_do_slot(slot.id).count >= 2` levanta `Ocupado, 'Horário já tem opções.'`.
- [ ] **Step 4:** `rubocop-vps app/services/ramon/planner.rb spec/services/ramon/planner_spec.rb` limpo.
- [ ] **Step 5: commit** `feat(planner): até 3 opções em rascunho por horário`.

### Task 2: Aprovar uma opção reprova as irmãs; Quadro e gaveta leem as opções

**Files:**
- Modify: `app/models/peca.rb`, `app/controllers/api/v1/accounts/ramon_conteudo_controller.rb`
- Test: `spec/models/peca_spec.rb`, `spec/requests/api/v1/accounts/ramon_conteudo_spec.rb`

**Interfaces:**
- Consumes: `Ramon::Planner.opcoes_do_slot(slot_id)` (Task 1).
- Produces: `Peca::NOTA_OUTRA_OPCAO`; `Peca#aprovar!` (trava o slot quando houver, transiciona `rascunho → aprovado` com `erro: nil` e reprova as outras opções com a nota); JSON do `index` ganha `opcoes: Integer` (0 quando não há); JSON do `show`/`detalhe` ganha `opcoes: [{id:, gancho:}]` (todas do horário, incluindo a própria, ordem id; `[]` quando < 2).

- [ ] **Step 1: testes que falham.**
  - `peca_spec`: 3 rascunhos no slot; `a.aprovar!` → `a` aprovado, `b`/`c` reprovados com `nota_reprovacao == Peca::NOTA_OUTRA_OPCAO`; depois `b.aprovar!` levanta `Peca::TransicaoInvalida`. Peça sem slot: `aprovar!` só aprova.
  - request `POST .../conteudo/:id/aprovar` numa opção → 200 e irmãs reprovadas.
  - request `GET .../conteudo` com 3 opções no mesmo slot → payload tem **1** linha desse slot (a de menor id) com `opcoes: 3`; peça comum tem `opcoes: 0`.
  - request `GET .../conteudo/:id` de uma opção → `opcoes.pluck('id')` são as 3.
- [ ] **Step 2:** rubocop-vps nos specs.
- [ ] **Step 3: implementar.** `aprovar` do controlador chama `@peca.aprovar!`. No `index`, depois de carregar, agrupe os rascunhos com `slot_id`: grupos ≥ 2 mantêm só o de menor id, com `opcoes: tamanho`. `detalhe` soma `opcoes`.
- [ ] **Step 4:** rubocop-vps limpo.
- [ ] **Step 5: commit** `feat(conteudo): escolher uma opção reprova as outras do horário`.

### Task 3: Agente (MCP) e API do motor respeitam o limite

**Files:**
- Modify: `app/services/ramon/planner_mcp.rb`, `app/controllers/public/api/v1/conteudo_controller.rb`
- Test: `spec/services/ramon/planner_mcp_spec.rb`, `spec/requests/public/api/v1/conteudo_spec.rb`

**Interfaces:**
- Consumes: `Ramon::Planner.aceita_opcao?(slot)` (Task 1).

- [ ] **Step 1: testes que falham.**
  - MCP `planner_criar_rascunho` 3× no mesmo slot carrossel futuro → 3 peças rascunho ligadas; a 4ª devolve erro `Horário já tem 3 opções ou peça em andamento.`; com peça `aprovado` ligada → mesmo erro.
  - API pública `POST conteudo/pecas` com `slot_id` de carrossel: 3 slugs novos → 201; o 4º → 422 com a mesma mensagem; **reenviar** um slug já existente continua 200 (idempotente, sem checar limite); reel com `slot_id` continua como hoje.
- [ ] **Step 2:** rubocop-vps.
- [ ] **Step 3: implementar.** MCP: trocar o `slot_vazio?` do `criar_rascunho` por `Ramon::Planner.aceita_opcao?(slot)` dentro do `slot.with_lock` (apagar o `slot_vazio?` privado se ficar sem uso, e tirá-lo do `private_class_method`). API pública: só na criação nova, com `slot_id` e tipo carrossel/estatico, travar o slot e checar `aceita_opcao?` antes do `NovaPeca.criar`; falso → `render_erro` com a mensagem.
- [ ] **Step 4:** rubocop-vps limpo.
- [ ] **Step 5: commit** `feat(planner): agente e motor criam até 3 opções por horário`.

### Task 4: Tela — selo "N opções" e faixa de opções na gaveta

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/planner.js`, `components/planner/VisaoMes.vue`, `VisaoSemana.vue`, `VisaoLista.vue`, `VisaoQuadro.vue`, `GavetaPeca.vue`, `pages/Planner.vue` (onde o `alvo` da gaveta vive), `components/conteudo/PecaPainel.vue`, `i18n/locale/en/ramon.json`, `i18n/locale/pt_BR/ramon.json`
- Test: `helpers/specs/planner.spec.js`, `components/planner/specs/VisaoQuadro.spec.js`, `pages/specs/PecaPainel.spec.js`, `pages/specs/Planner.spec.js`

**Interfaces:**
- Consumes: `slot.opcoes` (array, Task 1), `peca.opcoes` no índice do Quadro (número, Task 2) e no detalhe (array, Task 2).
- Produces: `opcoesDoSlot(slot) -> number` em `helpers/planner.js` (0 quando < 2); evento `trocar(id)` do `PecaPainel` → `GavetaPeca` re-emite `trocar` → `Planner.vue` troca o `alvo` para `{ tipo: 'peca', id }` (e a URL `?peca=` acompanha, como já faz ao abrir).

- [ ] **Step 1: testes que falham.**
  - `planner.spec.js`: `opcoesDoSlot({ opcoes: [{id:1},{id:2},{id:3}] }) === 3`; `opcoesDoSlot({ opcoes: [] }) === 0`; `opcoesDoSlot({}) === 0`.
  - `VisaoQuadro.spec.js`: cartão com `opcoes: 3` mostra `[data-testid="cartao-opcoes"]` com o texto de `RAMON.PLANNER.OPCOES`; com `opcoes: 0` não mostra.
  - `PecaPainel.spec.js`: detalhe com `opcoes` de 3 → `[data-testid="peca-opcoes"]` tem 3 botões, o da peça atual marcado (`aria-pressed="true"`); clicar no 2º emite `trocar` com o id dele; o botão de aprovar usa `RAMON.CONTEUDO.ESCOLHER_APROVAR`; detalhe com `opcoes: []` não mostra a faixa e o botão segue `RAMON.CONTEUDO.APROVAR`.
  - `Planner.spec.js`: gaveta aberta numa peça; `trocar` vindo da gaveta abre a outra peça (alvo novo).
- [ ] **Step 2:** `npx vitest run <arquivos>` → FAIL pelos motivos acima.
- [ ] **Step 3: implementar.** Selo com `CHIP`/`TOM` de `helpers/ui` (mesmo padrão do `SeloNotas`), `data-testid="cartao-opcoes"`, ao lado do status do horário em Mês/Semana/Lista e no cartão do Quadro. Faixa no `PecaPainel` logo abaixo do cabeçalho, com o rótulo `OPCOES_DO_HORARIO` e botões numerados 1..n.
- [ ] **Step 4:** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon` PASS; `npx eslint` nos arquivos tocados sem erro; script que confere que as 3 chaves novas existem em en e pt_BR e que nenhuma tradução nova tem `@`.
- [ ] **Step 5: commit** `feat(planner): selo de opções e troca de opção na gaveta`.

---

## Depois do merge e do deploy (controlador, fora dos subagentes)

1. Conferir na fonte oficial as normas citadas e não verificadas pela revisora (margem do consignado; Portaria MPS 125/2026). Se não confirmar, trocar a opção.
2. Importar `scratchpad\acervo\selecao.json` por rails runner: `Ramon::NovaPeca.criar` (slug `acervo-<data>-<slug>`, rodada = data original, `tese`, `estilo`, `conteudo` original ou `corrigidos/`, `slot_id`, **sem** `notion_page_id`). Roteiros: `Ramon::CalendarioConteudo.gravar_roteiro(conta, roteiro:, slot_id:, tema: nil)`, pulando Reel com roteiro aprovado ou gravado. Nota "revisão jurídica antes de postar" na peça do STJ.
3. Smoke no Chrome: horário com "3 opções", troca na gaveta, Quadro com 1 cartão por horário — **sem aprovar nada**.
4. Fase 2 (motor, plano próprio): a varredura manda 3 opções por horário.
