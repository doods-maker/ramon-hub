# "Virar post de blog" + "qual post trouxe lead" (hub)

Aprovado pelo Eduardo em 08/12/2026. Esta spec cobre a parte do **hub**; a rotina de quinta e o motor
(`doods-maker/motor-marketing`) ganham um PR próprio que consome a API daqui.

## 1. Virar post de blog

Por quê: carrossel aprovado vira artigo SEO no site (`ramonantonio-site`) sem o Eduardo pedir à mão.

- **Gaveta da peça** (Planner): carrossel com status fora de `rascunho`/`reprovado` mostra o botão
  **"Virar post de blog"** (só admin). Clicou → `blog_pedido_em` gravado; o botão vira "Blog pedido" e, quando a
  rotina devolver, **"Rascunho no site"** com o link do PR (`blog_url`). Desfazer o pedido enquanto não houver
  `blog_url` é permitido (botão "Cancelar pedido").
- **API pública** (mesmo token da rotina, `Public::Api::V1::ConteudoController`):
  - `GET conteudo/blogs` → peças com `blog_pedido_em` e sem `blog_url`, com o que o artigo precisa:
    `{ slug, gancho, tese, legenda, conteudo, imagens, permalink, blog_pedido_em }` (conteudo = os cards do carrossel,
    como já guardado; os dois últimos ajudam o artigo a citar o post e a ordenar).
  - `PATCH conteudo/pecas/:slug/blog` com `{ url }` → grava `blog_url` e `blog_feito_em` (204); pedido cancelado no meio do caminho → 409, a rotina pula.
- Nada publica no site: a rotina abre PR com `draft: true`; o Eduardo revisa e publica.

## 2. Qual post trouxe lead (só sinais automáticos, sem UTM)

- **Comentário→Direct:** a resposta da Meta ao `POST me/messages` traz `recipient_id` (IGSID). Gravar em
  `ramon_ig_comentarios.dm_recipient_id`. Quando chega mensagem de um contato do Instagram cujo
  `contact_inbox.source_id` = `dm_recipient_id` de um comentário com DM, o lead da conversa recebe a origem.
- **Direct que responde story nosso:** a mensagem já guarda `content_attributes.story_id` (+ `story_url`).
- **Direct que compartilha post:** o builder do Instagram hoje perde o id do post. Passar a guardar
  `payload.ig_post_media_id` em `content_attributes.ig_post_media_id` (e o link em `external_url`, como hoje).
  Só conta se o post for **nosso** (id entre os ids dos nossos posts: peças com `ig_media_id`, comentários
  `media_id`, ou presente no feed em cache do `Ramon::InstagramFeed`).
- **Gravação:** `lead.custom_attributes['instagram_post'] = { media_id, url, via: 'comentario'|'story'|'post' }`,
  só na primeira vez (não sobrescreve). Se `source` estiver vazio, `source = 'Instagram (post)'`. Ponto de entrada:
  `Ramon::LeadDaConversa.origem`, ao lado de `apply_meta_referral`.
- **Onde aparece:**
  - Painel do lead (`LeadPanelBody.vue`, perto de "Lead desde … via …"): linha **"Veio do post"** com link
    (`url` ou permalink) e o tipo (comentário / story / post compartilhado).
  - Grid do Planner: cada post real ganha `leads` (contagem de leads com aquele `media_id`), mostrado junto dos
    números (ícone de pessoa). Calculado no endpoint `ramon_planner/instagram`, fora do cache de 15 min.

## Anti-objetivos

- Não cria lead nem conversa a partir de comentário (só quando a pessoa responde no Direct, como já é).
- Post de terceiro compartilhado não vira origem.
- Nada vai ao site sem o Eduardo publicar.
