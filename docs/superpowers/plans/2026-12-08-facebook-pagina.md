# Facebook na Página do escritório — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a peça que vai ao ar no Instagram sai também na Página do Facebook (caixinha por peça, marcada por padrão), com status, link e "Tentar de novo" na gaveta.

**Architecture:** um módulo fundo `Ramon::FacebookPublisher` (interface: `conectado?`, `#publicar → post_id`, `#permalink(id)`) esconde os 4 fluxos da Graph API. Uma tabela `ramon_peca_destinos` guarda o estado de cada rede por peça (o Facebook é a 1ª linha; TikTok/YouTube depois). `Ramon::PublicarFacebookJob` é dono do ciclo do destino (publicando → publicado/falhou, nunca em dobro). O gatilho fica em `PublicarPecasJob#pos_publicacao`.

**Tech Stack:** Rails 7.1, Net::HTTP, WebMock/RSpec, Vue 3 `<script setup>`, vitest, vue-i18n (en + pt_BR `ramon.json`).

**Spec:** `docs/superpowers/specs/2026-12-08-facebook-pagina-design.md`

## Global Constraints

- Host `https://graph.facebook.com/v26.0`; upload de vídeo em `https://rupload.facebook.com/video-upload/v26.0/{video_id}`.
- Config no Super Admin (aba `facebook` de `SuperAdmin::AppConfigsController#allowed_configs`): `RAMON_FB_PAGE_ID` (texto) e `RAMON_FB_PAGE_TOKEN` (`type: secret`). Sem os dois = desligado, nada é enviado.
- Falha no Facebook nunca altera `status`, `erro` ou `ig_media_id` da peça.
- Sem retry automático: falha vira `falhou` + `Ramon::NtfyPushJob`.
- Story segue `tambem_facebook` da mãe.
- Migração nova → `db/schema.rb` editado à mão (versão `2026_12_08_400001`), o CI valida.
- Lint: `rubocop-vps <arquivos>` (linha ≤150) e eslint pelo `node_modules`; i18n em `en` **e** `pt_BR` `ramon.json`.
- Commits Conventional com os trailers `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01GsKQeh87XHRo6Hs52DZK9x`.
- Testes só nos 5 pontos aprovados (um por tarefa); mock só na fronteira da Meta (WebMock), nunca nos nossos módulos.

## Review Focus

1. Reel acima de 90 s: a Meta recusa no processamento (erro 1363128) → cai para `POST /{page}/videos` uma vez; nunca dois posts.
2. Worker morto no meio: destino fica `publicando`; "Tentar de novo" só libera depois de 30 min (senão posta em dobro).
3. Peça marcada "publicada à mão" (`publicado_fora`) não dispara Facebook (não passa por `pos_publicacao`) — conferir que continua assim.
4. Caixinha desmarcada depois de publicado no Facebook: a rota recusa (409), não "despublica".
5. `permalink_url` relativo (`/reel/123`) vira `https://www.facebook.com/reel/123`.

---

### Task 1: Publicador do Facebook (ponto de teste 1)

**Files:**
- Create: `app/services/ramon/facebook_publisher.rb`
- Modify: `config/installation_config.yml` (após `RAMON_IG_PUBLISH_TOKEN`), `app/controllers/super_admin/app_configs_controller.rb:42` (aba `facebook`)
- Test: `spec/services/ramon/facebook_publisher_spec.rb`

**Interfaces:**
- Produces: `Ramon::FacebookPublisher.conectado? → Boolean`; `Ramon::FacebookPublisher.new(peca, token: GlobalConfigService.load('RAMON_FB_PAGE_TOKEN', nil), page_id: GlobalConfigService.load('RAMON_FB_PAGE_ID', nil), espera: 5)`; `#publicar → String` (post id; para Reel/vídeo, o `video_id`); `#permalink(id) → String | nil` (nunca levanta); `Ramon::FacebookPublisher::Erro < StandardError`.

