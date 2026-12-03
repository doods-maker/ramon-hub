# Conteúdo: Reels, Trial Reels, Story de chamada e "Publicada fora do hub" — Implementation Plan (PR 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o quadro de Conteúdo aceita Reel, Trial Reel e o story de chamada 9:16, registra post publicado fora do hub e abre leitura para o time `advogados`.

**Architecture:** `Peca` continua sendo o único módulo de peça; story é linha filha (`mae_id`) que herda o horário da mãe (+30 min) por métodos do próprio modelo (`agendar!`, `cancelar_agendamento!`, `marcar_publicada!`), e o controller só delega. `Ramon::InstagramPublisher` mantém a interface (`publicar`, `metricas`, `permalink`) e escolhe o contêiner pelo tipo.

**Tech Stack:** Rails 7 (fork Chatwoot 4.15.1), RSpec + WebMock, Vue 3 `<script setup>` + Vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-03-marketing-conteudo-final-design.md` (§3.1–3.3, §5 PR 1, §6 BD1–BD5)

## Global Constraints

- Sem Ruby local: RSpec/rubocop só no CI e em `rubocop-vps`; Vitest e ESLint rodam local (`npx vitest run <dir>`, `npx eslint <arquivos>`).
- RuboCop até 150 colunas. Vue: Composition API, eventos camelCase, só Tailwind, sem string solta (i18n em `en.json` **e** `pt_BR/ramon.json`, como o resto de `RAMON.CONTEUDO`).
- Story: `media_type=STORIES`, **sem** `caption` e **sem** `collaborators`. Reel: `media_type=REELS`, `video_url`, `cover_url`, `share_to_feed=true`. Trial: `trial_params={"graduation_strategy":"SS_PERFORMANCE"}`.
- Story agenda em **mãe + 30 min**. Grade: **seg–sex 12h00** America/Sao_Paulo.
- Nada da Meta liga neste PR (token vazio, `RAMON_IG_INSIGHTS` off).
- `db/schema.rb` editado à mão junto da migração (padrão dos PRs sem Ruby local); o CI confirma.
- Spec com guard enterprise não roda no CI; nada aqui é enterprise.

## Review Focus

1. **Reenvio do mesmo Reel** depois de agendado/publicado → 409, nunca troca o vídeo de algo no ar (teste na Task 4).
2. **Mãe agendada sem story** (story ainda não montado ou já publicado) → agendar a mãe não pode falhar (teste na Task 1).
3. **"Publicada fora do hub" com link vazio ou que não é do Instagram** → 422 (teste na Task 5).
4. **Story nunca aparece como cartão** nem conta nas colunas do quadro (teste na Task 5 — index sem filhas).
5. **Advogada tenta agir** (aprovar, agendar, marcar publicada) → 401/403, só leitura (teste na Task 5).

---

### Task 1: Modelo — tipos novos, story filha e cascata de horário

**Files:**
- Create: `db/migrate/20261203100001_add_reel_story_to_ramon_pecas.rb`
- Modify: `db/schema.rb` (bloco `ramon_pecas` + índice + FK), `app/models/peca.rb`, `spec/factories/pecas.rb`
- Test: `spec/models/peca_spec.rb`

**Interfaces:**
- Produces: colunas `video_url:string`, `trial:boolean default false null false`, `publicado_fora:boolean default false null false`, `mae_id:bigint` (FK `ramon_pecas`, `on_delete: :cascade`, índice);
  `Peca::TIPOS = %w[carrossel estatico reel story]`; `Peca::STORY_DEPOIS = 30.minutes`;
  `belongs_to :mae, class_name: 'Peca', optional: true`; `has_one :story, -> { where(tipo: 'story') }, class_name: 'Peca', foreign_key: :mae_id, dependent: :destroy`;
  `scope :do_quadro, -> { where(mae_id: nil) }`;
  `#agendar!(quando, de: 'montado')`, `#cancelar_agendamento!`, `#marcar_publicada!(permalink)`, `#video?` (`video_url.present?`).
