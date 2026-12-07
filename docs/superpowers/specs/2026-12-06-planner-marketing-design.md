# Planner do Marketing — desenho

Data: 06/12/2026 · Autor: Claude (brainstorming com o Eduardo) · Status: rascunho para aprovação

Base: pesquisa `comercial\reports\Planner de conteúdo para o hub.md` (TryPost = referência de formato, BrightBean = modelo
de dados) e mockup aprovado (Opção A) `comercial\docs\mockups\2026-12-06-planner-a-b\planner.html`.
Desenhos anteriores que continuam valendo: `2026-10-02-conteudo-instagram-design.md`, `2026-12-03-marketing-conteudo-final-design.md`.

## 1. Intenção

Transformar as abas Conteúdo (quadro) e Calendário (mês) num **planner de verdade, numa tela só**, antes da grade de
janeiro/2027. O mês tem que mostrar **o que falta produzir** (não só o que existe), a equipe revisa sem sair do fluxo, e o
agente de IA trabalha dentro das mesmas regras. Objetivo de 2027: autoridade, seguidores e venda orgânica — o planner
serve à grade decidida em 03/12 (seg–sex 12h, 2 carrosséis + 2 Reels + 1 estático, rodízio de formato por dia, 1 Trial Reel
por semana, Story de chamada 12h30).

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos (pacotes 1, 2 e 5 completos, decisão do Eduardo 06/12):**
- P1 — a grade que se preenche: buracos visíveis, faixa de fila acabando, datas comemorativas, visões mês/semana/lista,
  painel "Sem data" com arrastar para o horário, Stories 12h30 visíveis e contando na fila.
- P2 — revisão sem atrito: quadro com contador e aprovar no cartão, notas por peça com @, link de revisão pelo WhatsApp
  (sem login, só comentário), comparação de versões, prévia do grid do Instagram, tudo usável no celular pelo Eduardo.
- P5 — ferramentas do planner no MCP do hub para o agente.

**Não-objetivos (ficam para depois):** Trial Reel/capa/colaborador novos no publicador e métricas de volta no cartão
(pacotes 3 e 4 — a publicação e as métricas seguem DESLIGADAS até a Meta aprovar, decisão de 03/12); mapa de melhor
horário; campanhas com meta; reciclagem automática; IA de legenda no editor (o motor faz); multi-rede.

**Anti-objetivos (fracasso mesmo que funcione):**
- Qualquer caminho que **aprove, agende ou publique sem o clique do Eduardo** (link sem login, agente MCP, arrastar).
- Post em dobro. Toda mudança de status continua passando por `Peca#transicionar!` (trava + origem).
- Copiar código de projeto AGPL (TryPost, BrightBean, Postiz): só o formato.
- Quebrar o que já está no ar: rotina do motor (API `conteudo/*`), worker de montagem, `PublicarPecasJob`, Notion espelho.

## 3. Restrições

- Rails 7 + Vue 3 `<script setup>` + Tailwind, fork do Chatwoot (MIT). Visual do hub: branco/cinza-escuro #121212,
  destaque azul #2563EB, fundos coloridos sempre translúcidos, cartão 16px, cinza de texto 118 (`docs/regras-de-design.md`).
- Advogadas (time Jurídico) **leem** Calendário e Conteúdo; só administrador edita/aprova (`PecaPolicy`, `ConteudoSlotPolicy`).
- Celular: o planner precisa funcionar no celular do Eduardo (visão Lista + gaveta em tela cheia; campos 16px, toque 44px).
- Fuso `America/Sao_Paulo` (`Ramon::GradeConteudo::FUSO`).
- Skills do Matt em todo PR: `tdd`, `codebase-design`, `code-review`, `pr`.

## 4. Abordagens consideradas

| Abordagem | Troca | Decisão |
|---|---|---|
| **A. Estender o hub (Rails/Vue), uma tela "Planner"** | reescreve o formato do TryPost do nosso jeito; reaproveita peça, slot, temas, Equipe e MCP | **escolhida** (mockup Opção A, Eduardo 06/12) |
| B. Estender o hub mantendo as duas abas | mexe menos no que existe, mas o Eduardo alterna entre abas | descartada pelo Eduardo após o mockup |
| C. Rodar TryPost/Postiz ao lado | segundo calendário "oficial", outra pilha de servidores, mesmo gargalo da Meta, AGPL | descartada na pesquisa |

