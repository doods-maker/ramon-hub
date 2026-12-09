# Facebook: a mesma peça do Instagram na Página do escritório

Aprovado pelo Eduardo em 08/12/2026 (formulário + "aprovado").

## Por quê

Várias redes é demanda próxima: Facebook primeiro (mesma conta Meta, mesmo app RA CRM, mesmo conteúdo), depois TikTok e
YouTube Shorts. O Facebook entra reaproveitando a peça aprovada do Planner, sem trabalho extra de pauta.

## O que ele decidiu

- **Caixinha por peça:** "Também no Facebook" na gaveta, marcada por padrão. Desmarcou → não vai.
- **Formatos:** carrossel, estático, Reel e Story. Reel acima de 90 s sai como vídeo comum.
- **Construir já, ligar depois:** a Página está sem dono (ele pede a propriedade no Meta Business, até 30 dias) e o app
  RA CRM não está publicado (post de app em desenvolvimento só aparece para quem tem papel no app). O código sobe
  desligado; liga quando ele colar `RAMON_FB_PAGE_ID` e `RAMON_FB_PAGE_TOKEN` no Super Admin (Claude não digita token).
- Pontos de teste aprovados (skill tdd): publicador, tarefa de publicar, gatilho depois do Instagram, rotas da gaveta,
  tela da gaveta.

## Como funciona

- Sai **logo depois** que a peça entra no ar no Instagram (gatilho em `PublicarPecasJob#pos_publicacao`), com a mesma
  arte e legenda. Colaborador não existe no Facebook: nomes ficam na legenda, sem convite.
- Story segue a caixinha da mãe.
- Falha no Facebook **nunca** mexe no status do Instagram. Falha vira "falhou" com motivo + push (ntfy), sem retry
  automático; a gaveta mostra "Tentar de novo".
- Grid, números e comentários seguem só do Instagram (fica para quando ele pedir).

## Abordagens

1. **Colunas na peça** (`fb_post_id`, `fb_status`…): menor diff, mas TikTok e YouTube repetiriam o molde.
2. **Tabela de destinos** `ramon_peca_destinos` (peça, rede, status, post_id, link, erro) — **escolhida (call do
   Claude)**: o Facebook entra nela agora e as próximas redes reaproveitam; o Instagram fica nas colunas atuais, sem
   mexer no que funciona.
3. Migrar o Instagram para a tabela também: arrisca a publicação que está no ar, sem ganho agora.

## Meta (doc conferida em 08/12 pelo MCP)

- Host `graph.facebook.com/v26.0`, token da Página (`pages_show_list`, `pages_read_engagement`, `pages_manage_posts`).
- Estático: `POST /{page}/photos` (url, message) → `post_id`.
- Carrossel: cada imagem `POST /{page}/photos` com `published=false` → `POST /{page}/feed` com `message` +
  `attached_media[i]={"media_fbid":id}`.
- Reel: `POST /{page}/video_reels upload_phase=start` → `POST rupload.facebook.com/video-upload/v26.0/{video_id}`
  (headers `Authorization: OAuth`, `file_url`) → `POST /{page}/video_reels upload_phase=finish video_state=PUBLISHED
  description` → status em `GET /{video_id}?fields=status`. Duração fora de 3–90 s = erro 1363128.
- Story: foto `published=false` → `POST /{page}/photo_stories photo_id` → `post_id`.
- Link: `GET /{id}?fields=permalink_url` (pode vir relativo).

## Fica para o construtor

Nomes internos, mensagens de erro e o polling do Reel (mesmo prazo do Instagram, 900 s).