- Fábrica: traits `:reel` (tipo reel, status montado, `video_url`, `imagens: ['https://m/capa.jpg']`) e `:story` (tipo story, status montado, `imagens: ['https://m/story.jpg']`, `gancho` herdado).

- [ ] **Step 1: Testes que falham** (em `peca_spec.rb`):
  - `it 'aceita reel e story'` → `build(:peca, :reel)` e `build(:peca, :story, mae: create(:peca))` válidos; `build(:peca, tipo: 'video')` inválido.
  - `it 'agendar a mãe agenda o story montado 30 min depois'` → mãe montada + story montado; `mae.agendar!(t)` → mãe `agendado` em t, story `agendado` em `t + 30.minutes`.
  - `it 'agendar a mãe sem story ou com story não montado não falha'` → story `publicado`: `mae.agendar!(t)` passa, story continua `publicado`.
  - `it 'cancelar a mãe devolve o story para montado'` → os dois `montado`, `agendado_para` nil.
  - `it 'marcar_publicada leva mãe e story para publicado'` → mãe: `publicado`, `permalink` gravado, `publicado_fora` true, `ig_media_id` nil; story: `publicado`, `publicado_fora` true.
  - `it 'marcar_publicada recusa peça em pauta'` → status `rascunho` levanta `Peca::TransicaoInvalida`.
  - `it 'do_quadro não traz stories'`.
- [ ] **Step 2:** CI ainda não; conferir só que o arquivo carrega (`rubocop-vps` no spec). Esperado: falhariam por método inexistente.
- [ ] **Step 3: Implementar** migração, schema e modelo. `agendar!`/`cancelar_agendamento!`/`marcar_publicada!` rodam numa `transaction`, usam `transicionar!` na mãe e, no story, só transicionam se o story estiver no status de origem esperado (`montado` para agendar; `agendado` para cancelar; `montado`/`agendado`/`falhou` para publicada). `marcar_publicada!` vale de `%w[montado agendado falhou]`.
- [ ] **Step 4:** `rubocop-vps` nos arquivos → sem ofensas.
- [ ] **Step 5: Commit** `feat(conteudo): reel e story de chamada no modelo da peça`

### Task 2: Publicador — Reel, Trial Reel e Story

**Files:**
- Modify: `app/services/ramon/instagram_publisher.rb`
- Test: `spec/services/ramon/instagram_publisher_spec.rb`

**Interfaces:**
- Consumes: `Peca#video?`, `Peca#trial`, `tipo`.
- Produces: `publicar` igual; constante `PRAZO = { imagem: 300, video: 900 }` (s).

- [ ] **Step 1: Testes que falham:**
  - `it 'publica reel com capa, feed e colaborador'` → POST `me/media` com `media_type: 'REELS'`, `video_url`, `cover_url: imagens.first`, `share_to_feed: 'true'`, `collaborators: '["brendantunes"]'`; sem `trial_params`.
  - `it 'trial reel manda trial_params SS_PERFORMANCE'` → `trial_params: '{"graduation_strategy":"SS_PERFORMANCE"}'`.
  - `it 'story de imagem vai sem legenda e sem colaborador'` → body inclui `media_type: 'STORIES'`, `image_url`; `a_request` com `caption` ou `collaborators` **não** feito.
  - `it 'story de vídeo usa video_url'`.
- [ ] **Step 2:** conferir com `rubocop-vps`.
- [ ] **Step 3: Implementar** `container` por tipo (carrossel / estático / reel / story) e `aguardar(id, prazo)` com `PRAZO[:video]` quando `video?`.
- [ ] **Step 4:** `rubocop-vps` limpo.
- [ ] **Step 5: Commit** `feat(conteudo): publicador entende reel, trial reel e story`

### Task 3: Jobs — story sem barulho, métricas da peça publicada fora