## 5. O que já existe (não reconstruir)

- `Peca` (`ramon_pecas`): estados `rascunho → aprovado → montando → montado → agendado → publicando → publicado`
  (+ `reprovado`, `falhou`), `slot_id`, story como linha filha (`mae_id`, +30 min), `transicionar!` com trava.
- `ConteudoSlot` (`ramon_conteudo_slots`): horário planejado por formato (`carrossel/estatico/reel/trial_reel`),
  tema/tese/roteiro/`roteiro_aprovado`/`gravado`/`novidade`/`editado_em`; importação do plano por JSON (409 se desfaz trabalho).
- `Ramon::GradeConteudo.sugestao(peca)`: slot da peça → próximo livre do formato → seg–sex 12h.
- `Ramon::CalendarioConteudo`: `mes`, `proximo_livre`, `gravar_roteiro`, `importar`.
- `ConteudoTema` tipo `fila` (aba Temas) = backlog de ideias. **O painel "Ideias" do planner mostra essa fila** (sem tabela nova).
- `Ramon::Equipe.conversa_1a1(account, a, b)`: chat interno com aviso. **É o canal de aviso das @menções.**
- MCP do hub: `Public::Api::V1::McpController` → `Ramon::AdvboxMcpService` (`TOOLS` + `executar`), token `RAMON_MCP_TOKEN`.

## 6. Módulos novos e costuras

Vocabulário: `codebase-design` (módulo, interface, costura, profundidade). Cada módulo abaixo é testado pela própria interface.

### 6.1 `Ramon::Planner` — a visão do período (módulo profundo, só leitura)

Interface: `Ramon::Planner.periodo(account, de:, ate:, agora: Time.current)` → Hash pronto para a tela:

```ruby
{
  dias: [ { data: Date, slots: [ { id:, inicio:, formato:, tema:, roteiro_aprovado:, gravado:, novidade:,
                                   peca: { id:, gancho:, status:, capa:, notas:, notas_novas:, story: { status: } } | nil,
                                   vazio: true|false } ],
            avulsas: [ peca_resumo ],   # peças do quadro com data nesse dia que não casaram com slot (ex.: postada às 18h, publicada fora)
            eventos: [ { id:, titulo: } ] } ],
  sem_data: [ peca_resumo ],        # do quadro, sem slot e sem agendado_para, status rascunho..montado
  ideias: [ { id:, texto:, tese: } ], # ConteudoTema.fila, status pronto-para-pauta primeiro
  fila: { dias_cobertos: Integer, ate: Date|nil, faltam: { 'carrossel' => n, ... }, aviso: true|false }
}
```

Regras escondidas atrás da interface (é aqui que mora a lógica, não na tela):
- **Peça do slot** = peça do quadro com `slot_id` do slot; senão, peça do quadro com `agendado_para == slot.inicio` e
  formato compatível (`Ramon::GradeConteudo.formato_da`); senão, peça do quadro com data (`Peca#quando`, mesma regra do
  `CalendarioConteudo.mes`: `agendado..publicado` + `falhou`) **no mesmo dia** e formato compatível. Uma peça aparece num slot só.
  Peça com data no dia que não casou com nenhum slot vai para `avulsas` do dia (a tela mostra como hoje o Calendário mostra).
- **Vazio** = slot sem peça, ou com peça `reprovado`.
- **Dia coberto** = todos os slots do dia têm peça em `montado..publicado` **e** cada peça (exceto Trial Reel e peça
  `publicado_fora`) tem story em `montado`, `agendado` ou `publicado` (Stories contam na fila — decisão 06/12).
  Peça em `aprovado`/`montando` ainda não cobre (o story nasce na montagem).
- **Dia sem nenhum slot planejado é pulado** na contagem (feriado, Carnaval, fim de semana: o plano decide onde há post).
  Se os próximos 10 dias úteis não têm **nenhum** slot, `fila.sem_plano: true` (a faixa diz "plano não subido").
- **Fila** = dias com slot cobertos **seguidos** a partir de hoje (hoje conta se o slot de hoje ainda não passou);
  `aviso: dias_cobertos < LIMITE_AVISO` com `LIMITE_AVISO = 5` (constante, `ponytail:` comment — calibrar).
  `faltam` conta slots vazios por formato nos próximos 10 dias úteis.
- Fuso de São Paulo para "dia".

