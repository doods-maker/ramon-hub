# Teses do conteúdo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** lista editável de "teses do conteúdo" (nome, foco, peso, ativa) em Marketing › Temas, entregue pela API do Calendário para a varredura.

**Architecture:** modelo novo `ConteudoTese` (tabela própria, separada das `theses` do atendimento), CRUD admin no padrão de `ramon_temas`, `GET conteudo/calendario` ganha `teses`. Tela = componente novo dentro de `Temas.vue`.

**Tech Stack:** Rails 7.1 (RSpec só no CI), Vue 3 `<script setup>` + Tailwind, Vitest, vue-i18n.

**Spec:** `docs/superpowers/specs/2026-12-07-teses-do-conteudo-design.md`

## Global Constraints

- Tabela `ramon_conteudo_teses`: `account_id` (FK cascade), `nome` string não nulo, `foco` text, `peso` integer não nulo default 0, `ativa` boolean não nulo default true, `position` integer não nulo default 0, timestamps; índice único `(account_id, nome)`.
- `peso` inteiro 0..100; `nome` obrigatório e único por conta (mensagem `já existe uma tese com esse nome`).
- Permissão = a mesma da Memória de temas (`ConteudoTemaPolicy`): admin cria/edita/remove; jurídico só lê.
- API pública: `GET /public/api/v1/conteudo/calendario` passa a incluir `teses: [{ nome, foco, peso }]` — só ativas, ordem `position, id`.
- Soma dos pesos ativos ≠ 100 → aviso na tela, nunca bloqueio.
- `db/schema.rb` editado à mão (sem Ruby local) com a tabela nova e `define(version: 2026_12_07_000001)`.
- i18n: chaves novas em `en/ramon.json` **e** `pt_BR/ramon.json`, sem `@` solto. Bloco `RAMON.TEMAS.TESES`: `TITULO` ("Content theses" / "Teses do conteúdo"), `AJUDA` ("The weekly sweep only proposes posts tied to an active thesis, split by weight." / "A varredura só propõe pauta ligada a uma tese ativa, dividida pelo peso."), `NOME`, `FOCO`, `PESO`, `ATIVA`, `ADICIONAR`, `REMOVER`, `SOMA` ("Active weights: {soma}" / "Pesos ativos: {soma}"), `SOMA_AVISO` ("Weights should add up to 100." / "Os pesos deveriam somar 100."), `VAZIO` ("No thesis yet — the sweep will not run." / "Nenhuma tese ainda — a varredura não roda.").
- Vue: eventos camelCase; só Tailwind; nada de `<template>` sem v-if/v-for/v-slot.
- Lint: `rubocop-vps` (≤150), eslint. Commits Conventional terminando com:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01GsKQeh87XHRo6Hs52DZK9x`.

## Review Focus

1. Duas teses com o mesmo nome (inclusive com espaços sobrando) → recusada com a mensagem (teste no model: `nome` normalizado com strip/squish antes da validação).
2. Peso fora de 0..100 ou não inteiro → 422 com mensagem (teste de request).
3. Advogada (jurídico) lista mas não cria/edita/remove (teste de request, 401/403 como o resto do repo).
4. Calendário com tese desligada → não aparece em `teses`; conta sem teses → `teses: []` (teste de request).
5. Tela: editar o peso atualiza a soma e o aviso aparece/some (Vitest).

---

### Task 1: Modelo, migração e API

**Files:**
- Create: `db/migrate/20261207000001_create_ramon_conteudo_teses.rb`, `app/models/conteudo_tese.rb`, `app/controllers/api/v1/accounts/ramon_conteudo_teses_controller.rb`, `spec/factories/conteudo_teses.rb`, `spec/models/conteudo_tese_spec.rb`, `spec/requests/api/v1/accounts/ramon_conteudo_teses_spec.rb`
- Modify: `db/schema.rb`, `app/models/account.rb` (`has_many :conteudo_teses, class_name: 'ConteudoTese', dependent: :destroy_async`), `config/routes.rb` (ao lado de `ramon_temas`: `resources :ramon_conteudo_teses, only: [:index, :create, :update, :destroy], controller: 'ramon_conteudo_teses'`), `app/controllers/public/api/v1/conteudo_controller.rb` (`calendario`), `spec/requests/public/api/v1/conteudo_spec.rb`

**Interfaces:**
- Produces: `ConteudoTese` com `scope :ativas` (ativa, ordem `position, id`) e `#json` → `{ id, nome, foco, peso, ativa, position }`; `GET /api/v1/accounts/:account_id/ramon_conteudo_teses` → `{ payload: [json...], pode_editar: Boolean }`; `POST` (nome, foco, peso, ativa, position) → 201 json; `PATCH /:id` → 200 json; `DELETE /:id` → 204; erros → 422 `{ error: "<mensagens>" }`. Calendário público: `teses: [{nome, foco, peso}]`.

