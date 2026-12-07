# Visual LiderHub · P09 — Painel do lead (topo, identidade compacta, híbrido e abas) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O painel lateral da conversa do Comercial fica igual ao mockup aprovado (`conversas.html#comercial`, `#perdido`, `?menu=botao&recolhido=1`): 340 fixo com e sem lead, barra de ícones de 48 com X, as 7 abas no lugar (a que não vale fica apagada, D23), identidade compacta (D22), ETAPA/VALOR de 40 e as seções ATENDIMENTO e CASO em linhas de 32 (D4 híbrido, D17 linha), flash quando a mudança vem do WebSocket, e o botão D24 que recolhe o menu de Conversas.

**Architecture:** Dois módulos novos de kit, profundos e reaproveitados pelo P11: `LinhaDado.vue` (a linha chave–valor de 32 com popover, teclado e Esc) e `SecaoRecolhivel.vue` (título caps com chevron). Dois módulos de comportamento: `useFlashRemoto` (pisca a linha só quando a mudança não veio de um clique/troca do usuário nos últimos 2 s) e `estadoMenuConversas` (regra pura do D24). `SecaoAtendimento.vue` e `SecaoCaso.vue` compõem as linhas com os mesmos getters/actions do `ConversationAction.vue` (sem editá-lo). O `LeadPanelBody` perde a faixa, os campos rotulados e o "Mais da conversa", e ganha a barra com slot `#fechar`; a lógica de etapa continua no `useTrocaEtapa` do P05; Tese, SDR, Closer, Origem e DCB seguem em controles **nativos** (select/date) vestidos de linha, o que mantém os `data-testid` e os testes.

**Tech Stack:** Vue 3 `<script setup>`, Vuex, Tailwind (cores do `theme/colors.js` + constantes do kit em `ui.js`), `@vueuse/core` (`onKeyStroke`, `onClickOutside`, `useEventListener`), `floating-vue` (`v-tooltip`), `components-next` (`Button`), menus flutuantes com as constantes do P05 (`MENU_FLUTUANTE`, `ITEM_POP`), vitest + `@vue/test-utils`.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (seções 2, 4, 5.1 D4/D16/D17/D22/D23/D24, 5.2 respostas 3 e 16, 6, 8, 9). Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.1.8 (inteiro), §4.1/§4.2 (D4, D16, D17, D22, D23, D24), §5.3–5.10, §6.0 item 9, §7 ("Valor mudou"), §9 PR 5 e "Aceite: Painel do lead (PR 5)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html` (painel nas linhas 885–1070; CSS em `base.css` 436–469, 741–765, 826–849). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`.

**Pacote de aprovação:** E · Painel do lead (junto com o P08). **Backend:** não. **Depende de:** P01 (tokens e kit), P05 (`useTrocaEtapa`), P08a + P08b (prioridade única, opção B decidida em 07/12; só a Task 9). Vem **depois do P04** na ordem (C antes de E): o `ChatListHeader.vue` já chega com o topo novo da lista.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em cada task, nas costuras listadas abaixo), `mattpocock-skills:codebase-design` (as costuras são `LinhaDado`, `useFlashRemoto`, `estadoMenuConversas`, `SecaoAtendimento`, `SecaoCaso`; o `LeadPanelBody` só compõe), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste combinadas (tdd):**

| Costura | Pega | Não pega |
|---|---|---|
| `LeadPanelBody` por `data-testid` (spec existente, 97 testes no checkout de 07/12) | ordem do Resumo, abas e D23, etapa/valor, identidade, regras de exibição | pixel, cor, tooltip real |
| `LinhaDado` (montagem real) | Enter/Espaço/clique abrem, Esc fecha e devolve o foco, clique fora fecha, chevron | posição fina do popover |
| `useFlashRemoto` (relógio falso) | remoto pisca 360 ms, clique/troca local nos 2 s anteriores não pisca, troca de lead não pisca | a animação em si |
| `estadoMenuConversas` (função pura) | quando o botão D24 aparece e quando o menu some | o layout de 702 px |
| `SecaoAtendimento` / `SecaoCaso` (montagem real, store falsa) | linhas, vazios, dispatches de Atendente/Time/Etiquetas/Prioridade | — |
| `FaixaQuemAtende`, `LeadConversationPanel`, `ConversationSidebar` (specs existentes) | linha Atendente, barra/X/estados, largura 340 | — |

## Global Constraints