- [ ] **Step 1: testes que falham** (WebMock, `pub = described_class.new(peca, token: 'tk', page_id: 'PG', espera: 0)`):
  - `estático: POST PG/photos com url + message e devolve post_id` — stub `photos` com `url: 'https://m/1.jpg', message: 'L'` → `{id:'f1', post_id:'PG_9'}`; `expect(pub.publicar).to eq 'PG_9'`.
  - `carrossel: fotos published=false e feed com attached_media na ordem` — 2 stubs `photos` com `published: 'false'` → `f1`, `f2`; stub `feed` com `message` e `'attached_media[0]' => '{"media_fbid":"f1"}'`, `'attached_media[1]' => '{"media_fbid":"f2"}'` → `{id:'PG_7'}`; devolve `'PG_7'`.
  - `story: foto published=false e photo_stories` → devolve o `post_id` de `photo_stories`; nenhuma chamada a `feed`.
  - `reel: start, rupload com file_url, finish PUBLISHED e espera publishing_phase completed` — `video_reels` start → `{video_id:'v1'}`; `rupload…/v1` com headers `Authorization: 'OAuth tk'`, `file_url: peca.video_url` → `{success:true}`; finish com `upload_phase: 'finish', video_state: 'PUBLISHED', description: legenda`; `GET v1?fields=status` → 1º `in_progress`, 2º `publishing_phase.status = 'complete'`; devolve `'v1'`.
  - `reel com erro de processamento cai para vídeo comum uma vez` — status com `processing_phase.error.message` → `POST PG/videos` com `file_url` + `description` → `{id:'v2'}`; devolve `'v2'`; `videos` chamado exatamente 1 vez.
  - `erro da Meta vira Erro com a mensagem` (HTTP 400 `{error:{message:'Sem permissão'}}` → `raise_error(described_class::Erro, /Sem permissão/)`).
  - `permalink relativo ganha o domínio` (`{permalink_url:'/reel/1'}` → `'https://www.facebook.com/reel/1'`) e `permalink com erro devolve nil`.
  - `conectado? só com page id e token` (`GlobalConfigService.load` stubado nos dois casos).
- [ ] **Step 2:** rodar no CI (sem Ruby local) — o push da tarefa mostra vermelho antes do código; localmente só `rubocop-vps`.
- [ ] **Step 3: implementar** espelhando `Ramon::InstagramPublisher` (prazos `ABRIR`/`LER`, `responder` com mensagem da Meta, `aguardar` por relógio monotônico com prazo 900 s para vídeo). `ponytail:` no fallback do Reel (qualquer erro de processamento cai para `/videos`, que falha de novo se o problema não for duração). Config: `RAMON_FB_PAGE_ID` (`locked: false`) e `RAMON_FB_PAGE_TOKEN` (`locked: false`, `type: secret`, descrição "Token da Página (Graph Explorer → token de longa duração da Página). Não vence.").
- [ ] **Step 4:** `rubocop-vps app/services/ramon/facebook_publisher.rb spec/services/ramon/facebook_publisher_spec.rb config/…` limpo.
- [ ] **Step 5: commit** `feat(conteudo): publicador da Página do Facebook`.

### Task 2: Destinos + tarefa de publicar no Facebook (ponto de teste 2)

**Files:**
- Create: `db/migrate/20261208400001_create_ramon_peca_destinos.rb`, `app/models/peca_destino.rb`, `app/jobs/ramon/publicar_facebook_job.rb`
- Modify: `db/schema.rb` (tabela nova + `t.boolean "tambem_facebook", default: true, null: false` em `ramon_pecas` + versão), `app/models/peca.rb` (`has_many :destinos, class_name: 'PecaDestino', dependent: :destroy`; `def facebook = destinos.find_by(rede: 'facebook')`)
- Test: `spec/jobs/ramon/publicar_facebook_job_spec.rb`, factory `:peca_destino` em `spec/factories/`

