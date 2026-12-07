# Visual LiderHub · P04 — Lista de conversas no padrão LiderHub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A coluna da lista de conversas (320 px) fica igual ao mockup aprovado: topo com título + caixa, segmentado Minhas · Não atribuídas · Todas, busca 34 + "+", chips de status com ícone e número (P03), cartão fixo de 88 px em 3 linhas (avatar pastel 40 + selo do WhatsApp, hora "14:02 / Ontem / Seg / 28/11", prévia, chip de etapa ou de assunto, tese, responsável 20, selo de não lidas verde, selo de prazo da 1ª resposta) e os estados vazio, carregando e falha, mais o "Selecione uma conversa" da coluna da conversa.

**Architecture:** A regra mora em um módulo puro, `R/helpers/listaConversas.js` (hora, prazo, quem atende, assunto do escritório, estado da lista, frase do vazio), testado direto. A tela é feita de componentes ramon pequenos (`LinhaConversa`, `SeloPrazo`, `ChipsStatus`, `BuscaDaLista`, `EstadoDaLista`, `EstadoVazio`), montados nos arquivos do Chatwoot por uma linha ou um ramo `v-if`. Os arquivos do Chatwoot só repassam: `ConversationCard` escolhe o cartão novo fora da Equipe, `ChatListHeader` monta o topo, `ChatTypeTabs` vira o segmentado, `ChatList` calcula o estado e o liga ao `EstadoDaLista`. A falha de carga passa a ficar na store `conversations` (vale também para a recarga do `ReconnectService`).

**Tech Stack:** Vue 3 `<script setup>`, Vuex, Tailwind (classes do hub + tokens do P01), vue-i18n, Vitest + @vue/test-utils, Lucide (`i-lucide-*`), harness de prints `tmp/design-harness` (Vite, porta 6180) + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§2, §4 "Selo de prazo", "Chip de status", "Segmentado", §5.1 D5 D7 D11 D12 D13 D14 D21, §5.2 respostas 4, 9, 12 e 14, §6 linhas "Lista…", §8). Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.1.2 (itens 1–8), §6.1.3, §6.1.6, §6.2 ("Lista"), §7 (esqueleto, contador), §9 "Conversas: lista (PR 2)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html` (`#comercial`, `?lateral=fechado&vista=abertas#comercial`, `#escritorio`, `#vazio`, `#carregando`, `#erro`), peças em `base.css` (`.conv*`, `.chip-st`, `.seg*`, `.busca`, `.naolida`, `.chip-etapa`, `.chip`, `.av*`, `.selo-wa`, `.vazio*`, `.esq*`, `.aviso`) e no `<style>` da tela (`.lista*`, `.prazo*`, `.lista-vazia`, `.ilus`, `.esq-conv`, `.lista-erro`). Pacote de aprovação **C · Lista de conversas** (com o P03).

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em cada task), `mattpocock-skills:codebase-design` (a regra fica em `listaConversas.js`; componentes do Chatwoot só repassam), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano; nenhum teste fora delas):**
1. `R/helpers/listaConversas.js` (puro) — pega formato de hora, fuso, prazo e seus degraus, quem atende, assunto, estado da lista e frase do vazio. Não pega classe nem layout.
2. Componentes ramon montados com `@vue/test-utils` (`LinhaConversa`, `SeloPrazo`, `ChipsStatus`, `BuscaDaLista`, `EstadoDaLista`, `EstadoVazio`) e o `ChatTypeTabs` — pegam regra de exibição, classe de estado, evento emitido, atalho de teclado. Não pegam medida real (jsdom não mede): a medida é conferida no print.
3. Store `conversations` (mutação, getter e ações de carga) — pega a falha e a hora da última carga boa. Não pega a tela.
4. `equipeLista.spec.js` (ConversationCard/ConversationItem) — pega o ramo Equipe intacto e o cartão novo fora dela.
`ChatList.vue`/`ChatListHeader.vue` não ganham teste de montagem (componentes enormes do Chatwoot): a ligação é conferida pela story `ListaConversas` no harness e pelo smoke.

**Código lido para este plano:** `origin/ramon` em `0ec32d4` (o checkout principal está atrás; os arquivos de tela abaixo não mudaram entre os dois). `components/ChatList.vue` (1008 linhas: abas 941–947, 404 949–954, largura 900, `assigneeTabItems` 179–189, `fetchConversations` 571–574, `resetAndFetchData` 576–590), `ChatListHeader.vue` (168), `widgets/ChatTypeTabs.vue` (64, atalho Alt+N), `widgets/conversation/ConversationBasicFilter.vue` (186), `ConversationList.vue` (94, `Virtualizer` + classe que apaga a borda antes do ativo), `ConversationItem.vue` (247, ramo expandido 184–199), `widgets/conversation/ConversationCard.vue` (319, ramo Equipe, `LeadLinhaCard` 227), `widgets/conversation/MessagePreview.vue`, `widgets/conversation/EmptyState/EmptyState.vue`, `store/modules/conversations/{actions.js:85-116,index.js:14,276-282,getters.js:140}`, `helpers/actionHelpers.js:49-70` (`buildConversationList`), `helper/ReconnectService.js:58` (recarga sem esvaziar), `composables/chatlist/useChatListKeyboardEvents.js` (Alt+J/K procuram `div.conversation` e `.active`), `R/components/conversation/LeadLinhaCard.vue`, `R/helpers/{stage.js,leadNaConversa.js,equipe.js:79-102}`, `R/composables/useQuemAtende.js`, `store/modules/conversationStats.js`, `views/api/v1/conversations/partials/_conversation.json.jbuilder` (`additional_attributes`, `first_reply_created_at`, `ramon_lead`), `views/api/v1/models/_inbox.json.jbuilder` (`first_response_sla_minutes`, `portaria_enabled`, `auto_create_lead`, `channel_type`), `services/ramon/menu_escritorio.rb` (`ramon_escritorio` = `menu`/`recepcao`/`meu_processo`; IA de andamento = `meu_processo` sem responsável), `services/ramon/cadencia.rb:28-50` (SLA: caixa com `auto_create_lead`, 5 min se vazio), `git show ca84cb7f80` (`SeloPrazo.vue`, `Selo.vue`, `helpers/prazoConversa.js` + specs), `R/pages/ConversasContatos.story.vue` (mock de `window.axios` + rota por `provide`), `tmp/design-harness/main.js`, plano do P03 (`statusCounts`).

## Global Constraints