**Files:**
- Modify: `app/jobs/ramon/publicar_pecas_job.rb`, `app/jobs/ramon/peca_metricas_job.rb`, `app/services/ramon/instagram_publisher.rb` (método `media_id_do_link(permalink)`)
- Test: `spec/jobs/ramon/publicar_pecas_job_spec.rb`, `spec/jobs/ramon/peca_metricas_job_spec.rb`, `spec/services/ramon/instagram_publisher_spec.rb`

**Interfaces:**
- Produces: `InstagramPublisher#media_id_do_link(permalink) -> String | nil` (GET `me/media` `fields=id,permalink` `limit=50`, casa o permalink sem a query string).

- [ ] **Step 1: Testes que falham:**
  - job: `it 'story publicado não vai ao Drive nem avisa no celular'` → sem `ConteudoDriveJob`, sem `NtfyPushJob`; falha de story **avisa** (`NtfyPushJob` enfileirado).
  - métricas: `it 'peça publicada fora descobre o id pelo link antes de ler'` → `RAMON_IG_INSIGHTS=on`, peça `publicado_fora` sem `ig_media_id` → grava `ig_media_id` e as métricas.
  - métricas: `it 'não lê story'`.
  - métricas usam `COALESCE(agendado_para, updated_at)` para a janela (peça fora do hub pode não ter `agendado_para`).
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): story sem aviso e métricas de post publicado fora do hub`

### Task 4: API pública — Reel do motor, story do worker, publicada pelo motor

**Files:**
- Modify: `app/controllers/public/api/v1/conteudo_controller.rb`, `config/routes.rb` (`patch 'conteudo/pecas/:slug/publicada', to: 'conteudo#publicada'`)
- Test: `spec/requests/public/api/v1/conteudo_spec.rb`

**Interfaces:**
- Consumes: Task 1.
- Produces (o PR 3 do motor usa):
  - `POST conteudo/pecas` com `tipo: 'reel'`, `video_url`, `capa`, `legenda`, `trial`, `story_imagem` → peça `montado` (`imagens: [capa]`) + story filha `montado`. Reenvio do mesmo slug: se `montado`, substitui `video_url`/`imagens`/`legenda`/story e responde 200; senão **409**.
  - `PATCH conteudo/pecas/:id/montada` aceita `story` (URL) opcional → cria/atualiza a story filha `montado`.
  - `PATCH conteudo/pecas/:slug/publicada` `{permalink}` → `marcar_publicada!`; 409 se a transição não vale.

- [ ] **Step 1: Testes que falham:** `cria reel pronto com story`, `reenvio do reel em Prontas substitui o vídeo`, `reenvio do reel agendado responde 409 e não muda nada`, `montada com story cria a filha`, `motor marca publicada pelo slug`, `carrossel sem story segue como antes`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): motor manda reel e story; avisa post publicado`

### Task 5: API da tela, grade seg–sex e leitura das advogadas

**Files:**
- Modify: `app/controllers/api/v1/accounts/ramon_conteudo_controller.rb`, `app/policies/peca_policy.rb`, `app/services/ramon/grade_conteudo.rb`, `config/routes.rb` (member `post :marcar_publicada`)
- Test: `spec/requests/api/v1/accounts/ramon_conteudo_spec.rb`, `spec/services/ramon/grade_conteudo_spec.rb`

**Interfaces:**
- Consumes: Task 1.
- Produces: `index` → `{ payload, token_ig, pode_editar }` só com `do_quadro`; `linha` += `video_url`, `trial`, `publicado_fora`; `detalhe` += `story: { id, status, imagem, video_url, agendado_para, permalink } | nil`;
  `POST /ramon_conteudo/:id/marcar_publicada {permalink}`; `agendar`/`publicar_agora`/`cancelar_agendamento` passam a chamar `agendar!`/`cancelar_agendamento!`;
  `PecaPolicy#index?/show?` = admin **ou** `Ramon::Papeis.membro?(account, user, Ramon::Papeis::JURIDICO)`; demais ações só admin.
  `GradeConteudo::SLOTS` = seg–sex (wday 1..5) 12h.