Teste: `spec/services/ramon/planner_spec.rb` (casos: slot vazio, peça por slot_id, por horário exato, por mesmo dia + formato,
avulsa sem slot compatível, reprovada = vazio, story faltando quebra, aprovado não cobre, dia sem slot pulado,
sem_plano, hoje com slot já passado).

`Ramon::CalendarioConteudo.mes` passa a ser usado só pela API do motor (`conteudo/calendario`); a tela usa `Planner.periodo`.

### 6.2 `ConteudoEvento` — datas comemorativas

Tabela `ramon_conteudo_eventos`: `account_id`, `data` (date), `titulo` (string), `nota` (text, opcional),
`editado_em` (datetime). Único por conta + data + título.
- CRUD na tela (admin): criar/editar/apagar evento no dia.
- `Ramon::CalendarioConteudo.importar` aceita, além da lista de slots de hoje, um objeto `{ "slots": [...], "eventos": [...] }`.
  Eventos futuros são substituídos como os slots; editado à mão entra na mesma confirmação 409.

### 6.3 `PecaNota` + `Ramon::Notas` — notas com @

Tabela `ramon_peca_notas`: `account_id`, `peca_id` (FK opcional), `slot_id` (FK opcional), `user_id` (opcional), `autor_nome` (string; nome digitado no link),
`origem` (`hub` | `link`), `texto` (text), `created_at`. Notas também valem para o **roteiro do slot**: `slot_id` opcional
(nota de Reel antes de existir peça); exatamente um de `peca_id`/`slot_id`.

Interface: `Ramon::Notas.criar(alvo, texto:, autor:)` → `PecaNota` (autor = `User` ou `{ nome:, origem: 'link' }`).
- Lê `@nome` no texto, casa com usuários da conta (`available_name`, sem acento/caixa); para cada mencionado (≠ autor)
  manda mensagem na `Ramon::Equipe.conversa_1a1(account, autor, mencionado)`:
  `"💬 Nota na peça «<gancho>»: <texto> — <link do planner com ?peca=id>"`.
- Nota que chega pelo link (sem usuário) **não** menciona ninguém; aparece como "nova" no cartão até um admin abrir a peça
  (`notas_lidas_em` na peça e no slot, coluna nova). Sem aviso push nesta entrega.
- Quem pode escrever nota no hub: admin e Jurídico (advogadas comentam roteiro). Nota não muda status.

### 6.4 `PecaVersao` — comparação de versões

Tabela `ramon_peca_versoes`: `peca_id` ou `slot_id`, `campo` (`legenda` | `conteudo` | `roteiro`), `antes` (text),
`depois` (text), `user_id` (opcional), `origem` (`hub` | `motor`), `created_at`.
- Gravada por callback `after_update` em `Peca` (`legenda`) e `ConteudoSlot` (`roteiro`) quando o campo muda.
  O texto dos slides (`conteudo`) **não** é editado no hub nem pelo motor depois de criado (pauta reprovada vira peça nova),
  então não entra nesta entrega. `campo` fica `legenda` | `roteiro`.
- A tela pede `GET .../versoes` e mostra a última mudança (v(n-1) → v(n)) com diff por palavra feito no front
  (`helpers/diffPalavras.js`, LCS por palavra, sem dependência nova; teste Vitest).

### 6.5 `Ramon::RevisaoLink` — link sem login (só comentário)

Coluna `revisao_token` (string, único) + `revisao_expira_em` na peça e no slot.
Interface: `Ramon::RevisaoLink.gerar(alvo, por:)` → URL `https://<host>/r/<token>`; `Ramon::RevisaoLink.achar(token)` → alvo ou nil.
- Token aleatório de 32 bytes (`SecureRandom.urlsafe_base64(32)`), comparação por busca exata (único indexado).
- Expira: quando a peça vai para `publicado`/`reprovado`, ou em 14 dias (o que vier primeiro). Gerar de novo troca o token.
- Página pública `Public::RamonRevisaoController#show` (ERB simples, sem SPA): capa/imagens, legenda, roteiro (se slot),
  notas existentes (sem e-mail/telefone de ninguém), formulário **nome + comentário** → `#comentar` →
  `Ramon::Notas.criar(alvo, texto:, autor: { nome:, origem: 'link' })`.