**Contratos de outros pacotes (Task 0 confere):**
- **P03 (mergeado antes):** `conversationStats/getStats` traz `statusCounts: { open, pending, snoozed, resolved } | null` (`null` com filtro avançado, pasta ou antes do 1º `meta`). `mineCount`, `unAssignedCount`, `allCount` continuam contando **dentro** do status ativo. Invariante: `statusCounts[status ativo] === allCount`.
- **P01 (mergeado antes; nomes do plano `2026-12-07-visual-p01-visual-liderhub-p01-tokens-e-kit.md`):** cores `bg-n-sunken` (#EFEFEF / #282828), `bg-n-ia` (#0B5560 / #0E6B73), `bg-n-whats` (#25D366); `TOM.blue` = `bg-n-blue-9/10 dark:bg-n-blue-9/[0.16] text-n-blue-11`, `TOM.teal` = `bg-n-teal-9/15 text-[rgb(var(--ramon-sucesso-texto))]`, `TOM.amber` = `bg-n-amber-9/15 text-[rgb(var(--ramon-atencao-texto))]`, `TOM.ruby` = `bg-n-ruby-9/10 text-[rgb(var(--ramon-perigo-texto))]`, `TOM.verde` = selo de não lidas (lê `--ramon-nao-lida-texto`, claro #006B57); `TEXTO_TITULO` (`text-base leading-6 font-semibold`), `TEXTO_NOME`, `TEXTO_UI`, `TEXTO_META`, `ANEL` (`ring-[1.5px] ring-n-brand` + halo, escuro `ring-n-blue-11`), `SOMBRA_XS` (`shadow-[0_1px_2px_rgba(16,24,40,.05)] dark:shadow-none`) em `R/helpers/ui.js`; classe `.ramon-stage-dot` (bolinha `background: var(--stage)`); componente `R/components/AvatarIniciais.vue` — `<AvatarIniciais :nome :tamanho="16|20|24|28|36|40|56" :tipo="'pessoa'|'ia'|'integracao'" />` (pessoa = círculo pastel por `corDoNome`; `ia` = quadrado 25 % `bg-n-ia` com `i-lucide-bot` 62 %, via a constante `AVATAR_IA` do P01; `aria-label` = `nome`; sem selo, sem foto); apelido `n-selected` (= `rgba(var(--alpha-2))`). O P01 (linha "Constantes previstas") deixa para **este** pacote as constantes de tela `CHIP_ETAPA` e `SELO_NAO_LIDA` e o segmentado; o P12 consome o segmentado com os nomes `SEGMENTADO` / `SEGMENTADO_BOTAO` / `SEGMENTADO_ATIVO`. Este pacote cria as cinco em `R/helpers/ui.js` (Tasks 3 e 4, valores abaixo). Se o código mergeado divergir do plano do P01, vale o código; anotar no PR.
- **P05 (depois deste):** espera `R/components/SeloWhats.vue` "se não existir vindo do P04" com props `tamanho: 16 | 12` (padrão 16) e `anel: String` (classe do anel; padrão `ring-n-surface-1`), `data-testid="selo-whatsapp"`. Este pacote cria o componente com essa interface (Task 3) e o usa na linha.
- **P11/P12 (depois deste):** reusam `R/components/EstadoVazio.vue` e a animação Tailwind `animate-ramon-pulso` (Task 5); o P12 só cria a sua se não achar a deste pacote.
- **P02:** deixa o cabeçalho do `Sidebar.vue` (conta, busca, Nova conversa) intocado e conta com este pacote para **tirar a busca e o "Nova conversa" do menu** quando eles entram no topo da lista (prompt §6.1.1 "Busca"; não duplicar o "+"). Este pacote faz isso na Task 4.
- **P09:** põe o botão D24 (ghost 28 `panel-left`) antes do título "Conversas", na linha 1 do `ChatListHeader`. Este pacote deixa a linha 1 começando pelo `<h1>`.

**Medidas e cores (valor que o print confere; "tok" = token do mockup → classe do hub):**
- Lista: `w-[320px] 2xl:w-[380px]` (hoje 340/412); fundo **não muda** (`bg-n-surface-1`, D2).
- Topo (`lista-topo`): `px-3 pb-2`, coluna com `gap-2`. Linha 1 `h-11` (44): título "Conversas" 16/600 `text-n-slate-12` + chip neutro da caixa (20 de altura) + espaço + ícones ghost 28. Segmentado 32. Busca + "+" 34 (`gap-2`). Chips 28 (`gap-1.5`) + `list-filter` ghost 28 à direita. A lista começa em y = 171 a 1440 (170 + borda).
- Chip neutro (caixa, etapa, assunto do escritório) = `CHIP_ETAPA` (novo em `ui.js`) = `inline-flex h-5 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-md bg-n-sunken px-1.5 text-xs font-medium text-n-slate-11`; ícone 12.
- Segmentado (novo em `ui.js`): `SEGMENTADO` = `flex h-8 gap-0.5 rounded-lg bg-n-sunken p-0.5`; `SEGMENTADO_BOTAO` = `inline-flex items-center rounded-md text-[13px] leading-5 font-medium text-n-slate-11 hover:text-n-slate-12`; `SEGMENTADO_ATIVO` = `bg-n-surface-1 dark:bg-n-alpha-2 font-semibold text-n-slate-12` + `SOMBRA_XS` (o `SOMBRA_XS` já zera a sombra no escuro). Na lista o botão leva ainda `min-w-0 flex-auto justify-center gap-1.5 px-2` (proporcional ao conteúdo; o P12 usa `px-3`); contagem `shrink-0 font-mono text-xs leading-4 tabular-nums text-n-slate-11` (text-2 sempre: está sobre `--rh-sunken`); rótulo `truncate`; número com `formatNumber` (1204 → "1.2K").
- Busca: `relative flex h-[34px] min-w-0 flex-1 items-center rounded-lg border border-n-weak bg-n-alpha-black2 hover:border-n-strong`, foco `border-n-brand` + `ANEL`; lupa `i-lucide-search size-4 text-n-slate-10` a 11 px da borda; input 13 px, padding 0 34, placeholder `text-n-slate-10`; tecla "/" `size-5 rounded border border-n-weak bg-n-surface-1 text-[11px] font-medium text-n-slate-10` a 7 px da direita. "+" 34×34 `bg-n-brand`, raio 8, `i-lucide-plus` 16 branco.
- Chips de status: `h-7 px-2 rounded-lg gap-1.5 text-xs leading-4 font-medium`, ícone 14 (`i-lucide-circle-dot` Abertas, `i-lucide-clock` Pendentes, `i-lucide-alarm-clock` Adiadas, `i-lucide-circle-check` Resolvidas), número `font-mono tabular-nums`. Inativo `text-n-slate-11 hover:bg-n-alpha-1`, sem fundo, nome só no `title`/`aria-label`. Ativo mostra o nome (`truncate`): Abertas `TOM.blue` (`bg-n-blue-9/10 dark:bg-n-blue-9/[0.16] text-n-blue-11`); **Pendentes e Adiadas neutros** `bg-n-sunken text-n-slate-12` (resposta 14); Resolvidas `TOM.teal`.
- Cartão: raiz `div.conversation`, `grid h-[88px] grid-cols-[40px_minmax(0,1fr)] items-center gap-x-3 px-3 border-b border-n-weak`; coluna de texto `flex min-w-0 flex-col gap-0.5`; cada linha `flex min-w-0 items-center gap-2`, linha 3 `h-5 gap-1.5`. Hover `hover:bg-n-alpha-1 dark:hover:bg-n-alpha-3`; **selecionada `bg-n-alpha-2`, sem filete** (D13); em lote `bg-n-slate-2` (como hoje); foco `focus-visible:ring-[1.5px] focus-visible:ring-inset focus-visible:ring-n-brand`.
- Avatar 40 redondo de iniciais pastel 14/600 (D7, D21; nunca foto: a API não entrega). Selo do WhatsApp = `SeloWhats` 16 (`size-4 inline-grid place-items-center rounded-full bg-n-whats text-white ring-2` + anel, `i-lucide-phone size-[56%]` ≈ 9 px), posto por fora em `absolute -bottom-[3px] -right-[3px]`; anel `ring-n-surface-1`; na selecionada `anel="ring-n-selected shadow-[0_0_0_2px_rgb(var(--surface-1))]"` (o anel translúcido do selecionado pintado sobre a superfície, como o `.conv.is-sel .selo-wa` do `base.css`). Só em `inbox.channel_type === 'Channel::Whatsapp'`.
- Linha 1: nome `truncate text-sm font-semibold leading-5 text-n-slate-12` (sem `capitalize`); hora `shrink-0 font-mono text-xs leading-4 tabular-nums text-n-slate-10`, selecionada `text-n-slate-11`, não lida `text-n-slate-12 font-medium` (não lida vence).
- Linha 2: prévia `min-w-0 flex-1 truncate text-[13px] leading-5 text-n-slate-11` (não lida `text-n-slate-12 font-medium`); prefixo "Você: " em mensagem enviada (pessoa ou IA); `i-lucide-lock` 12 antes da nota privada; selo de não lidas (D12) = `SELO_NAO_LIDA` (novo em `ui.js`) = `TOM.verde` + `inline-grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full px-[5px] font-mono text-[11px] font-semibold leading-none tabular-nums`, "9+" acima de 9. Sem mensagem: `RAMON.LISTA.SEM_MENSAGEM` ("Sem mensagens"; o `CHAT_LIST.NO_MESSAGES` do core diz "Nova Mensagem" no pt_BR).
- Linha 3: chip de etapa (D5 = bolinha, chip **neutro**, nunca a `.ramon-stage-pill` tingida) = chip neutro + `<span class="ramon-stage-dot size-1.5 shrink-0 rounded-full" :style="{ '--stage': cor }">` (cor = `stage_color`, fallback `DEFAULT_STAGE_COLOR` #737373) + nome; tese `truncate text-xs leading-4 text-n-slate-10` (selecionada `text-n-slate-11`); no escritório, chip neutro do assunto (`i-lucide-scale` "Meu processo", `i-lucide-concierge-bell` "Recepção") no lugar da etapa e sem tese. À direita (`ml-auto`): selo de prazo, depois o responsável 20 (`gap-1.5`). Sem dado, a linha 3 continua com 20 px.
- Saem do cartão novo (o painel mostra): etiquetas do Chatwoot (inclusive as não `fase-*`/`tese-*`), prioridade, nome da caixa, `SLACardLabel` (enterprise: esconder, não remover), status de chamada de voz e o `TimeAgo` relativo.
- Responsável 20: IA = `<AvatarIniciais tipo="ia" :tamanho="20" :nome="t('RAMON.LISTA.IA_ATENDENDO' | 'RAMON.LISTA.IA_ANDAMENTO')" />` (quadrado 25 %, `bg-n-ia`, robô 62 %; o `nome` vira o `aria-label` "IA atendendo" no Comercial ou "IA de andamento" no Escritório); pessoa = `AvatarIniciais` 20 `tipo="pessoa"`.
- Selo de prazo: `inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 font-mono text-xs font-medium leading-4 tabular-nums` + `i-lucide-timer` 12. > 120 s `bg-n-sunken text-n-slate-11` ("4:41"); ≤ 120 s `TOM.amber` ("1:41"); vencido `TOM.ruby` ("+3:19").
- Estados: vazio com `pt-[72px]` no contêiner + o `p-6` do `EstadoVazio` (= ilustração a 96 do topo da lista, como `.lista-vazia` 72 + `.vazio` 24 do mockup; no print, topo do traço em y ≈ 282), ilustração 120×88 (traço 1,5; caixa `stroke-n-strong`, linhas tracejadas `stroke-n-strong` 3/4, lupa `stroke-n-slate-10`), título 14/600, frase 13 `text-n-slate-11` máx. 248, botão secundário 28 "Limpar filtros" (`i-lucide-filter-x`) a 16. Carregando: **8** esqueletos de 88 (círculo 40 + barras `bg-n-sunken` raio 4 altura 10; chip 72×14), pulso 1 → .55 em 1,4 s `cubic-bezier(.2,.7,.3,1)`, parado com `motion-reduce`. Falha com linhas: aviso `rounded-lg bg-n-sunken px-2.5 py-2 text-xs leading-4 text-n-slate-11` com `i-lucide-cloud-off` 14 `text-[rgb(var(--ramon-perigo-texto))]`, hora em mono, frase `min-w-0 flex-1`, link "Tentar de novo" `whitespace-nowrap font-medium text-n-blue-11 hover:underline` (entre os chips e a lista, `mx-3 mb-2 flex items-center gap-2`). Falha sem linhas: "Não foi possível carregar as conversas." 13 `text-[rgb(var(--ramon-perigo-texto))]` + ghost "Tentar de novo". Nunca spinner no meio.
- "Selecione uma conversa": círculo 40 `bg-n-sunken` + `i-lucide-message-square` 16 `text-n-slate-10`, 16 de gap, título 14/600, 8 de gap, texto 13 `text-n-slate-11` máx. 240, centralizado; fundo da coluna **não muda**.
- Botões ghost 28 = `NextButton slate ghost xs` + `!size-7`; secundário 28 = `NextButton slate xs` + `!h-7 !px-2.5 !gap-1.5`. Ícones Lucide, traço 1,75 (global do P01).
- `--rh-text-3` (`text-n-slate-10`) só sobre branco/surface; sobre `bg-n-sunken`/`bg-n-alpha-2` usar `text-n-slate-11`.

**Textos (PT-BR do mockup, chaves `RAMON.LISTA.*` em `en/ramon.json` = fonte e `pt_BR/ramon.json` = o que a tela mostra; core reaproveitado quando já diz o mesmo):** "Conversas" = `CHAT_LIST.TAB_HEADING`; status = `CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.<status>.TEXT`; "9+" = `CHAT_LIST.UNREAD_COUNT_OVERFLOW`; "Você" = `RAMON.EQUIPE.VOCE`; "Ontem" = `RAMON.EQUIPE.ONTEM`. Os tooltips do core dizem outra coisa no pt_BR ("Ordenar conversas", "Alternar o layout", "Filtrar conversas", e `CHAT_LIST.NO_MESSAGES` = "Nova Mensagem"), então ganham chave nova com o texto do mockup: `RAMON.LISTA.ORDENAR` "Ordenar", `TROCAR_LAYOUT` "Trocar layout", `FILTRO_AVANCADO` "Filtro avançado", `SEM_MENSAGEM` "Sem mensagens". Novas (Tasks 3–5): segmentos "Minhas" / "Não atribuídas" / "Todas" (o core pt_BR diz "Todos"), "Buscar conversas…", "Nova conversa", dias "Dom…Sáb", "IA atendendo", "IA de andamento", "Meu processo", "Recepção", prazo, vazio, falha, carregando, "Selecione uma conversa". Nenhuma string solta no template (nem o "/" da tecla). Nada aqui fala com cliente.

**Regras do hub:**
- Worktree próprio a partir de `origin/ramon` **depois** do merge do P01 e do P03: `git worktree add ../ramon-hub-wt-p04-lista -b feat/lista-conversas origin/ramon`, `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts`, `npx husky install` (junção de `node_modules` quebra o vitest). Nunca `git checkout origin/ramon -- arquivos` com edição não commitada.
- Testes: `TZ=UTC npx vitest run <arquivo>` (Git Bash, raiz do worktree; o `pnpm test` roda tudo com `TZ=UTC`). Lint: `npx eslint <arquivos>`. Sem Ruby neste pacote.
- Vue 3 `<script setup>`, PascalCase, **eventos custom em camelCase** (`selectConversation`, `chatTabChange`, `basicFilterChange`, `trocar`, `limpar`, `tentar`). Só classes Tailwind (nenhum hex em classe; cor nova só no P01). `data-testid` e ids existentes preservados (`toggleConversationFilterButton`, `conversationFilterTeleportTarget`, `saveFilterTeleportTarget`, `data-equipe-hora`, `data-equipe-selo`, `lead-linha-card`).
- Todo arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (na task que o toca). Nenhum par em `enterprise/` para estes componentes de tela; o `SLACardLabel` (enterprise) só some do cartão novo, continua no cartão compacto.
- Conventional Commits (`feat(conversas): …`, `test(conversas): …`). Repo público: só dados fictícios do mockup nas stories e specs.
- **Não implementar:** `#filtros-menu`/`#filtros-menu-recolhido` (`p4-*`), `?status=chips-sem-numero`, sino em faixa, D24 (P09), pele do menu e do trilho (P02), cabeçalho/mensagens/painel em esqueleto (P05/P06/P09). **FLIP de "conversa nova no topo"** (prompt §7, 340 ms): a lista é virtual (`virtua`), que não aceita `<TransitionGroup>`; fica como diferença listada no PR (decisão 9), sem código.
- `git push`: normal. Hook que falhar se investiga e se corrige (o worktree tem `node_modules` real pelo `pnpm install --offline` + `npx husky install`); nunca pular hook.

## Review Focus

1. **Números grandes** (Resolvidas com 1.204, "Não atribuídas 128") — o segmentado e a fila de chips estouram os 296 px e o filtro some. Esperado: número com `formatNumber` ("1.2K"), rótulo do segmento e nome do chip ativo truncam, número e `list-filter` nunca encolhem. Testes nas Tasks 4 (`ChatTypeTabs`, `ChipsStatus`).
2. **Nome longo ou só telefone + hora + selo "9+"** — nome empurra a hora ou o selo para fora. Esperado: nome trunca com reticências (inteiro no `title`), hora e selos `shrink-0`, linha 88. Teste na Task 3 (`LinhaConversa`).
3. **Conversa sem lead, sem assunto ou sem responsável** (Instagram, contato novo, escritório em "menu") — "undefined", chip vazio ou linha encolhendo e a lista virtual pulando. Esperado: linha 3 vazia com 20 px, altura 88, nada escrito. Testes nas Tasks 1 e 3.
4. **Atalhos e ações de hoje** — Alt+J/K (procuram `div.conversation.active`), seleção em lote pelo avatar e botão direito param de funcionar com o cartão novo. Esperado: iguais a hoje. Teste na Task 3.
5. **Teclado ABNT2 dos PCs da equipe** — "/" vem com `code: 'IntlRo'`; e "/" digitado na caixa de resposta não pode roubar o foco. Esperado: "/" fora de campo foca a busca, dentro de campo não. Teste na Task 4 (`BuscaDaLista`).

---

### Task 0: Worktree, contratos do P01/P03 e print do mockup que falta

**Files:**
- Create (fora do git): `tmp/design-harness/*` (cópia de `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*`)
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\C-lista\mockup-abertas-escuro.png` (os `antes-*` saem na Task 6, com a mesma story do "depois")

**Interfaces:**
- Consumes: P01 e P03 mergeados em `origin/ramon` (Global Constraints).
- Produces: tabela "contrato conferido" no topo do corpo do PR (nome real de cada constante/cor do P01 usada aqui; `statusCounts` do P03).

- [ ] **Step 1: Criar o worktree** (comandos das Global Constraints). Esperado: `TZ=UTC npx vitest run app/javascript/dashboard/store/modules/specs/conversationStats` verde.
- [ ] **Step 2: Conferir o P01** — `grep -n "TEXTO_TITULO\|TEXTO_NOME\|ANEL\|SOMBRA_XS\|AVATAR_IA\|verde\|CHIP_ETAPA\|SELO_NAO_LIDA\|SEGMENTADO" app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (os três últimos não devem existir; se existirem, usar e não recriar), `grep -n "sunken\|selected\|ia:\|whats" theme/colors.js`, `ls app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue` (não deve existir), `grep -n "ramon-stage-dot\|ramon-sucesso-texto" app/javascript/dashboard/assets/scss/_ramon-brand.scss`, `grep -n "tipo\|tamanho" app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue`. Anotar o nome real de cada um; divergência do plano do P01 = vale o código.
- [ ] **Step 3: Conferir o P03** — `grep -n "statusCounts" app/javascript/dashboard/store/modules/conversationStats.js`. Esperado: a mutação `SET_CONV_TAB_META` grava `statusCounts`. Se o nome for outro, trocar só no `ChatListHeader` (Task 4).
- [ ] **Step 4: Print do mockup que falta** — Abertas no escuro (o `conversas-comercial-painel-fechado.png` é só claro):

```bash
CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"; P="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/C-lista"; mkdir -p "$P"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$TEMP/chrome-p04-mk" --window-size=1440,900 --virtual-time-budget=10000 \
  --screenshot="$P/mockup-abertas-escuro.png" "file:///C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html?tema=dark&lateral=fechado&vista=abertas#comercial"
```

  Abrir o PNG com Read.

---

### Task 1: Regras da linha em `listaConversas.js`

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/listaConversas.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/equipe.js` (só `export` no `dia` da linha 87; a regra da Equipe não muda)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/composables/useQuemAtende.js` (extrair a regra pura; o composable passa a chamá-la)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/listaConversas.spec.js`, `.../composables/specs/useQuemAtende.spec.js`

**Interfaces:**
- Consumes: `dia(ms) -> 'YYYY-MM-DD'` (SP) e `horaLista(segundos, agoraMs)` de `equipe.js`.
- Produces:
  - `estadoQuemAtende(chat, pausaServidor = null) -> 'pessoa' | 'pausada' | 'equipe' | 'rascunho' | 'ia'` (exportado de `useQuemAtende.js`; mesma ordem de regras de hoje).
  - `horaDaLista(segundos: number, agoraMs: number, nomes: { ontem: string, dias: string[7] }) -> string` — mesmo dia SP "HH:mm"; dia anterior `nomes.ontem`; 2 a 6 dias atrás `nomes.dias[diaDaSemana]` (0 = domingo); 7+ dias "dd/MM"; futuro (relógio adiantado) = "HH:mm".
  - `prazoDaConversa(chat, inbox, agoraMs = Date.now()) -> number | null` — ms do prazo. Recuperado de `ca84cb7f80:…/helpers/prazoConversa.js`: só caixa com `auto_create_lead`, só `open`/`pending`, só sem 1ª resposta (`first_reply_created_at` falsy: 0 na API, null/ISO no websocket), prazo = `(created_at + (first_response_sla_minutes || 5) * 60) * 1000`, some 24 h depois do prazo.
  - `estadoDoPrazo(prazoMs: number, agoraMs: number) -> { tom: 'normal' | 'alerta' | 'vencido', texto: string, minutos: number, segundos: number }` — `s = Math.round((prazoMs - agoraMs) / 1000)`; `s < 0` vencido com "+m:ss"; `s <= 120` alerta; senão normal; `minutos`/`segundos` em valor absoluto (para o `aria-label`).
  - `quemAtendeNaLinha(chat, inbox) -> { tipo: 'ia', rotulo: 'IA_ATENDENDO' | 'IA_ANDAMENTO' } | { tipo: 'pessoa', nome: string } | null`.
  - `assuntoDoEscritorio(chat, inbox) -> 'meu_processo' | 'recepcao' | null`.

- [ ] **Step 1: Escrever os testes** (`listaConversas.spec.js`; `agora` = segunda 07/12/2026 14:10 em SP):

```js
const AGORA = Date.UTC(2026, 11, 7, 17, 10); // 14:10 SP
const s = (...d) => Date.UTC(...d) / 1000;
const NOMES = { ontem: 'Ontem', dias: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] };

describe('horaDaLista', () => {
  it('hoje mostra HH:mm no fuso de SP', () => expect(horaDaLista(s(2026, 11, 7, 17, 2), AGORA, NOMES)).toBe('14:02'));
  it('23:30 de ontem em SP já é 07/12 em UTC e mostra Ontem', () =>
    expect(horaDaLista(s(2026, 11, 7, 2, 30), AGORA, NOMES)).toBe('Ontem'));
  it('2 a 6 dias atrás mostra o dia da semana', () => {
    expect(horaDaLista(s(2026, 11, 5, 13), AGORA, NOMES)).toBe('Sáb');
    expect(horaDaLista(s(2026, 11, 1, 13), AGORA, NOMES)).toBe('Ter');
  });
  it('7 dias ou mais mostra dd/MM', () => {
    expect(horaDaLista(s(2026, 10, 30, 13), AGORA, NOMES)).toBe('30/11');
    expect(horaDaLista(s(2026, 10, 28, 13), AGORA, NOMES)).toBe('28/11');
  });
  it('relógio adiantado (atividade no futuro) mostra a hora', () =>
    expect(horaDaLista(s(2026, 11, 7, 17, 12), AGORA, NOMES)).toBe('14:12'));
});

describe('prazoDaConversa', () => {
  const inbox = { auto_create_lead: true, first_response_sla_minutes: null };
  const criada = s(2026, 11, 7, 17, 0);
  const aberta = { created_at: criada, first_reply_created_at: 0, status: 'open' };
  it('criação + 5 min por padrão', () => expect(prazoDaConversa(aberta, inbox, AGORA)).toBe((criada + 300) * 1000));
  it('usa o SLA da caixa', () =>
    expect(prazoDaConversa(aberta, { ...inbox, first_response_sla_minutes: 60 }, AGORA)).toBe((criada + 3600) * 1000));
  it('respondida (número ou ISO) ou caixa sem lead → null', () => {
    expect(prazoDaConversa({ ...aberta, first_reply_created_at: criada + 30 }, inbox, AGORA)).toBeNull();
    expect(prazoDaConversa({ ...aberta, first_reply_created_at: '2026-12-07T17:01:00Z' }, inbox, AGORA)).toBeNull();
    expect(prazoDaConversa(aberta, { auto_create_lead: false }, AGORA)).toBeNull();
  });
  it('pendente conta; resolvida e adiada não', () => {
    expect(prazoDaConversa({ ...aberta, status: 'pending' }, inbox, AGORA)).not.toBeNull();
    expect(prazoDaConversa({ ...aberta, status: 'resolved' }, inbox, AGORA)).toBeNull();
    expect(prazoDaConversa({ ...aberta, status: 'snoozed' }, inbox, AGORA)).toBeNull();
  });
  it('passadas 24 h do prazo → null', () => {
    const prazo = (criada + 300) * 1000;
    expect(prazoDaConversa(aberta, inbox, prazo + 86400000)).not.toBeNull();
    expect(prazoDaConversa(aberta, inbox, prazo + 86401000)).toBeNull();
  });
});

describe('estadoDoPrazo', () => {
  const P = AGORA;
  it('mais de 2 min: normal "4:41"', () => expect(estadoDoPrazo(P + 281000, P)).toMatchObject({ tom: 'normal', texto: '4:41', minutos: 4, segundos: 41 }));
  it('2 min ou menos: alerta "1:41"', () => expect(estadoDoPrazo(P + 101000, P)).toMatchObject({ tom: 'alerta', texto: '1:41' }));
  it('120 s exatos já é alerta; 121 s ainda é normal', () => {
    expect(estadoDoPrazo(P + 120000, P).tom).toBe('alerta');
    expect(estadoDoPrazo(P + 121000, P).tom).toBe('normal');
  });
  it('vencido: "+3:19"; um segundo depois do prazo "+0:01"', () => {
    expect(estadoDoPrazo(P - 199000, P)).toMatchObject({ tom: 'vencido', texto: '+3:19', minutos: 3, segundos: 19 });
    expect(estadoDoPrazo(P - 1000, P).texto).toBe('+0:01');
  });
});

describe('quemAtendeNaLinha', () => {
  const comercial = { auto_create_lead: true };
  const escritorio = { portaria_enabled: true };
  const lead = { closer_name: 'Bruno Teixeira', sdr_name: 'Larissa Prado' };
  it('Comercial pendente sem responsável nem pausa = IA atendendo', () =>
    expect(quemAtendeNaLinha({ status: 'pending', meta: {} }, comercial)).toEqual({ tipo: 'ia', rotulo: 'IA_ATENDENDO' }));
  it('pendente em rascunho também é a IA', () =>
    expect(quemAtendeNaLinha({ status: 'pending', meta: {}, custom_attributes: { ia_pausa: 'rascunho' } }, comercial).tipo).toBe('ia'));
  it('pendente com responsável = a pessoa (não a IA)', () =>
    expect(quemAtendeNaLinha({ status: 'pending', meta: { assignee: { name: 'Larissa Prado' } } }, comercial)).toEqual({ tipo: 'pessoa', nome: 'Larissa Prado' }));
  it('aberta sem responsável: Closer, depois SDR, senão ninguém', () => {
    expect(quemAtendeNaLinha({ status: 'open', meta: {}, ramon_lead: lead }, comercial)).toEqual({ tipo: 'pessoa', nome: 'Bruno Teixeira' });
    expect(quemAtendeNaLinha({ status: 'open', meta: {}, ramon_lead: { sdr_name: 'Larissa Prado' } }, comercial).nome).toBe('Larissa Prado');
    expect(quemAtendeNaLinha({ status: 'open', meta: {} }, comercial)).toBeNull();
  });
  it('IA pausada sem responsável cai no Closer/SDR', () =>
    expect(quemAtendeNaLinha({ status: 'pending', meta: {}, custom_attributes: { ia_pausa: 'pausada' }, ramon_lead: lead }, comercial).nome).toBe('Bruno Teixeira'));
  it('Escritório: Meu processo sem responsável = IA de andamento', () =>
    expect(quemAtendeNaLinha({ status: 'pending', meta: {}, additional_attributes: { ramon_escritorio: 'meu_processo' } }, escritorio)).toEqual({ tipo: 'ia', rotulo: 'IA_ANDAMENTO' }));
  it('Escritório: Recepção sem responsável = ninguém; com responsável = a pessoa', () => {
    expect(quemAtendeNaLinha({ status: 'open', meta: {}, additional_attributes: { ramon_escritorio: 'recepcao' } }, escritorio)).toBeNull();
    expect(quemAtendeNaLinha({ status: 'pending', meta: { assignee: { name: 'Helena Duarte' } }, additional_attributes: { ramon_escritorio: 'meu_processo' } }, escritorio).nome).toBe('Helena Duarte');
  });
});

describe('assuntoDoEscritorio', () => {
  const escritorio = { portaria_enabled: true };
  it('Meu processo e Recepção quando conhecidos', () => {
    expect(assuntoDoEscritorio({ additional_attributes: { ramon_escritorio: 'meu_processo' } }, escritorio)).toBe('meu_processo');
    expect(assuntoDoEscritorio({ additional_attributes: { ramon_escritorio: 'recepcao' } }, escritorio)).toBe('recepcao');
  });
  it('ainda no menu, sem atributo ou fora do escritório → null', () => {
    expect(assuntoDoEscritorio({ additional_attributes: { ramon_escritorio: 'menu' } }, escritorio)).toBeNull();
    expect(assuntoDoEscritorio({}, escritorio)).toBeNull();
    expect(assuntoDoEscritorio({ additional_attributes: { ramon_escritorio: 'recepcao' } }, {})).toBeNull();
  });
});
```

  E em `useQuemAtende.spec.js`: `estadoQuemAtende({ meta: { assignee: { name: 'A' } }, status: 'pending' })` → `'pessoa'`; `{ status: 'open', meta: {} }` → `'equipe'`; `{ status: 'pending', meta: {} }` → `'ia'`; `{ status: 'pending', meta: {}, custom_attributes: { ia_pausa: 'pausada' } }` → `'pausada'`; `({ status: 'pending', meta: {} }, 'pausada')` → `'pausada'`.
- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/listaConversas.spec.js app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useQuemAtende.spec.js`. Esperado: FAIL ("is not a function" / import inexistente).
- [ ] **Step 3: Implementar** as assinaturas acima. `horaDaLista`: diferença de dias = `(Date.UTC(alvo) - Date.UTC(hoje)) / 86400000` a partir das strings de `dia()`; dia da semana = `new Date(Date.UTC(a, m - 1, d)).getUTCDay()`; "dd/MM" = `${d}/${m}` da string. `quemAtendeNaLinha`: escritório = `inbox.portaria_enabled` (assignee → pessoa; `ramon_escritorio === 'meu_processo'` → IA de andamento, a mesma porta de `Ramon::MenuEscritorio` linhas 52–56); fora dele `estadoQuemAtende(chat)` em `ia`/`rascunho` → IA, senão assignee, senão `closer_name || sdr_name`. Comentário `// ponytail:` em `horaDaLista`: "Seg" = últimos 6 dias, como o WhatsApp (decisão para o Eduardo confirmar no print).
- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Esperado: PASS. Rodar também `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipe*.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FaixaQuemAtende.spec.js` → verde (a Equipe não muda; a faixa do painel continua lendo o `useQuemAtende`).
- [ ] **Step 5: Lint e commit** — `npx eslint <os 5 arquivos>`; `git commit -m "feat(conversas): regras da linha da lista (hora, prazo, quem atende, assunto)"`.

---

### Task 2: Falha de carga da lista na store `conversations`

**Files:**
- Modify: `app/javascript/dashboard/store/mutation-types.js` (bloco `// Ramon — lista de conversas`: `SET_LIST_LOAD_ERROR`)
- Modify: `app/javascript/dashboard/store/modules/conversations/index.js` (estado `listLoadError: false`, `listLoadedAt: null`; `CLEAR_LIST_LOADING_STATUS` passa a gravar `listLoadError = false` e `listLoadedAt = Date.now()`; mutação nova)
- Modify: `app/javascript/dashboard/store/modules/conversations/getters.js` (getter novo)
- Modify: `app/javascript/dashboard/store/modules/conversations/actions.js` (`catch` de `fetchAllConversations` e `fetchFilteredConversations`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `app/javascript/dashboard/store/modules/specs/conversations/{mutations,getters,actions}.spec.js`

**Interfaces:**
- Produces:
  - getter `getChatListLoadError -> { falhou: boolean, ultimaCargaEm: number | null }` (ms da última carga boa).
  - mutação `SET_LIST_LOAD_ERROR` → `listLoadingStatus = false`, `listLoadError = true` (hoje a falha deixa a lista "carregando" para sempre).
  - O `CLEAR_LIST_LOADING_STATUS` só é chamado por `buildConversationList` depois de uma carga boa (conferido: único chamador), por isso é ali que a hora entra.

- [ ] **Step 1: Escrever os testes**
  - mutations: `'CLEAR_LIST_LOADING_STATUS guarda a hora da carga boa e limpa a falha'` (`vi.setSystemTime(new Date('2026-12-07T17:06:00Z'))`; estado `{ listLoadingStatus: true, listLoadError: true }` → `listLoadError` false, `listLoadedAt` `Date.UTC(2026,11,7,17,6)`); `'SET_LIST_LOAD_ERROR para de carregar e marca a falha'` → `{ listLoadingStatus: false, listLoadError: true }`, `listLoadedAt` intacto.
  - getters: `getChatListLoadError({ listLoadError: true, listLoadedAt: 5 })` → `{ falhou: true, ultimaCargaEm: 5 }`.
  - actions: `'#fetchAllConversations com falha de rede marca a falha'` (`axios.get.mockRejectedValue(new Error('rede'))`) → `commit.mock.calls` = `[['SET_LIST_LOADING_STATUS'], ['SET_LIST_LOAD_ERROR']]`; o mesmo para `#fetchFilteredConversations` com `axios.post`. Corrigir o teste existente `'fetches filtered conversations with a mock commit'`: hoje ele só passa porque o `dispatch` ausente estoura dentro do `try` e é engolido; passar `dispatch: vi.fn()` e esperar `[['SET_LIST_LOADING_STATUS'], ['SET_ALL_CONVERSATION', payload], ['CLEAR_LIST_LOADING_STATUS'], …contatos]` conferindo os três primeiros com `slice(0, 3)`.
- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/store/modules/specs/conversations`. Esperado: FAIL nos testes novos.
- [ ] **Step 3: Implementar** (estado, mutações, getter; nos dois `catch`: `commit(types.SET_LIST_LOAD_ERROR)` com comentário `// FORK(ramon): falha visível na lista (P04)`).
- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Esperado: PASS, todos os testes antigos verdes.
- [ ] **Step 5: FORK + lint + commit** — linha nova na tabela de `docs/FORK-PONTOS-DE-REGISTRO.md`:
  `| store/modules/conversations/{index.js,getters.js,actions.js} + store/mutation-types.js | estado listLoadError/listLoadedAt; CLEAR_LIST_LOADING_STATUS grava a hora; SET_LIST_LOAD_ERROR no catch de fetchAll/fetchFilteredConversations; getter getChatListLoadError | aviso "Não foi possível atualizar a lista" (prompt 6.1.2 item 7) | visual-liderhub P04 |`
  `npx eslint <arquivos>`; `git commit -m "feat(conversas): falha de carga da lista na store"`.

---

### Task 3: Cartão de 88 (`LinhaConversa` + `SeloPrazo`) no lugar do cartão condensado

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LinhaConversa.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/SeloPrazo.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue` (interface do P05)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LinhaConversa.story.vue` (Variant `estados`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`CHIP_ETAPA`, `SELO_NAO_LIDA`)
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationCard.vue` (ramo `LinhaConversa` fora da Equipe e fora do `compact`)
- Modify: `app/javascript/dashboard/components/ConversationList.vue` (um relógio por `provide('agoraDaLista')`; tira a classe do `Virtualizer` que apagava a borda antes do ativo/selecionado; deixa de passar `show-expanded`, o que desliga o cartão expandido sem tocar o `ConversationItem.vue`)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `.../pt_BR/ramon.json` (chaves da linha)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `.../ramon/components/conversation/specs/LinhaConversa.spec.js`, `.../specs/SeloPrazo.spec.js`, `app/javascript/dashboard/components/widgets/conversation/specs/equipeLista.spec.js`

**Interfaces:**
- Consumes: Task 1 (`horaDaLista`, `prazoDaConversa`, `estadoDoPrazo`, `quemAtendeNaLinha`, `assuntoDoEscritorio`); P01 (`AvatarIniciais` com `tipo`, `TOM` inclusive `TOM.verde`, `.ramon-stage-dot`, `TEXTO_NOME`, `TEXTO_UI`, `TEXTO_META`, `bg-n-whats`, `bg-n-sunken`); `getLastMessage` (`dashboard/helper/conversationHelper`), `MessagePreview` (com `:show-message-type="false"`), `Checkbox` (`dashboard/components-next/checkbox/Checkbox.vue`), `DEFAULT_STAGE_COLOR`.
- Produces:
  - `LinhaConversa.vue` — props `chat: Object` (obrigatório), `inbox: Object = {}`, `nome: String = ''` (cai em `chat.meta.sender.name`), `ativa: Boolean`, `marcada: Boolean`; emits `click(event)`, `contextmenu(event)`, `selectConversation(id, inboxId)`, `deSelectConversation(id, inboxId)`. Raiz `div.conversation` (+ `.active` quando `ativa`, `.selected` quando `marcada`), `tabindex="0"`, Enter = `click`. `data-testid`: `linha-conversa`, `linha-hora`, `linha-previa`, `linha-3`, `chip-etapa`, `chip-assunto`, `resp-ia`, `resp-pessoa`, `selo-nao-lidas`, `selo-whatsapp`.
  - `SeloPrazo.vue` — prop `prazoEm: Number` (ms); `inject('agoraDaLista', ref(Date.now()))`; `data-testid="selo-prazo"`.
  - `SeloWhats.vue` — props `tamanho: 16 | 12 = 16`, `anel: String = 'ring-n-surface-1'`; `data-testid="selo-whatsapp"`; classes das Global Constraints (`size-4` / `size-3`); posição por quem usa. O P05 (cabeçalho) e o P06 (bolha, 12) reusam.
  - `ui.js` — `CHIP_ETAPA`, `SELO_NAO_LIDA` (valores das Global Constraints).
  - `ConversationList.vue` → `provide('agoraDaLista', Ref<number>)` atualizado a cada 1000 ms (`useIntervalFn`).
  - i18n `RAMON.LISTA.DIA.{0..6}`, `IA_ATENDENDO`, `IA_ANDAMENTO`, `ASSUNTO.{meu_processo,recepcao}`, `PRAZO.{TITULO,FALTA,VENCIDO}`, `SEM_MENSAGEM`.

- [ ] **Step 1: Escrever os testes do selo** (`SeloPrazo.spec.js`; `vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (k, p, n) => `${k}|${JSON.stringify(p)}|${n}` }) }))`; montar com `global.provide.agoraDaLista = agora` onde `agora = ref(AGORA)`):
  - `'cinza com mais de 2 min'`: `prazoEm: AGORA + 281000` → texto `4:41`, classes contêm `bg-n-sunken` e `text-n-slate-11`, há `.i-lucide-timer`.
  - `'âmbar com 2 min ou menos'`: `AGORA + 101000` → `1:41`, classes contêm `bg-n-amber-9/15`.
  - `'vermelho vencido e anda com o relógio da lista'`: `AGORA - 199000` → `+3:19`, classes contêm `bg-n-ruby-9/10`; `agora.value += 1000; await nextTick()` → `+3:20`.
  - `'aria-label diz quanto falta (plural pelo minuto)'`: `AGORA + 101000` → `aria-label` = `RAMON.LISTA.PRAZO.FALTA|{"min":1,"seg":41}|1`; vencido usa `RAMON.LISTA.PRAZO.VENCIDO`; `title` = `RAMON.LISTA.PRAZO.TITULO`.
- [ ] **Step 2: Escrever os testes da linha** (`LinhaConversa.spec.js`; stubs `AvatarIniciais` → `{ name: 'AvatarIniciais', props: ['nome', 'tamanho', 'tipo'], template: '<i />' }`, `MessagePreview` real com `$t: k => k`, `useI18n` mockado `t: k => k`; fábrica `linha(chat, inbox, props)`; `const WA = { channel_type: 'Channel::Whatsapp', auto_create_lead: true }`; `const ESC = { channel_type: 'Channel::Whatsapp', portaria_enabled: true }`; `vi.setSystemTime(AGORA)`):
  - `'linha tem 88 px e a linha 3 tem 20 px em todos os casos'` — para `[com lead, sem lead, escritório em "menu", com prazo, não lida 12]`: raiz contém `h-[88px]`; `[data-testid="linha-3"]` existe e contém `h-5`; o texto não contém `undefined`.
  - `'raiz é div.conversation e ganha .active quando aberta (Alt+J/K)'` — `element.tagName === 'DIV'`, `classes()` contém `conversation`; com `ativa` contém `active` e `bg-n-alpha-2` e **não** contém nenhuma classe com `shadow-[inset`.
  - `'nome longo trunca e fica inteiro no title; hora e selo não encolhem'` — nome "Maria Aparecida dos Santos Bittencourt Kowalski": elemento do nome com `truncate` e `title` igual ao nome; `linha-hora` e `selo-nao-lidas` com `shrink-0`.
  - `'sem nome no store usa o nome do remetente'` — `nome: ''`, `chat.meta.sender.name = '+55 48 9 9000-0042'` → texto do nome = o telefone; `AvatarIniciais` recebe `nome` = o telefone, `tamanho` 40, `tipo` `pessoa`.
  - `'hora: hoje em mono; selecionada em slate-11; não lida em slate-12 500'` — `timestamp` 14:02 SP → `linha-hora` texto `14:02`, classes `font-mono tabular-nums text-n-slate-10`; com `ativa` → `text-n-slate-11`; com `unread_count: 1` e `ativa` → `text-n-slate-12 font-medium`.
  - `'prévia: "Você: " na enviada, cadeado na nota privada, nada na recebida'` — `last_non_activity_message` `{ message_type: 1, content: 'Pode mandar' }` → `linha-previa` texto `RAMON.EQUIPE.VOCE: Pode mandar`; `{ private: true, message_type: 1, content: 'Ligar de novo' }` → tem `.i-lucide-lock` e não tem "Você"; `{ message_type: 0, content: 'Oi' }` → texto `Oi`; sem mensagem → `RAMON.LISTA.SEM_MENSAGEM`.
  - `'selo de não lidas: número, "9+" acima de 9, some com 0'` — 2 → `2`; 12 → `CHAT_LIST.UNREAD_COUNT_OVERFLOW`; 0 → não existe.
  - `'Comercial: chip de etapa com bolinha na cor da etapa e a tese'` — `ramon_lead: { stage_name: 'Qualificação', stage_color: '#0EA5E9', thesis_name: 'Auxílio-acidente' }` → `chip-etapa` texto `Qualificação`, com `bg-n-sunken` e sem `ramon-stage-pill` (D5 neutro); bolinha `.ramon-stage-dot` com `style` `--stage: #0EA5E9`; tese `Auxílio-acidente`; sem `stage_color` usa `#737373`; sem lead não há `chip-etapa`.
  - `'Escritório: chip do assunto no lugar da etapa, sem tese'` — `ramon_escritorio: 'meu_processo'` → `chip-assunto` com `.i-lucide-scale` e `RAMON.LISTA.ASSUNTO.meu_processo`; `recepcao` → `.i-lucide-concierge-bell`; com `ramon_lead` mesmo assim não há `chip-etapa`.
  - `'responsável: IA = quadrado com robô e aria-label; pessoa = iniciais 20'` — Comercial pendente sem responsável → `AvatarIniciais` com `tipo` `ia`, `tamanho` 20 e `nome` `RAMON.LISTA.IA_ATENDENDO` (vira o `aria-label`); Escritório Meu processo → `nome` `RAMON.LISTA.IA_ANDAMENTO`; aberta com Closer → `AvatarIniciais` `tipo` `pessoa`, `nome` "Bruno Teixeira", `tamanho` 20; sem ninguém → nenhum dos dois.
  - `'selo de prazo só quando a regra dá prazo'` — Comercial aberta sem resposta criada há 1 min → `SeloPrazo` com `prazoEm` = `(created_at + 300) * 1000`; com `first_reply_created_at` → sem `SeloPrazo`; Escritório → sem `SeloPrazo`.
  - `'selo do WhatsApp só em Channel::Whatsapp, com o anel do fundo'` — `WA` → `selo-whatsapp` existe, com `size-4` e `ring-n-surface-1`; com `ativa` → contém `ring-n-selected` e `shadow-[0_0_0_2px_rgb(var(--surface-1))]`; `{ channel_type: 'Channel::Instagram' }` → não existe.
  - `'seleção em lote pelo avatar e botão direito'` — `trigger('mouseenter')` no avatar mostra `Checkbox`; `setValue(true)` emite `selectConversation` com `[chat.id, inbox.id]`; com `marcada` o `Checkbox` aparece sem hover e a raiz contém `selected`; `trigger('contextmenu')` emite `contextmenu`.
  - `'Enter abre a conversa'` — `trigger('keydown', { key: 'Enter' })` emite `click`.
- [ ] **Step 3: Ajustar `equipeLista.spec.js`** — `'fora da Equipe tudo fica como era…'` vira `'fora da Equipe e fora do compact usa a LinhaConversa'` (stub `LinhaConversa: { name: 'LinhaConversaFalsa', props: ['chat', 'inbox', 'nome', 'ativa', 'marcada'], template: '<i />' }`; espera o stub com `nome` "Brenda e Eu" e nenhum `AvatarFalso`) + `'compact (painel do contato) mantém o cartão antigo'` (com `compact: true` e `hideThumbnail: true`: o conteúdo do teste antigo — `TimeAgoFalso`, `.contador`, meta — continua). `'prévia sem negrito com não lida só na Equipe'`: o caso `false` passa `{ compact: true }` (fora da Equipe e fora do compact quem desenha é a `LinhaConversa`, já coberta no `LinhaConversa.spec.js`). Os testes do `ConversationItem` ficam iguais (o componente não muda: quem desliga o expandido é o `ConversationList`, que deixa de passar `show-expanded`). Os testes da Equipe ficam iguais.
- [ ] **Step 4: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LinhaConversa.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/SeloPrazo.spec.js app/javascript/dashboard/components/widgets/conversation/specs/equipeLista.spec.js`. Esperado: FAIL (componentes inexistentes; ramo novo ausente).
- [ ] **Step 5: Implementar `SeloPrazo.vue`** — `estado = computed(() => estadoDoPrazo(props.prazoEm, agora.value))`; classes base + tom das Global Constraints; `aria-label` = `t(estado.tom === 'vencido' ? 'RAMON.LISTA.PRAZO.VENCIDO' : 'RAMON.LISTA.PRAZO.FALTA', { min, seg }, min)`.
- [ ] **Step 5b: `SeloWhats.vue` e as constantes** — `SeloWhats` com as props do Interfaces (sem lógica além do mapa `{16: 'size-4', 12: 'size-3'}`); em `ui.js`, `CHIP_ETAPA` e `SELO_NAO_LIDA` com os valores das Global Constraints (comentário: "P04; o P01 deixou para o pacote de tela").
- [ ] **Step 6: Implementar `LinhaConversa.vue`** com a grade e as classes das Global Constraints (`CHIP_ETAPA` nos chips de etapa e assunto, `SELO_NAO_LIDA` no selo, `<SeloWhats class="absolute -bottom-[3px] -right-[3px]" :anel="…">` no avatar). `horaDaLista(chat.timestamp, Date.now(), { ontem: t('RAMON.EQUIPE.ONTEM'), dias: [0..6].map(i => t(`RAMON.LISTA.DIA.${i}`)) })` e `prazoDaConversa(chat, inbox, Date.now())` com `// ponytail: Date.now() só recalcula quando a conversa muda (como a hora da Equipe); o selo anda pelo relógio da lista`. Prévia: `getLastMessage(chat)`; "Você: " quando `message_type === 1 && !private`. Bolinha da etapa = `ramon-stage-dot size-1.5 shrink-0 rounded-full` com `:style="{ '--stage': lead.stage_color || DEFAULT_STAGE_COLOR }"` dentro do chip neutro (D5). Checkbox sobre o avatar como o `ConversationCard` faz hoje (`absolute inset-0 rounded-full backdrop-blur-[2px]`, `@click.stop`), visível com hover no avatar ou `marcada`.
- [ ] **Step 7: Ligar no Chatwoot** —
  - `ConversationCard.vue`: no topo do template, `<LinhaConversa v-if="!equipe && !compact" :chat="chat" :inbox="inbox" :nome="nomeCard" :ativa="isActiveChat" :marcada="selected" @click="$emit('click', $event)" @contextmenu="$emit('contextmenu', $event)" @select-conversation="(id, inboxId) => $emit('selectConversation', id, inboxId)" @de-select-conversation="(id, inboxId) => $emit('deSelectConversation', id, inboxId)" />` e `v-else` na `<div>` de hoje (ramo Equipe e compact intactos: o painel do contato e a Equipe não mudam). Comentário `<!-- FORK(ramon): linha de 88 da lista (visual LiderHub P04) -->`.
  - `ConversationList.vue`: `const agora = ref(Date.now()); useIntervalFn(() => { agora.value = Date.now(); }, 1000); provide('agoraDaLista', agora);`; apagar o atributo `class` do `<Virtualizer>` (D13: a linha selecionada mantém o divisor); apagar o `:show-expanded="showExpandedCards"` do `<ConversationItem>` e o `showExpandedCards`/`isLgScreen`/`useBreakpoints` que ficam sem uso (prompt §6.1.3: "o expandido fica desligado"; o `ConversationItem.vue` não muda, o `showExpanded` dele fica `false` por padrão; comentário `// FORK(ramon): expandido desligado (visual LiderHub P04)`).
- [ ] **Step 8: i18n** — em `RAMON.LISTA` (en / pt_BR): `DIA` `{"0":"Sun"/"Dom","1":"Mon"/"Seg","2":"Tue"/"Ter","3":"Wed"/"Qua","4":"Thu"/"Qui","5":"Fri"/"Sex","6":"Sat"/"Sáb"}`; `IA_ATENDENDO` "AI handling" / "IA atendendo"; `IA_ANDAMENTO` "Case progress AI" / "IA de andamento"; `ASSUNTO.meu_processo` "My case" / "Meu processo"; `ASSUNTO.recepcao` "Reception" / "Recepção"; `PRAZO.TITULO` "First reply deadline" / "Prazo da 1ª resposta"; `PRAZO.FALTA` "First reply deadline: {min} min {seg} s left | First reply deadline: {min} min {seg} s left" / "Prazo da 1ª resposta: falta {min} min {seg} s | Prazo da 1ª resposta: faltam {min} min {seg} s"; `PRAZO.VENCIDO` "First reply deadline passed {min} min {seg} s ago" / "Prazo da 1ª resposta vencido há {min} min {seg} s"; `SEM_MENSAGEM` "No messages yet" / "Sem mensagens".
- [ ] **Step 9: Rodar e ver passar** — o comando do Step 4 + `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js` (trava de sintaxe do i18n em produção). Esperado: PASS.
- [ ] **Step 10: Story do cartão** — `LinhaConversa.story.vue`, `<Story title="Ramon/Linha da lista">`, Variant `estados` com `provide('agoraDaLista', ref(Date.now()))` e, numa coluna `w-[320px] bg-n-surface-1 border-r border-n-weak`, as linhas do mockup (dados fictícios): Sônia Wagner (não lida 1, Novo, Aposentadoria, IA), Valdir Rosa (`ativa`, Qualificação, Auxílio-acidente, IA), Rodrigo Pereira ("Você: …", IA), Paulo Henrique Lenz (nota privada, Última chance, Larissa Prado, "Ontem"), Jéssica Moraes / Cristiano Hoffmann / Márcia Duarte (Abertas, Novo, prazos 4:41 / 1:41 / +3:19: `created_at = agora − (300 − 281)` etc.), Edson Klein (Bruno Teixeira), Rogério Lima (Perdido, "Seg"), Rosângela Becker (Escritório, Meu processo, Helena Duarte), Marli Fernandes (Recepção, sem responsável), João Batista Cardoso (Meu processo, IA de andamento), Ademir Costa ("28/11"), uma linha sem lead e uma com nome longo. Horas relativas ao `Date.now()` da story (hoje = agora − minutos; "Ontem" = agora − 1 dia; dia da semana = agora − 3 dias; data = agora − 9 dias): o rótulo do print sai com o dia real da foto, não o "Seg"/"28/11" literal do mockup (dado fictício diferente é diferença aceita, spec §8.3).
- [ ] **Step 11: Aceite contra os prints (cartão)** — harness no worktree (copiar `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/`; `npx vite --config tmp/design-harness/vite.config.mjs` em segundo plano) e fotografar `http://localhost:6180/?s=LinhaConversa&v=estados` e `…&tema=dark` a 320×1400 (`--virtual-time-budget=20000`) em `…\prints\C-lista\depois-linha-claro.png` / `-escuro.png`. Comparar, lado a lado com Read, com a coluna x 278–598 de `conversas-comercial-claro.png`, `-escuro.png`, `conversas-comercial-painel-fechado.png` e `conversas-escritorio-claro.png`/`-escuro.png`. Conferir:
  - [ ] linha 88 em todas (com e sem selo, com e sem etapa); divisor de ponta a ponta, inclusive acima e abaixo da selecionada;
  - [ ] avatar 40 redondo pastel, selo do WhatsApp 16 com anel (na selecionada, anel no tom do selecionado);
  - [ ] nome 14/600 truncado; hora mono "14:06" / "Ontem" / "Seg" / "28/11" (selecionada em slate-11, não lida em slate-12 500);
  - [ ] prévia 13 com "Você: " e cadeado; selo de não lidas verde translúcido (#006B57 claro / #25D366 escuro), "9+";
  - [ ] linha 3: chip neutro com bolinha da etapa + tese 12; escritório com "Meu processo"/"Recepção" e ícone; prazo cinza / âmbar / vermelho; responsável 20 (IA quadrada petróleo com robô; pessoa pastel redonda);
  - [ ] selecionada em `bg-n-alpha-2` sem filete; hover em `bg-n-alpha-1` (escuro `bg-n-alpha-3`);
  - [ ] escuro: nenhum texto em slate-10 sobre a selecionada; contraste ≥ 4,5:1 (checador do DevTools).
- [ ] **Step 12: FORK + lint + commit** — linhas novas:
  `| components/widgets/conversation/ConversationCard.vue | ramo LinhaConversa (v-if="!equipe && !compact"); o cartão de hoje fica no v-else (Equipe e painel do contato) | lista no padrão LiderHub (cartão de 88) | visual-liderhub P04 |`
  `| components/ConversationList.vue | provide('agoraDaLista') com 1 relógio (useIntervalFn 1 s) para o selo de prazo; sai a classe do Virtualizer que apagava a borda antes do ativo (D13); deixa de passar show-expanded (cartão expandido desligado, prompt 6.1.3; o ConversationItem não muda) | lista no padrão LiderHub | visual-liderhub P04 |`
  `npx eslint <arquivos>`; `git commit -m "feat(conversas): cartão de 88 da lista no padrão LiderHub"`.

---

### Task 4: Topo da lista (título, segmentado, busca, "+", chips de status)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ChipsStatus.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BuscaDaLista.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ListaConversas.story.vue` (Variants `comercial`, `abertas`, `escritorio`)
- Modify: `app/javascript/dashboard/components/ChatListHeader.vue` (topo inteiro; slot padrão para o segmentado)
- Modify: `app/javascript/dashboard/components/widgets/ChatTypeTabs.vue` (template vira o segmentado; props, evento e Alt+N iguais)
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationBasicFilter.vue` (só o botão: `faded` → `ghost` + `!size-7`, tooltip `RAMON.LISTA.ORDENAR`; o menu de status/ordem fica igual)
- Modify: `app/javascript/dashboard/components/ChatList.vue` (largura; `ChatTypeTabs` entra no slot do `ChatListHeader`)
- Modify: `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` (o bloco busca + Nova conversa do cabeçalho do menu, linhas ~703–746, some **nas rotas de lista de conversa**, onde o topo da lista tem os dois; nas outras telas do menu fica)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`SEGMENTADO`, `SEGMENTADO_BOTAO`, `SEGMENTADO_ATIVO`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/pages/ConversasContatos.story.vue` (seletor da aba "Todas" → `[data-testid="lista-segmento-all"]`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`, `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `.../ramon/components/conversation/specs/ChipsStatus.spec.js`, `.../specs/BuscaDaLista.spec.js`, `app/javascript/dashboard/components/widgets/specs/ChatTypeTabs.spec.js`

**Interfaces:**
- Consumes: P03 `conversationStats.statusCounts`; P01 `SOMBRA_XS`, `TEXTO_TITULO`, `ANEL`, `TOM`, `bg-n-sunken`; `ComposeConversation` (`dashboard/components-next/NewConversation/ComposeConversation.vue`, slot `trigger`); rota `search` (`?q=`, `modules/search/components/SearchView.vue:36`); `useKeyboardEvents`; `formatNumber` (`@chatwoot/utils`).
- Produces:
  - `ChipsStatus.vue` — props `ativo: String` (`open|pending|snoozed|resolved|all`), `contagens: Object | null`; emit `trocar(status)` (não emite ao clicar no ativo). `data-testid="lista-chip-<status>"`, `aria-pressed`.
  - `BuscaDaLista.vue` — sem props; Enter → `router.push({ name: 'search', query: q ? { q } : {} })`; "/" fora de campo foca o input; "+" abre `ComposeConversation`. `data-testid`: `lista-busca`, `lista-nova-conversa`.
  - `ChatTypeTabs.vue` — mesma interface de hoje (`items`, `activeTab`, `chatTabChange`, Alt+N); `data-testid="lista-segmento-<key>"`; textos por `$t` no template (o spec usa `global.mocks.$t`).
  - `ui.js` — `SEGMENTADO`, `SEGMENTADO_BOTAO`, `SEGMENTADO_ATIVO` (valores das Global Constraints; o P12 importa daqui).
  - `ChatListHeader.vue` — props de hoje (sem prop nova: os números vêm de `conversationStats.statusCounts`); slot padrão entre a linha 1 e a busca; `basicFilterChange(status, 'status')` também sai dos chips. Linha 1 começa no `<h1>` (o P09 põe o botão D24 antes dele).
  - i18n `RAMON.LISTA.{RESPONSAVEL, SEGMENTO.{me,unassigned,all}, BUSCA, BUSCA_ROTULO, ATALHO_BUSCA, NOVA_CONVERSA, ORDENAR, TROCAR_LAYOUT, FILTRO_AVANCADO}`.

- [ ] **Step 1: Escrever os testes**
  - `ChatTypeTabs.spec.js` (`items = [{ key: 'me', count: 0 }, { key: 'unassigned', count: 8 }, { key: 'all', count: 9 }]`, `activeTab: 'all'`, `$t: k => k`):
    - `'três segmentos com o nome do ramon e a contagem'` → textos `RAMON.LISTA.SEGMENTO.me 0`, `…unassigned 8`, `…all 9` (ignorando espaços); `role="group"` com `aria-label` `RAMON.LISTA.RESPONSAVEL`.
    - `'o ativo tem aria-pressed, fundo de superfície e sombra xs; contagem sempre slate-11'` → `lista-segmento-all` `aria-pressed="true"`, classes contêm `font-semibold`, `bg-n-surface-1` e `dark:bg-n-alpha-2`; os números com `text-n-slate-11 font-mono`.
    - `'clicar em outro emite chatTabChange; no ativo não'` → `unassigned` emite `[['unassigned']]`; `all` não emite.
    - `'número grande vem compacto e o rótulo trunca'` → `count: 1204` mostra `1.2K`; o `<span>` do rótulo tem `truncate`, o do número `shrink-0`; o botão tem `min-w-0`.
  - `ChipsStatus.spec.js` (`contagens = { open: 24, pending: 9, snoozed: 3, resolved: 31 }`, `ativo: 'pending'`, `$t: k => k`):
    - `'quatro chips na ordem, com os ícones do mockup'` → `open, pending, snoozed, resolved`; ícones `.i-lucide-circle-dot`, `.i-lucide-clock`, `.i-lucide-alarm-clock`, `.i-lucide-circle-check`.
    - `'só o ativo mostra o nome; os outros têm o nome no title'` → `lista-chip-pending` contém `CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.pending.TEXT` e `9`; `lista-chip-open` texto `24`, `title` `CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.open.TEXT`.
    - `'Pendentes ativo é neutro (resposta 14)'` → classes contêm `bg-n-sunken` e `text-n-slate-12`, nenhuma classe com `amber`.
    - `'Abertas ativo azul translúcido; Resolvidas ativo teal'` → `ativo: 'open'` contém `bg-n-blue-9/10` e `text-n-blue-11`; `ativo: 'resolved'` contém `bg-n-teal-9/15`.
    - `'sem contagem (filtro avançado) não mostra número'` → `contagens: null`: nenhum chip tem dígito.
    - `'número grande compacto; nome do ativo trunca e o número não encolhe'` → `resolved: 1204`, `ativo: 'resolved'` → `1.2K`; o nome tem `truncate`, o número `shrink-0`.
    - `'clicar emite trocar; no ativo não'` → `open` emite `[['open']]`; `pending` não emite.
  - `BuscaDaLista.spec.js` (`vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))`; stub `ComposeConversation: { template: '<div><slot name="trigger" :is-open="false" /></div>' }`; `attachTo: document.body`; `await flushPromises()` depois do mount, por causa do `useKeyboardEvents` assíncrono):
    - `'Enter com texto abre a busca com q'` → `push` com `{ name: 'search', query: { q: 'maria' } }`.
    - `'Enter vazio abre a busca'` → `push` com `{ name: 'search', query: {} }`.
    - `'"/" do teclado ABNT2 (code IntlRo) foca a busca'` → `document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', code: 'IntlRo', bubbles: true }))` → `document.activeElement` é o input `lista-busca`.
    - `'"/" digitado dentro de outro campo não rouba o foco'` → `<textarea>` focado recebe o keydown `/` → foco continua no textarea.
    - `'"+" é o gatilho da Nova conversa'` → `lista-nova-conversa` está dentro do stub de `ComposeConversation`, com `aria-label` `RAMON.LISTA.NOVA_CONVERSA`.
- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/components/widgets/specs/ChatTypeTabs.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ChipsStatus.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BuscaDaLista.spec.js`. Esperado: FAIL.
- [ ] **Step 3: Implementar `ChatTypeTabs.vue`** (troca o `woot-tabs` pelo segmentado: `SEGMENTADO` no contêiner, `SEGMENTADO_BOTAO` + `min-w-0 flex-auto justify-center gap-1.5 px-2` em cada botão, `SEGMENTADO_ATIVO` + `SOMBRA_XS` no ativo, criados agora em `ui.js`; textos com `$t` no template; o `<script>` fica igual, mais o import das constantes e do `formatNumber`).
- [ ] **Step 4: Implementar `ChipsStatus.vue`** — tabela local `CHIPS = [{ status: 'open', icone: 'i-lucide-circle-dot', ativo: TOM.blue }, { status: 'pending', icone: 'i-lucide-clock', ativo: 'bg-n-sunken text-n-slate-12' }, { status: 'snoozed', icone: 'i-lucide-alarm-clock', ativo: 'bg-n-sunken text-n-slate-12' }, { status: 'resolved', icone: 'i-lucide-circle-check', ativo: TOM.teal }]`; contêiner `flex min-w-0 items-center gap-1.5`.
- [ ] **Step 5: Implementar `BuscaDaLista.vue`** — `useKeyboardEvents({ '/': { action: e => { e.preventDefault(); input.value.focus(); } } })` (o tinykeys compara com `event.key`, que é "/" também no ABNT2; o wrapper do `useKeyboardEvents` já ignora o atalho dentro de campo); classes das Global Constraints; `ComposeConversation align="start"` com o `NextButton` azul `icon="i-lucide-plus"` `!size-[34px]` no `#trigger`.
- [ ] **Step 6: Montar o topo no `ChatListHeader.vue`** — raiz `flex flex-col gap-2 px-3 pb-2` (sai `h-[3.25rem]` e a borda); linha 1 `flex h-11 items-center gap-2`: `<h1>` com `TEXTO_TITULO truncate` = `t('CHAT_LIST.TAB_HEADING')`, chip neutro da caixa = `pageTitle` quando `pageTitle !== t('CHAT_LIST.TAB_HEADING')` (Comercial, Escritório, time, `#etiqueta`, Menções, pasta), a pílula de contagem de hoje só com filtro/pasta, espaço, botões de filtro/pasta de hoje (salvar/limpar/editar/apagar como ghost 28) e o `list-filter` com `#conversationFilterTeleportTarget` **só com filtro aplicado sem pasta**, `ConversationBasicFilter` só sem filtro/pasta, botão de layout `NextButton slate ghost xs icon="i-lucide-layout-list" !size-7 hidden md:inline-flex` (mesmo `toggleConversationLayout`, tooltip e `aria-label` `RAMON.LISTA.TROCAR_LAYOUT`; sai o `SwitchLayout`); `<slot />`; `<BuscaDaLista />`; linha dos chips `flex h-7 items-center gap-1.5` só sem filtro/pasta, com `<ChipsStatus :ativo="activeStatus" :contagens="conversationStats.statusCounts" @trocar="onStatusChip" />`, espaço e o `list-filter` (`id="toggleConversationFilterButton"`, ghost 28, `shrink-0`, tooltip e `aria-label` `RAMON.LISTA.FILTRO_AVANCADO`) + `#conversationFilterTeleportTarget`. Só um `#conversationFilterTeleportTarget` existe por vez. `onStatusChip(status)`: `store.dispatch('setChatStatusFilter', status)`, `updateUISettings({ conversations_filter_by: { status, order_by: chatSortFilter.value || wootConstants.SORT_BY_TYPE.LAST_ACTIVITY_AT_DESC } })`, `emit('basicFilterChange', status, 'status')` (o mesmo que o `handleStatusChange` do `ConversationBasicFilter` faz).
- [ ] **Step 7: `ChatList.vue` e `ConversationBasicFilter.vue`** — largura `w-[320px] 2xl:w-[380px]`; o `<ChatTypeTabs …>` sai do corpo e entra como filho do `<ChatListHeader>` (mesmo `v-if="!hasAppliedFiltersOrActiveFolders && !inbox.equipe"`). No `ConversationBasicFilter`, o `NextButton` passa de `faded` a `ghost` com `class="!size-7"` e o tooltip vira `RAMON.LISTA.ORDENAR` (+ `aria-label` igual).
- [ ] **Step 7b: Tirar a busca e o "Nova conversa" do menu nas telas da lista** — no `Sidebar.vue`, `v-if="!naListaDeConversas"` no `<div class="flex gap-2" …>` que contém os dois `RouterLink` da rota `search` e o `ComposeConversation`, com `const route = useRoute(); const naListaDeConversas = computed(() => isAConversationRoute(route.name, true));` (`isAConversationRoute` de `dashboard/helper/routeHelpers`, base + estendidas = toda rota que mostra a `ChatList`) e comentário `// FORK(ramon): busca e "+" ficam no topo da lista (visual LiderHub P04)`. Prompt §6.1.1: a busca vai para o topo da lista e o "+" não se duplica; nas telas sem lista (Contatos, Relatórios, Configurações) a busca global continua no menu. A conta (`SidebarAccountSwitcher`) e o logo ficam. Conferir `TZ=UTC npx vitest run app/javascript/dashboard/components-next/sidebar` verde.
- [ ] **Step 8: i18n** — `RESPONSAVEL` "Assignee" / "Responsável"; `SEGMENTO.me` "Mine" / "Minhas", `SEGMENTO.unassigned` "Unassigned" / "Não atribuídas", `SEGMENTO.all` "All" / "Todas"; `BUSCA` "Search conversations…" / "Buscar conversas…"; `BUSCA_ROTULO` "Search conversations" / "Buscar conversas"; `ATALHO_BUSCA` "/" / "/"; `NOVA_CONVERSA` "New conversation" / "Nova conversa"; `ORDENAR` "Sort" / "Ordenar"; `TROCAR_LAYOUT` "Switch layout" / "Trocar layout"; `FILTRO_AVANCADO` "Advanced filter" / "Filtro avançado".
- [ ] **Step 9: Rodar e ver passar** — comando do Step 2 + `equipeI18n.spec.js` + `TZ=UTC npx vitest run app/javascript/dashboard/components`. Esperado: PASS.
- [ ] **Step 10: Story da lista** — `ListaConversas.story.vue` (`<Story title="Ramon/Lista de conversas">`), copiando de `ConversasContatos.story.vue` o mock de `window.axios` (`responder`, `ERRO`), a rota por `provide(routeLocationKey/routerKey)`, `registerModule('route')` e os commits de usuário/caixas/agentes. Caixas: `1` "Comercial" (`Channel::Whatsapp`, `auto_create_lead: true`), `2` "Escritório" (`Channel::Whatsapp`, `portaria_enabled: true`). Conversas = as do mockup (`conversas.html` linhas 427–638; nomes fictícios), com `ramon_lead` (etapa/cor/tese/SDR/Closer), `additional_attributes.ramon_escritorio`, `first_reply_created_at`, `custom_attributes.ia_pausa`, `meta.assignee`. Cada Variant monta `<div class="flex h-screen bg-n-surface-1"><ChatList :conversation-inbox="<caixa>" /><div class="flex-1 border-l border-n-weak"><EmptyState /></div></div>`. A story só importa o que já existe em `origin/ramon` (`ChatList`, `EmptyState`, store) e o clique em "Todas" usa `document.querySelector('[data-testid="lista-segmento-all"]') ?? document.querySelectorAll('.conversations-list-wrap li a')[2]`, para a **mesma** story fotografar o "antes" (Task 6, Step 2b):
  - `comercial`: caixa 1, `ui_settings.conversations_filter_by.status = 'pending'`, `meta` `{ mine_count: 0, unassigned_count: 8, all_count: 9, status_counts: { open: 24, pending: 9, snoozed: 3, resolved: 31 } }`, 7 linhas da fila da IA, clique em `lista-segmento-all` depois de 1,5 s, Valdir aberto (`SET_CURRENT_CHAT_WINDOW`).
  - `abertas`: status `open`, `{ mine 6, unassigned 11, all 24 }` + os mesmos `status_counts`, 7 linhas da vista Abertas (3 com prazo: `created_at` = agora − 19 s, − 199 s, − 499 s), aba Todas, nenhuma aberta.
  - `escritorio`: caixa 2, status `pending`, `{ mine 2, unassigned 3, all 8, status_counts: { open: 13, pending: 8, snoozed: 1, resolved: 52 } }`, 8 linhas, aba Todas, Rosângela aberta.
- [ ] **Step 11: Aceite contra os prints (topo)** — harness em `http://localhost:6180/?s=ListaConversas&v=<comercial|abertas|escritorio>[&tema=dark]` a 1162×900 → `…\prints\C-lista\depois-<variant>-<claro|escuro>.png`; comparar a faixa x 278–598 com `conversas-comercial-claro/escuro.png`, `conversas-comercial-painel-fechado.png` + `mockup-abertas-escuro.png`, `conversas-escritorio-claro/escuro.png` + `conversas-escritorio-painel-fechado-escuro.png`. Conferir:
  - [ ] linha 1 de 44: "Conversas" 16/600 + chip "Comercial"/"Escritório"; ordenar e layout ghost 28 à direita;
  - [ ] segmentado 32, trilho cinza raio 8: Comercial Pendentes "Minhas 0 · Não atribuídas 8 · Todas 9"; Abertas "Minhas 6 · Não atribuídas 11 · Todas 24"; Escritório "Minhas 2 · Não atribuídas 3 · Todas 8"; ativo branco com sombra (escuro: `bg-n-alpha-2`); contagem mono slate-11; segmentos proporcionais;
  - [ ] busca 34 com lupa, "Buscar conversas…", tecla "/"; "+" azul 34;
  - [ ] chips 28: "24 · Pendentes 9 · 3 · 31" (Escritório "13 · Pendentes 8 · 1 · 52"; Abertas ativo azul "Abertas 24"); Pendentes ativo neutro; `list-filter` à direita sem cortar;
  - [ ] a lista começa em y = 171 (DevTools: topo 170 + borda 1);
  - [ ] o chip ativo = "Todas" do segmentado (invariante do P03);
  - [ ] tooltips "Ordenar", "Trocar layout", "Filtro avançado", "Nova conversa" (passar o mouse; `aria-label` igual);
  - [ ] o menu de Conversas não tem mais a busca nem o botão de Nova conversa (só o "+" da lista); em Contatos a busca do menu continua.
- [ ] **Step 12: FORK + lint + commit** — linhas novas:
  `| components/ChatListHeader.vue | topo da lista: título + chip da caixa, slot do segmentado, BuscaDaLista, ChipsStatus (números de conversationStats.statusCounts), list-filter na linha dos chips, ghost 28; sai o SwitchLayout | lista no padrão LiderHub (6.1.2) | visual-liderhub P04 |`
  `| components/widgets/ChatTypeTabs.vue | template: woot-tabs → segmentado (RAMON.LISTA.SEGMENTO.*); props, chatTabChange e Alt+N iguais | Minhas/Não atribuídas/Todas no topo (resposta 4) | visual-liderhub P04 |`
  `| components/widgets/conversation/ConversationBasicFilter.vue | botão de ordenar faded → ghost 28; tooltip RAMON.LISTA.ORDENAR | lista no padrão LiderHub | visual-liderhub P04 |`
  `| components/ChatList.vue | largura 320 / 2xl 380; ChatTypeTabs dentro do ChatListHeader | lista no padrão LiderHub | visual-liderhub P04 |`
  `| components-next/sidebar/Sidebar.vue | v-if no bloco busca + Nova conversa do cabeçalho do menu: some nas rotas de lista (isAConversationRoute base + estendidas), onde o topo da lista tem os dois | prompt 6.1.1 "Busca" | visual-liderhub P04 |`
  `npx eslint <arquivos>`; `git commit -m "feat(conversas): topo da lista com segmentado, busca e chips de status"`.

---

### Task 5: Estados da lista (vazio, carregando, falha) e "Selecione uma conversa"

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/EstadoVazio.vue` (kit, reusável)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/EstadoDaLista.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/listaConversas.js` (`estadoDaLista`, `fraseDoVazio`)
- Modify: `app/javascript/dashboard/components/ChatList.vue` (estado, `limparFiltros`, `tentarDeNovo`; sai o `<p>` do `CHAT_LIST.LIST.404`)
- Modify: `app/javascript/dashboard/components/widgets/conversation/EmptyState/EmptyState.vue` ("Selecione uma conversa"; sem spinner no meio)
- Modify: `tailwind.config.js` (`keyframes['ramon-pulso']`, `animation['ramon-pulso']`)
- Modify: `.../ramon/components/conversation/ListaConversas.story.vue` (Variants `vazio`, `carregando`, `erro`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`, `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `listaConversas.spec.js` (casos novos), `.../conversation/specs/EstadoDaLista.spec.js`, `.../ramon/components/specs/EstadoVazio.spec.js`, `app/javascript/dashboard/components/widgets/conversation/specs/EmptyState.spec.js`

**Interfaces:**
- Consumes: Task 2 `getChatListLoadError`; Task 1 `horaDaLista`.
- Produces:
  - `estadoDaLista({ carregando: boolean, falhou: boolean, total: number }) -> 'lista' | 'aviso' | 'carregando' | 'erro' | 'vazio'` — `total > 0` → `falhou ? 'aviso' : 'lista'`; senão `carregando` → `'carregando'`; senão `falhou` → `'erro'`; senão `'vazio'`.
  - `fraseDoVazio({ status: string, segmento: string | null, avancado: boolean, caixaComIa: string | null }, t) -> string`.
  - `EstadoVazio.vue` — props `icone: String = ''` (classe `i-lucide-*`), `titulo: String` (obrigatório), `texto: String = ''`, `largo: Boolean` (texto máx. 248 em vez de 240); slots `visual` (troca o círculo) e padrão (ação). Para o P11/P12 reusarem.
  - `EstadoDaLista.vue` — props `estado: 'aviso' | 'carregando' | 'erro' | 'vazio'`, `frase: String`, `podeLimpar: Boolean`, `horaUltima: String`; emits `limpar`, `tentar`. `data-testid`: `lista-aviso-falha`, `lista-carregando`, `lista-erro`, `lista-vazia`.
  - Tailwind `animate-ramon-pulso` (opacidade 1 → .55, 1,4 s, `cubic-bezier(0.2, 0.7, 0.3, 1)`, infinito) — o P12 (esqueleto do funil) reusa.
  - i18n `RAMON.LISTA.{VAZIO.{TITULO,FILTROS,IA,AVANCADO,LIMPAR}, ERRO.{AVISO,SEM_LISTA,TENTAR}, CARREGANDO, SELECIONE.{TITULO,TEXTO}}`.

- [ ] **Step 1: Escrever os testes**
  - `listaConversas.spec.js`:

```js
describe('estadoDaLista', () => {
  it.each([
    [{ carregando: false, falhou: false, total: 3 }, 'lista'],
    [{ carregando: true, falhou: false, total: 3 }, 'lista'],   // paginando: as linhas ficam
    [{ carregando: false, falhou: true, total: 3 }, 'aviso'],   // falhou ao atualizar: linhas + aviso
    [{ carregando: true, falhou: false, total: 0 }, 'carregando'],
    [{ carregando: true, falhou: true, total: 0 }, 'carregando'], // tentando de novo
    [{ carregando: false, falhou: true, total: 0 }, 'erro'],
    [{ carregando: false, falhou: false, total: 0 }, 'vazio'],
  ])('%o → %s', (entrada, saida) => expect(estadoDaLista(entrada)).toBe(saida));
});

describe('fraseDoVazio', () => {
  const PT = {
    'CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.pending.TEXT': 'Pendentes',
    'CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.open.TEXT': 'Abertas',
    'RAMON.LISTA.SEGMENTO.me': 'Minhas',
    'RAMON.LISTA.SEGMENTO.all': 'Todas',
    'RAMON.LISTA.VAZIO.FILTROS': '{filtros}.',
    'RAMON.LISTA.VAZIO.IA': 'As pendentes do {caixa} estão com a IA.',
    'RAMON.LISTA.VAZIO.AVANCADO': 'Filtro avançado ativo.',
  };
  const t = (k, p = {}) => PT[k].replace(/\{(\w+)\}/g, (_, n) => p[n]);
  it('Pendentes · Minhas na caixa com IA (texto do mockup)', () =>
    expect(fraseDoVazio({ status: 'pending', segmento: 'me', avancado: false, caixaComIa: 'Comercial' }, t))
      .toBe('Pendentes · Minhas. As pendentes do Comercial estão com a IA.'));
  it('sem a frase da IA fora de Pendentes ou em caixa sem IA', () => {
    expect(fraseDoVazio({ status: 'open', segmento: 'all', avancado: false, caixaComIa: 'Comercial' }, t)).toBe('Abertas · Todas.');
    expect(fraseDoVazio({ status: 'pending', segmento: 'me', avancado: false, caixaComIa: null }, t)).toBe('Pendentes · Minhas.');
  });
  it('sem segmentado (Equipe) só o status', () =>
    expect(fraseDoVazio({ status: 'pending', segmento: null, avancado: false, caixaComIa: null }, t)).toBe('Pendentes.'));
  it('filtro avançado ou pasta', () =>
    expect(fraseDoVazio({ status: 'open', segmento: null, avancado: true, caixaComIa: null }, t)).toBe('Filtro avançado ativo.'));
});
```

  - `EstadoVazio.spec.js`: `'círculo 40 com o ícone, título e texto'` (`icone: 'i-lucide-message-square'` → `.size-10.rounded-full.bg-n-sunken` contém `.i-lucide-message-square`; título com `font-semibold`; texto `max-w-[240px]`); `'largo usa 248'` → `max-w-[248px]`; `'slot visual troca o círculo; slot padrão vem embaixo'`.
  - `EstadoDaLista.spec.js` (`$t: k => k`; stub `I18nT` que renderiza o slot `hora`):
    - `'carregando: 8 esqueletos de 88, aria-busy, sem spinner'` → `lista-carregando` com `aria-busy="true"` e `aria-label` `RAMON.LISTA.CARREGANDO`; 8 filhos com `h-[88px]`; barras com `animate-ramon-pulso` e `motion-reduce:animate-none`; nenhum `Spinner`.
    - `'vazio: ilustração, título, frase e Limpar só quando pode'` → `lista-vazia` tem `svg` 120×88, `RAMON.LISTA.VAZIO.TITULO`, a frase passada; com `podeLimpar` há botão com `.i-lucide-filter-x` e `RAMON.LISTA.VAZIO.LIMPAR`, clique emite `limpar`; sem `podeLimpar` não há botão.
    - `'aviso: hora em mono dentro da frase e Tentar de novo'` → `lista-aviso-falha` com `role="alert"`, `.i-lucide-cloud-off`, `<span class="font-mono …">14:06</span>`; botão `RAMON.LISTA.ERRO.TENTAR` emite `tentar`.
    - `'erro sem lista: linha vermelha + Tentar de novo'` → `lista-erro` contém `RAMON.LISTA.ERRO.SEM_LISTA` com `text-[rgb(var(--ramon-perigo-texto))]`; botão emite `tentar`.
  - `EmptyState.spec.js` (store Vuex mínimo: `getSelectedChat {}`, `getAllConversations [{ id: 1 }]`, `inboxes/getInboxes [{ id: 1 }]`, `inboxes/getUIFlags { isFetching: false }`, `getChatListLoadingStatus false`; `useAdmin`/`useAccount` mockados): `'sem conversa aberta mostra "Selecione uma conversa" sem imagem'` → `EstadoVazio` com `titulo` `RAMON.LISTA.SELECIONE.TITULO`, nenhum `<img>`; `'lista sem conversas também mostra o mesmo vazio'` (`getAllConversations []`); `'carregando a lista não mostra spinner no meio'` (`getChatListLoadingStatus true` → nenhum `woot-loading-state`).
- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/listaConversas.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/specs/EstadoVazio.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/EstadoDaLista.spec.js app/javascript/dashboard/components/widgets/conversation/specs/EmptyState.spec.js`. Esperado: FAIL.
- [ ] **Step 3: Implementar** `estadoDaLista`, `fraseDoVazio` (une `t(status)` e `t(segmento)` com " · " em `VAZIO.FILTROS`; acrescenta `" " + VAZIO.IA` quando `status === 'pending' && caixaComIa`), `EstadoVazio.vue` (`flex flex-col items-center p-6 text-center`; círculo `mb-4 grid size-10 place-items-center rounded-full bg-n-sunken text-n-slate-10` com ícone `size-4`; título `mb-2 text-sm font-semibold leading-5 text-n-slate-12`; texto `text-[13px] leading-5 text-n-slate-11`), `EstadoDaLista.vue` (valores das Global Constraints; esqueletos com uma tabela de classes estáticas copiada do mockup, linhas 563–570: `[['w-[112px]','w-[92%]','w-16'], ['w-[136px]','w-[78%]','w-[88px]'], ['w-24','w-[86%]','w-[72px]'], ['w-[124px]','w-[70%]','w-16'], ['w-[104px]','w-[90%]','w-24'], ['w-[140px]','w-[74%]','w-16'], ['w-[116px]','w-[82%]','w-20'], ['w-[100px]','w-[88%]','w-[72px]']]` = barra do nome, da prévia e da tese; hora `w-8`; chip `h-3.5 w-[72px]`; gap entre barras 10 px). Ilustração inline (paths de `conversas.html` linhas 548–552, classes `stroke-n-strong`, `stroke-n-slate-10`, tracejado `[stroke-dasharray:3_4]`, `fill-none`, `stroke-[1.5]`).
- [ ] **Step 4: `tailwind.config.js`** — `keyframes: { 'ramon-pulso': { '50%': { opacity: '0.55' } } }`, `animation: { 'ramon-pulso': 'ramon-pulso 1.4s cubic-bezier(0.2, 0.7, 0.3, 1) infinite' }`.
- [ ] **Step 5: `EmptyState.vue`** — no bloco `v-else-if="!uiFlags.isFetching && !loadingChatList"`, os dois `EmptyStateMessage` viram `<EstadoVazio icone="i-lucide-message-square" :titulo="$t('RAMON.LISTA.SELECIONE.TITULO')" :texto="$t('RAMON.LISTA.SELECIONE.TEXTO')" />`; o `<woot-loading-state>` sai (sem spinner no meio, prompt §6.1.2 item 8); o ramo "sem caixas" (`OnboardingView`) fica igual.
- [ ] **Step 6: `ChatList.vue`** — `const falhaDaLista = useMapGetter('getChatListLoadError')`; `estadoDaTela = computed(() => estadoDaLista({ carregando: chatListLoading.value, falhou: falhaDaLista.value.falhou, total: conversationList.value.length }))`; `fraseVazio` com `segmento: hasAppliedFiltersOrActiveFolders.value || inbox.value.equipe ? null : activeAssigneeTab.value`, `avancado: hasAppliedFiltersOrActiveFolders.value`, `caixaComIa: inbox.value.auto_create_lead ? inbox.value.name : null`; `podeLimpar = !hasActiveFolders.value && !inbox.value.equipe && (hasAppliedFilters.value || activeAssigneeTab.value !== ALL)`; `horaUltima` = `horaDaLista(Math.floor((ultimaCargaEm ?? Date.now()) / 1000), Date.now(), nomes)` (`nomes` montados como na `LinhaConversa`; `// ponytail: sem carga boa, só há linhas vindas do websocket; mostra a hora atual`); `limparFiltros()` = `activeAssigneeTab.value = ALL; resetAndFetchData();`; `tentarDeNovo()` = `resetAndFetchData()` (`// ponytail: recarrega a lista inteira; o ReconnectService tenta de novo sozinho na próxima reconexão`). No template: `<EstadoDaLista v-if="estadoDaTela === 'aviso'" estado="aviso" class="mx-3 mb-2" …/>` logo depois do `ChatListHeader`/`EquipeNova1a1`; o `<p>` do 404 vira `<EstadoDaLista v-else-if="estadoDaTela !== 'lista'" :estado="estadoDaTela" class="min-h-0 flex-1 border-t border-n-weak" …/>`; `ConversationList` com `v-show="['lista', 'aviso'].includes(estadoDaTela)"`, `class="border-t border-n-weak"` e `:is-loading="chatListLoading && conversationList.length > 0"` (o spinner de paginação continua; no 1º carregamento quem aparece é o esqueleto).
- [ ] **Step 7: i18n** — `VAZIO.TITULO` "No conversations match these filters" / "Nenhuma conversa com esses filtros"; `VAZIO.FILTROS` "{filtros}." / "{filtros}."; `VAZIO.IA` "Pending conversations in {caixa} are with the AI." / "As pendentes do {caixa} estão com a IA."; `VAZIO.AVANCADO` "Advanced filter on." / "Filtro avançado ativo."; `VAZIO.LIMPAR` "Clear filters" / "Limpar filtros"; `ERRO.AVISO` "Couldn't update the list. Showing the one from {hora}." / "Não foi possível atualizar a lista. Mostrando a de {hora}."; `ERRO.SEM_LISTA` "Couldn't load the conversations." / "Não foi possível carregar as conversas."; `ERRO.TENTAR` "Try again" / "Tentar de novo"; `CARREGANDO` "Loading conversations" / "Carregando conversas"; `SELECIONE.TITULO` "Select a conversation" / "Selecione uma conversa"; `SELECIONE.TEXTO` "Pick a conversation in the list to see the messages and reply." / "Escolha uma conversa na lista para ver as mensagens e responder.".
- [ ] **Step 8: Rodar e ver passar** — comando do Step 2 + `equipeI18n.spec.js` + `equipeLista.spec.js`. Esperado: PASS.
- [ ] **Step 9: Variants de estado na story** — `vazio`: caixa 1, status `pending`, aba Minhas (padrão), `payload: []`, `meta` `{ mine 0, unassigned 8, all 9, status_counts: { open 24, pending 9, snoozed 3, resolved 31 } }`. `carregando`: a rota `conversations` responde `new Promise(() => {})` (símbolo `PENDENTE` no `responder`), o `meta` responde com os números. `erro`: carrega as 7 linhas da fila da IA, depois de 1,5 s troca `conversations` para `ERRO` e chama `store.dispatch('fetchAllConversations')` (o que o `ReconnectService` faz) → linhas + aviso.
- [ ] **Step 10: Aceite contra os prints (estados)** — harness `?s=ListaConversas&v=<vazio|carregando|erro>[&tema=dark]` a 1162×900 → `depois-<variant>-<claro|escuro>.png`; comparar com `conversas-vazio-*`, `conversas-carregando-*`, `conversas-erro-*` (lista = x 278–598; no `vazio` também a coluna da conversa = x 599–1440, que a 1162 é a faixa x 321–1162). Conferir:
  - [ ] vazio: ilustração 120×88 a 72 do topo da lista, "Nenhuma conversa com esses filtros", "Pendentes · Minhas. As pendentes do Comercial estão com a IA." (2 linhas, máx. 248), "Limpar filtros" 28 com `filter-x`; à direita, círculo 40 + "Selecione uma conversa" + texto de 2 linhas, centrados; clicar em "Limpar filtros" leva a "Todas 9" com as linhas;
  - [ ] carregando: 8 esqueletos de 88 com a grade real, pulso, nenhum spinner; topo com os números;
  - [ ] erro: aviso cinza entre os chips e a lista, `cloud-off` vermelho 14, hora mono, "Tentar de novo" azul; linhas da última versão abaixo;
  - [ ] escuro: barras do esqueleto em #282828, aviso legível (≥ 4,5:1), ilustração visível.
- [ ] **Step 11: FORK + lint + commit** — linhas novas:
  `| components/widgets/conversation/EmptyState/EmptyState.vue | "Selecione uma conversa" pelo EstadoVazio do kit; sai o spinner central | estado vazio 6.1.6 | visual-liderhub P04 |`
  `| components/ChatList.vue (estado) | EstadoDaLista (aviso/vazio/carregando/erro) no lugar do CHAT_LIST.LIST.404; limparFiltros/tentarDeNovo | estados da lista 6.1.2 itens 6–8 | visual-liderhub P04 |`
  `| tailwind.config.js | keyframes/animation ramon-pulso | esqueleto (prompt §7) | visual-liderhub P04 |`
  `npx eslint <arquivos>`; `git commit -m "feat(conversas): estados vazio, carregando e falha da lista"`.

---

### Task 6: Verificação inteira, revisão e PR

**Files:** nenhum novo (correções da revisão como `fix(conversas): …`).

- [ ] **Step 1: Suíte e lint** — `TZ=UTC npx vitest run app/javascript/dashboard` (esperado: verde; atenção a `equipeLista`, `equipeCaixaETopo`, `leadNaConversa`, `conversations/*`, `conversationStats/*`, `equipeI18n`) e `npx eslint $(git diff --name-only origin/ramon -- '*.js' '*.vue')`.
- [ ] **Step 2: Lista grande** — na story `comercial`, trocar o payload por 300 conversas geradas (só na máquina, sem commit) e rolar: sem salto, cada linha 88 (lista virtual intacta).
- [ ] **Step 2b: Prints "antes" com a mesma story** — worktree destacada na base do ramo (spec §8.2; nunca `git checkout origin/ramon -- arquivos`): `git worktree add --detach ../ramon-hub-wt-antes $(git merge-base HEAD origin/ramon)`, `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` nela, copiar o harness e **só** `ListaConversas.story.vue` deste ramo para o mesmo caminho dela (fora do git dela, não commitar), `npx vite --config tmp/design-harness/vite.config.mjs --port 6181` em segundo plano e fotografar, claro e escuro, a 1162×900 com `--virtual-time-budget=20000`:

```bash
CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"; P="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/C-lista"
for v in comercial abertas escritorio vazio carregando erro; do for t in claro escuro; do
  q=""; [ "$t" = escuro ] && q="&tema=dark"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$TEMP/chrome-p04-antes" --window-size=1162,900 --virtual-time-budget=20000 \
    --screenshot="$P/antes-$v-$t.png" "http://localhost:6181/?s=ListaConversas&v=$v$q"
done; done
```

  Esperado: a lista de hoje (abas sublinhadas, cartão de 3 alturas, spinner/"There are no active conversations") com os mesmos dados. A linha `linha (estados)` não tem "antes" (o `LinhaConversa` não existe lá): célula "não existia". Abrir 2 PNGs com Read; parar o Vite; `git worktree remove --force ../ramon-hub-wt-antes`.
- [ ] **Step 3: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub + Global Constraints; Spec: prompt §6.1.2, §6.1.3, §6.1.6, §6.2 "Lista", §9 "Conversas: lista (PR 2)"). Corrigir o que for confirmado.
- [ ] **Step 4: Push e PR** — `git push -u origin feat/lista-conversas` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(conversas): lista no padrão LiderHub`. Corpo com `mattpocock-skills:pr`, contendo: tabela "contrato conferido" (Task 0); prints `depois-*` (links para a pasta `C-lista`); a lista "Conversas: lista (PR 2)" do prompt §9 marcada, com "Contador do menu como número simples; ativo em 600" marcado **"não é deste pacote (P02)"**; e **decisões para o Eduardo confirmar no print** (vale o mockup até ele dizer outra coisa):
  1. "Seg" = atividade de 2 a 6 dias atrás (regra do WhatsApp); 7+ dias = "dd/MM", sem ano;
  2. selo de prazo só em Aberta/Pendente da caixa que cria lead e até 24 h depois do prazo (regra do #177);
  3. cartão expandido desligado (o botão de layout só alarga a lista; o `ConversationCardExpanded` fica no código, sem uso na lista);
  4. o nome da caixa e a prioridade saem do cartão (em "Todas as conversas" a linha 3 diferencia Comercial e Escritório);
  5. "Filtro avançado ativo." como frase do vazio com filtro/pasta;
  6. "Tentar de novo" recarrega a lista inteira;
  7. o menu de ordenar continua com o seletor de status (inclui "Todas", que não tem chip);
  8. a busca e o "Nova conversa" saem do cabeçalho do menu nas telas de lista de conversa (ficam no topo da lista); em Contatos, Relatórios e Configurações a busca do menu continua;
  9. sem a animação FLIP de "conversa nova no topo" (prompt §7): a lista é virtual e não aceita `<TransitionGroup>`; a linha nova aparece seca.
  CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --title "…" --body-file <arquivo>`.
- [ ] **Step 5: Merge** com CI verde (merge contínuo). **Sem deploy próprio**: sobe no deploy do pacote C (Task 7).

---

### Task 7: Pacote C — página comparar, smoke e deploy

**Files:**
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\C-lista\comparar.html`
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova `BE`, logo depois da `BD` do P03)

- [ ] **Step 1: `comparar.html`** — HTML estático, sem rede: título "Pacote C · Lista de conversas (P03 + P04)"; uma linha de texto "P03 · contagem por status — sem print; prova = smoke BD (API)"; depois duas seções, **Claro** e **Escuro**, com uma linha por estado (`comercial`, `abertas`, `escritorio`, `vazio`, `carregando`, `erro`, `linha (estados)`) e três colunas **antes | depois | mockup**. A coluna da lista mostra só a região de 320: `<div style="width:320px;height:900px;overflow:hidden"><img src="depois-comercial-claro.png"></div>` para o hub e `<div …><img src="../conversas-comercial-claro.png" style="margin-left:-278px"></div>` para o mockup; no `vazio` acrescentar uma linha com a área inteira (1162 de largura: hub inteiro × mockup com `margin-left:-278px`). "Antes" que não existia = célula com o texto "não existia". Abrir no Chrome e conferir com Read que todas as imagens carregam.
- [ ] **Step 2: Mandar ao Eduardo** o caminho clicável da pasta `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\C-lista\` e a lista de decisões da Task 6 Step 4. Ajuste pedido = PR `fix(conversas): …` e novo print antes do deploy.
- [ ] **Step 3: Smoke `BE` no consolidado** — título `## BE. Lista de conversas no padrão LiderHub (P04, PR #<n> — pacote C com o P03, sem migração)`, em bloco por seção:
  - **Topo (Comercial):** "Conversas" + chip "Comercial"; segmentado com os mesmos números das abas antigas; chips com número e o ativo igual a "Todas"; Pendentes ativo cinza; "/" no teclado do PC da equipe foca a busca; Enter abre a busca com o texto; "+" abre Nova conversa; ordenar e filtro avançado abrem como antes.
  - **Cartão:** linhas de 88; hora "14:02" / "Ontem" / dia da semana / "dd/MM"; na fila da IA, quadrado petróleo com robô; conversa nova do celular de teste no Comercial: selo "5:00" que desce, âmbar em 2:00, vermelho "+m:ss" depois; responder → o selo some; Alt+J/Alt+K andam na lista; marcar várias pelo avatar e usar a ação em lote; botão direito com o menu de hoje.
  - **Escritório:** chip "Meu processo"/"Recepção" no lugar da etapa; "IA de andamento" quadrada nas de Meu processo sem responsável; chips e segmentado com números.
  - **Estados:** Pendentes + Minhas sem conversas → ilustração, frase com a IA e "Limpar filtros" → Todas; DevTools "Slow 3G" + recarregar → 8 esqueletos, nenhum spinner; DevTools "Offline" + trocar de chip → "Não foi possível carregar as conversas."; voltar "Online" + "Tentar de novo" → lista; nenhuma conversa aberta → "Selecione uma conversa".
  - **Escuro e 1366:** repetir topo e cartão no tema escuro e num PC 1366 (lista 320, nada cortado).
  - **Equipe intacta:** caixa Equipe com a hora verde, o selo "@" e o cartão de antes.
- [ ] **Step 4: Deploy do pacote C** (P03 + P04 juntos, **só depois do "aprovado" do Eduardo no `comparar.html`**), comando para ele rodar com `!` — sem migração, sem env nova:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

  Esperado: a revisão impressa = o squash do PR do P04 (último do pacote). Depois de ~2 min: `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Então o smoke `BD` (item 1, API) e o `BE`; marcar no consolidado "NO AR <data>, VPS web+worker=<sha>".
- [ ] **Step 5: Registrar e limpar** — atualizar a memória `liderhub-visual-no-hub.md` (P04 no ar, decisões confirmadas ou trocadas pelo Eduardo); `git worktree remove ../ramon-hub-wt-p04-lista`.