- **Fonte da verdade visual:** mockup > prompt (spec, "Precedência"). Divergência que muda comportamento = parar e perguntar ao Eduardo. Decisões valem como valor, nunca como chave de configuração (YAGNI): D4 = híbrido, D16 = 340, D17 = linha, D22 = compacta, D23 = desabilitadas, D24 = botão.
- **Não trocar a classe de fundo de nenhum componente** (D2): `ConversationSidebar` continua `bg-n-surface-2`; a barra de ícones não ganha fundo próprio.
- **Largura:** painel `md:w-[340px] md:min-w-[340px]` **com e sem lead** (some o `2xl:` 480/360 e o 420/320). Abaixo de 768 continua gaveta (`max-w-sm`, já). A 1440: conversa 502; menu recolhido ~702; painel fechado 842. A 1366: 428 / 768.
- **Barra de ícones:** altura 48 (`h-12`), `px-2`, `gap-1`, `border-b border-n-weak`, na mesma linha de base do cabeçalho da conversa (48). Abas `size-8` (32) `rounded-lg`, ícone `size-4` (16), traço 1,75. Ordem e ícones: Resumo `i-lucide-user` · Docs `i-lucide-file-check` · Scripts `i-lucide-message-square-text` · Notas `i-lucide-sticky-note` · Simular `i-lucide-calculator` · Contrato `i-lucide-file-pen-line` (o `file-signature` do mockup é alias Lucide desse mesmo desenho) · Atividade `i-lucide-history`. Ativa: `bg-n-sunken text-n-slate-12`; inativa: `text-n-slate-10 hover:bg-n-alpha-1`. Depois das abas, espaçador e o X (ghost 32, slot `#fechar`).
- **D23:** a aba que não vale fica no lugar com `opacity-40`, `aria-disabled="true"` (sem o atributo `disabled`, para a tooltip abrir), clique sem efeito. Hoje só muda algo para lead perdido (Contrato) e, na gaveta do Funil sem tese nem conversa, Docs. Tooltip do Contrato: "Contrato: só em etapa aberta ou no ganho", largura máx. 160, `bottom-start` (encostada à direita da aba, sem cobrir o nome).
- **Marcadores:** Docs pendente = bolinha 6 (`size-1.5 rounded-full`) em `top-[5px] right-[5px]`, `bg-[rgb(var(--ramon-atencao-texto))]` (#92400E / #FBBF24); Simular com última simulação = mesma bolinha em `bg-[rgb(var(--ramon-sucesso-texto))]`; Notas = contador 10/14 600 mono tabular, `min-w-[14px] px-[3px] rounded-full bg-n-sunken text-n-slate-12`, anel 2 px da cor do painel, em `top-0.5 right-px`.
- **Identidade (D22):** `flex items-center gap-3 px-3 pt-3.5` (14 12 0); avatar 40 (foto redonda ou iniciais pastel do P01); nome 14/600 `text-n-slate-12` truncado; ficha `i-lucide-id-card` e ⋯ `i-lucide-ellipsis` ghost 28, `gap-0.5`, à direita (`ml-auto`); telefone 13/20 mono `text-n-slate-11` (hover `text-n-slate-12`), clique copia, no formato do mockup **"+55 47 99812-3184"** (o `formatPhoneBr` só é usado neste painel: muda para sem parênteses, Task 3). "Lead desde 05 dez 2026 · via …" 12/16 `text-n-slate-10`, sem itálico, `px-3 pt-1.5`.
- **Ações:** `flex gap-2 px-3 pt-3`, dois botões secundários 28 (borda `border-n-weak`, fundo da superfície, `hover:border-n-strong hover:bg-n-alpha-black2` = `.btn-sec:hover` do mockup, `px-2.5`, texto 12): "✦ Sugerir resposta" (`i-lucide-sparkles`, só na conversa) e "+ Tarefa" (`i-lucide-plus`); no lead perdido "Reabrir lead" (`i-lucide-rotate-ccw`) no lugar do Sugerir. WhatsApp só na gaveta. Selo de prescrição na mesma linha, depois dos botões.
- **ETAPA/VALOR (D4):** `grid grid-cols-2 gap-2 mx-3 mt-4`; sobrescrito 11/16 600 caps `tracking-[.06em] text-n-slate-10 mb-1.5`; controle `h-10 px-2.5 gap-2 rounded-lg border border-n-weak bg-n-alpha-black2 hover:border-n-strong`, texto 13/500 `text-n-slate-12`; bolinha 8 na cor da etapa; chevron 12 `text-n-slate-10` à direita. VALOR: "R$ 7.200" 14/600 mono tabular, vazio "Sem valor" em **`text-n-slate-11`** (o mockup usa `--rh-text-3`, mas sobre o campo `bg-n-alpha-black2` o slate-10 dá 4,2:1 no claro e a regra 5.3 / `regras-de-design.md` manda slate-11 sobre campo cinza; listar no PR); selo "auto" chip neutro altura 18, `px-[5px]`, texto 11. `data-testid` `panel-stage` e `panel-value-chip` mantidos.
- **Seções (ATENDIMENTO, CASO):** botão do título `flex items-center gap-1 w-full h-7 mt-6 px-3 rounded-md` 11/600 caps `tracking-[.06em] text-n-slate-10 hover:text-n-slate-11`; chevron 12 `text-n-slate-10`, gira −90° fechada (100 ms); texto começa a 28 da borda; abertas por padrão; `aria-expanded`.
- **Linha de dado (LINHA_DADO):** `grid grid-cols-[16px_88px_minmax(0,1fr)_auto] items-center gap-x-2 h-8 mx-1 px-2 rounded-md`, 13/20. Ícone 16 `text-n-slate-10` (borda a 12), rótulo `text-n-slate-11` truncado (a 36), valor `text-n-slate-12` na coluna de 132, sem quebra e truncado; vazio `text-n-slate-10`; sem divisor. Interativa (com menu ou `seta`): `hover:bg-n-alpha-1` e chevron 12 (`opacity-0` → 1 no hover/foco). Linha só clicável (Protocolo, que copia): `hover:bg-n-alpha-1` e `cursor-pointer`, sem chevron (`button.kv` sem `.kv-ed` no mockup). Linha "alta" (Etiquetas): `min-h-8 h-auto py-1.5 items-start`, valor quebra (`flex-wrap gap-1.5 gap-y-1`).
- **Linhas e textos** (ícone · rótulo · vazio): ATENDIMENTO — `ticket` Protocolo "#212" mono, clique copia · `user-check` Atendente ("IA atendendo · Assumir" / "Larissa Prado · Devolver à IA"; vazio "Sem atendente") · `users` Time ("Sem time") · `signal` Prioridade ("Sem prioridade"; title "Uma prioridade só: a mesma no cartão do funil e na conversa") · `message-circle` Canal ("WhatsApp · Comercial") · `headset` SDR ("Sem SDR") · `briefcase` Closer ("Sem Closer"). CASO — `scale` Tese ("Escolher tese") · `calendar-x` DCB (dd/mm/aaaa mono; "Sem DCB") · `megaphone` Origem ("Sem origem") · `tag` Etiquetas (chips; vazio "Nenhuma"; "+" ghost 20) · `hourglass` Contato desde ("05 dez 2026"; vazio "—").
- **Editáveis por popover com teclado:** Atendente, Time, Prioridade, Etiquetas (Enter/Espaço abrem, Esc fecha e devolve o foco, clique fora fecha). Popover: `MENU_FLUTUANTE` do P05 (`rounded-xl bg-n-solid-2 p-1` + `SOMBRA_POP` = `.pop.lista` do mockup) com `absolute right-1 top-full mt-1 z-20 w-[248px]` e `role="menu"`; itens `ITEM_POP` (`role="menuitemcheckbox"`/`menuitemradio`, `i-lucide-check size-4` no atual), `data-testid="lead-opcao-<campo>-<id>"`; entra e sai só com fade 100 (`<Transition>` com `transition-opacity duration-100`, prompt §7). **Ancorado à direita** (`right-1`): com `left` a 128 e 248 de largura passaria dos 340 e seria cortado pelo `overflow-x-hidden` do corpo. **Não usar o `DropdownMenu`** do components-next: ele traz pele própria (`bg-n-alpha-3` + blur, `pt-2`) diferente da `.pop` do mockup e é primitivo do Chatwoot (prompt §8.2: não editar). Tese, SDR/Closer (só admin), Origem (canal da captação) e DCB: controle nativo dentro do valor. Atendente, Time, Prioridade e Etiquetas usam os mesmos getters/actions do `ConversationAction.vue` (`assignAgent`, `assignTeam`, `conversationLabels/update` via `useConversationLabels`, prioridade pelo caminho do P08). **Não editar** `ConversationAction.vue`, `ContactDetailsItem.vue` nem `LabelBox.vue`.
- **Cartões** (`flex flex-col gap-3 mx-3 mt-6`, cada um `CARTAO` = raio 12, `p-4`, `border-n-weak`, `bg-n-solid-1`, + `SOMBRA_XS` do P01), em ordem: Próximo passo (filete 3 px `--rh-warning-fg` = `CARTAO_STATUS` + `!border-l-[3px] border-l-[rgb(var(--ramon-atencao-texto))]`; o `border-l-4` do `CARTAO_STATUS` é 4 px), Resumo da IA (quadrado IA 20, citação `border-l-2 border-n-weak` 13/20 `line-clamp-3` + "ver mais"), Documentos (barra 4 `bg-n-brand` sobre `bg-n-sunken`), Andamento, Temperatura e Risco (como hoje, condicionais como hoje). Lead perdido: cartão "MOTIVO DA PERDA" (`p-3`) logo abaixo de ETAPA/VALOR, `mt-4`.
- **Flash** (prompt §7 "Valor mudou" e "Chip entrando"): mudança de Atendente, Time, Etapa ou Etiquetas **vinda de fora** acende a linha com `.ramon-flash` (360 ms: segura 120, esmaece 240) e o valor entra com escala .85→1, opacidade .3→1, blur 2px→0 em 220 ms `--ramon-ease-out`; chips de etiqueta entram com escala .9→1 + fade em 130 ms, cascata de 70 ms (`--ramon-stagger`), e a 2ª etiqueta não repete o flash da linha. Edição local não pisca; a carga inicial do painel também não. `prefers-reduced-motion` zera a entrada (o flash é cor e fica).
- **Esqueleto:** blocos `ESQUELETO = 'block rounded bg-n-sunken animate-ramon-pulso motion-reduce:animate-none'` (constante nova em `ui.js`, Task 2; `animate-ramon-pulso` = 1,4 s, opacidade .55, criada pelo P04 no `tailwind.config.js`; o mockup `.esq` tem raio 4 e altura 10). O P11 reaproveita.
- **D24:** ghost 28 `i-lucide-panel-left` **antes** de "Conversas" no topo da lista (como no print), só com o painel aberto; recolhe/reabre o menu de Conversas (200); lembrado por usuário em `uiSettings.ramon_menu_conversas_recolhido`; o trilho fica sempre; com o painel fechado o menu volta.
- **"Mais da conversa" sai** (macros foram para o cabeçalho no P05). **Dados anotados (A5)** fica fora (P18).
- **i18n:** nada de string solta. Chaves novas em `app/javascript/dashboard/i18n/locale/en/ramon.json` (inglês) **e** o mesmo caminho em `pt_BR/ramon.json` com o texto exato do mockup (prompt §8.4; prática do hub, ex.: #384; o print confere o PT). Rótulo nativo só quando o texto bate com o mockup (§8.4): Prioridade = `CONVERSATION.PRIORITY.TITLE` ("Prioridade"); Atendente e Time ganham chave nova porque o nativo diz "Agente atribuído" / "Time atribuído". `RAMON.LEAD_PANEL.RETRY` é usada em ~25 telas: trocar o pt_BR para "Tentar de novo" muda todas (é o texto do mockup em todos os erros; listar no PR). Texto que fala com cliente: nenhum neste PR.
- **Testes:** `npx vitest run <arquivo>`; lint `npx eslint <arquivos>`. No worktree novo: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest). Manter todos os `data-testid`; novos no padrão `lead-row-*`.
- **Arquivo do Chatwoot tocado** (`ConversationSidebar.vue`, `ChatListHeader.vue`, `Dashboard.vue`) → `docs/FORK-PONTOS-DE-REGISTRO.md`: atualizar a linha 23 (`ConversationSidebar`) e a 37 (`Dashboard.vue`), e a linha do `ChatListHeader.vue` que o P04 criou (ou uma nova, se não houver). Sem `enterprise/` (nenhum núcleo de backend tocado).
- **Checklist de `docs/regras-de-design.md`** (prompt §8.13) conferido no painel antes do PR (Task 10).
- Conventional Commits `feat(painel-lead): …`; repo **público**: só dados fictícios (os do mockup) nas stories e specs.

## Review Focus

1. **Nome longo** ("Maria Aparecida dos Santos Figueiredo Albuquerque") na identidade compacta → o nome trunca com reticências; ficha e ⋯ ficam inteiros à direita na mesma linha. Teste na Task 3.
2. **Conversa sem lead** (caixa do Escritório, lead descartado, ensure com erro) → painel continua 340, barra de 48 com o X, sem rolagem horizontal. Testes nas Tasks 2 (`ConversationSidebar` 340 nos dois ramos; `LeadConversationPanel` com X em todos os estados).
3. **Valores longos a 340** (Origem "Meta Ads · anuncio-meta-auxilio-acidente-joinville-2026", caixa de nome grande, 5 etiquetas) → valor trunca na própria coluna, Etiquetas quebra linha, a coluna de 132 não anda. Teste na Task 5.
4. **Agente que não é admin** → SDR e Closer só leem (sem select, sem chevron, sem hover de edição). Teste na Task 4.
5. **Mudança remota com o popover aberto** (a IA reatribui enquanto a pessoa escolhe o Time) → o popover não fecha; a linha Atendente pisca; a do Time não. Teste na Task 7.

---

### Task 0: Pré-voo (worktree, interfaces dos pacotes anteriores, prints "antes")

**Files:** nenhum arquivo do repo muda nesta task.

**Interfaces:**
- Consumes (confirmar no código de `origin/ramon` e anotar no corpo do PR; se o nome real divergir, **vale o do pacote dono** e este plano usa o real):

| Do pacote | O que este plano usa (nomes do plano do pacote dono, 07/12) | Onde procurar |
|---|---|---|
| P01 | cores `bg-n-sunken`, `bg-n-ia`, `bg-n-selected` | `theme/colors.js` |
| P01 | `.ramon-flash` (360 ms), variáveis `--ramon-dur-md` (220), `--ramon-ease-out`, `--ramon-stagger` (70) e o bloco único `prefers-reduced-motion` (zera `dur-md` e `stagger`) | `_ramon-brand.scss` |
| P01 | `LINHA_DADO`, `ICONE_DADO`, `ROTULO_DADO`, `VALOR_DADO`, `SOBRESCRITO` (11/16 600 caps .06em), `TEXTO_META`, `TEXTO_UI`, `TEXTO_NOME`, `SOMBRA_XS`, `SOMBRA_POP`, `CARTAO`, `CARTAO_STATUS`, `MENU`, `TOM.*` com contraste | `ramon/helpers/ui.js` |
| P01 | cores de texto de status como fundo de bolinha: `bg-[rgb(var(--ramon-atencao-texto))]` (warning-fg), `bg-[rgb(var(--ramon-perigo-texto))]` (danger-fg), `bg-[rgb(var(--ramon-sucesso-texto))]` | `_ramon-brand.scss` |
| P01 | etiqueta com cor do banco: `ramon-stage-pill inline-flex h-5 items-center gap-[5px] rounded-md px-1.5 text-xs font-medium` + `style="--stage: <hex>"`, bolinha `ramon-stage-dot size-1.5 shrink-0 rounded-full` | `_ramon-brand.scss` |
| P01 | `AvatarIniciais.vue` (`R/components/AvatarIniciais.vue`): `<AvatarIniciais :nome :tamanho="20|40" :tipo="'pessoa'|'ia'" />` (IA = quadrado petróleo 25 % com robô) | `ramon/components/` |
| P04 | `animate-ramon-pulso` (esqueleto, 1,4 s) e a story `ListaConversas.story.vue` (Variants da lista; a Task 8 acrescenta `menu-botao`); linha 1 do `ChatListHeader` começando pelo `<h1>` | `tailwind.config.js`, `ramon/components/conversation/ListaConversas.story.vue`, `components/ChatListHeader.vue` |
| P05 | `useTrocaEtapa` (nome, retorno e se o `LeadPanelBody` já o consome) | `ramon/composables/useTrocaEtapa.js` |
| P05 | `MENU_FLUTUANTE`, `ITEM_POP`, `TITULO_MENU`, `DIVISOR_MENU` (pele dos menus flutuantes; `#menu-etapa` usa a mesma) | `ramon/helpers/ui.js` |
| P08a/P08b | `lead.priority` (`'urgent'|'high'|'medium'|'low'|null`); `PRIORIDADES` (`['urgent','high','medium','low']`) e `chavePrioridade(p)` (`CONVERSATION.PRIORITY.OPTIONS.<P>`, i18n nativa) de `ramon/helpers/prioridade.js`; escrita `leads/update { id, priority }` (o backend leva à conversa). Saíram `lead_priority_id`, `lead_priority_name` e `leadConfig/getPriorities` | plano P08, Task 3 "Para o P09 e o P12" e Task 8 |

Não existem no P01 e este PR cria (citar no corpo do PR): animação de entrada `.ramon-entra` em `_ramon-brand.scss` (`@keyframes`: `transform: scale(.85)` + `opacity: .3` + `filter: blur(2px)` → normal, `var(--ramon-dur-md) var(--ramon-ease-out)`; com reduced-motion a duração já zera pela variável); botão secundário 28 e ghost 28 (`Button xs slate outline class="!h-7 !px-2.5"` e `Button xs slate ghost class="!size-7"`, sem constante nova: 2 usos).

- Produces: a tabela acima preenchida (nomes reais), usada pelas Tasks 1–9.

- [ ] **Step 1: Worktree a partir de `origin/ramon`**

```bash
git fetch origin
git worktree add ../ramon-hub-p09 -b feat/visual-p09-painel-do-lead origin/ramon
cd ../ramon-hub-p09 && npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts && npx husky install
```

- [ ] **Step 2: Conferir P01, P05 e P04 mergeados** — `git log --oneline origin/ramon -- app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/routes/dashboard/ramon/composables/useTrocaEtapa.js app/javascript/dashboard/components/ChatListHeader.vue`. Sem P01 ou P05 no `origin/ramon`: parar (dependência). Sem P08b: seguir e deixar a Task 9 para um PR de continuação.

- [ ] **Step 3: Conferir a tabela de interfaces** no código mergeado (`grep -n` de cada nome). Nome diferente = usar o real em todas as tasks. Item ausente = criar no próprio PR no arquivo do P01 (`_ramon-brand.scss` / `ui.js`) com o valor do prompt §5.8/§5.10, e citar no corpo do PR.

- [ ] **Step 4: Recontar os testes do painel**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js`
Expected: `Tests  N passed` (97 no checkout de 07/12; o P05 pode ter mudado). Anotar N: o aceite do PR exige N verdes (ou N ± os testes que este plano troca, listados por nome em cada task).

- [ ] **Step 5: Prints "antes"** — worktree destacada em `origin/ramon` (nunca `git checkout origin/ramon -- arquivos` com edição não commitada). Copiar `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/`, rodar `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180) e fotografar as Variants que já existem do `LeadPanelBody.story.vue` (`Resumo`, `Documentos`, `Scripts`, `Notas`, `Contrato`, `Atividade`) no claro e no escuro:

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<temp-proprio> --window-size=400,900 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/E/antes-<variant>-<tema>.png "http://localhost:6180/?s=LeadPanelBody&v=<Variant>[&tema=dark]"
```

---

### Task 1: `LinhaDado` e `SecaoRecolhivel` (kit do painel)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LinhaDado.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoRecolhivel.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (+ `LINHA_DADO_ALTA`, `SECAO_TITULO`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LinhaDado.spec.js`

**Interfaces:**
- Consumes: `LINHA_DADO`, `ICONE_DADO`, `ROTULO_DADO`, `VALOR_DADO`, `SOBRESCRITO` (`ui.js`, P01); `MENU_FLUTUANTE` (P05).
- Produces (o P11 pode reaproveitar no painel de cliente ADVBOX; hoje o plano do P11 monta as linhas direto com `LINHA_DADO` e só espera do P09 os `NAV_ICONE*`, a largura 340 e o esqueleto):
  - `ui.js`: `LINHA_DADO_ALTA = 'h-auto min-h-8 items-start py-1.5'` (soma ao `LINHA_DADO`; o valor ganha `flex-wrap gap-y-1 whitespace-normal`) e `SECAO_TITULO = \`${SOBRESCRITO} mt-6 flex h-7 w-full items-center gap-1 rounded-md px-3 text-n-slate-10 hover:text-n-slate-11\`` (o P01 reservou `SECAO_TITULO` para o P09; compõe o `SOBRESCRITO` em vez de repetir 11/600 caps .06em).
  - `LinhaDado.vue` — props `icone: String` (classe `i-lucide-*`; vazio = coluna de 16 fica vazia), `rotulo: String` (obrigatório), `vazio: Boolean` (valor em `text-n-slate-10`), `seta: Boolean` (chevron no hover/foco, para controle nativo no valor), `alta: Boolean` (Etiquetas). Slot default = valor. Slot `menu` (`{ fechar }`) = popover dentro de `MENU_FLUTUANTE` com as classes de posição das Global Constraints; a presença do slot torna a linha interativa (`tabindex="0"`, `aria-haspopup="menu"`, `:aria-expanded`, chevron). Com `@click` e sem menu/seta (Protocolo) a linha ganha só o hover. Raiz é `div` (a linha Atendente contém link; nunca `button`). `data-testid` vem por atributo.
  - `SecaoRecolhivel.vue` — prop `titulo: String`, slot default; estado aberto local (abre por padrão), botão do título com `aria-expanded`; `data-testid` por atributo.

- [ ] **Step 1: Escrever o spec do `LinhaDado`**