- **Nunca** há botão ou rota de aprovar/agendar/publicar na página pública. Rate-limit no `rack_attack` (ex.: 10 POST/min por IP).
- Página `noindex`, sem dados de cliente (peça de Instagram é pública por natureza; mesmo assim nada além do conteúdo).

### 6.6 API da tela — `RamonPlannerController`

`Api::V1::Accounts::RamonPlannerController` (autorização `PlannerPolicy`: ver = admin + Jurídico; editar = admin):
- `GET planner?de=AAAA-MM-DD&ate=AAAA-MM-DD` → `Ramon::Planner.periodo` + `pode_editar`.
- `POST planner/vincular` `{ peca_id, slot_id }` (arrastar do "Sem data" para um buraco) → grava `peca.slot_id` se o slot
  está vazio e o formato bate (`trial_reel` aceita `reel` com `trial`); **não muda status nem agenda**. 409 se ocupado.
- `POST planner/desvincular` `{ peca_id }` → `slot_id = nil` (só se a peça não está `agendado..publicado`).
- Eventos: `POST/PATCH/DELETE planner/eventos`.
- Notas: `GET/POST ramon_conteudo/:id/notas`, `GET/POST ramon_calendario/:id/notas`.
- Versões: `GET ramon_conteudo/:id/versoes`, `GET ramon_calendario/:id/versoes`.
- Link: `POST ramon_conteudo/:id/revisao_link`, `POST ramon_calendario/:id/revisao_link` → `{ url }`.
- Aprovar no cartão reutiliza as rotas que já existem (`aprovar`, `agendar` com `sugestao_horario`) — nada novo de status.

### 6.7 Tela — `pages/Planner.vue`

Rota `accounts/:accountId/ramon/marketing/planner` (`ramon_marketing_planner`). As rotas antigas
`ramon_conteudo` e `ramon_marketing_calendario` **redirecionam** para o planner (`?visao=quadro` / `?visao=mes`).
Menu Marketing: Planner · Temas · Tráfego · Custos · Metas (como no mockup).

- Cabeçalho: título, abas **Mês · Semana · Lista · Quadro · Grid** (`?visao=`), navegação de período, "+ Peça"
  (fica de fora nesta entrega se não houver criação manual hoje — ver §9), filtros por formato.
- Faixa âmbar translúcida quando `fila.aviso` (texto montado no front a partir de `fila`).
- Painel direito em todas as visões: **Sem data** (arrastável, só admin) e **Ideias** (fila de temas, só leitura aqui).
- **Mês**: seg–dom (sáb/dom estreitos, só eventos); slot vazio tracejado com a cor do formato; slot cheio com status;
  linha "Story 12h30"; eventos no topo do dia; hoje destacado.
- **Semana**: 5 colunas seg–sex, cartão grande com capa, contador de notas e versão; buracos com "arraste ou crie".
- **Lista**: tabela por dia (visão padrão no celular).
- **Quadro**: as 5 colunas de hoje (Pauta · Montando · Prontas · Agendadas · Publicadas) com contador; botões no cartão:
  Pauta → "Aprovar pauta"; Prontas → "Aprovar e agendar" (usa `sugestao_horario`); ícone 🔗 do link.
- **Grid**: 3 colunas 4:5 — próximas peças com data (tracejadas, "planejada") + últimas publicadas (capa/permalink).
- **Gaveta da peça** (clique em qualquer peça/slot): reaproveita `PecaPainel.vue`/`SlotPainel.vue` dentro de uma gaveta;
  ganha seções **Notas** (lista + campo com @ autocompletar), **Versões** (diff da última mudança) e **Link de revisão**
  (gerar/copiar, texto "quem abre só lê e comenta").
- Componentes novos em `components/planner/` (um por visão + `GavetaPeca.vue` + `FaixaFila.vue` + `PainelLateral.vue`).
  `Calendario.vue` e `Conteudo.vue` saem (a lógica útil vai para as visões).

### 6.8 MCP — ferramentas do planner