**Interfaces:**
- Consumes: Task 1 (`FacebookPublisher.new(peca)#publicar`, `#permalink`, `::Erro`).
- Produces: tabela `ramon_peca_destinos` (`peca_id` FK on_delete cascade, `rede` string, `status` string, `post_id`, `permalink`, `erro` text, `iniciado_em` datetime, timestamps, índice único `[peca_id, rede]`); `PecaDestino::STATUS = %w[publicando publicado falhou]`; `PecaDestino#parado? → Boolean` (`publicando` com `iniciado_em` < 30 min atrás); `Ramon::PublicarFacebookJob.perform_later(peca_id)`.

- [ ] **Step 1: testes que falham** (peça `estatico` publicada no IG, WebMock no fluxo estático da Task 1, config stubada):
  - `publica e grava publicado com post_id e link` → destino `facebook` `status: 'publicado', post_id: 'PG_9', permalink: 'https://www.facebook.com/…'`.
  - `não manda de novo com destino publicado` → nenhuma requisição a `graph.facebook.com`.
  - `não manda com destino publicando recente` (iniciado há 5 min) → nenhuma requisição; com `iniciado_em` 31 min atrás, manda.
  - `falha vira falhou com motivo e push, sem tocar na peça` → destino `falhou`, `erro` com a mensagem da Meta; `peca.reload` com `status`, `erro` e `ig_media_id` iguais aos de antes; `Ramon::NtfyPushJob` enfileirado.
  - `post_id gravado antes do erro do link = publicado` (link levanta → destino `publicado`).
- [ ] **Step 2:** vermelho no CI.
- [ ] **Step 3: implementar** o job: `destino.with_lock` decide (sai se `publicado` ou `publicando` não parado; senão `publicando` + `iniciado_em`); publica fora do lock; grava `post_id` no instante; depois `publicado` + `permalink` + `erro: nil`. `rescue StandardError` → `falhou` + push "Facebook falhou: <gancho>" (com `post_id` presente → `publicado`). `queue_as :scheduled_jobs`.
- [ ] **Step 4:** `rubocop-vps` nos arquivos.
- [ ] **Step 5: commit** `feat(conteudo): destinos por rede e tarefa de publicar no Facebook`.

### Task 3: Gatilho depois do Instagram (ponto de teste 3)

**Files:**
- Modify: `app/jobs/ramon/publicar_pecas_job.rb` (`pos_publicacao`, antes do `return if peca.story?`)
- Test: `spec/jobs/ramon/publicar_pecas_job_spec.rb`

**Interfaces:**
- Consumes: `Ramon::FacebookPublisher.conectado?`, `Ramon::PublicarFacebookJob`, `Peca#tambem_facebook`.

- [ ] **Step 1: testes que falham:**
  - `publicou no IG com caixinha e Página conectada → enfileira PublicarFacebookJob(peca.id)`.
  - `caixinha desmarcada → não enfileira`; `Página não conectada → não enfileira`.
  - `story segue a caixinha da mãe` (mãe `tambem_facebook: false` → story não enfileira).
- [ ] **Step 2:** vermelho no CI.
- [ ] **Step 3:** uma linha: `Ramon::PublicarFacebookJob.perform_later(peca.id) if (peca.mae || peca).tambem_facebook && Ramon::FacebookPublisher.conectado?`.
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: commit** `feat(conteudo): dispara o Facebook depois do Instagram`.

### Task 4: Rotas da gaveta (ponto de teste 4)

**Files:**
- Modify: `config/routes.rb` (membro de `ramon_conteudo`: `patch :facebook`, `post :facebook_tentar`), `app/controllers/api/v1/accounts/ramon_conteudo_controller.rb` (ações + `facebook_json` em `detalhe`), `app/policies/peca_policy.rb` (`facebook?`, `facebook_tentar?` só admin)
- Test: `spec/requests/api/v1/accounts/ramon_conteudo_spec.rb`

**Interfaces:**
- Produces: `detalhe[:facebook] = { ativo: Boolean, conectado: Boolean, status: 'publicando'|'publicado'|'falhou'|nil, permalink:, erro: }`; `PATCH …/ramon_conteudo/:id/facebook {ativo}` → `detalhe`; `POST …/ramon_conteudo/:id/facebook_tentar` → `detalhe` + job enfileirado.