```js
it('linha sem menu: ícone, rótulo e valor; não é focável e não tem chevron', () => {
  const w = mount(LinhaDado, { props: { icone: 'i-lucide-users', rotulo: 'Time' }, slots: { default: 'Comercial' } });
  expect(w.attributes('tabindex')).toBeUndefined();
  expect(w.find('[data-testid="linha-dado-seta"]').exists()).toBe(false);
  expect(w.text()).toBe('TimeComercial');
});
it('vazio pinta o valor de slate-10', () => {
  const w = mount(LinhaDado, { props: { rotulo: 'Closer', vazio: true }, slots: { default: 'Sem Closer' } });
  expect(w.find('[data-testid="linha-dado-valor"]').classes()).toContain('text-n-slate-10');
});
it('com menu: Enter abre, Esc fecha e devolve o foco à linha', async () => {
  const w = mount(LinhaDado, { attachTo: document.body, props: { rotulo: 'Time' }, slots: { menu: '<p data-testid="pop">x</p>' } });
  await w.trigger('keydown', { key: 'Enter' });
  expect(w.find('[data-testid="pop"]').exists()).toBe(true);
  expect(w.attributes('aria-expanded')).toBe('true');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  await nextTick();
  expect(w.find('[data-testid="pop"]').exists()).toBe(false);
  expect(document.activeElement).toBe(w.element);
});
it('Espaço e clique também abrem; clique fora fecha', async () => {
  await w.trigger('keydown', { key: ' ' }); expect(w.find('[data-testid="pop"]').exists()).toBe(true);
  document.body.click(); await nextTick(); expect(w.find('[data-testid="pop"]').exists()).toBe(false);
  await w.trigger('click'); expect(w.attributes('aria-expanded')).toBe('true');
});
it('fechar() do slot fecha o popover', async () => {
  // slots: { menu: '<template #menu="{ fechar }"><button data-testid="ok" @click="fechar">ok</button></template>' }
  await w.trigger('click'); await w.find('[data-testid="ok"]').trigger('click');
  expect(w.attributes('aria-expanded')).toBe('false');
});
it('clique num link dentro do valor (@click.stop) não abre o popover', async () => {
  // slot default '<a data-testid="lnk" @click.stop>Assumir</a>' + slot menu
  await w.find('[data-testid="lnk"]').trigger('click');
  expect(w.attributes('aria-expanded')).toBe('false');
});
it('o popover usa a pele do MENU_FLUTUANTE ancorada à direita (não passa dos 340)', async () => {
  await w.trigger('click');
  expect(w.find('[role="menu"]').classes()).toEqual(expect.arrayContaining(['right-1', 'w-[248px]', 'bg-n-solid-2']));
});
it('linha só clicável (Protocolo): hover sem chevron e sem tabindex de menu', () => {
  const p = mount(LinhaDado, { props: { rotulo: 'Protocolo' }, attrs: { onClick: vi.fn() } });
  expect(p.classes()).toContain('hover:bg-n-alpha-1');
  expect(p.find('[data-testid="linha-dado-seta"]').exists()).toBe(false);
});
it('alta: linha cresce e o valor quebra', () => {
  const w = mount(LinhaDado, { props: { rotulo: 'Etiquetas', alta: true } });
  expect(w.classes()).toEqual(expect.arrayContaining(['h-auto', 'min-h-8', 'items-start']));
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LinhaDado.spec.js` · Expected: FAIL (`LinhaDado.vue` não existe).

- [ ] **Step 3: Implementar `LinhaDado.vue` e `SecaoRecolhivel.vue`** com as classes de "Linha de dado" e "Seções" das Global Constraints. Teclado: `@keydown.enter.self.prevent` / `@keydown.space.self.prevent` abrem; `onKeyStroke('Escape', …, { target: document })` com `stopPropagation` (a gaveta do Funil também fecha no Esc) quando aberto, depois `el.focus()`; `onClickOutside(raiz)` fecha. Chevron com `data-testid="linha-dado-seta"`, `i-lucide-chevron-down size-3 text-n-slate-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100`; valor com `data-testid="linha-dado-valor"`. Interativa = `Boolean(slots.menu) || seta || Boolean(attrs.onClick)` (`useAttrs`/`useSlots`).

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS.

- [ ] **Step 5: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/lead/LinhaDado.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoRecolhivel.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LinhaDado.spec.js
git add app/javascript/dashboard/routes/dashboard/ramon/components/lead/LinhaDado.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoRecolhivel.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LinhaDado.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js
git commit -m "feat(painel-lead): linha de dado de 32 e seção recolhível do kit"
```

---

### Task 2: Casca de 340, barra de ícones de 48 com X e abas desabilitadas (D16, D23)

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationSidebar.vue:81-84` (as duas larguras viram `md:w-[340px] md:min-w-[340px]`, sem `2xl:`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue` (sai a faixa do título "Lead" e o `<FaixaQuemAtende />`; X vai pelo slot `#fechar`; estados carregando/erro/sem lead com a própria barra de 48 + X)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue:584-660, 735-781` (`NAV` com `disponivel`/`dica`, ícones novos, `<nav>` vira a barra de 48 com slot)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadDrawer.vue:66-82` (o X `drawer-close` vai pelo slot `#fechar`; saem o `absolute` e o `[&>:first-child]:pr-10`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`NAV_ICONE*`, `ESQUELETO`)
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (`.ramon-tooltip-estreita`, ao lado da `.ramon-tooltip-equipe`)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha 23: largura passa a 340 fixo, D16)
- Test: `app/javascript/dashboard/components/widgets/conversation/specs/ConversationSidebar.spec.js`, `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js`, `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js`

**Interfaces:**
- Consumes: `bg-n-sunken` (P01); `animate-ramon-pulso` (P04); `AVISO`, `TOM.ruby` (`ui.js`).
- Produces:
  - `ui.js`: `NAV_ICONE = 'relative grid size-8 shrink-0 place-items-center rounded-lg'`, `NAV_ICONE_ATIVO = 'bg-n-sunken text-n-slate-12'`, `NAV_ICONE_INATIVO = 'text-n-slate-10 hover:bg-n-alpha-1'`, `NAV_ICONE_FORA = 'cursor-default text-n-slate-10 opacity-40'` (no lugar do INATIVO, nunca junto: a aba fora não tem hover, `.aba:disabled:hover` do mockup) (o P11 usa as quatro) e `ESQUELETO` (Global Constraints; o P11 usa).
  - `_ramon-brand.scss`: `.ramon-tooltip-estreita.v-popper--theme-tooltip .v-popper__inner { max-width: 160px; }` (o `floating-vue` põe a largura no `.v-popper__inner`; classe arbitrária no `popperClass` não chega lá).
  - `LeadPanelBody`: slot `#fechar` no fim da barra; a barra é o `<nav>` (`h-12 shrink-0 flex items-center gap-1 px-2 border-b border-n-weak`), com as 7 abas sempre, `<span class="grow" />` e o slot.
  - Itens de `NAV`: `{ id, label, icon, disponivel: boolean, dica?: string, dot?, count? }`.
  - i18n novas (en / pt_BR): `RAMON.LEAD_PANEL.ABA_FORA.CONTRATO` "Contract: only in an open stage or after a win" / "Contrato: só em etapa aberta ou no ganho"; `RAMON.LEAD_PANEL.ABA_FORA.DOCS` "Docs: only with a thesis or a conversation" / "Docs: só com tese ou conversa" (não desenhada: só aparece na gaveta do Funil; listar no PR para o Eduardo confirmar). Mudam no pt_BR: `TABS.SIMULADOR` → "Simular", `TABS.DOCUMENTS` → "Docs", `LEAD_PANEL.LOAD_ERROR` → "Não foi possível carregar o lead.", `LEAD_PANEL.RETRY` → "Tentar de novo". Saem (sem uso): `LEAD_PANEL.TITLE`, `LEAD_PANEL.LOADING` (vira esqueleto; conferir com `grep -rn` antes).

- [ ] **Step 1: Testes que falham**

`ConversationSidebar.spec.js` (novo):
```js
it.each([['com lead', false], ['sem lead (descartado)', true]])('painel com 340 fixo %s', async (_, descartar) => {
  const w = mountSidebar(); if (descartar) { w.findComponent(LeadConversationPanel).vm.$emit('discarded'); await nextTick(); }
  expect(w.classes()).toEqual(expect.arrayContaining(['md:w-[340px]', 'md:min-w-[340px]']));
  expect(w.html()).not.toMatch(/420px|480px|320px|360px/);
});
it('abre com fade de 100, sem deslizar (prompt §7 "Abrir conversa")', () => {
  expect(mountSidebar().classes()).toContain('motion-safe:animate-[ramon-fade_100ms_ease-out]');
});
```
`LeadConversationPanel.spec.js` — com lead, o X passa a morar no slot `#fechar` do `LeadPanelBody`, e o `stubs: { LeadPanelBody: true }` de hoje não renderiza slot: trocar por `LeadPanelBody: { name: 'LeadPanelBody', props: ['lead', 'context', 'conversationId'], template: '<div><slot name="fechar" /></div>' }`. Assim "emits close when clicking the close button", "renders the shared LeadPanelBody…" e "forwards discarded…" continuam iguais. Testes novos:
```js
it.each(['carregando', 'erro', 'sem lead'])('no estado %s a barra de 48 tem o X', async estado => {
  // carregando: ensure pendente; erro: ensure rejeita; sem lead: ensure resolve null
  expect(w.find('[data-testid="lead-panel-barra"]').classes()).toContain('h-12');
  expect(w.find('[data-testid="lead-panel-close"]').exists()).toBe(true);
});
it('carregando mostra o esqueleto (sem spinner)', async () => {
  const w = mountPanel(vi.fn(() => new Promise(() => {})), vi.fn(), () => null); await flushPromises();
  expect(w.find('[data-testid="lead-panel-esqueleto"]').attributes('aria-busy')).toBe('true');
  expect(w.findComponent({ name: 'Spinner' }).exists()).toBe(false);
});
it('erro: aviso "Não foi possível carregar o lead." + Tentar de novo', async () => {
  const w = mountPanel(vi.fn().mockRejectedValue(new Error('x')), vi.fn(), () => null); await flushPromises();
  expect(w.text()).toContain('RAMON.LEAD_PANEL.LOAD_ERROR');
  expect(w.find('[data-testid="lead-panel-retry"]').exists()).toBe(true);
});
it('não renderiza mais a faixa de quem atende nem o título "Lead"', () => {
  expect(w.findComponent({ name: 'FaixaQuemAtende' }).exists()).toBe(false);
  expect(w.text()).not.toContain('RAMON.LEAD_PANEL.TITLE');
});
```
`LeadPanelBody.spec.js` — no `mountBody`, `global.directives: { tooltip: {} }`. Trocas (mesmos `data-testid`):
```js
// 'é só ícone, no topo do painel, ...': mantém firstElementChild === nav e o texto vazio;
// troca a asserção de title por: aria-label casa /^RAMON\.LEAD_PANEL\.(TABS|ABA_FORA)\./
it('as 7 abas na ordem, com os ícones novos', () => {
  const ids = mountBody().findAll('nav [data-testid^="lead-nav-"]').map(b => b.attributes('data-testid'));
  expect(ids).toEqual(['lead-nav-resumo','lead-nav-documentos','lead-nav-playbook','lead-nav-notas','lead-nav-simulador','lead-nav-contrato','lead-nav-atividade']);
  // ícones: user, file-check, message-square-text, sticky-note, calculator, file-pen-line, history
});
// 'Contrato aparece em toda etapa aberta e no ganho (perda não conta)': temContrato passa a ler
//   aria-disabled !== 'true' (a aba sempre existe); mesmos 6 casos e mesmos resultados.
it('lead perdido: Contrato fica no lugar, apagado, com aria-disabled e a dica', async () => {
  const w = mountBody({ props: { lead: { ...lead, lead_stage_id: 3 } } });
  const aba = w.find('[data-testid="lead-nav-contrato"]');
  expect(aba.attributes('aria-disabled')).toBe('true');
  expect(aba.attributes('disabled')).toBeUndefined();
  expect(aba.classes()).toContain('opacity-40');
  expect(aba.attributes('aria-label')).toBe('RAMON.LEAD_PANEL.ABA_FORA.CONTRATO');
  await aba.trigger('click');
  expect(w.findComponent({ name: 'LeadZapsignCard' }).exists()).toBe(false);
});
// 'Docs aparece com tese ou com conversa': temDocs passa a ler aria-disabled; mesmos 3 casos.
// '7 ícones na fase de contrato': continua 7 (nav button sem slot).
// 'Contrato persistido cai no Resumo quando o item sumiu (lead perdido)': inalterado (a aba fica, mas desabilitada).
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/ConversationSidebar.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js` · Expected: FAIL nos testes novos/trocados.

- [ ] **Step 3: Implementar**
  - `NAV`: as 7 sempre; `disponivel` de Docs = `temDocs`, de Contrato = `showContrato`, das outras = `true`; `dica` = chave `ABA_FORA.*` quando indisponível. `aria-label` = dica quando indisponível, senão o nome; `v-tooltip.bottom` com o mesmo texto (indisponível: `{ content, placement: 'bottom-start', popperClass: 'ramon-tooltip-estreita' }`). `onNav` ignora aba indisponível. `aria-current="page"` continua na ativa. Classes: `NAV_ICONE` + (`!disponivel` ? `NAV_ICONE_FORA` : ativa ? `NAV_ICONE_ATIVO` : `NAV_ICONE_INATIVO`); ícone `size-4`. Marcadores com os valores das Global Constraints e os mesmos `data-testid` `lead-nav-dot-*` / `lead-nav-count-*` (Docs: cor `--rh-warning-fg`; Simular mantém a bolinha de "última simulação" na cor de sucesso, mesma posição). O teste "Contrato aparece até no perdido quando o ZapSign já foi gerado" passa a ler `aria-disabled !== 'true'`, como os outros de `temContrato`.
  - `LeadConversationPanel`: um `<div data-testid="lead-panel-barra" class="h-12 …">` com o X só nos estados sem lead; com lead, o X vai como `<template #fechar>` do `LeadPanelBody`. Esqueleto (`data-testid="lead-panel-esqueleto"`, `aria-busy="true"`, blocos `ESQUELETO`), com as medidas de `conversas.html:951-968`: na barra um quadrado 32 raio 8 + quatro de 20; identidade círculo 40 + barras 120 e 96×8; barra 200×8 a 14 abaixo; botões 120×28 e 72×28 a 16; dois controles de 40 (grade de 2, gap 8) a 20; título 88×8 a 28; seis linhas de 32 (ícone 16, rótulo 72, valor 48/120/96/84/132/104 a 12). Erro: `AVISO` + `TOM.ruby` com `LOAD_ERROR` e o link `lead-panel-retry`. Sem lead: texto `SEM_LEAD` e o botão de encaminhar como hoje (o P11 troca este estado pelo painel ADVBOX).
  - `ConversationSidebar.vue` raiz: `+ motion-safe:animate-[ramon-fade_100ms_ease-out]` (o `@keyframes ramon-fade` é do P06, Task 4; se não estiver no `origin/ramon`, criar igual no `_ramon-brand.scss`: `@keyframes ramon-fade { from { opacity: 0; } }`). A raiz só monta ao abrir uma conversa sobre o vazio ou ao reabrir o painel; trocar de conversa não pisca, porque o `:key` é do `LeadConversationPanel`, lá dentro. Par do fade do fio (P06, Task 9b).
  - `LeadDrawer`: `<template #fechar><Button data-testid="drawer-close" … /></template>`.

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS (todos os 3 arquivos).