- [ ] **Step 1: testes que falham** — model (nome obrigatório; nome único por conta após squish; peso 0..100 inteiro; `ativas` exclui desligada e ordena por position); request (admin cria/edita/remove; jurídico lista e recebe proibido em create/update/destroy, seguindo o padrão de `ramon_temas_spec`; peso 150 → 422); conteudo_spec (calendário traz só ativas em ordem; sem teses → `[]`).
- [ ] **Step 2:** sem Ruby local — specs rodam no CI; `rubocop-vps` nos arquivos.
- [ ] **Step 3: implementar** seguindo `ramon_temas_controller.rb` e `ConteudoTemaPolicy` (`authorize(:conteudo_tema, :"#{action_name}?")`); `fetch` por `Current.account.conteudo_teses.find`; `params.permit(:nome, :foco, :peso, :ativa, :position)`.
- [ ] **Step 4:** `rubocop-vps` limpo.
- [ ] **Step 5: commit** `feat(conteudo): teses do conteúdo (modelo, API e calendário)`.

### Task 2: Tela "Teses do conteúdo" em Temas

**Files:**
- Create: `app/javascript/dashboard/api/ramonConteudoTeses.js`, `app/javascript/dashboard/routes/dashboard/ramon/components/temas/TesesConteudo.vue`, `app/javascript/dashboard/routes/dashboard/ramon/components/temas/specs/TesesConteudo.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/pages/Temas.vue` (monta `<TesesConteudo />` no topo, antes da fila), `i18n/locale/en/ramon.json`, `i18n/locale/pt_BR/ramon.json`

**Interfaces:**
- Consumes: API da Task 1 (`index` → `{payload, pode_editar}`, `create`, `update`, `destroy`).
- Produces: `RamonConteudoTesesAPI` com `lista()`, `criar(dados)`, `atualizar(id, dados)`, `remover(id)` (mesmo formato de `ramonTemas.js`).

- [ ] **Step 1: testes que falham** em `TesesConteudo.spec.js` (API mockada):
  - lista as teses com nome, foco, peso e estado; mostra `RAMON.TEMAS.TESES.SOMA` com a soma dos pesos **ativos**;
  - soma ≠ 100 → `[data-testid="teses-soma-aviso"]` visível; = 100 → ausente;
  - `pode_editar: false` → sem `[data-testid="tese-adicionar"]`, campos desabilitados;
  - adicionar chama `criar` com `{ nome, foco, peso }` e recarrega; editar o peso (blur/change) chama `atualizar(id, { peso })`; desligar chama `atualizar(id, { ativa: false })`; remover pede confirmação (`ConfirmModal`) e chama `remover(id)`;
  - lista vazia → `RAMON.TEMAS.TESES.VAZIO`;
  - erro da API → `useAlert` com a mensagem do servidor (`mensagemErro`).
- [ ] **Step 2:** `npx vitest run <spec>` → FAIL.
- [ ] **Step 3: implementar** no estilo de `Temas.vue` (CARTAO/CAMPO/ROTULO/AVISO/TOM de `helpers/ui`, `Button` de `components-next`, `ConfirmModal`).
- [ ] **Step 4:** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon` PASS; eslint limpo; script que confere as chaves novas em en e pt_BR sem `@`.
- [ ] **Step 5: commit** `feat(conteudo): tela de teses do conteúdo em Temas`.

---

## Depois do merge e do deploy (controlador)

1. Migração na VPS (`rails db:migrate`) no deploy.
2. Semear a lista inicial (rails runner) com a tabela do spec (pesos 40/25/20/5/5/5).
3. Refazer as opções de janeiro a março com a régua (revisora + script: reprovar com a nota "Trocada pela régua de teses (07/12)" e criar substitutas do acervo); roteiros dos Reels idem.
4. PR do motor: varredura lê `teses` e manda 3 opções por horário (`aceita_opcao`).