- [ ] **Step 1: testes que falham:**
  - `GET show traz facebook com ativo true, conectado false e status nil` (peça nova, sem config).
  - `PATCH facebook ativo=false grava e devolve ativo false`; `com destino publicado → 409`.
  - `POST facebook_tentar com destino falhou → 200 e enfileira PublicarFacebookJob`; `sem destino falhou (ou publicando recente) → 422`.
  - `advogada (não admin) recebe 401/403 nas duas` (mesmo padrão dos testes de `tentar_de_novo` do arquivo).
- [ ] **Step 2:** vermelho no CI.
- [ ] **Step 3: implementar**; `facebook_tentar` aceita destino `falhou` ou `parado?`.
- [ ] **Step 4:** `rubocop-vps`.
- [ ] **Step 5: commit** `feat(conteudo): caixinha do Facebook e tentar de novo na API`.

### Task 5: Tela da gaveta (ponto de teste 5)

**Files:**
- Modify: `app/javascript/dashboard/api/ramonConteudo.js` (`facebook(id, ativo)`, `facebookTentar(id)`), `app/javascript/dashboard/routes/dashboard/ramon/components/conteudo/PecaPainel.vue` (seção nova antes do bloco do blog), `app/javascript/dashboard/i18n/locale/{en,pt_BR}/ramon.json` (`RAMON.CONTEUDO.FACEBOOK.*`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/pages/specs/PecaPainel.spec.js`

**Interfaces:**
- Consumes: `detalhe.facebook` (Task 4).

Textos pt_BR (exatos): `TAMBEM`: "Também no Facebook"; `NAO_CONECTADO`: "Facebook não conectado — nada vai para lá até colar a Página no Super Admin."; `PUBLICANDO`: "Facebook: publicando…"; `NO_AR`: "Facebook: no ar"; `VER_POST`: "ver post"; `FALHOU`: "Facebook falhou: {erro}"; `TENTAR`: "Tentar de novo no Facebook"; `CONFIRMAR_TENTAR`: "Tentar de novo no Facebook?"; `CONFIRMAR_TENTAR_MSG`: "Confira na Página se o post não está lá antes — se estiver, sai em dobro.".

- [ ] **Step 1: testes que falham** (`data-testid`):
  - `fb-caixinha` marcada quando `facebook.ativo`; clicar chama `facebook(id, false)`.
  - `fb-nao-conectado` aparece com `conectado: false`.
  - `fb-no-ar` com link `facebook.permalink` quando `status: 'publicado'`; caixinha desabilitada.
  - `fb-falhou` mostra o erro e `fb-tentar` abre o `ConfirmModal`; confirmar chama `facebookTentar(id)`.
  - sem `podeEditar`: sem caixinha clicável e sem `fb-tentar`.
- [ ] **Step 2:** `npx vitest run …/PecaPainel.spec.js` → FAIL.
- [ ] **Step 3: implementar** com `SECAO`/`AVISO` de `helpers/ui`, `agir()` e `pedirConfirmacao()` já existentes; checkbox nativo.
- [ ] **Step 4:** vitest PASS; eslint; resolução das chaves novas em en + pt_BR por script (`node -e` lendo os dois JSON); spec `equipeI18n` continua verde.
- [ ] **Step 5: commit** `feat(conteudo): Facebook na gaveta da peça`.

### Fechamento

- [ ] Revisão `mattpocock-skills:code-review` contra `origin/ramon` + este plano; corrigir.
- [ ] PR com `mattpocock-skills:pr` (prints claro/escuro da gaveta antes/depois); CI verde → merge → deploy com migração.
- [ ] Doc de entrega: linha #PR + smoke FB1 (gaveta mostra caixinha e "não conectado") e FB2–FB4 (depois do token: estático, carrossel, Reel/Story na Página; visíveis só a quem tem papel até publicar o app).
