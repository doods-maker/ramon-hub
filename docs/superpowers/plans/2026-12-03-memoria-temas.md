# Memória de temas no hub (Histórico de temas sai do Notion) — Implementation Plan (PR 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** o "Histórico de temas" (Já entregue + Fila de sugestões), que hoje só existe numa página do Notion, passa a viver no hub: tabela própria, aba **Temas** em Marketing, API para a rodada ler e gravar. O Notion recebe cópia até o Eduardo desligar.

**Architecture:** tabela `ramon_conteudo_temas` (modelo `ConteudoTema`) + serviço `Ramon::MemoriaTemas` (consulta, registro idempotente, importação). Controllers só delegam. A rodada do motor (`skills/scan.md` passos 2 e 10) troca a leitura/gravação do Notion pelo hub (`lib/hub-api.mjs`), mantendo a gravação no Notion como cópia.

**Tech Stack:** Rails 7 (fork Chatwoot), RSpec, Vue 3 + Vitest; motor Node 22 ESM.

**Decisão:** Eduardo, 03/12/2026 ("Sim, trazer agora"). Contexto: `docs/superpowers/specs/2026-12-03-marketing-conteudo-final-design.md` (§2 Notion).

## Global Constraints

- Sem Ruby local: RSpec só no CI; `rubocop-vps` limpo; Vitest com config temporária (`server.fs.strict=false`, apagada antes do commit); eslint.
- `tipo` ∈ `entregue` | `fila`. Entregue: `data` (date) obrigatória, `formato` (texto livre: carrossel, estático, vídeo, reel…), `tese` (slug), `texto` (gancho/nota). Fila: `texto` obrigatório, `tese` opcional, `status` ∈ `aguardando-fato` | `pronto-para-pauta`.
- **Idempotência:** coluna `chave` = SHA1 de `tipo|data|tese|texto` normalizado (strip + espaços colapsados); índice único `[account_id, chave]`. Reenviar a mesma linha não duplica.
- `origem` ∈ `notion` | `rotina` | `hub` (tela).
- Acesso: admin edita a fila; time `advogados` lê; demais agentes nada. API pública com o token do conteúdo (mesmo `X-Conteudo-Token`).
- Janela padrão da consulta: entregues dos últimos **60 dias** + fila inteira.

## Review Focus

1. **Mesma linha importada duas vezes** (Notion + rotina) → não duplica (Task 1).
2. **Rodada remove item da fila que já não existe** → ignora, não falha (Task 1).
3. **Hub fora do ar na rodada** → a rodada não roda (regra antiga do Notion vale para o hub) (Task 3).
4. **Fila com texto vazio ou status inválido** → 422 claro (Task 1).
5. **Advogada tenta editar a fila** → não autorizado (Task 1).

---

### Task 1: Backend (tabela, serviço, APIs)

**Files:** Create `db/migrate/20261203400001_create_ramon_conteudo_temas.rb`, `app/models/conteudo_tema.rb`, `app/services/ramon/memoria_temas.rb`, `app/controllers/api/v1/accounts/ramon_temas_controller.rb`, `app/policies/conteudo_tema_policy.rb`, specs (`spec/models/conteudo_tema_spec.rb`, `spec/services/ramon/memoria_temas_spec.rb`, `spec/requests/api/v1/accounts/ramon_temas_spec.rb`, extend `spec/requests/public/api/v1/conteudo_spec.rb`), factory. Modify `db/schema.rb`, `app/models/account.rb` (`has_many :conteudo_temas`), `app/controllers/public/api/v1/conteudo_controller.rb`, `config/routes.rb`, `docs/FORK-PONTOS-DE-REGISTRO.md`.