Um módulo novo `Ramon::PlannerMcp` com `TOOLS` e `executar(name, args)`; `Ramon::AdvboxMcpService` concatena as `TOOLS` e
delega os nomes `planner_*` (uma linha no `executar`). Mesma autenticação (`RAMON_MCP_TOKEN`). Ferramentas:
- `planner_periodo` `{ de, ate }` → resumo do `Ramon::Planner.periodo` (sem URLs internas sensíveis).
- `planner_slots_livres` `{ formato?, dias? }` → próximos slots vazios.
- `planner_criar_rascunho` `{ slot_id, gancho, tese?, conteudo, estilo? }` → só **carrossel/estático** (Reel exige vídeo e
  capa e continua pelo motor). `conteudo` **obrigatório** (sem ele o worker montaria peça vazia). Cria `Peca` `rascunho`
  ligada ao slot com a mesma validação/montagem de atributos do `POST conteudo/pecas` (extrair para um módulo comum, não
  duplicar); slug gerado; conta = `RAMON_CONTEUDO_ACCOUNT_ID` (a mesma da rotina). Devolve `{ id, link_planner }`.
- `planner_gravar_roteiro` `{ slot_id, roteiro, tema? }` → `Ramon::CalendarioConteudo.gravar_roteiro` (roteiro **não** aprovado).
- `planner_nota` `{ peca_id | slot_id, texto }` → `Ramon::Notas.criar` com autor "Agente" (origem `hub`, sem usuário).
**Nenhuma** ferramenta aprova, agenda, publica, reprova ou apaga. Teste: a lista de `TOOLS` não contém esses verbos.

## 7. Entregas (PRs, nesta ordem; merge contínuo, deploy por pacote pelo Eduardo)

1. **PR 1 — dados e regras:** migrações (eventos, notas, versões, colunas `notas_lidas_em`, `revisao_token`,
   `revisao_expira_em`), `Ramon::Planner`, `ConteudoEvento`, importação com eventos, `RamonPlannerController#index/vincular/desvincular/eventos`.
2. **PR 2 — tela P1:** `Planner.vue` com Mês/Semana/Lista, faixa, painel lateral com arrastar, eventos, redirecionamentos e menu.
3. **PR 3 — revisão P2 (back):** `PecaNota` + `Ramon::Notas` (aviso na Equipe), `PecaVersao` + callbacks, `Ramon::RevisaoLink`
   + página pública + rack_attack.
4. **PR 4 — revisão P2 (front):** Quadro (contador, aprovar no cartão), Grid, gaveta com Notas/Versões/Link, ajustes de celular.
5. **PR 5 — MCP P5:** `Ramon::PlannerMcp` + registro no serviço MCP.

Cada PR: teste primeiro (`tdd`), revisão `mattpocock-skills:code-review` antes do merge, corpo pelo `pr`, rubocop na VPS
antes do push (memória rubocop-vps). Prints claro/escuro do PR 2 e PR 4 numa página de aprovação do pacote.

## 8. Smoke (depois do deploy, em bloco)

PL1 mês de janeiro/2027 mostra os slots do plano, buracos tracejados e Story 12h30 · PL2 faixa aparece com < 5 dias
cobertos e some quando cobre · PL3 arrastar peça do "Sem data" para buraco do mesmo formato liga; formato diferente recusa ·
PL4 evento criado aparece no dia; importar plano com eventos · PL5 advogada vê tudo sem botões · PL6 nota com @Tamires chega
no chat Equipe 1:1 · PL7 link de revisão abre sem login, comenta, aparece como nova; não há como aprovar; expira ao publicar ·
PL8 diff mostra a mudança da legenda · PL9 aprovar no cartão (Pauta e Prontas) · PL10 Grid mostra planejadas + publicadas ·
PL11 celular: Lista + gaveta usáveis · PL12 MCP: `planner_slots_livres` e `planner_criar_rascunho` funcionam; não existe
ferramenta de aprovar.

## 9. Deixado ao construtor / chamadas minhas (Claude)

- "+ Peça" manual: hoje peça nasce da rotina/motor; nesta entrega o botão **cria uma ideia** (ConteudoTema fila) — minha chamada.
- Aviso de nota que chega pelo link: só o selo "nova" no cartão (sem push) — minha chamada.
- `LIMITE_AVISO = 5` dias úteis — proposta do relatório, ajustável.
- Link expira em 14 dias ou ao publicar — minha chamada.
- Diff só da última mudança (não histórico navegável completo) — minha chamada; a tabela guarda tudo.
- Revisão de desenho (06/12) resolvida por mim: versões só de legenda e roteiro; dia sem slot pulado na fila (+ aviso
  "plano não subido"); peça fora do horário casa por mesmo dia + formato ou vira "avulsa"; MCP cria rascunho só de
  carrossel/estático com `conteudo` obrigatório; `notas_lidas_em` também no slot.
