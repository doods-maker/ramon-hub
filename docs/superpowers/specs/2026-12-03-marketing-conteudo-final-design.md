# Marketing + Conteúdo — fechamento (Reels, Stories, Calendário 2027)

**03/12/2026** · Desenho fechado com o Eduardo em entrevista (7 blocos). Pesquisa de mercado:
`RAdvogados\comercial\docs\2026-12-03-pesquisa-grade-instagram-2027.md`.
Antecessores: `2026-10-02-conteudo-instagram-design.md` (quadro) e `2026-11-07-marketing-trafego-design.md` (Marketing).

## 1. Estado de partida (produção, 03/12)

- Quadro de Conteúdo no ar desde 03/10 (#172), **0 peças** até hoje: a rotina de pauta nunca
  recebeu `HUB_URL`/`RAMON_CONTEUDO_TOKEN`, o token de publicação está vazio e a última rodada foi em 09/11.
- Worker `conteudo-worker` no ar na VPS. Metabase de marketing ligado. Envs da Meta vazios.
- Reels saem pelo `motor-marketing/lib/publicar-ig.mjs` no PC, fora do hub.

## 2. Decisões

| Tema | Decisão |
|---|---|
| Formatos no quadro | carrossel, estático, **reel**, **trial reel**, **story de chamada** |
| Reel | O motor manda pronto (vídeo + capa + legenda) ao terminar a edição → nasce em **Prontas** |
| Trial reel | Reel com `trial_params` (só para não seguidores); corte alternativo do Reel da semana, 1/semana |
| Story | **Só a chamada 9:16**, montada pelo motor junto de cada peça, agendada para **30 min depois** do post-mãe. Nada da peça do feed vai ao story (Reel inclusive) |
| Publicação e desempenho | Prontos e **desligados até a Meta aprovar** (token vazio = botões travados, como hoje; `RAMON_IG_INSIGHTS` off) |
| Enquanto isso | Ação **"Publicada fora do hub"**: registra o link do post; o motor publica pelo PC e, no PR 3, avisa o hub sozinho |
| Notion | Continua espelhando (sem mudança). O hub já é o histórico visível |
| Acervo no Drive | Só o motor (`ConteudoDriveJob` fica sem `RAMON_DRIVE_POSTS_ID`, no-op) |
| Grade 2027 | 5 horários **seg–sex 12h**; 2 carrosséis + 2 Reels + 1 estático por semana em **rodízio** de dia; + 1 trial reel; story 12h30 todo dia útil |
| Calendário | Aba nova em Marketing; plano 2027 subido por arquivo (Claude) + edição na tela (marca "editado à mão") |
| Pauta 2027 | Sem tese âncora; pauta livre + datas comemorativas. Novidade legislativa importante → roteiro de Reel preparado na hora |
| Reel no Calendário | Mostra **só o tema** + **roteiro** (aprovado pelo Eduardo) + marca **gravado** |
| Acesso | Admin: tudo. **Time `advogados`**: lê Conteúdo e Calendário (sem ações). Demais agentes: nada |
| Aviso às advogadas | Nenhum por ora |
| Metas de conteúdo | Medir jan–mar/2027; metas em abril (fora deste desenho) |
| Rotina de pauta | Só religa com o Calendário 2027 aprovado e no ar |

## 3. Módulos e costuras

### 3.1 `Peca` (hub) — um módulo para todos os formatos

- `TIPOS` += `reel`, `story`. Trial reel = `reel` com `trial: true` (coluna boolean).
- Colunas novas: `video_url` (reel em vídeo), `trial` (bool, default false), `mae_id` (FK opcional
  para `ramon_pecas`: o story de chamada aponta para a peça que chama), `slot_id` (FK opcional para o slot do Calendário, PR 2).
- **Story é linha própria** (reaproveita a máquina de estados, a trava e a proteção contra post em dobro do
  `PublicarPecasJob`), mas **não aparece como cartão**: vive dentro do painel da mãe.
- Invariantes novas:
  - agendar a mãe para T agenda o story (se `montado`) para T + 30 min, na mesma transação;
    cancelar/voltar a mãe desfaz o story; publicar agora a mãe agenda o story para agora + 30 min.
  - `marcar_publicada!(permalink:)` vale de `montado`/`agendado`/`falhou` → `publicado` com `permalink`,
    `ig_media_id` vazio e `publicado_fora: true`; o story da mãe vai junto para `publicado` (sem link).
  - `refazer` (cards) só para carrossel/estático.

### 3.2 `Ramon::InstagramPublisher` — interface inalterada (`publicar`, `metricas`, `permalink`)

Por dentro escolhe o contêiner pelo tipo (doc IG User Media, lida em 03/12/2026, v27.0):
- `reel`: `media_type=REELS`, `video_url`, `cover_url` (= `imagens.first`), `caption`, `share_to_feed=true`,
  `collaborators`; trial → `trial_params={"graduation_strategy":"SS_PERFORMANCE"}` (vira Reel normal sozinho se for bem).
- `story`: `media_type=STORIES` só com `image_url` (a chamada 9:16 é imagem montada pelo motor); **sem** `caption` e **sem** `collaborators` (a API recusa).
- Prazo do contêiner: imagem 5 min; vídeo 15 min (dentro dos 30 min de `INTERROMPIDA`).
- Host segue `graph.instagram.com/v26.0` (v27 só se a Meta exigir).

### 3.3 `Ramon::GradeConteudo` — `proximo_horario(account, tipo:)`

Ordem: (1) slot livre do Calendário daquele formato (PR 2); (2) fallback seg–sex 12h. Story não usa a grade (herda da mãe).

### 3.4 Calendário (PR 2) — tabela `ramon_conteudo_slots`

`account_id`, `inicio` (datetime), `formato` (carrossel/estatico/reel/trial_reel), `tema`, `tese` (opcional),
`roteiro` (text), `roteiro_aprovado` (bool), `gravado` (bool), `novidade` (bool), `editado_a_mao` (bool).
Único por conta + `inicio` + `formato`.
- **Subir plano** (`.json` com os slots): substitui os slots **futuros**; se algum futuro foi editado à mão,
  responde 409 e a tela pergunta "Subir mesmo assim" (mesmo padrão das metas).
- Tela: mês em grade (seg–sex), cada dia com o slot planejado (formato + tema) e a peça real do dia
  (cartão do quadro: status, capa, link). Clique no slot → painel com tema/tese/formato editáveis,
  roteiro (texto) com "Aprovar roteiro" e "Gravado" — tudo **só admin**; advogadas veem o mesmo painel sem botões.
- Peça ↔ slot: a pauta da rotina traz `slot_id`; a sugestão de horário da peça é o `inicio` do slot.
- API pública (token do conteúdo) para a rotina:
  - `GET conteudo/calendario?de&ate` → slots + peças dos últimos 60 dias (gancho, tese, formato, status) — base anti-repetição no hub.
  - `POST conteudo/roteiros` `{slot_id?, tema, roteiro, novidade}` → grava o roteiro no slot indicado ou,
    com `novidade: true`, no próximo slot de Reel ainda sem gravação (marca `novidade`, roteiro não aprovado).
- Metabase: cartão "desempenho por formato × dia da semana" sobre as peças publicadas.

### 3.5 Motor (PR 3)

- `lib/hub-reel.mjs <pasta> --slot <id>`: confere o vídeo nas specs (≤300 MB, h264/hevc, 9:16), sobe mp4 + capa
  pelo caminho já provado (scp → `/opt/intranet-ramon/ig-media/<slug>/`), monta o story de chamada 9:16 e faz
  `POST conteudo/pecas` com `tipo: reel` (e `trial: true` no corte alternativo). Reenvio do mesmo slug substitui
  vídeo/capa/legenda enquanto a peça estiver em Prontas; depois disso o hub recusa (409).
- Template `story-chamada` (9:16, marca da banca, capa da peça + gancho, sem figurinha); o worker da VPS monta o
  story junto do carrossel/estático e devolve no `montada` (`story: <url>`).
- `publicar-ig.mjs --hub <slug>`: depois de publicar pelo PC, avisa o hub (`PATCH conteudo/pecas/:slug/publicada` com o permalink).
- `skills/scan.md`: lê o Calendário do hub (o que pautar e o que já saiu), segue os slots da semana, continua
  gravando no Notion, e redige roteiro para todo slot de Reel das próximas 2 semanas sem roteiro; novidade
  legislativa importante → `POST conteudo/roteiros` com `novidade: true`.
- O worker da VPS precisa ser reimplantado depois do merge do motor (`git archive` → `/opt/conteudo-worker`).

## 4. Fora deste desenho

Stories com figurinha (API não suporta: ficam no app), lives, metas de conteúdo (abril/2027), puxar métricas de
stories, aviso às advogadas, cópia no Drive pelo hub, rodar Meta Ads.

## 5. Entregas

| PR | Repo | O quê |
|---|---|---|
| 1 | hub | Reel, trial reel, story de chamada, "Publicada fora do hub", grade seg–sex, prévia de vídeo |
| 2 | hub | Calendário (tabela, tela, subir plano, roteiro/gravado, leitura das advogadas, API da rotina, cartão Metabase) |
| 3 | motor | `hub-reel.mjs`, story de chamada no worker, `--hub` no publicador, `scan.md` seguindo o Calendário |
| 4 | — | Plano 2027 (`.json`) para aprovação → subir → envs da rotina → religar |

Todas com as skills do Matt (`tdd`, `codebase-design`, `code-review`, `pr`). Merge contínuo com CI verde; deploy por pacote.

## 6. Smoke (por seção, depois do deploy)

- **BD1** Reel de teste mandado pelo motor aparece em Prontas com capa 9:16 e prévia tocando o vídeo; o story de chamada aparece no painel.
- **BD2** "Publicada fora do hub" com um link → vai para Publicadas com "Ver no Instagram"; o story junto.
- **BD3** Agendar a peça → o story fica agendado 30 min depois; cancelar → os dois voltam.
- **BD4** Sem token: aviso âmbar e agendar/publicar travados (como hoje).
- **BD5** Advogada (time `advogados`) vê Conteúdo e Calendário sem botões; agente fora do time não vê Marketing.
- **BD6** Calendário: subir o plano, editar um slot (marca âmbar), subir de novo → pergunta; roteiro aprovado e "gravado".
