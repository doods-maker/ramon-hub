# Comentários do Instagram no hub (aba Marketing › Comentários) + comentário→DM

Aprovado pelo Eduardo em 08/12/2026.

## Por quê

Comentário com dúvida costuma ser lead; hoje só se vê pelo app. O Eduardo quer ler e responder pelo hub e
levar quem pede para o Direct, onde a IA da caixa do Instagram continua. Comentário NÃO vira conversa na caixa
de entrada (decisão dele: conversa só nasce no Direct; a caixa da equipe não pode encher de ruído).

## Fatos da Meta (doc "Private Replies" + "Comment moderation", Instagram API with Instagram Login)

- Host `graph.instagram.com`, token = `RAMON_IG_PUBLISH_TOKEN` (GlobalConfig), permissão
  `instagram_business_manage_comments`.
- Ler: `GET /{media_id}/comments?fields=id,text,username,timestamp,hidden,replies{id,username,text,timestamp}`.
- Responder em público: `POST /{comment_id}/replies` com `message`.
- Esconder/mostrar: `POST /{comment_id}` com `hide=true|false`.
- DM ao comentarista ("private reply"): `POST /me/messages` JSON `{recipient:{comment_id}, message:{text}}`.
  **Uma** por comentário, até **7 dias** depois do comentário; seguir só se a pessoa responder (aí vira conversa
  na caixa do Instagram, que o hub já trata).
- Webhook `comments` e DM a quem não é do app exigem o app RA CRM **publicado** (hoje não está) → leitura por
  **varredura a cada 5 min**; DM automática fica pronta e **desligada** (`RAMON_IG_DM_AUTO`, padrão `off`).

## O que entra

1. **Varredura** (`Ramon::IgComentariosJob`, `*/5 * * * *`, fila `scheduled_jobs`): sem token → não faz nada.
   Lê os comentários dos últimos 30 posts da conta e grava/atualiza por id do comentário (idempotente).
   Conta = `RAMON_CONTEUDO_ACCOUNT_ID` (sem ela, não faz nada). Comentário que já tem resposta do próprio
   perfil (username de `GET /me?fields=username`) conta como respondido.
2. **Tela** Marketing › Comentários (só admin): mais novos primeiro, miniatura do post (link), @autor, texto,
   data; filtro "sem resposta" (padrão) / "todos"; contador de sem resposta no topo da página.
   Por comentário: caixa de texto + **Responder** (público) e **Mandar no Direct** (privado, some depois de usado
   ou passados 7 dias); **Esconder/Mostrar**.
3. **Regras comentário→DM** (mesma tela, bloco "Respostas automáticas no Direct"): palavra-chave + texto da DM +
   liga/desliga (ligar = o "aprovado" do Eduardo para aquele texto; nasce desligada). Na varredura, comentário
   novo (≤ 7 dias, sem DM) que contém a palavra (sem acento, sem caixa) de uma regra ligada recebe a DM —
   **só com `RAMON_IG_DM_AUTO=on`**. A tela mostra se a chave geral está desligada.

"Sem resposta" = não escondido, sem resposta pública nossa e sem DM enviada.

## Decisões minhas (podem ser corrigidas)

- O contador fica no topo da aba, não no menu (o menu da Intranet não tem contador hoje; dá para pôr depois).
- Erro da Meta numa ação vira aviso na tela; na varredura, erro num post não para os outros.
- Sem paginação: últimos 30 posts × até 50 comentários; a tela lista os 200 mais novos do filtro.

## Anti-objetivos

- Nada responde, esconde ou manda DM sem clique do Eduardo, exceto a regra que ele ligou E a chave geral ligada.
- Claude nunca digita token. Comentário não cria conversa nem lead.