- [ ] **Step 5: Aceite contra os prints (barra)** — no harness, Variant `Resumo` com o contêiner já a `w-[340px]` (a troca de todas as Variants para 340 é do Task 10; esta pode ir antes): barra 48 alinhada, 7 abas de 32 com gap 4 a partir de x=8, X ghost 32 colado à direita, ativa com fundo rebaixado; no lead perdido, Contrato a 40 % com a tooltip de 160 à direita sem cobrir o nome. Comparar com `conversas-comercial-claro.png` / `conversas-perdido-claro.png` recortados em x=1100..1440, y=0..48.

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="app/javascript/dashboard/components/widgets/conversation/ConversationSidebar.vue app/javascript/dashboard/components/widgets/conversation/specs/ConversationSidebar.spec.js $R/components/conversation/LeadConversationPanel.vue $R/components/conversation/specs/LeadConversationPanel.spec.js $R/components/lead/LeadPanelBody.vue $R/components/lead/specs/LeadPanelBody.spec.js $R/components/kanban/LeadDrawer.vue $R/helpers/ui.js"
npx eslint $F
git add $F app/javascript/dashboard/assets/scss/_ramon-brand.scss app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(painel-lead): painel de 340 fixo, barra de ícones de 48 com X e abas desabilitadas no lugar"
```

---

### Task 3: Identidade compacta, ações, ETAPA/VALOR e lead perdido (D22, D4)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue:84-118` (data curta), `:796-905` (identidade), `:960-1005` (ações), `:1073-1200` (bloco ETAPA/VALOR)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadSugerirResposta.vue` (aceita a pele de botão secundário 28 vinda do pai: `xs` + classes do kit, sem mudar o comportamento)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/dataLocal.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/phone.js` (`formatPhoneBr` sem parênteses; só este painel usa, conferido com `grep -rn formatPhoneBr`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/dataLocal.spec.js` (criar), `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/phone.spec.js`, `LeadPanelBody.spec.js`

**Interfaces:**
- Consumes: componente de iniciais pastel e `corDoNome` (P01); `useTrocaEtapa` (P05) — o `LeadPanelBody` já o consome depois do P05; se o P05 deixou a lógica inline, trocar aqui pelas funções do composable sem mudar os testes de "chip de etapa com guarda", "ganho que pula Documentos" e "de uma etapa de ganho para outra".
- Produces:
  - `dataCurta(iso: string | number | null) -> string` em `dataLocal.js` ("05 dez 2026"; número = segundos Unix, como o `created_at` do contato; `null` → `''`).
  - `data-testid` novos: `lead-reabrir`, `lead-row-motivo-perda`.
  - i18n (en / pt_BR): `RAMON.LEAD_PANEL.REABRIR` "Reopen lead" / "Reabrir lead"; `RAMON.LEAD_PANEL.MOTIVO_PERDA` "Lost reason" / "Motivo da perda". Mudam: `LEAD_PANEL.VALUE_ADD` → en "No value" / pt "Sem valor"; `DRAWER.VALUE_AUTO` → "auto" (só o painel usa, conferido em 07/12).

- [ ] **Step 1: Testes que falham**

`dataLocal.spec.js`:
```js
it('dataCurta: dia, mês curto sem ponto e ano', () => {
  expect(dataCurta('2026-12-05T15:00:00Z')).toBe('05 dez 2026');
  expect(dataCurta(1764946800)).toBe('05 dez 2025'); // segundos Unix (contato)
  expect(dataCurta(null)).toBe('');
});
```
`phone.spec.js` (troca das duas asserções de formato):
```js
expect(formatPhoneBr('+5548998123456')).toBe('+55 48 99812-3456');
expect(formatPhoneBr('+55 48 3622-1234')).toBe('+55 48 3622-1234');
// estrangeiro e null: inalterados
```
`LeadPanelBody.spec.js` (no `stubs`, `AvatarIniciais: false`, para o texto das iniciais renderizar; sem foto, `panel-avatar-iniciais` vai no `<AvatarIniciais :nome="lead.name" :tamanho="40" tipo="pessoa">`):
```js
// 'sem foto: círculo com as iniciais': continua 'ML' em panel-avatar-iniciais; acrescentar size-10.
// '"↗" abre a ficha ...': o ícone passa a 'i-lucide-id-card'; navigate + emit('navigate') iguais.
// 'telefone formatado; clicar copia': o label passa a '+55 48 99812-3456' (formato do mockup); a cópia continua igual.
it('identidade compacta: avatar 40 à esquerda e nome 14/600 truncado antes de ficha e ⋯', () => {
  const w = mountBody({ props: { lead: { ...lead, name: 'Maria Aparecida dos Santos Figueiredo Albuquerque' } }, spies: { role: 'administrator' } });
  const ident = w.find('[data-testid="panel-identidade"]');
  expect(ident.classes()).toEqual(expect.arrayContaining(['flex', 'items-center', 'gap-3']));
  expect(ident.find('h2').classes()).toEqual(expect.arrayContaining(['truncate', 'min-w-0', 'text-sm', 'font-semibold']));
  expect(ident.find('[data-testid="lead-abrir-ficha"]').exists()).toBe(true);
  expect(ident.find('[data-testid="lead-more"]').exists()).toBe(true);
});
it('"Lead desde" sem itálico, com a data curta', () => {
  const d = mountBody({ props: { lead: { ...lead, created_at: '2026-09-28T15:00:00Z' } } }).find('[data-testid="panel-lead-desde"]');
  expect(d.classes()).not.toContain('italic');
  expect(d.text()).toContain('28 set 2026'); // o mock de t do spec interpola {date}; se não interpolar, conferir o argumento passado a t
});
it('lead perdido: "Reabrir lead" no lugar de "Sugerir resposta" e abre o seletor de etapa', async () => {
  const w = mountBody({ props: { lead: { ...lead, lead_stage_id: 3, lost_reason: 'sem qualidade de segurado', lost_at: '2026-11-30T19:41:00Z' } } });
  expect(w.findComponent({ name: 'LeadSugerirResposta' }).exists()).toBe(false);
  const select = w.find('[data-testid="panel-stage"]').element; select.focus = vi.fn();
  await w.find('[data-testid="lead-reabrir"]').trigger('click');
  expect(select.focus).toHaveBeenCalled();
});
it('lead perdido: cartão Motivo da perda logo abaixo de ETAPA/VALOR, com motivo e data', () => {
  const w = mountBody({ props: { lead: { ...lead, lead_stage_id: 3, lost_reason: 'sem qualidade de segurado', lost_at: '2026-11-30T19:41:00Z' } } });
  const card = w.find('[data-testid="lead-row-motivo-perda"]');
  expect(w.find('[data-testid="panel-campos"]').element.nextElementSibling).toBe(card.element);
  expect(card.text()).toContain('sem qualidade de segurado');
  expect(card.text()).toMatch(/30\/11, 16:41/); // America/Sao_Paulo
});
it('VALOR vazio mostra "Sem valor" em slate-11 (sobre campo cinza)', () => {
  const v = mountBody({ props: { lead: { ...lead, value: null } } }).find('[data-testid="panel-value-chip"]');
  expect(v.text()).toContain('RAMON.LEAD_PANEL.VALUE_ADD');
  expect(v.find('.text-n-slate-11').exists()).toBe(true);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/dataLocal.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/phone.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js` · Expected: FAIL nos novos.

- [ ] **Step 3: Implementar**
  - `dataCurta`: `Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }).formatToParts` → `${day} ${month sem '.'} ${year}`.
  - Identidade, desde, ações e ETAPA/VALOR com os valores das Global Constraints. ETAPA continua o `<select data-testid="panel-stage">` nativo (teclado e lista de graça), com `appearance-none`, bolinha 8 absoluta a 10 da borda, `pl-[26px]` e chevron 12 absoluto à direita; janelas de ganho/perda (`stage-won-prompt`, `LostReasonModal`) abaixo da grade em `col-span-2`, como hoje. VALOR: o `button data-testid="panel-value-chip"` vira o controle de 40; a edição no lugar (`field-value`) usa a mesma caixa de 40.
  - "Reabrir lead" (só `leadStage.is_lost`): `selectEtapa.value?.focus(); selectEtapa.value?.showPicker?.()` — o usuário escolhe a etapa aberta e o `useTrocaEtapa` aplica as regras de sempre (sem backend novo; listar no PR para o Eduardo confirmar o comportamento).
  - Motivo da perda (`v-if="leadStage?.is_lost && lead.lost_reason"`): `CARTAO` com `!p-3 mx-3 mt-4`; sobrescrito "MOTIVO DA PERDA"; motivo 13/20 `text-n-slate-12` `mt-1.5`; linha 12 `text-n-slate-10` com `lost_at` em `dd/mm, hh:mm` mono. **Quem moveu não está no payload do lead** (`_lead.json.jbuilder`): sai sem o nome (sem backend inventado); listar no PR.

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS, inclusive todos os testes de etapa/valor que já existiam.

- [ ] **Step 5: Aceite contra os prints** (`conversas-comercial-*.png` e `conversas-perdido-*.png`, recorte x=1100..1440, y=48..270): avatar 40 a 12 da borda e 14 abaixo da barra; nome 14/600; ficha e ⋯ de 28 à direita; telefone 13 mono cinza; "Lead desde…" 12 sem itálico; botões de 28 a 12 abaixo; ETAPA/VALOR de 40 a 16 abaixo, sobrescrito 11 caps; perdido: "Reabrir lead", ETAPA "● Perdido", VALOR "Sem valor" cinza, cartão do motivo.

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/components/lead/LeadPanelBody.vue $R/components/lead/specs/LeadPanelBody.spec.js $R/components/conversation/LeadSugerirResposta.vue $R/helpers/dataLocal.js $R/helpers/specs/dataLocal.spec.js $R/helpers/phone.js $R/helpers/specs/phone.spec.js"
npx eslint $F
git add $F app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(painel-lead): identidade compacta, ações e ETAPA/VALOR de 40"
```

---

### Task 4: Seção ATENDIMENTO (linha Atendente no lugar da faixa, D17)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoAtendimento.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/FaixaQuemAtende.vue` (vira o **valor** da linha Atendente: mantém nome, lógica, `data-estado`, `faixa-assumir`, `faixa-devolver`; muda só a casca)
- Modify: `LeadPanelBody.vue` (sai `panel-responsaveis` em campos rotulados e o bloco "Mais da conversa" `:1514-1555`; saem os imports de `ConversationAction` e `MacrosList`; entra `<SecaoAtendimento>` depois de ETAPA/VALOR e do motivo da perda)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoAtendimento.spec.js` (criar), `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FaixaQuemAtende.spec.js`, `LeadPanelBody.spec.js`

**Interfaces:**
- Consumes: `LinhaDado`, `SecaoRecolhivel` (Task 1); `useQuemAtende` (existente); `useAgentsList(true)` (core); getters `getSelectedChat`, `getCurrentUser`, `getCurrentRole`, `teams/getTeams`, `agents/getAgents`, `inboxes/getInboxById`; `getReadableInboxByType` (`dashboard/helper/inbox.js`); `copyTextToClipboard`; quadrado da IA 20 e iniciais 20 (P01).
- Produces:
  - `SecaoAtendimento.vue` — props `lead: Object` (obrigatório), `inConversation: Boolean`. Emite nada. `data-testid="secao-atendimento"`. Linhas com `data-testid`: `lead-row-protocolo`, `lead-row-atendente`, `lead-row-time`, `lead-row-canal`, `lead-row-sdr`, `lead-row-closer` (a Task 9 acrescenta `lead-row-prioridade` entre Time e Canal). Na gaveta (`!inConversation`) só SDR e Closer.
  - `FaixaQuemAtende.vue` — emite `agindo` (camelCase) antes de Assumir/Devolver.
  - Os `data-testid` antigos ficam: `panel-sdr` / `panel-closer` (não-admin, valor só leitura) e `field-sdr` / `field-closer` (admin, `<select>` nativo no valor).
  - i18n (en / pt_BR), em `RAMON.LEAD_PANEL`: `SECAO.ATENDIMENTO` "Service"/"Atendimento"; `LINHA.PROTOCOLO` "Ticket"/"Protocolo"; `LINHA.ATENDENTE` "Assignee"/"Atendente"; `LINHA.TIME` "Team"/"Time"; `LINHA.CANAL` "Channel"/"Canal"; `LINHA.SDR` "SDR"; `LINHA.CLOSER` "Closer"; `VAZIO.ATENDENTE` "No assignee"/"Sem atendente"; `VAZIO.TIME` "No team"/"Sem time"; `VAZIO.SDR` "No SDR"/"Sem SDR"; `VAZIO.CLOSER` "No Closer"/"Sem Closer"; `ATENDENTE.ia` "AI handling"/"IA atendendo"; `ATENDENTE.rascunho` "AI drafts only"/"IA só rascunho"; `ATENDENTE.pausada` "AI paused"/"IA pausada"; `PROTOCOLO_COPIAR` "Copy ticket"/"Copiar protocolo"; `PROTOCOLO_COPIADO` "Ticket copied"/"Protocolo copiado"; `CANAL_WHATSAPP` "WhatsApp". Saem: `CONVERSATION_EXTRAS`, `MACROS_TITLE`, `FIELDS.OWNERS` (conferir uso).

- [ ] **Step 1: Testes que falham**

`SecaoAtendimento.spec.js` (montagem real; store com `getSelectedChat` = `{ id: 212, inbox_id: 1, status: 'pending', meta: {}, custom_attributes: {} }`, inbox `{ id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' }`, times `[{ id: 3, name: 'Comercial' }]`, agentes `[{ id: 2, name: 'Larissa Prado' }]`, `lead = { id: 7, sdr_id: 2, closer_id: null }`; actions espiãs `assignAgent`, `assignTeam`, `setCurrentChatAssignee`, `setCurrentChatTeam`; `copyTextToClipboard` mockado; helper `montar({ inConversation = true, chat, inbox, lead, role = 'agent' } = {})` e `const w = montar()` no `beforeEach`):
```js
it('na conversa: Protocolo, Atendente, Time, Canal, SDR e Closer, nessa ordem', () => {
  const ids = w.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'));
  expect(ids).toEqual(['lead-row-protocolo','lead-row-atendente','lead-row-time','lead-row-canal','lead-row-sdr','lead-row-closer']);
});
it('na gaveta do Funil: só SDR e Closer', () => {
  const g = montar({ inConversation: false });
  expect(g.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'))).toEqual(['lead-row-sdr', 'lead-row-closer']);
});
it('Protocolo "#212" em mono; clicar copia', async () => {
  const p = w.find('[data-testid="lead-row-protocolo"]');
  expect(p.find('[data-testid="linha-dado-valor"]').text()).toBe('#212');
  expect(p.find('.font-mono').exists()).toBe(true);
  await p.trigger('click'); expect(copyTextToClipboard).toHaveBeenCalledWith('212');
});
it('Canal "WhatsApp · Comercial"; caixa não-WhatsApp mostra só o nome', () => {
  expect(w.find('[data-testid="lead-row-canal"]').text()).toContain('RAMON.LEAD_PANEL.CANAL_WHATSAPP · Comercial');
  const api = montar({ inbox: { id: 1, name: 'Site', channel_type: 'Channel::Api' } });
  expect(api.find('[data-testid="lead-row-canal"] [data-testid="linha-dado-valor"]').text()).toBe('Site');
});
it('Atendente IA: quadrado da IA + "IA atendendo" · Assumir', () => {
  const a = w.find('[data-testid="lead-row-atendente"]');
  expect(a.findComponent({ name: 'AvatarIniciais' }).props('tipo')).toBe('ia');
  expect(a.text()).toContain('RAMON.LEAD_PANEL.ATENDENTE.ia');
  expect(a.find('[data-testid="faixa-assumir"]').exists()).toBe(true);
});
it('vazios: "Sem time", "Sem SDR", "Sem Closer" em slate-10', () => {
  const v = montar({ chat: { ...chat, meta: {} }, lead: { ...lead, sdr_id: null, closer_id: null } });
  ['time', 'sdr', 'closer'].forEach(c => {
    const valor = v.find(`[data-testid="lead-row-${c}"] [data-testid="linha-dado-valor"]`);
    expect(valor.text()).toBe(`RAMON.LEAD_PANEL.VAZIO.${c.toUpperCase()}`);
    expect(valor.classes()).toContain('text-n-slate-10');
  });
});
it('Time por popover: escolher dispara assignTeam e setCurrentChatTeam', async () => {
  await w.find('[data-testid="lead-row-time"]').trigger('keydown', { key: 'Enter' });
  await w.find('[data-testid="lead-opcao-time-3"]').trigger('click');
  expect(setCurrentChatTeam).toHaveBeenCalledWith(expect.anything(), { team: { id: 3, name: 'Comercial' }, conversationId: 212 });
  expect(assignTeam).toHaveBeenCalledWith(expect.anything(), { conversationId: 212, teamId: 3 });
});
it('Atendente por popover: escolher pessoa dispara assignAgent', async () => {
  await w.find('[data-testid="lead-row-atendente"]').trigger('keydown', { key: 'Enter' });
  await w.find('[data-testid="lead-opcao-atendente-2"]').trigger('click');
  expect(assignAgent).toHaveBeenCalledWith(expect.anything(), { conversationId: 212, agentId: 2 });
});
it('não-admin: SDR e Closer só leem (sem select, sem chevron)', () => {
  expect(w.find('[data-testid="field-sdr"]').exists()).toBe(false);
  expect(w.find('[data-testid="lead-row-sdr"] [data-testid="linha-dado-seta"]').exists()).toBe(false);
  expect(w.find('[data-testid="panel-sdr"]').text()).toContain('Larissa Prado');
});
```
`FaixaQuemAtende.spec.js` (troca do texto, mesma lógica):
```js
// 'IA atendendo: mostra o estado e o botão Assumir': texto passa a 'RAMON.LEAD_PANEL.ATENDENTE.ia'
// 'pessoa atendendo': texto contém 'Eduardo' (nome puro, sem a chave PESSOA)
it('emite agindo antes de assumir', async () => {
  await w.find('[data-testid="faixa-assumir"]').trigger('click');
  expect(w.emitted('agindo')).toHaveLength(1);
});
it('ninguém atendendo: "Sem atendente" em slate-10 e Devolver à IA', () => {
  // chat { status: 'open', meta: {} }
  expect(w.find('.text-n-slate-10').text()).toBe('RAMON.LEAD_PANEL.VAZIO.ATENDENTE');
  expect(w.find('[data-testid="faixa-devolver"]').exists()).toBe(true);
});
```
`LeadPanelBody.spec.js` — no `stubs`: `SecaoAtendimento: false, SecaoRecolhivel: false, LinhaDado: false, FaixaQuemAtende: true`; no `build()`, getters `getCurrentUser`, `teams/getTeams`, `inboxes/getInboxById`, `conversationLabels/getConversationLabels`, `labels/getLabels` (listas vazias). Trocas:
```js
// 'Responsáveis: quem não é gestor só lê (iniciais + nome)': panel-sdr contém 'Eduardo' e o avatar 'E'
//   antes do nome; panel-closer 'Camila'; field-sdr não existe (mesmos testids, sem panel-responsaveis).
// 'Responsáveis: o gestor troca pelo select (salva sdr_id/closer_id)': inalterado.
// 'seções nativas da conversa ficam recolhidas atrás de "Mais da conversa"' vira:
it('"Mais da conversa" saiu: sem ConversationAction, sem MacrosList, sem o toggle', () => {
  const w = mountBody();
  expect(w.find('[data-testid="conversation-extras-toggle"]').exists()).toBe(false);
  expect(w.findComponent({ name: 'ConversationAction' }).exists()).toBe(false);
  expect(w.findComponent({ name: 'MacrosList' }).exists()).toBe(false);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoAtendimento.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FaixaQuemAtende.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js` · Expected: FAIL.

- [ ] **Step 3: Implementar**
  - `SecaoAtendimento`: `SecaoRecolhivel` + `LinhaDado` por linha, valores das Global Constraints. Atendente: a linha tem slot `menu` (lista de `useAgentsList(true)` em `ITEM_POP` com `role="menuitemradio"`, `:aria-checked` e check no atual; `data-testid="lead-opcao-atendente-<id>"`; Time igual com `lead-opcao-time-<id>` e "Nenhum" = `teamId: 0`); o valor é `<FaixaQuemAtende @agindo=… />`; Assumir/Devolver são `Button link xs` (`text-n-blue-11 hover:underline`) com `@click.stop`. Escrita de pessoa/time igual ao `ConversationAction.vue:83-115` (`setCurrentChatAssignee` + `assignAgent`; `setCurrentChatTeam` + `assignTeam`; time "nenhum" = `teamId: 0`). SDR/Closer: admin → `<select data-testid="field-sdr|field-closer">` nativo `appearance-none bg-transparent` no valor + `seta`; não-admin → `<span data-testid="panel-sdr|panel-closer">` com iniciais 20 + nome. Canal: `getReadableInboxByType(inbox.channel_type, inbox.phone_number) === 'whatsapp'` → `CANAL_WHATSAPP · inbox.name`, senão só `inbox.name`.
  - `FaixaQuemAtende`: raiz `span` inline `flex items-center gap-1.5 min-w-0` com: IA (estados `ia`/`rascunho`/`pausada`) = quadrado da IA 20 + `ATENDENTE.<estado>`; `pessoa` = iniciais 20 + nome; `equipe` = `VAZIO.ATENDENTE` em `text-n-slate-10`; depois `·` (`text-n-slate-10`) e o link. `v-if="chat?.id"` continua.

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** (`conversas-comercial-*.png`, recorte y=270..530): "ATENDIMENTO" a 24 de ETAPA/VALOR, texto a 28; 7 linhas de 32 (com a Prioridade da Task 9; sem ela, 6) com ícone a 12, rótulo a 36, valor a 132; "IA atendendo · Assumir" azul; "Sem Closer" cinza. Perdido (`conversas-perdido-*`): Atendente "LP Larissa Prado" + "Devolver à IA" (o print não mostra o link: listar no PR — o link vem do `podeDevolver`, comportamento de hoje).

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/components/lead/SecaoAtendimento.vue $R/components/lead/specs/SecaoAtendimento.spec.js $R/components/conversation/FaixaQuemAtende.vue $R/components/conversation/specs/FaixaQuemAtende.spec.js $R/components/lead/LeadPanelBody.vue $R/components/lead/specs/LeadPanelBody.spec.js"
npx eslint $F
git add $F app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(painel-lead): seção ATENDIMENTO em linhas de 32 com a linha Atendente no lugar da faixa"
```

---

### Task 5: Seção CASO (Tese, DCB, Origem, Etiquetas, Contato desde)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoCaso.vue`
- Modify: `LeadPanelBody.vue` (sai o bloco `panel-caso` `:1200-1258`; entra `<SecaoCaso>` depois da `SecaoAtendimento`; a seção despacha `leads/update` direto, com o mesmo `try/catch` + `useAlert(t('RAMON.FUNIL.SAVE_ERROR'))` do `saveSelect`/`save` de hoje)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (+ `CHIP_TAG`, nome que o P01 reservou para o P09)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoCaso.spec.js` (criar), `LeadPanelBody.spec.js`

**Interfaces:**
- Consumes: `LinhaDado`, `SecaoRecolhivel`; `useConversationLabels` (core); `semEtiquetasDoLead` (`helpers/leadNaConversa.js`); `dataCurta` (Task 3); getters `theses/getTheses`, `leadConfig/getChannels`, `contacts/getContact`; action `contacts/show`; classe de etiqueta com `--c` (P01).
- Produces:
  - `ui.js`: `CHIP_TAG = 'ramon-stage-pill inline-flex h-5 shrink-0 items-center gap-[5px] rounded-md px-1.5 text-xs font-medium'` (etiqueta com a cor do banco em `style="--stage: <hex>"` + bolinha `ramon-stage-dot size-1.5 shrink-0 rounded-full`; = `.tag` do mockup).
  - `SecaoCaso.vue` — props `lead: Object`, `inConversation: Boolean`. `data-testid="secao-caso"`. Linhas: `lead-row-tese`, `lead-row-dcb`, `lead-row-origem`, `lead-row-etiquetas` (só na conversa), `lead-row-contato-desde`. `data-testid` antigos mantidos dentro dos valores: `field-thesis` (`<select>`), `field-dcb-em` (`<input type="date">`), `field-channel` (`<select>` do canal da captação, dentro de Origem), `no-thesis-hint`.
  - i18n (en / pt_BR) em `RAMON.LEAD_PANEL`: `SECAO.CASO` "Case"/"Caso"; `LINHA.TESE` "Thesis"/"Tese"; `LINHA.DCB` "DCB"; `LINHA.ORIGEM` "Source"/"Origem"; `LINHA.ETIQUETAS` "Labels"/"Etiquetas"; `LINHA.CONTATO_DESDE` "Contact since"/"Contato desde"; `VAZIO.TESE` "Choose thesis"/"Escolher tese"; `VAZIO.DCB` "No DCB"/"Sem DCB"; `VAZIO.ORIGEM` "No source"/"Sem origem"; `VAZIO.ETIQUETAS` "None"/"Nenhuma"; `ETIQUETA_ADICIONAR` "Add labels"/"Adicionar etiquetas" (aria-label do "+"). Saem: `FIELDS.CASE`, `FIELDS.CHANNEL`, `FIELDS.DCB` se ficarem sem uso.

- [ ] **Step 1: Testes que falham**

`SecaoCaso.spec.js` (montagem real; store falsa com `theses/getTheses` `[{ id: 1, name: 'Auxílio-acidente', active: true }]`, `leadConfig/getChannels` `[{ key: 'meta_ads', label: 'Meta Ads' }]`, `labels/getLabels` `[{ title: 'acompanhar', color: '#F59E0B' }, …]`, `conversationLabels/getConversationLabels`, `contacts/getContact`, actions espiãs `leads/update`, `conversationLabels/update`, `contacts/show`; helper `montar({ inConversation = true, lead, labels, contato })`; `lead = { id: 7, contact_id: 9, thesis_id: 1, dcb_em: '2025-03-14', channel: 'meta_ads', source: 'Anúncio auxílio-acidente' }`):
```js
const ids = w => w.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'));
const valor = (w, c) => w.find(`[data-testid="lead-row-${c}"] [data-testid="linha-dado-valor"]`);
it('Tese, DCB, Origem, Etiquetas e Contato desde, nessa ordem (conversa)', () => {
  expect(ids(montar())).toEqual(['lead-row-tese', 'lead-row-dcb', 'lead-row-origem', 'lead-row-etiquetas', 'lead-row-contato-desde']);
});
it('na gaveta: sem Etiquetas', () => {
  expect(ids(montar({ inConversation: false }))).not.toContain('lead-row-etiquetas');
});
it('DCB em mono dd/mm/aaaa; sem DCB mostra "Sem DCB" cinza', () => {
  expect(montar().find('[data-testid="field-dcb-em"]').classes()).toContain('font-mono');
  const v = valor(montar({ lead: { ...lead, dcb_em: null } }), 'dcb');
  expect(v.text()).toContain('RAMON.LEAD_PANEL.VAZIO.DCB');
});
it('Origem = rótulo do canal · source; tudo vazio = "Sem origem"', () => {
  expect(valor(montar(), 'origem').text()).toContain('Meta Ads · Anúncio auxílio-acidente');
  expect(valor(montar({ lead: { ...lead, channel: null, source: null } }), 'origem').text()).toContain('RAMON.LEAD_PANEL.VAZIO.ORIGEM');
});
it('valores longos truncam na coluna (Origem com 60 caracteres)', () => {
  const v = w.find('[data-testid="lead-row-origem"] [data-testid="linha-dado-valor"]');
  expect(v.classes()).toEqual(expect.arrayContaining(['min-w-0', 'truncate']));
});
it('Etiquetas: só as da conversa sem fase-*/tese-*, em chips; a linha é alta', () => {
  const w = montar({ labels: ['fase-novo', 'acompanhar', 'tese-b31'] });
  expect(w.findAll('[data-testid="lead-chip-etiqueta"]').map(c => c.text())).toEqual(['acompanhar']);
  expect(w.find('[data-testid="lead-row-etiquetas"]').classes()).toContain('h-auto');
});
it('cinco etiquetas quebram linha sem empurrar a coluna (Review Focus 3)', () => {
  const v = valor(montar({ labels: ['a1', 'a2', 'a3', 'a4', 'a5'] }), 'etiquetas');
  expect(v.classes()).toEqual(expect.arrayContaining(['flex-wrap', 'whitespace-normal']));
});
it('Etiquetas por popover: marcar adiciona e desmarcar remove (conversationLabels/update)', async () => {
  const w = montar({ labels: ['acompanhar'] });
  await w.find('[data-testid="lead-row-etiquetas"]').trigger('keydown', { key: 'Enter' });
  await w.find('[data-testid="lead-opcao-etiqueta-urgente"]').trigger('click');
  expect(update).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ labels: ['acompanhar', 'urgente'] }));
  await w.find('[data-testid="lead-opcao-etiqueta-acompanhar"]').trigger('click');
  expect(update).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ labels: ['urgente'] }));
  expect(w.find('[data-testid="lead-row-etiquetas"]').attributes('aria-expanded')).toBe('true'); // fica aberto para marcar várias
});
it('"+" abre o mesmo popover', async () => {
  const w = montar();
  await w.find('[data-testid="lead-etiqueta-mais"]').trigger('click');
  expect(w.find('[data-testid="lead-row-etiquetas"]').attributes('aria-expanded')).toBe('true');
});
it('Contato desde = created_at do contato em data curta; sem contato no store, pede contacts/show', () => {
  expect(valor(montar({ contato: { id: 9, created_at: 1764946800 } }), 'contato-desde').text()).toBe('05 dez 2025');
  montar({ contato: null });
  expect(show).toHaveBeenCalledWith(expect.anything(), { id: 9 });
});
```
`LeadPanelBody.spec.js` — no `stubs`: `SecaoCaso: false`; getter `contacts/getContact` → `() => null`, action `contacts/show`. Os testes "tese e canal salvam no change", "DCB salva no change e vazio limpa" e "sem tese mostra o hint; tese inativa continua aparecendo" ficam **inalterados** (mesmos `data-testid`, agora dentro da `SecaoCaso`). Troca:
```js
// 'campos rotulados: Etapa, Valor, Caso, Responsáveis e Próximo passo' vira:
it('ETAPA e VALOR na grade; Tese e DCB na seção CASO; SDR e Closer na ATENDIMENTO', () => {
  const w = mountBody();
  ['panel-stage', 'panel-value-chip'].forEach(id => expect(w.find(`[data-testid="panel-campos"] [data-testid="${id}"]`).exists()).toBe(true));
  ['field-thesis', 'field-dcb-em', 'field-channel'].forEach(id => expect(w.find(`[data-testid="secao-caso"] [data-testid="${id}"]`).exists()).toBe(true));
  expect(w.find('[data-testid="secao-atendimento"] [data-testid="panel-sdr"]').exists()).toBe(true);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoCaso.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js` · Expected: FAIL.

- [ ] **Step 3: Implementar** — linhas com os valores das Global Constraints. Tese: `<select data-testid="field-thesis">` nativo no valor (`appearance-none bg-transparent w-full truncate`, opção vazia = `VAZIO.TESE`, tese inativa continua como hoje) + `seta`; `no-thesis-hint` abaixo da linha, 12 `text-n-slate-10`, `px-3`. DCB: `<input type="date" data-testid="field-dcb-em">` sem borda, mono, vermelho `text-n-ruby-11` quando `bleeding` (como hoje) + `seta`. Origem: texto `rótulo · source` truncado + `<select data-testid="field-channel">` nativo transparente sobre o valor (`absolute inset-0 opacity-0`) para trocar o canal, + `seta` (o mockup não mostra o chevron parado; ele só aparece no hover, igual ao print). Etiquetas: `LinhaDado alta` com slot `menu` (lista de `accountLabels` em `ITEM_POP` `role="menuitemcheckbox"`, `data-testid="lead-opcao-etiqueta-<title>"`, check nas marcadas; ação liga/desliga por `addLabelToConversation`/`removeLabelFromConversation`; o popover fica aberto até Esc/fora, para marcar várias); chips `CHIP_TAG` (`data-testid="lead-chip-etiqueta"`) com `--stage` = `label.color` (regra 5.4 do P01), gap 6; "+" ghost 20 (`data-testid="lead-etiqueta-mais"`, `size-5 rounded-md grid place-items-center hover:bg-n-alpha-1`, ícone 12, `@click.stop` que abre o popover da linha) abre o popover. Contato desde: `dataCurta(contato?.created_at)`; `onMounted`, se `inConversation` e o contato não está no store, `store.dispatch('contacts/show', { id: lead.contact_id })`.

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** (`conversas-comercial-*.png`, recorte y=550..740): "CASO" a 24 do Closer; Tese, DCB "14/03/2025" mono, Origem, Etiquetas com o chip "● acompanhar" e o "+", Contato desde "05 dez 2026". Perdido: Tese, Origem, Etiquetas "Nenhuma" (o "+" fica: listar no PR, o print não o mostra).

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/components/lead/SecaoCaso.vue $R/components/lead/specs/SecaoCaso.spec.js $R/components/lead/LeadPanelBody.vue $R/components/lead/specs/LeadPanelBody.spec.js $R/helpers/ui.js"
npx eslint $F
git add $F app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(painel-lead): seção CASO em linhas de 32 com etiquetas por popover"
```

---

### Task 6: Cartões na ordem nova e "Dados do contato" em linhas

**Files:**
- Modify: `LeadPanelBody.vue` (ordem do corpo do Resumo; corpo sem `p-3 gap-3` no Resumo, `pb-6`; as outras abas continuam `p-3 gap-3`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadNextAction.vue:230-260` (filete 3 px `--rh-warning-fg` sempre: `CARTAO_STATUS` + `!border-l-[3px] border-l-[rgb(var(--ramon-atencao-texto))]` no lugar de `FILETE.amber/blue`; sobrescrito "PRÓXIMO PASSO"; texto 13/20; rodapé 12 `text-n-slate-10`, que é o `t12 c3` do mockup, não o `--rh-text-2` do prompt)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadCopilot.vue:67-130` (cabeçalho com o quadrado da IA 20 no lugar do ✦ azul; título 13/600; hora 12 mono `text-n-slate-10`; citação `mt-2.5 pl-2.5 border-l-2 border-n-weak` 13/20 `text-n-slate-11` `line-clamp-3` + "ver mais" link 12)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadFields.vue` (cada rótulo-em-cima + campo vira `LinhaDado` sem ícone, com o campo nativo transparente no valor; nada muda de lógica nem de `data-testid`)
- Test: `LeadPanelBody.spec.js`, `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadFields.spec.js` (existe, 8 testes: rodar sem mudar asserções), `app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadNextAction.spec.js` (se alguma asserção ler `FILETE.blue`/`border-l-n-blue-9`, trocar pela cor nova)

**Interfaces:**
- Consumes: `CARTAO`, `CARTAO_STATUS`, `FILETE`, `SOBRESCRITO` (P01); `LinhaDado`.
- Produces: ordem do corpo do Resumo (filhos diretos de `lead-panel-corpo`; "(se)" = só quando a condição de hoje vale): `panel-identidade` · `panel-lead-desde` · `panel-acoes` (novo testid na linha de ações) · `panel-task-form` (se aberto) · `panel-campos` · `lead-row-motivo-perda` (se perdido) · `secao-atendimento` · `secao-caso` · `LeadNextAction` · `QualificacaoViva` (se nas 2 primeiras etapas abertas) · `LeadCopilot` (se conversa) · `panel-card-docs` (se tese e documentos) · `panel-card-andamento` · `panel-card-termometro` (se) · `panel-card-risco` (se) · `QualificacaoViva` (se fora das 2 primeiras) · `LeadQuizResumo` · `panel-ultima-nota` (se) · Dados do contato.

- [ ] **Step 1: Testes que falham (trocas, mesmos testids)**

```js
// 'Resumo na ordem: ...' passa a esperar, nesta ordem:
//   panel-identidade, panel-campos, secao-atendimento, secao-caso, LeadNextAction, LeadCopilot,
//   panel-card-docs, panel-card-andamento, panel-ultima-nota, contact-data-toggle.parentElement
// 'Qualificação no topo nas 2 primeiras etapas abertas': qualificacao < posição do LeadCopilot (e < docs)
// 'depois das 2 primeiras etapas, Qualificação desce para baixo de Documentos' vira
//   'desce para depois de Andamento/Temperatura/Risco': qualificacao === andamento + 1 (sem termômetro/risco no caso do teste)
it('Próximo passo fica fora da grade de ETAPA/VALOR', () => {
  const w = mountBody();
  expect(w.find('[data-testid="panel-campos"]').findComponent({ name: 'LeadNextAction' }).exists()).toBe(false);
  expect(w.findComponent({ name: 'LeadNextAction' }).exists()).toBe(true);
});
it('cartão Documentos: barra de 4 azul sobre o rebaixado', () => {
  const docs = mountBody({ props: { lead: { ...lead, docs_total: 5, docs_received: 1 } } }).find('[data-testid="panel-card-docs"]');
  const trilho = docs.find('.h-1.bg-n-sunken');
  expect(trilho.exists()).toBe(true);
  expect(trilho.find('.bg-n-brand').attributes('style')).toContain('width: 20%'); // 1 de 5, como o print
});
// em LeadNextAction.spec.js (no LeadPanelBody.spec o LeadNextAction é stub):
it('filete de 3 px âmbar também no prazo (antes: azul)', () => {
  const card = montarNoPrazo().find('[data-testid="next-action-card"]'); // usar o seletor da raiz que o spec já usa
  expect(card.classes()).toEqual(expect.arrayContaining(['!border-l-[3px]', 'border-l-[rgb(var(--ramon-atencao-texto))]']));
  expect(card.classes()).not.toContain('border-l-n-blue-9');
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadNextAction.spec.js` · Expected: FAIL nos trocados e no do filete.

- [ ] **Step 3: Implementar** a ordem acima (cartões em `flex flex-col gap-3 mx-3 mt-6` só visualmente: cada cartão continua filho direto do corpo para o teste de ordem; usar `mx-3` em cada um e `mt-3`/`mt-6` no primeiro). Documentos: cabeçalho `i-lucide-file-check` 16 `text-n-slate-10` + "Documentos" 13/600 + contagem 12 mono `text-n-slate-11`; barra `h-1 rounded-full bg-n-sunken mt-2.5` com `bg-n-brand`. "Dados do contato": o toggle vira `SecaoRecolhivel` fechada por padrão (mantém `contact-data-toggle` no botão e `lead-all-fields` no corpo); `LeadFields` em linhas.

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/` · Expected: PASS (pasta inteira: `LeadNextAction`, `LeadFields` e os outros specs do painel continuam verdes).

- [ ] **Step 5: Aceite contra os prints** (`conversas-comercial-*.png`, y=740..900): Próximo passo a 24 de "Contato desde", filete âmbar de 3, "PRÓXIMO PASSO" caps 11, texto 13/20, "Sugerido pela IA · hoje" 12 cinza; abaixo (rolando) Resumo da IA com o quadrado petróleo e Documentos "1 de 5" com a barra.

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/components/lead/LeadPanelBody.vue $R/components/lead/specs/LeadPanelBody.spec.js $R/components/lead/LeadNextAction.vue $R/components/lead/specs/LeadNextAction.spec.js $R/components/conversation/LeadCopilot.vue $R/components/lead/LeadFields.vue"
npx eslint $F
git add $F
git commit -m "feat(painel-lead): cartões na ordem do mockup e dados do contato em linhas"
```

---

### Task 7: Flash quando a mudança vem de fora (`useFlashRemoto`)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/composables/useFlashRemoto.js`
- Modify: `SecaoAtendimento.vue` (Atendente, Time), `SecaoCaso.vue` (Etiquetas, com cascata de 70 ms nos chips), `LeadPanelBody.vue` (Etapa, no controle de 40)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useFlashRemoto.spec.js` (criar), `SecaoAtendimento.spec.js`

**Interfaces:**
- Consumes: `.ramon-flash`, `--ramon-stagger` (P01); `.ramon-entra` (criada aqui em `_ramon-brand.scss`, valores na Task 0).
- Modify também: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (+ `.ramon-entra` e `.ramon-entra-chip`, junto da `.ramon-flash`: `.ramon-entra-chip` = `scale(.9)` + `opacity: 0` → normal em 130 ms `var(--ramon-ease-out)`, `animation-delay` por chip; com reduced-motion, `animation: none` no bloco único do P01).
- Produces: `useFlashRemoto(fontes: Record<string, () => unknown>, chave: () => unknown) -> { piscando: (campo: string) => boolean }`. Pisca `campo` por 360 ms quando `JSON.stringify(fontes[campo]())` muda **e** não houve `click` nem `change` no `document` (fase de captura) nos 2000 ms anteriores **e** `chave()` (id da conversa/lead) não mudou nos 2000 ms anteriores. A montagem e cada troca de `chave` contam como "local" (marcam o relógio): a carga inicial (etiquetas, time e atendente chegando do servidor logo depois de abrir o painel) não pisca. Os ouvintes são de módulo (um par para o app inteiro), então um clique do usuário no cabeçalho também conta como local.

```js
// ponytail: "local" = houve clique/troca do usuário nos últimos 2 s. Teto: mudança remota que chega
// nesses 2 s não pisca. Se incomodar, marcar a origem no mutation do actionCable.
```

- [ ] **Step 1: Testes que falham** (`vi.useFakeTimers()`; `montarComposable` monta um componente vazio que chama o composable; `beforeEach`: `time = ref(1)`, `chave = ref(42)`, `({ piscando } = montarComposable({ time: () => time.value }, () => chave.value))`; o 1º teste abaixo repete a montagem por clareza)

```js
it('mudança remota acende por 360 ms', async () => {
  const time = ref(1); const { piscando } = montarComposable({ time: () => time.value }, () => 42);
  vi.advanceTimersByTime(2100); time.value = 2; await nextTick();
  expect(piscando('time')).toBe(true);
  vi.advanceTimersByTime(360); expect(piscando('time')).toBe(false);
});
it('com clique do usuário nos 2 s anteriores não pisca', async () => {
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true })); time.value = 2; await nextTick();
  expect(piscando('time')).toBe(false);
});
it('troca no select (change) também conta como local', async () => {
  vi.advanceTimersByTime(2100);
  document.body.dispatchEvent(new Event('change', { bubbles: true })); time.value = 2; await nextTick();
  expect(piscando('time')).toBe(false);
});
it('2,1 s depois do clique volta a piscar', async () => {
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  vi.advanceTimersByTime(2100); time.value = 2; await nextTick();
  expect(piscando('time')).toBe(true);
});
it('troca de conversa/lead (chave muda junto) não pisca', async () => {
  vi.advanceTimersByTime(2100);
  chave.value = 43; time.value = 2; await nextTick();
  expect(piscando('time')).toBe(false);
});
it('carga inicial: valor que chega até 2 s depois de montar não pisca', async () => {
  vi.advanceTimersByTime(500); time.value = 2; await nextTick();
  expect(piscando('time')).toBe(false);
});
it('etiquetas: mesma lista não pisca; lista nova pisca', async () => {
  const et = ref(['a']); const { piscando: p } = montarComposable({ et: () => et.value }, () => 42);
  vi.advanceTimersByTime(2100);
  et.value = ['a']; await nextTick(); expect(p('et')).toBe(false);
  et.value = ['a', 'b']; await nextTick(); expect(p('et')).toBe(true);
});
```
`SecaoAtendimento.spec.js`:
```js
it('IA reatribui com o popover do Time aberto: o popover continua aberto, Atendente pisca e Time não', async () => {
  await w.find('[data-testid="lead-row-time"]').trigger('keydown', { key: 'Enter' });
  vi.advanceTimersByTime(2100);
  store.state.chat = { ...chat, meta: { assignee: { id: 9, name: 'Bruno' } } }; await nextTick();
  expect(w.find('[data-testid="lead-row-atendente"]').classes()).toContain('ramon-flash');
  expect(w.find('[data-testid="lead-row-time"]').classes()).not.toContain('ramon-flash');
  expect(w.find('[data-testid="lead-row-time"]').attributes('aria-expanded')).toBe('true');
});
it('escolher o Time pelo teclado (Enter no item vira click do botão) não pisca a linha', async () => {
  vi.advanceTimersByTime(2100);
  await w.find('[data-testid="lead-row-time"]').trigger('keydown', { key: 'Enter' });
  await w.find('[data-testid="lead-opcao-time-3"]').trigger('click');
  store.state.chat = { ...chat, meta: { team: { id: 3, name: 'Comercial' } } }; await nextTick();
  expect(w.find('[data-testid="lead-row-time"]').classes()).not.toContain('ramon-flash');
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useFlashRemoto.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoAtendimento.spec.js` · Expected: FAIL.

- [ ] **Step 3: Implementar** `useFlashRemoto` (`useEventListener(document, 'click'|'change', …, { capture: true })` registrados uma vez no módulo; `watch` por fonte; `setTimeout` 360) e ligar: Atendente (`assignee?.id` + `estado`), Time (`meta.team?.id`), Etapa (`lead.lead_stage_id`, chave `lead.id`), Etiquetas (`savedLabels`). Linha piscando: `:class="{ 'ramon-flash': piscando('time') }"`; o valor entra com `.ramon-entra` só quando pisca (`:key` do valor + classe); chips com `.ramon-entra-chip` e `:style="{ animationDelay: `calc(${i} * var(--ramon-stagger))` }"` (só os chips novos; a linha pisca uma vez).

- [ ] **Step 4: Rodar e ver passar** — mesmo comando · Expected: PASS.

- [ ] **Step 5: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/composables/useFlashRemoto.js $R/composables/specs/useFlashRemoto.spec.js $R/components/lead/SecaoAtendimento.vue $R/components/lead/specs/SecaoAtendimento.spec.js $R/components/lead/SecaoCaso.vue $R/components/lead/LeadPanelBody.vue"
npx eslint $F
git add $F app/javascript/dashboard/assets/scss/_ramon-brand.scss
git commit -m "feat(painel-lead): linha pisca quando o valor muda por fora"
```

---

### Task 8: Botão que recolhe o menu de Conversas (D24)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/menuConversas.js` (+ `estadoMenuConversas`)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/composables/useMenuConversas.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoRecolherMenu.vue` (`data-testid="botao-recolher-menu"`)
- Modify: `app/javascript/dashboard/components/ChatListHeader.vue` (1 import + `<BotaoRecolherMenu />` antes do `<h1>`, com o topo que o P04 deixou)
- Modify: `app/javascript/dashboard/routes/dashboard/Dashboard.vue` (setup devolve `menuConversasRecolhido`; `<NextSidebar :class="{ 'md:!hidden': menuConversasRecolhido }" …>`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ListaConversas.story.vue` (P04; Variant `menu-botao`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`; `docs/FORK-PONTOS-DE-REGISTRO.md` (acrescentar à linha 37 do `Dashboard.vue` o `md:!hidden` do D24; na linha do `ChatListHeader.vue` que o P04 criou, ou numa nova, o `<BotaoRecolherMenu />`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js`, `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoRecolherMenu.spec.js` (criar)

**Interfaces:**
- Consumes: `useUISettings` (core), `useRoute`, `useWindowSize`, `wootConstants.SMALL_SCREEN_BREAKPOINT` (768).
- Produces:
  - `estadoMenuConversas({ uiSettings, temConversa, larguraJanela }) -> { mostrarBotao: boolean, recolhido: boolean }` — `mostrarBotao = temConversa && uiSettings.is_contact_sidebar_open === true && larguraJanela >= 768`; `recolhido = mostrarBotao && uiSettings.ramon_menu_conversas_recolhido === true`.
  - `useMenuConversas() -> { mostrarBotao, recolhido, alternar }` em `app/javascript/dashboard/routes/dashboard/ramon/composables/useMenuConversas.js` (usado pelo `BotaoRecolherMenu` e pelo `Dashboard.vue`; o P18 reaproveita nas telas de IA A/C, prompt D24); `temConversa = Boolean(route.params.conversation_id)`; `alternar` grava `ramon_menu_conversas_recolhido: !preferência` por `updateUISettings`, que guarda por usuário no servidor.
  - i18n (en / pt_BR): `RAMON.MENU_CONVERSAS.RECOLHER` "Collapse or open the Conversations menu" / "Recolher ou abrir o menu de Conversas"; `RAMON.MENU_CONVERSAS.RECOLHER_DICA` "Collapse/open the menu" / "Recolher/abrir o menu".

- [ ] **Step 1: Testes que falham**

`menuConversas.spec.js`:
```js
const base = { uiSettings: { is_contact_sidebar_open: true, ramon_menu_conversas_recolhido: true }, temConversa: true, larguraJanela: 1440 };
it('painel aberto numa conversa: mostra o botão e recolhe pela preferência', () => {
  expect(estadoMenuConversas(base)).toEqual({ mostrarBotao: true, recolhido: true });
});
it('painel fechado: sem botão e o menu volta', () => {
  expect(estadoMenuConversas({ ...base, uiSettings: { ...base.uiSettings, is_contact_sidebar_open: false } })).toEqual({ mostrarBotao: false, recolhido: false });
});
it('fora de uma conversa (lista vazia, outra tela): sem botão', () => {
  expect(estadoMenuConversas({ ...base, temConversa: false })).toEqual({ mostrarBotao: false, recolhido: false });
});
it('abaixo de 768 (gaveta): sem botão', () => {
  expect(estadoMenuConversas({ ...base, larguraJanela: 767 })).toEqual({ mostrarBotao: false, recolhido: false });
});
it('sem preferência gravada: abre igual a hoje', () => {
  expect(estadoMenuConversas({ ...base, uiSettings: { is_contact_sidebar_open: true } })).toEqual({ mostrarBotao: true, recolhido: false });
});
```
`BotaoRecolherMenu.spec.js` (`useUISettings` mockado com `uiSettings` ref e `updateUISettings` espião; `useRoute` → `{ params: { conversation_id: '212' } }`; `useWindowSize` → `{ width: ref(1440) }`):
```js
it('ghost 28 com panel-left, aria-label e dica; clicar inverte a preferência', async () => {
  const b = w.find('[data-testid="botao-recolher-menu"]');
  expect(b.attributes('aria-label')).toBe('RAMON.MENU_CONVERSAS.RECOLHER');
  expect(w.findComponent(Button).props('icon')).toBe('i-lucide-panel-left');
  expect(b.classes()).toContain('!size-7');
  await b.trigger('click');
  expect(updateUISettings).toHaveBeenCalledWith({ ramon_menu_conversas_recolhido: true });
});
it('não aparece com o painel fechado', () => {
  uiSettings.value = { is_contact_sidebar_open: false };
  expect(montar().find('[data-testid="botao-recolher-menu"]').exists()).toBe(false);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoRecolherMenu.spec.js` · Expected: FAIL.

- [ ] **Step 3: Implementar** a função pura, o composable, o componente (ghost 28 do P01, `v-tooltip.bottom` com `RECOLHER_DICA`, `aria-label` `RECOLHER`) e as duas linhas de núcleo. `md:!hidden` só esconde no desktop (no celular o menu é flyout e o botão não aparece).

- [ ] **Step 4: Rodar e ver passar** — mesmo comando + `npx vitest run app/javascript/dashboard/components/` (o P04 não cria teste de montagem do `ChatListHeader`; esta pasta confere que nada do núcleo quebrou) · Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** — `d24-botao-aberto.png` e `conversas-comercial-claro.png`: botão de 28 antes de "Conversas" com o menu aberto; `d24-botao-recolhido.png` / `conversas-menu-botao.png`: menu some, trilho fica, conversa ~702 a 1440 (o cabeçalho volta a ter o rótulo de Abrir e o nome inteiro, regra do P05). Print do harness só do topo da lista (Variant `menu-botao` no `ListaConversas.story.vue` do P04, com `init-state` que grava `is_contact_sidebar_open: true` no `currentUser.ui_settings` e a rota com `conversation_id`; janela 320×44); a largura de ~702 é conferida no smoke em produção (Task 10).

- [ ] **Step 6: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/helpers/menuConversas.js $R/helpers/specs/menuConversas.spec.js $R/composables/useMenuConversas.js $R/components/conversation/BotaoRecolherMenu.vue $R/components/conversation/specs/BotaoRecolherMenu.spec.js $R/components/conversation/ListaConversas.story.vue app/javascript/dashboard/components/ChatListHeader.vue app/javascript/dashboard/routes/dashboard/Dashboard.vue"
npx eslint $F
git add $F app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): botão que recolhe o menu de Conversas com o painel aberto"
```

---

### Task 9: Linha Prioridade única (só com o P08a e o P08b no `origin/ramon`)

**Files:**
- Modify: `SecaoAtendimento.vue` (linha `lead-row-prioridade` entre Time e Canal), `LeadFields.vue` (sai o select `data-testid="lead-priority"` que o P08b deixou: o lugar único é a linha), `en/ramon.json`, `pt_BR/ramon.json`
- Test: `SecaoAtendimento.spec.js`, `LeadFields.spec.js` (sai o teste do P08b "prioridade: 4 opções fixas e grava priority", porque o select sai; conferir com `grep -n priorit`)

**Interfaces:**
- Consumes (P08a/P08b, opção B): `lead.priority` (`'urgent'|'high'|'medium'|'low'|null`) para a bolinha; `chavePrioridade(lead.priority)` (`ramon/helpers/prioridade.js`) para o texto; `PRIORIDADES` (`['urgent','high','medium','low']`, a ordem da tela) para as opções; `leads/update { id, priority }` para gravar. O backend do P08a leva à conversa; nenhum dispatch na conversa daqui.
- Produces: rótulo = `CONVERSATION.PRIORITY.TITLE` (nativo, "Prioridade", prompt §8.4); i18n `RAMON.LEAD_PANEL.VAZIO.PRIORIDADE` "No priority"/"Sem prioridade"; `RAMON.LEAD_PANEL.PRIORIDADE_DICA` "One priority: the same on the pipeline card and in the conversation" / "Uma prioridade só: a mesma no cartão do funil e na conversa". Os nomes das opções vêm das chaves nativas `CONVERSATION.PRIORITY.OPTIONS.*` (nenhuma chave nova para eles).

- [ ] **Step 1: Primeiro passo de decisão** — se o P08b **não** está no `origin/ramon`, pular esta task inteira, abrir o PR sem a linha (spec §6.1.8: "antes dele, não mostrar os dois campos como se fossem um") e registrar no PR "Prioridade entra no PR de continuação do P09 depois do P08". Seguir só com o P08a e o P08b mergeados.

- [ ] **Step 2: Testes que falham** (em `SecaoAtendimento.spec.js`; o `t` do spec devolve a chave; action espiã `leads/update`)

```js
const linha = w => w.find('[data-testid="lead-row-prioridade"]');
it('Prioridade entre Time e Canal, com a dica da prioridade única', () => {
  const ids = w.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'));
  expect(ids.indexOf('lead-row-prioridade')).toBe(ids.indexOf('lead-row-time') + 1);
  expect(linha(w).attributes('title')).toBe('RAMON.LEAD_PANEL.PRIORIDADE_DICA');
});
it.each([['urgent', 'bg-[rgb(var(--ramon-perigo-texto))]'], ['high', 'bg-[rgb(var(--ramon-atencao-texto))]'], ['medium', 'bg-n-slate-10'], ['low', 'bg-n-slate-10']])(
  'bolinha de %s', (priority, cor) => {
    expect(linha(montar({ lead: { ...lead, priority } })).find('.rounded-full').classes()).toContain(cor);
  });
it('texto = rótulo nativo da prioridade (Alta)', () => {
  expect(linha(montar({ lead: { ...lead, priority: 'high' } })).text()).toContain('CONVERSATION.PRIORITY.OPTIONS.HIGH');
});
it('popover com as 4 opções na ordem fixa; escolher Alta despacha só leads/update', async () => {
  await linha(w).trigger('keydown', { key: 'Enter' });
  expect(w.findAll('[data-testid^="lead-opcao-prioridade-"]').map(o => o.attributes('data-testid')))
    .toEqual(['lead-opcao-prioridade-urgent', 'lead-opcao-prioridade-high', 'lead-opcao-prioridade-medium', 'lead-opcao-prioridade-low']);
  await w.find('[data-testid="lead-opcao-prioridade-high"]').trigger('click');
  expect(leadsUpdate).toHaveBeenCalledWith(expect.anything(), { id: 7, priority: 'high' });
  expect(togglePriority).not.toHaveBeenCalled();
});
it('sem prioridade: "Sem prioridade" cinza', () => {
  const v = linha(montar({ lead: { ...lead, priority: null } })).find('[data-testid="linha-dado-valor"]');
  expect(v.text()).toBe('RAMON.LEAD_PANEL.VAZIO.PRIORIDADE');
  expect(v.classes()).toContain('text-n-slate-10');
});
it('na gaveta do Funil a linha também aparece (prioridade é do lead)', () => {
  expect(linha(montar({ inConversation: false })).exists()).toBe(true);
});
```
A linha também muda a ordem da gaveta no teste da Task 4 ("na gaveta do Funil: só SDR e Closer" passa a `['lead-row-prioridade', 'lead-row-sdr', 'lead-row-closer']`) e a da conversa (Prioridade entre Time e Canal).

- [ ] **Step 3: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/SecaoAtendimento.spec.js` · Expected: FAIL nos testes de Prioridade.

- [ ] **Step 4: Implementar** a linha com `LinhaDado` + slot `menu` (`ITEM_POP` `role="menuitemradio"`, `v-for="p in PRIORIDADES"`, `data-testid="lead-opcao-prioridade-<p>"`, texto `t(chavePrioridade(p))`); bolinha `size-1.5 rounded-full` com a cor pela `lead.priority`; tirar o select `lead-priority` do `LeadFields.vue` e o teste dele no `LeadFields.spec.js`.

- [ ] **Step 5: Rodar e ver passar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/` · Expected: PASS (inclusive `LeadFields.spec.js` sem o select).

- [ ] **Step 6: Aceite contra o print** — `conversas-comercial-claro.png`: a linha Prioridade aparece **em hover** no print (fundo `bg-n-alpha-1` e chevron); conferir a Variant `comercial` com a linha em hover (init-state que dispara `mouseenter` não aplica `:hover`: comparar a cor do hover com o Chrome DevTools "Force state :hover" no harness).

- [ ] **Step 7: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
F="$R/components/lead/SecaoAtendimento.vue $R/components/lead/specs/SecaoAtendimento.spec.js $R/components/lead/LeadFields.vue $R/components/lead/specs/LeadFields.spec.js"
npx eslint $F
git add $F app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(painel-lead): linha Prioridade única em ATENDIMENTO"
```

---

### Task 10: Stories, prints, página comparar, revisão, PR, smoke e deploy

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.story.vue` (todas as Variants a `w-[340px]`; X no slot `#fechar`; dados fictícios do mockup; Variants novas `comercial`, `perdido`, `carregando`, `Simular`)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\E\comparar.html` (a página do pacote E; o P08 não tem linha nela)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção "Pacote E · Painel do lead", compartilhada com o P08: criar se ele ainda não criou)
- Add: este plano no PR (`docs/superpowers/plans/2026-12-07-visual-p09-visual-liderhub-p09-painel-do-lead.md`)

**Interfaces:**
- Consumes: tudo das Tasks 1–9.
- Produces: Variants com o nome da sub-rota do mockup — `comercial` (Valdir Rosa, Qualificação, R$ 7.200 auto, IA atendendo, Comercial, Alta, SDR Larissa Prado, sem Closer, Auxílio-acidente, DCB 14/03/2025, etiqueta "acompanhar", 1 nota, 1 de 5 documentos), `perdido` (Rogério Lima, Perdido, sem valor, motivo "sem qualidade de segurado", atendente Larissa Prado), `carregando` (`LeadConversationPanel` com o `leads/for_conversation` do stub nunca resolvendo) e as abas `Documentos`, `Scripts`, `Notas`, `Simular`, `Contrato` (com o formulário de CEP), `Atividade`.

- [ ] **Step 1: Stories** — atualizar o `LeadPanelBody.story.vue` como acima (dados todos fictícios; o único nome real permitido é "Eduardo Schlata").

- [ ] **Step 2: Suíte e lint**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/ app/javascript/dashboard/components/widgets/conversation/` e `npx eslint $(git diff --name-only origin/ramon -- '*.vue' '*.js')`
Expected: tudo PASS; `LeadPanelBody.spec.js` com N verdes (N da Task 0, mais os testes novos), nenhum `data-testid` antigo sumiu (`git diff origin/ramon -- '*.vue' | grep '^-.*data-testid'` só mostra os que foram movidos, cada um reaparece com `^+`).

- [ ] **Step 3: Prints "depois"** — harness (Task 0, Step 5), janela `340,900`, claro e escuro, de cada Variant: `comercial`, `perdido`, `carregando`, `Documentos`, `Scripts`, `Notas`, `Contrato`, `Atividade`; `Simular` a `1440,900` (abre largo por cima). Mais `comercial` a `340,768` (primeira dobra da 1366×768). Saída em `…\prints\E\depois-<variant>-<tema>.png`. Conferir cada PNG com Read.

- [ ] **Step 4: `comparar.html`** — uma linha por estado, três colunas **antes | depois | mockup**, primeiro claro, depois escuro. Mockup recortado sem editar imagem: `<div style="width:340px;height:900px;overflow:hidden"><img src="../conversas-comercial-claro.png" style="margin-left:-1100px"></div>` (painel em x=1100..1440 nos prints de 1440×900); `perdido` ↔ `conversas-perdido-*`; `carregando` ↔ `conversas-carregando-*`; abas sem print no mockup (Docs, Scripts, Notas, Simular, Contrato, Atividade) ficam com a coluna mockup vazia e a anotação "só o Resumo foi desenhado a 340 (D16): conferir sem rolagem horizontal". D24: `d24-botao-aberto.png`, `d24-botao-recolhido.png`, `conversas-menu-botao.png` e `conversas-comercial-painel-fechado.png` (painel fechado: o menu volta e o botão some) inteiros + o print do topo da lista do harness; `d24-comparacao.png` como referência.

- [ ] **Step 5: Lista de aceite (colar marcada no PR)** — prompt §9 "Painel do lead (PR 5)" + §6.1 aceite do painel e de `#perdido` + D24:
  - [ ] Largura 340 com e sem lead; a primeira dobra (1366×768) mostra identidade, ETAPA/VALOR e a seção ATENDIMENTO inteira.
  - [ ] Barra de ícones de 48 na mesma linha de base do cabeçalho da conversa; abas na ordem Resumo · Docs · Scripts · Notas · Simular · Contrato · Atividade (nenhuma some para o Valdir); no `#perdido`, Contrato apagado no lugar com a tooltip de 160 encostada à direita, sem cobrir "Rogério Lima".
  - [ ] Identidade compacta (D22), ETAPA/VALOR de 40, ATENDIMENTO e CASO em linhas de 32 com valor na coluna de 132 (Closer "Sem Closer"); cartões Próximo passo (filete âmbar), Resumo da IA, Documentos (1 de 5).
  - [ ] `#perdido`: "Reabrir lead", ETAPA "Perdido", VALOR "Sem valor", cartão "Motivo da perda".
  - [ ] Linha "Prioridade" única (se o P08 entrou): a mesma do cartão do funil e da conversa.
  - [ ] Print de cada aba a 340, claro e escuro, sem rolagem horizontal (Contrato com o formulário de CEP).
  - [ ] Atendente, Time, Prioridade e Etiquetas editáveis por popover, com teclado (Enter/Espaço/Esc).
  - [ ] Mudança vinda do WebSocket pisca a linha (360 ms); edição local não pisca.
  - [ ] D24: ghost 28 `panel-left` antes de "Conversas" só com o painel aberto; recolhido, conversa ~702 a 1440; lembrado ao recarregar.
  - [ ] Contraste ≥ 4,5:1 em todo texto tocado (DevTools, claro e escuro; `text-n-slate-10` só sobre a superfície/cartão, nunca sobre `bg-n-sunken`, `bg-n-selected` ou campo `bg-n-alpha-black2`: "Sem valor" no controle de 40 vai em slate-11; o hover `bg-n-alpha-1` da linha é passageiro e fica como no mockup).
  - [ ] Checklist de `docs/regras-de-design.md` conferido no painel (prompt §8.13).
  - [ ] Popovers (Atendente, Time, Prioridade, Etiquetas) abertos na última linha da seção sem passar dos 340 (ancorados à direita).
  - [ ] Os N testes de `LeadPanelBody.spec.js` verdes com os `data-testid` antigos.

- [ ] **Step 6: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub, regras do kit, i18n; Spec: prompt §6.1.8 + este plano). Corrigir o que for confirmado; rodar o Step 2 de novo.

- [ ] **Step 7: Push e PR** — `git push -u origin feat/visual-p09-painel-do-lead`; corpo com `mattpocock-skills:pr`: o que muda, prints (link do `comparar.html`), a lista do Step 5 marcada e as **decisões para o Eduardo confirmar no print**: (a) "Reabrir lead" abre o seletor de etapa; (b) motivo da perda sem o nome de quem moveu (não está no payload); (c) dica de Docs desabilitado na gaveta ("Docs: só com tese ou conversa"); (d) "+" de Etiquetas também no lead perdido; (e) link "Devolver à IA" na linha Atendente do perdido; (f) Próximo passo sempre com filete âmbar (antes: azul no prazo); (g) telefone passa ao formato do mockup "+55 47 99812-3184" (sem parênteses; o `formatPhoneBr` só é usado no painel); (h) Origem editável pelo canal (chevron só no hover); (i) na conversa do Escritório (sem lead) a faixa "quem atende" sai junto (D17) e, até o P11, quem atende aparece só no chip da IA do cabeçalho (P05); (j) Origem mostra "<rótulo do canal> · <origem gravada>" (ex.: "Meta Ads · anuncio-meta: …"); o mockup escreve "Anúncio · Auxílio-acidente", texto que o hub não tem; (k) "Sem valor" em slate-11 no controle de 40 (o mockup usa o cinza claro, que dá 4,2:1 sobre o campo); (l) no `#perdido` o mockup omite as linhas Prioridade, SDR, Closer, DCB e Contato desde; o PR mostra todas, com o vazio por extenso, como no `#comercial` (o prompt não pede regra de esconder); (m) "Tentar de novo" (pt_BR de `RAMON.LEAD_PANEL.RETRY`) muda em todas as ~25 telas que usam a chave; (n) popovers do painel com a pele dos menus do cabeçalho (`MENU_FLUTUANTE`, P05) e não o `DropdownMenu` nativo citado no prompt. CI 100 % verde → merge (`gh pr merge --squash`) no ritmo do hub (merge contínuo; o deploy espera o pacote E).

- [ ] **Step 8: Smoke** — seção "Pacote E · Painel do lead" do consolidado (PR #…, squash …; as linhas do P08 ficam na mesma seção), em bloco por seção, numa conversa de teste do Comercial a 1440 e a 1366:
  a. Painel com 340 com lead e numa conversa do Escritório (sem lead); nada rola na horizontal.
  b. Abas: as 7 no lugar; lead perdido de teste → Contrato apagado com a dica; clicar não faz nada.
  c. Identidade: nome, telefone copia, ficha abre o dossiê, ⋯ com "Não é lead" (admin).
  d. ETAPA: trocar para Proposta (grava), para Fechado (pede valor), para Perdido (pede motivo) — regras de sempre.
  e. ATENDIMENTO: Protocolo copia; Atendente → Assumir e Devolver à IA; Time pelo popover só com teclado (Tab até a linha, Enter abre, Tab até a opção, Enter escolhe, Esc fecha e o foco volta à linha; sem setas, nem o P05 nem o `DropdownMenu` têm); SDR/Closer só leitura como agente, select como admin.
  f. CASO: Tese, DCB e Origem gravam; Etiquetas marca e desmarca pelo popover e pelo "+".
  g. Flash: com o painel aberto, mudar o Time da mesma conversa em outra aba/usuário → a linha pisca; mudar aqui → não pisca.
  h. D24: com o painel aberto, botão antes de "Conversas" recolhe o menu (conversa ~702); recarregar a página → continua recolhido; fechar o painel → o menu volta e o botão some.
  i. Funil: abrir a gaveta de um lead → barra com as abas e o X da gaveta; Docs apagado num lead sem tese e sem conversa.

- [ ] **Step 9: Deploy do pacote E** (só depois do "aprovado" do Eduardo no `comparar.html` do pacote, com P08a, P08b e P09 mergeados e o workflow "Publica imagem do fork" verde no último merge). **O comando é o do P08, Task 12:** o pacote E agora tem migração (`leads.priority`, opção B de 07/12), que roda **antes** do `up`, seguida do backup e do rake de alinhamento. Não rodar um `pull`/`up` só deste PR. Depois do deploy, rodar o smoke do Step 8 (e as linhas do P08) em produção e anotar "NO AR" na seção do consolidado.
