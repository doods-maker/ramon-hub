# Grid do Planner: próximos horários sobre o feed real do Instagram

Aprovado pelo Eduardo em 08/12/2026 (opção B + "números no Grid").

## Por quê

O Grid hoje só mostra peças aprovadas/publicadas pelo hub. Todas as opções de jan–mar ainda são rascunho
e o hub nunca publicou, então o Grid fica vazio. O Eduardo quer ver **como o feed está hoje** e as
**prévias que vêm**, lado a lado, para decidir ordem e ritmo antes de aprovar.

## O que muda

- **Próximos horários (dia ≥ hoje), tracejados, em cima:**
  - horário com rascunho → gancho da opção 1 + selo "N opções" (quando 2+); clicar abre a gaveta da peça;
  - horário com peça em andamento/agendada → como hoje (capa, tracejada);
  - horário sem peça → tema + selo do roteiro (`TituloSlot`); sem tema → quadrado em branco com o formato;
    clicar abre o horário;
  - fora: Trial Reel e Story (não aparecem no feed).
- **Embaixo, os últimos 30 posts reais** (`GET graph.instagram.com/me/media`), capa + data, clique abre o post,
  com **curtidas, comentários, alcance e salvamentos**. Cache de 15 min (lista) e 6 h (números por post).
- Post publicado pelo hub que também veio do feed aparece uma vez (permalink normalizado); fica o cartão do hub
  (abre a gaveta) com os números do feed.
- **Sem token** (`RAMON_IG_PUBLISH_TOKEN` vazio): faixa "Instagram não conectado" + os publicados pelo hub como hoje.
  Erro da Meta: faixa com o motivo; o resto do Grid funciona.

## Decisões minhas (podem ser corrigidas)

- Números por post vêm da própria leitura do feed (insights por post), não do `PecaMetricasJob`; o job segue
  como está (`RAMON_IG_INSIGHTS`). Erro de insights num post = post sem números, nunca quebra a lista.
- Endpoint `GET ramon_planner/instagram`, mesma permissão de leitura do Planner (advogadas também veem).
- Reaproveita o cliente do `Ramon::InstagramPublisher` (mesmo token, mesmo tratamento de erro).

## Anti-objetivos

- Nada aprova, agenda ou publica a partir do Grid. Token nunca é digitado pelo Claude.