- [ ] **Step 1: Testes que falham:**
  - `advogada lista e vê o detalhe, com pode_editar false`; `advogada não aprova` (403/401 conforme o padrão do arquivo); `agente fora do time não acessa` (o teste atual continua).
  - `index não traz stories`; `detalhe traz o story da peça`.
  - `marca publicada fora do hub com link do Instagram`; `recusa link vazio ou fora de instagram.com` (422, regex `%r{\Ahttps://(www\.)?instagram\.com/}`).
  - `agendar leva o story junto`.
  - grade: atualizar os 4 testes para seg–sex (`sexta 9h sugere sexta 12h`; `sexta 13h sugere segunda 12h`).
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: Commit** `feat(conteudo): publicada fora do hub, grade seg-sex e leitura do jurídico`

### Task 6: Tela — Reel, story, "Publicada fora do hub", só leitura

**Files:**
- Modify: `app/javascript/dashboard/api/ramonConteudo.js` (`marcarPublicada(id, permalink)`), `pages/Conteudo.vue`, `components/conteudo/PecaPainel.vue`, `components/conteudo/PostPrevia.vue`, `helpers/navIntranet.js` (flag `soJuridico`), `ramon.routes.js` (rota `ramon_conteudo` com `['administrator', 'agent']`), i18n `en.json` + `pt_BR/ramon.json`, sidebar que chama `secoesIntranet` (passar `juridico`)
- Test: `pages/specs/Conteudo.spec.js`, `components/conteudo/specs/PostPrevia.spec.js` (criar se não existir), `helpers/specs/navIntranet.spec.js`

**Interfaces:**
- Consumes: Task 5 (`pode_editar`, `story`, `video_url`, `trial`).
- Produces: `secoesIntranet(isAdmin, painel = false, juridico = false)`; aba `ramon_conteudo` com `{ soJuridico: true }` (admin sempre vê; agente só se `juridico`).

- [ ] **Step 1: Testes que falham (Vitest):**
  - `Conteudo`: cartão de reel mostra capa 9:16 e selo "Reel" / "Trial Reel"; `pode_editar: false` → painel sem botões de ação (`peca-aprovar`, `agendar`, `publicar-agora`, `marcar-publicada` ausentes).
  - `PecaPainel`: em `montado`/`agendado`/`falhou` aparece o campo `marcar-publicada-link` + botão `marcar-publicada`, que chama `marcarPublicada(id, link)`; mostra a miniatura do story (`story-previa`) quando `peca.story`.
  - `PostPrevia`: com `video` renderiza `<video data-testid="video" controls>` 9:16 com `poster` = capa; sem `video` segue o carrossel.
  - `navIntranet`: agente com `juridico` vê Marketing › Conteúdo e não vê Tráfego/Custos; agente sem `juridico` não vê Marketing.
- [ ] **Step 2:** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon` → FAIL nos novos.
- [ ] **Step 3: Implementar.** Textos novos (pt_BR): "Reel", "Trial Reel", "Story de chamada (sai 30 min depois)", "Publicada fora do hub", "Link do post no Instagram", "Registrar".
- [ ] **Step 4:** Vitest verde + `npx eslint` nos arquivos tocados sem erro.
- [ ] **Step 5: Commit** `feat(conteudo): tela com reel, story de chamada e publicada fora do hub`

### Task 7: Entrega

- [ ] Doc `RAdvogados\comercial\docs\2026-12-03-conteudo-reels-entrega.md`: o que subiu, migração, smoke BD1–BD5 (spec §6), lembrete de que o worker só monta o story depois do PR 3.
- [ ] `mattpocock-skills:code-review` na branch inteira → corrigir → `mattpocock-skills:pr` para o corpo → PR → CI verde → merge (deploy por pacote, junto do PR 2).