**Interfaces (Produces):**
- Tabela: `account_id` FK cascade, `tipo` not null, `data` date, `formato` string, `tese` string, `texto` text not null, `status` string, `origem` string not null default `hub`, `chave` string not null, timestamps; índices `[account_id, chave]` único, `[account_id, tipo, data]`.
- `Ramon::MemoriaTemas` (module_function, `Erro`):
  - `consulta(account, dias: 60) -> { entregues: [...], fila: [...] }` (entregues com `data >= hoje-dias` BRT, mais recentes primeiro; fila mais recente primeiro).
  - `registrar(account, entregues: [], fila_add: [], fila_remove: [], origem:) -> { gravados:, removidos: }` — upsert por `chave`; `fila_add` aceita string ou `{texto, tese, status}`; `fila_remove` = ids (os inexistentes ou de outra conta são ignorados); valida antes de gravar (`Erro` com mensagem clara), tudo numa transação.
- API pública: `GET conteudo/temas?dias=60` → `consulta`; `POST conteudo/temas {entregues, fila_add, fila_remove}` → `registrar(origem: 'rotina')` (201 `{gravados, removidos}`; `Erro` → 422).
- API da conta: `GET ramon_temas?dias=120` → `consulta` + `pode_editar`; `POST ramon_temas {texto, tese, status}` (fila, `origem: 'hub'`); `PATCH ramon_temas/:id {texto, tese, status}` (só fila); `DELETE ramon_temas/:id` (só fila). Policy: `index?` admin ou time `advogados`; demais só admin.

- [ ] Specs primeiro (idempotência, janela de 60 dias em BRT, remover inexistente ignora, validação 422, advogada lê e não edita, token errado 401) → código → `rubocop-vps` → commit `feat(conteudo): memória de temas no hub`.

### Task 2: Aba Temas

**Files:** Create `app/javascript/dashboard/api/ramonTemas.js`, `routes/dashboard/ramon/pages/Temas.vue`, spec `pages/specs/Temas.spec.js`. Modify `ramon.routes.js` (rota `ramon_marketing_temas`, `['administrator','agent']`), `helpers/navIntranet.js` (aba `TEMAS` com `soJuridico`, depois de Calendário), i18n en + pt_BR (`RAMON.TEMAS`), `helpers/specs/navIntranet.spec.js`.

**Interfaces:** duas colunas — **Fila de sugestões** (editor: adicionar, editar texto/tese/status, remover; selo âmbar "Aguardando fato" / verde "Pronto para pauta") e **Já entregue** (lista `data · formato · tese · texto`, busca por texto/tese, filtro de período 60/120/365 dias via `dias`). Leitura (advogada): mesmas listas sem botões.

- [ ] Vitest primeiro → código → Vitest + eslint → commit `feat(conteudo): aba Temas`.

### Task 3: Motor lê e grava a memória no hub (repo motor-marketing)

**Files:** Modify `lib/hub-api.mjs` (`temas({ dias })`, `registrarTemas({ entregues, filaAdd, filaRemove })`; CLI `temas [dias]`, `temas-registrar <arquivo.json>`), `test/hub-api.test.mjs`, `skills/scan.md` (passo 2: ler do hub — `node lib/hub-api.mjs temas 60`; sem acesso ao hub → NÃO RODA; passo 10: gravar no hub com `temas-registrar` e **também** no Notion como cópia "até o Eduardo desligar"), `CLAUDE.md` (Notion: o Histórico de temas virou cópia; a fonte é o hub).

- [ ] Testes primeiro → código → `node --test` → commit `feat(hub): rodada usa a memória de temas do hub` → PR no motor.

### Task 4: Importação (controlador)

- [ ] `comercial\docs\memoria-temas\entregues-notion.json` (541 linhas, jun–dez/26, extraídas da página do Notion) + `fila-limpa.json` (síntese da fila pendente em 02/12) → `Ramon::MemoriaTemas.registrar(origem: 'notion')` via rails runner na VPS depois do deploy. Reimportável (idempotente); repetir depois da última rodada antiga (sex 04/12) para pegar o que ela gravar.
