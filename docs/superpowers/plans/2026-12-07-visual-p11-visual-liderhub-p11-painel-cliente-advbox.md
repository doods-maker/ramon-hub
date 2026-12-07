# Visual LiderHub · P11 — Painel de cliente ADVBOX + `CartaoProcesso` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na caixa do Escritório, o painel lateral da conversa deixa de mostrar só a frase "Esta conversa é do atendimento do escritório e não está no funil comercial." (`RAMON.LEAD_PANEL.SEM_LEAD`). Ele passa a ser o **painel de cliente ADVBOX** do mockup (`conversas.html#escritorio`), com:
- barra de abas de 48;
- identidade compacta (D22);
- aviso de atribuição com "Devolver" (ADR 0004);
- "Atribuir a…" e "Abrir no ADVBOX";
- seções ATENDIMENTO, CLIENTE e PROCESSOS em linhas de 32;
- processos no `CartaoProcesso` (componente novo, o mesmo que o P17 põe no fio);
- aviso de dado em cache fora do expediente;
- menu ⋯ com "Encaminhar ao comercial", só na triagem.

**Architecture:** Três módulos novos e um ponto de montagem.
1. `helpers/clienteAdvbox.js`: funções puras de formato e de regra. Cobre datas do ADVBOX em hora de SP, "9h", "Atualizado hoje, 13:59", nome e cidade que chegam em MAIÚSCULAS, triagem, sugestão do processo e título do processo. É a costura testável.
2. `CartaoProcesso.vue`: só props → tela, com as variantes `fio` e `painel`.
3. `ClientePanel.vue`: lê o endpoint do P10 por `RamonAndamentoAPI.cliente`, a conversa pela store, e atribui com as actions de hoje (`assignAgent`/`assignTeam`). É reescrito no kit do P01 a partir de `git show ca84cb7:…/ClientePanel.vue`, **compondo as peças que o P09 já criou para este painel** (`LinhaDado`, `SecaoRecolhivel`, `NAV_ICONE*`) e o `EstadoVazio` do P04. Nenhuma linha de 32 nem título de seção é refeito aqui.

A busca por CPF ou nome do estado "não achou" usa o composable `useBuscaClienteAdvbox`, extraído do `BotaoAndamento.vue` com a mesma regra: 3 letras, 400 ms, descarta resposta velha. O ponto de montagem é o `LeadConversationPanel.vue`: ele mostra o `ClientePanel` no lugar da frase quando a caixa tem `portaria_enabled` e não há lead.

**Tech Stack:** Vue 3 `<script setup>` + Vuex (fork Chatwoot v4.15.1), Tailwind (kit do P01), Vitest + @vue/test-utils, i18n `ramon.json` (en + pt_BR), harness de prints `tmp/design-harness` + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§2, §5 D7/D11/D16/D21/D22, §6 linha "Conversas · Escritório", §8, §10.3).
- **Especificação fina:** `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md`:
  - §6.2: painel de cliente ADVBOX;
  - §6.0 item 7 e §6.5.1 "Cartão de ferramenta (processo)";
  - §6.1.8: pele de linha, seção e abas;
  - §9: "PR 6b" e o aceite "Painel de cliente ADVBOX (PR 6)".
- **Mockup:** `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html#escritorio` e `?menucliente=aberto#escritorio`. As classes estão em `base.css`: `.painel`, `.abas-ico`, `.ident*`, `.aviso-atr`, `.secao`, `.kv`, `.sugere`, `.cproc*`.
- **Prints** (fora do repo; `P/` = `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`): `conversas-escritorio-claro.png`, `conversas-escritorio-escuro.png`, `conversas-escritorio-painel-fechado-escuro.png`, `conversas-escritorio-menu-cliente.png`. O cartão do fio está também em `ia-conversa-claro/escuro.png`.
- **Planos vizinhos:** `2026-12-07-visual-p01-…-tokens-e-kit.md`, `2026-12-07-visual-p04-…-lista-de-conversas.md` (`EstadoVazio`), `2026-12-07-visual-p09-…-painel-do-lead.md` (Task 1: `LinhaDado`/`SecaoRecolhivel`; Task 2: barra, `NAV_ICONE*`, esqueleto; Task 3: `dataCurta`; Task 4: linha Protocolo), `2026-12-07-visual-p10-…-cliente-advbox-backend.md` e `2026-12-07-visual-p17-…-ia-rastro-na-conversa.md` (consome o `CartaoProcesso`).
- **Pacote de aprovação:** **F · Escritório**, junto com o P10.

**Regra de engenharia (Eduardo):** neste PR entram as skills do Matt:
- `mattpocock-skills:tdd`: teste antes do código, em cada task;
- `mattpocock-skills:codebase-design`: a regra mora no helper, o componente só compõe;
- `mattpocock-skills:code-review` antes do merge (nunca revisão genérica);
- `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano, nenhum teste fora delas):**
1. `helpers/clienteAdvbox.js` (funções puras). Pega: data no fuso errado, "hoje" errado perto da meia-noite, hora "09:00:00" mal escrita, MAIÚSCULAS do ADVBOX na tela, regra de triagem e de sugestão. Não pega a tela.
2. `CartaoProcesso.vue`, por props → DOM (`data-testid`). Pega: prefixo "Processo" na variante errada, vazio sem compromisso, rodapé e link. Não pega de onde vem o dado.
3. `useBuscaClienteAdvbox` (API mockada, relógio falso). Pega: espera, mínimo de 3 letras, resposta velha, ADVBOX fora. Não pega a tela da busca.
4. `ClientePanel.vue`, montado com store fake e `RamonAndamentoAPI` mockada. Pega: os estados (carregando, ok, cache, não achou, fora do expediente, erro), a ordem das seções, as abas, a atribuição e o ⋯. Não pega medida em px (isso fica no print).
5. `LeadConversationPanel.vue`. Pega: qual corpo monta (lead, cliente ou frase de hoje) e o repasse de `encaminhar` e `close`. Não pega o conteúdo do `ClientePanel` (stub).

## Contratos com os outros pacotes

Este plano depende do **P01** (kit), do **P04** (`EstadoVazio`), do **P09** (painel do lead: largura 340, barra de ícones, `LinhaDado`, `SecaoRecolhivel`) e do **P10** (endpoint e `RamonAndamentoAPI.cliente`). Em 07/12 nenhum deles está no `origin/ramon`; os nomes abaixo foram lidos nos planos deles (todos escritos em 07/12). **Na Task 1, Step 0, conferir no código mergeado.** Se um nome mudou, usa-se o do código: o plano troca a referência, e o valor visual continua o desta página.

| De | Consumido aqui | Valor |
|---|---|---|
| P01 `theme/colors.js` | `bg-n-sunken` | #EFEFEF / #282828 (`--ramon-sunken`) |
| P01 `helpers/ui.js` | `TEXTO_META` | `text-xs leading-4` |
| | `TEXTO_UI` | `text-[13px] leading-5` |
| | `TEXTO_NOME` | `text-sm leading-5` |
| | `SOBRESCRITO` | `text-[11px] leading-4 font-semibold uppercase tracking-[0.06em]` |
| | `RAIO_MEDIO` | `rounded-[10px]` |
| | `SOMBRA_XS` | `shadow-[0_1px_2px_rgba(16,24,40,.05)] dark:shadow-none` |
| | `SOMBRA_POP` | sombra pop (claro/escuro) |
| | `CARTAO` | `rounded-xl border border-n-weak bg-n-solid-1 p-4` |
| | `AVISO` | `rounded-lg px-3 py-2 text-xs` (o P01 não muda o `AVISO`; aqui entra `!px-2.5`) |
| P01 `helpers/ui.js` | `LINHA_DADO` | `mx-1 grid h-8 w-[calc(100%-8px)] grid-cols-[16px_88px_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md px-2 text-[13px] leading-5` |
| | `ICONE_DADO` | `size-4 text-n-slate-10` |
| | `ROTULO_DADO` | `truncate text-n-slate-11` |
| | `VALOR_DADO` | `flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-n-slate-12` |
| P01 `TOM.amber` | a parte de texto | `text-[rgb(var(--ramon-atencao-texto))]` (#92400E / #FBBF24) |
| P01 `TOM.ruby` | aviso de erro | `bg-n-ruby-9/10 text-[rgb(var(--ramon-perigo-texto))]` |
| P01 componente | `R/components/AvatarIniciais.vue`, `<AvatarIniciais :nome :tamanho :tipo>` | Pessoa redonda pastel (D7, D21), em 40 e 20. A marca ADVBOX do cartão = `tipo="integracao"`, `nome="ADVBOX"`, `:tamanho="20"` (quadrado 25% = raio 5, letra "A"; a letra 9 px no lugar dos 10 do mockup é diferença aceita no P01) |
| P04 componente | `R/components/EstadoVazio.vue`: props `icone`, `titulo` (obrigatório), `texto`, `largo`; slot padrão = ação | Círculo 40 `bg-n-sunken` + ícone 16, título 14/600, texto 13 `slate-11` (prompt §6.1.6, que o §6.2 manda usar no vazio) |
| P09 `ConversationSidebar.vue` | painel com **340 fixo**, com e sem lead (D16) | `md:w-[340px] md:min-w-[340px]` (sem `2xl:`) |
| P09 `helpers/ui.js` (Task 2) | `NAV_ICONE`, `NAV_ICONE_ATIVO`, `NAV_ICONE_INATIVO` | `relative grid size-8 shrink-0 place-items-center rounded-lg` · `bg-n-sunken text-n-slate-12` · `text-n-slate-10 hover:bg-n-alpha-1` |
| P09 `helpers/ui.js` (Task 1) | `LINHA_DADO_ALTA`, `SECAO_TITULO` | `h-auto min-h-8 items-start py-1.5` · o título de seção 11/600 caps (só se precisar fora dos componentes abaixo) |
| P09 `R/components/lead/LinhaDado.vue` | a linha de 32 | Props `icone`, `rotulo` (obrigatório), `vazio`, `seta`, `alta`; slot padrão = valor; slot `menu` (`{ fechar }`) = popover do P09 (`MENU_FLUTUANTE` do P05 com `absolute right-1 top-full mt-1 z-20 w-[248px]`, itens `ITEM_POP`), com Enter/Espaço/Esc/clique fora. Raiz `div`; `data-testid` e `@click` caem na raiz |
| P09 `R/components/lead/SecaoRecolhivel.vue` | título caps com chevron, aberto por padrão | Prop `titulo`, slot padrão; `aria-expanded` no `<button>` do título; `data-testid` cai na raiz |
| P09 `helpers/dataLocal.js` (Task 3) | `dataCurta(iso) -> '05 dez 2026'` | Reusada pelo `diaMesAno` (Task 1) |
| P09 `LeadConversationPanel.vue` | barra de 48 (`lead-panel-barra`) com o X nos estados sem lead; esqueleto `lead-panel-esqueleto` | O `ClientePanel` tem a **própria** barra de 48 e substitui o conteúdo inteiro do painel; o esqueleto dele copia as medidas do esqueleto do P09 (mesmas linhas de 32) |
| P09 i18n (Tasks 2 e 4) | `RAMON.LEAD_PANEL.CLOSE`, `.RETRY`, `.SECAO.ATENDIMENTO`, `.LINHA.PROTOCOLO`, `.LINHA.TIME`, `.LINHA.CANAL`, `.VAZIO.TIME`, `.PROTOCOLO_COPIAR`, `.PROTOCOLO_COPIADO` | Reusadas aqui (mesmo texto nos dois painéis); conferir os nomes no Step 0 |
| P10 | `RamonAndamentoAPI.cliente(conversationId, customerId)` (o P10 cria, com spec) → `GET /api/v1/accounts/:account_id/ramon_andamento/:display_id/cliente[?customer_id=N]` | JSON abaixo |
| P10 | `RamonAndamentoAPI.clientes(conversationId, q)` (já existe) | `{ situacao?, clientes: [{ id, nome, cidade }] }` |

**JSON do P10** (`Ramon::ClienteDaConversa.consultar`, plano P10 Tasks 1–3):

```js
{
  situacao: 'ok' | 'escolher' | 'advbox_fora' | 'fora_do_expediente',
  atualizado_em: '2026-12-07T16:59:00Z' | null,   // quando o dado saiu do ADVBOX (UTC)
  em_cache: Boolean,                               // true só fora do expediente, servindo o guardado
  cliente: null | { id, nome: 'ROSÂNGELA BECKER', cidade: 'TUBARÃO/SC' | null, cpf_mascarado: '•••.456.789-••' | null,
                    desde: '2024-03-12' | null, advogada: null | { nome, user_id: Number | null }, advbox_url: String | null },
  processos: [{ id, numero: String | null, protocolo: String | null, assunto: String | null, fase: String,
                compromisso: null | { tipo: 'pericia' | 'audiencia', quando: '2027-01-12 09:00:00', formato: 'presencial' | 'por vídeo' | null },
                ultimo_andamento_em: '2026-12-07 13:59:00' | '2026-12-07T10:00:00' | '2026-12-02' | null,   // hora de SP, sem fuso (o spec do P10 usa o "T", o exemplo dele usa espaço: aceitar os dois)
                advbox_url: String | null }]
}
```

O que o mockup mostra e o P10 **não** entrega (decidido no P10, Task 3 e Task 4 Step 1). Aqui vira regra:
- **"pela IA"** na linha de atribuição: o hub não guarda quem atribuiu. O aviso sai "Atribuída a **Helena Duarte** (Recepção) · menu Meu processo · Devolver". Quem atribuiu entra num PR à parte (pergunta 1 do P10).
- **Local da perícia** ("Justiça Federal, Tubarão/SC"): está nas `notes` da tarefa, que nunca saem. O bloco mostra data, hora e `formato` ("12/01/2027, às 9h · presencial").
- **Clique que mostra o CPF**: fora. A linha CPF não é botão.
- **`advbox_url` nulo** (sem as URLs do ADVBOX): "Abrir no ADVBOX" e "Ver no ADVBOX" **somem**; não ficam desabilitados.
- **Nome e cidade em MAIÚSCULAS**: o P11 formata ("ROSÂNGELA BECKER" → "Rosângela Becker", "TUBARÃO/SC" → "Tubarão/SC"). O nome da identidade é o do **contato** da conversa, igual à lista e ao cabeçalho.
- **Fase** = a fase que a IA diz ao cliente ("Justiça", "Pedido no INSS"), não a do mockup ("perícia"). A diferença é de dado, e é aceita.

**Para o P17 (produz):** `CartaoProcesso.vue` em `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.vue`.
- Props: `processo` (um item de `processos[]` acima, com os mesmos nomes snake_case) e `variante: 'painel' | 'fio'` (padrão `'painel'`; o P17 passa `variante="fio"` explícito).
- Com `variante="fio"` o próprio componente põe na raiz `w-full max-w-[440px] mx-auto` (largura do `.fio .cproc` do mockup), **sem margem vertical** (a margem é de quem chama: o `RASTRO_CARTAO` do P17, `mt-4 mb-1`, conta feita com o `mb-3` que o P06 dá à atividade) e `aria-label` `RAMON.CARTAO_PROCESSO.CONSULTADO` ("Processo consultado no ADVBOX", `ia.html:463`). O P17 só monta o componente; não o refaz. No painel, sem margem externa.

## Global Constraints

- **Onde monta:** só na caixa do Escritório, ou seja, `inboxes/getInbox(currentChat.inbox_id).portaria_enabled` (mesma regra do `BotaoAndamento.vue:23-25`). E ainda só **sem lead** (`ensureForConversation` devolveu `null`) **ou com falha do ensure**.
  - Com lead (conversa encaminhada), continua o `LeadPanelBody`.
  - Fora do Escritório, conversa sem lead continua com a frase de hoje (`RAMON.LEAD_PANEL.SEM_LEAD`).
- **Largura 340 fixa** (D16, vem do P09). O fundo é herdado do `ConversationSidebar` (`bg-n-surface-2`: branco / #181818). O `ClientePanel` **não** põe fundo próprio (D2).
- **Ordem do painel (aceite):** abas Cliente · Processos · Conversas · Arquivos + X → [aviso de cache] → identidade → aviso de atribuição → ações → ATENDIMENTO → CLIENTE → PROCESSOS. Não entra "Não existe no hub: referência visual" (o `.aviso-ref` é só do mockup).
- **Classes exatas** (mockup `base.css` → Tailwind do hub; se divergir, vale o print do mockup):

  | Peça | Classes / valores |
  |---|---|
  | Barra de abas (48) | `flex h-12 flex-none items-center gap-1 border-b border-n-weak px-2` (a mesma barra do P09, sem fundo próprio); aba = `NAV_ICONE` + `NAV_ICONE_ATIVO`/`NAV_ICONE_INATIVO`, ícone `size-4`; espaçador `flex-1`; X = `Button sm ghost slate icon="i-lucide-x"` (32), `aria-label`/`title` `RAMON.LEAD_PANEL.CLOSE` |
  | Abas | Ícones: Cliente `i-lucide-user` · Processos `i-lucide-scale` · Conversas `i-lucide-history` · Arquivos `i-lucide-paperclip`. Cada aba tem `role="tab"`, `aria-selected`, `aria-label` e tooltip do kit (`v-tooltip.bottom`) com o nome. O grupo tem `role="tablist"` com `aria-label` |
  | Corpo | `min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-6` |
  | Identidade (D22) | Bloco `flex items-center gap-3 px-3 pt-3.5`, com `AvatarIniciais` 40. Linha 1 `flex min-w-0 items-center gap-0.5`. Nome `min-w-0 truncate` + `TEXTO_NOME font-semibold text-n-slate-12` (14/20/600). ⋯ = `Button sm ghost slate icon="i-lucide-ellipsis"` com `!size-7 ml-auto` (28). Telefone = botão `font-mono tabular-nums text-[13px] leading-5 text-n-slate-11 hover:text-n-slate-12` (clique copia). "Cliente desde mar 2024 · ADVBOX" com `px-3 pt-1.5` + `TEXTO_META text-n-slate-10`, sem itálico. **Sem** o botão de ficha, que é só do lead |
  | Aviso de atribuição | `mx-3 mt-3` + `AVISO !px-2.5 bg-n-sunken text-n-slate-11` (raio 8, padding 8/10, 12/16); nome `font-semibold text-n-slate-12`; "Devolver" `font-medium text-n-blue-11 hover:underline` |
  | Ações | `flex gap-2 px-3 pt-3`, com dois `Button sm outline slate` + `!h-7 !px-2.5 !text-xs` (28, 12/500, ícone 16, gap 6): "Atribuir a…" (`i-lucide-user-plus`) e "Abrir no ADVBOX" (`i-lucide-external-link`, como `<a target="_blank" rel="noopener noreferrer">`) |
  | Seção | `<SecaoRecolhivel :titulo>` do P09 (botão 28 com `aria-expanded`, chevron 12 que gira −90°, texto a 28 da borda, `mt-6`). Nada de título feito à mão |
  | Linha (32) | `<LinhaDado :icone :rotulo :vazio>` do P09 (ícone a 12, rótulo a 36, valor na coluna de 132, vazio em `text-n-slate-10`). Texto do valor em `<span class="min-w-0 truncate">`. Só a linha **Time** tem menu (slot `menu`, com o chevron do P09); a linha **Protocolo** copia no `@click`, sem chevron, como a do P09 Task 4 |
  | Linha alta | `<LinhaDado alta>` (Atribuída a, Status); 2ª linha `block w-full` + `TEXTO_META text-n-slate-10`; link dentro dela `font-medium text-n-blue-11 hover:underline` com `@click.stop` |
  | Lista de cartões | `mx-3 mt-1 flex flex-col gap-3` |
  | `CartaoProcesso` | **Cartão:** `CARTAO` + `SOMBRA_XS` (raio 12, padding 16). **Cabeçalho:** `flex min-w-0 items-center gap-3`, com a marca `AvatarIniciais` integração 20 e o número `min-w-0 truncate font-mono text-sm font-medium text-n-slate-12` (14/500 mono). **Tese** (painel): `ml-8 mt-0.5` + `TEXTO_META text-n-slate-10`. **Bloco:** `mt-3 bg-n-sunken p-3` + `RAIO_MEDIO`; título `flex items-center gap-2 text-[13px] font-semibold leading-5 text-n-slate-12` com bolinha `size-1.5 flex-none rounded-full bg-n-brand`; quando `pl-3.5` + `TEXTO_META text-n-slate-11` (sans: o `.num` do mockup perde para o `.cproc-bloco p`). **Vazio:** título `font-normal text-n-slate-11`, bolinha `bg-n-slate-10`. **Rodapé** (painel): `mt-3 flex items-center justify-between` + `TEXTO_META text-n-slate-11`; link `inline-flex items-center gap-1 font-medium text-n-blue-11 hover:underline` + `i-lucide-external-link size-3` |
  | Menus (⋯, Atribuir a…) | Wrapper `relative` + `v-on-click-outside` (`import { vOnClickOutside } from '@vueuse/components'`, como `SavedViews.vue`). Menu `absolute top-8 z-10 min-w-[232px] rounded-xl bg-n-solid-2 p-1` + `SOMBRA_POP` (⋯ com `right-0`; Atribuir com `left-0`) = `.pop-menu` do mockup (`conversas.html:80`: raio 12, padding 4, `--rh-pop` #FFF/#222). Item `flex h-8 w-full items-center gap-2 rounded-md px-2 text-[13px] text-n-slate-12 hover:bg-n-alpha-1`, ícone `size-4 text-n-slate-10`. Esc fecha. O menu do **Time** é o popover do `LinhaDado` (P09), não este |
  | Avisos de estado | Neutro: `mx-3 mt-3` + `AVISO !px-2.5 bg-n-sunken text-n-slate-11`. Erro: `mx-3 mt-3` + `AVISO` + `TOM.ruby` + "Tentar de novo" (`Button link xs`, `RAMON.LEAD_PANEL.RETRY`) |
  | Esqueleto | Medidas do esqueleto do P09 Task 2 (`conversas.html:951-968`), menos os dois controles de 40 (ETAPA/VALOR não existem aqui): círculo 40 + barras 120 e 96×8; dois botões 120×28 e 96×28 a 16; título 88×8 a 28; seis linhas de 32. Pulso do P01 (`animate-pulse` + `bg-n-sunken`), parado com reduced-motion |
- **Contraste (prompt §5.3):** `text-n-slate-10` **nunca** sobre `bg-n-sunken`. No bloco do cartão e nos avisos, `text-n-slate-11`.
- **Mono só no número** (D11): protocolo `#318`, CPF mascarado, número do processo, telefone. Datas e horas dentro de frase (cartão, aviso) ficam em sans.
- **Fuso:** o ADVBOX manda data e hora de SP sem fuso (`'2026-12-07 13:59:00'`, `'2026-12-02'`); o P10 manda `atualizado_em` em UTC (`…Z`). Todo "hoje" e toda hora mostrada são de `America/Sao_Paulo`. `# ponytail:` a hora sem fuso é lida como −03:00 fixo (o Brasil está sem horário de verão desde 2019); se ele voltar, trocar por leitura com `Intl` no fuso.
- **Microcopy** (pt_BR exato; en traduzido). Chaves novas em `RAMON.CLIENTE_PANEL` e `RAMON.CARTAO_PROCESSO`, em `app/javascript/dashboard/i18n/locale/en/ramon.json` e `pt_BR/ramon.json`:
  - **`CLIENTE_PANEL.ABAS`:** `ROTULO` "Seções do cliente", `CLIENTE` "Cliente", `PROCESSOS` "Processos", `CONVERSAS` "Conversas", `ARQUIVOS` "Arquivos".
  - **Avulsas:** `MAIS_ACOES` "Mais ações do cliente", `COPIAR_TELEFONE` "Copiar telefone", `TELEFONE_COPIADO` "Telefone copiado", `DESDE` "Cliente desde {data} · ADVBOX".
  - **Aviso:** `AVISO_ATRIBUIDA_A` "Atribuída a", `AVISO_MENU` "menu {menu}", `MENU_MEU_PROCESSO` "Meu processo", `MENU_RECEPCAO` "Recepção", `DEVOLVER` "Devolver".
  - **Ações:** `ATRIBUIR` "Atribuir a…", `ABRIR_ADVBOX` "Abrir no ADVBOX", `DO_PROCESSO` "do processo", `CONTROLADORIA` "Controladoria", `ERRO_ATRIBUIR` "Não consegui atribuir. Tente de novo.", `ERRO_ENCAMINHAR` "Não consegui encaminhar ao comercial. Tente de novo."
  - **`SECOES`:** `CLIENTE` "Cliente", `PROCESSOS` "Processos" (ATENDIMENTO reusa a do P09). A caixa alta vem do CSS.
  - **`LINHAS`:** `ATRIBUIDA` "Atribuída a", `STATUS` "Status", `CPF` "CPF", `ADVOGADA` "Advogada", `CIDADE` "Cidade", `CLIENTE_DESDE` "Cliente desde" (Protocolo, Time e Canal reusam as do P09).
  - **Valores:**
    - vazios: `SEM_RESPONSAVEL` "Sem responsável", `SEM_CPF` "Sem CPF", `SEM_ADVOGADA` "Sem advogada", `SEM_CIDADE` "Sem cidade", `SEM_DATA` "Sem data" ("Sem time" reusa `LEAD_PANEL.VAZIO.TIME`);
    - sugestão: `SUGESTAO` "do processo: {nome}", `ATRIBUIR_SUGESTAO` "Atribuir";
    - status: `STATUS.open` "Aberta", `STATUS.pending` "Pendente", `STATUS.snoozed` "Adiada", `STATUS.resolved` "Resolvida", `CONFERIR` "Conferir andamento";
    - canal: `CANAL_VALOR` "WhatsApp · {caixa}".
  - **Estados:** `NAO_ENCONTRADO` "Cliente não encontrado no ADVBOX", `BUSCAR` "Buscar por CPF ou nome", `CACHE` "Dados do ADVBOX de {quando}. Atualiza no próximo horário de expediente.", `SEM_CACHE` "Fora do expediente o ADVBOX não é consultado. Os dados do cliente aparecem no próximo horário.", `ERRO` "Não foi possível carregar o cliente."
  - **`CARTAO_PROCESSO`:**
    - título: `PROCESSO` "Processo {numero}", `REQUERIMENTO` "Requerimento {protocolo}", `FASE` "Fase: {fase}";
    - compromisso: `COMPROMISSO.PERICIA` "Perícia médica designada", `COMPROMISSO.AUDIENCIA` "Audiência designada", `SEM_COMPROMISSO` "Nenhum compromisso marcado", `QUANDO` "{data}, às {hora}", `FORMATO.PRESENCIAL` "presencial", `FORMATO.POR_VIDEO` "por vídeo";
    - rodapé: `ATUALIZADO_HOJE` "Atualizado hoje, {hora}", `ATUALIZADO_HOJE_SEM_HORA` "Atualizado hoje", `ATUALIZADO_EM` "Atualizado em {dia}", `VER_ADVBOX` "Ver no ADVBOX";
    - acessibilidade: `ARIA_PROCESSO` "Processo no ADVBOX", `ARIA_REQUERIMENTO` "Requerimento no ADVBOX", `CONSULTADO` "Processo consultado no ADVBOX" (fio; o P17 não cria de novo).
  - **Reusar, sem duplicar:** `RAMON.LEAD_PANEL.ENCAMINHAR_COMERCIAL` ("Encaminhar ao comercial"), `RAMON.LEAD_PANEL.RETRY` ("Tentar de novo", texto do P09), `RAMON.LEAD_PANEL.CLOSE` ("Fechar painel"), as chaves do P09 da tabela "Contratos" (`SECAO.ATENDIMENTO`, `LINHA.PROTOCOLO`/`TIME`/`CANAL`, `VAZIO.TIME`, `PROTOCOLO_COPIAR`, `PROTOCOLO_COPIADO`), `RAMON.ANDAMENTO.BUSCAR` ("CPF ou nome do cliente"), `RAMON.ANDAMENTO.NENHUM`, `RAMON.ANDAMENTO.ADVBOX_FORA`, `CONVERSATION.CHANGE_AGENT`, `CONVERSATION.CHANGE_TEAM`.
  - **Por que en + pt_BR:** a regra do hub é editar o `en`; o `pt_BR/ramon.json` é a prática do próprio fork (P09, #384) e é o texto que o print confere.
  - **Nenhuma string com `@`, `|`, `$` ou chave literal:** o vue-i18n em produção lança (lição do `equipeI18n.spec.js`).
- **Nenhuma mensagem ao cliente neste painel** (prompt §6.2): só texto interno, então nada aqui é gate do Eduardo. O botão Andamento continua só na caixa de resposta (`BotaoAndamento.vue`), sem cópia no painel.
- **Dado pessoal:** o CPF aparece só mascarado, como vem do P10. Fixtures e stories usam só os dados fictícios do mockup e do exemplo do P10 (Rosângela Becker, Helena Duarte, Dra. Camila Rocha, +55 48 99631-0742, processo 5004321-18.2025.4.04.7207). O repo é público.
- **Cota do ADVBOX (500/dia):** o painel chama o endpoint do hub **uma vez por montagem**, no `watch` imediato do `conversationId`. Ele é remontado ao trocar de conversa (`:key="currentChat.id"` no `ConversationSidebar.vue:87`) e ao reabrir o painel (o `ConversationView.vue:219` monta o sidebar com `v-if="shouldShowSidebar"`, não `v-show`). Quem protege a cota é o cache do P10: no expediente, ficha com até 15 min (`FRESCO`) não chama o ADVBOX; fora do expediente, nunca chama. Nada de cache no front (YAGNI).
- **Não editar** `ConversationAction.vue`, `ContactDetailsItem.vue`, `LabelBox.vue`, `ContactConversations.vue` nem `SharedFiles.vue`: só importar. Este PR não modifica arquivo do Chatwoot, então o `docs/FORK-PONTOS-DE-REGISTRO.md` fica sem linha nova (conferir no fim).
- **Regras do hub:**
  - Vue 3 `<script setup>`, componentes em PascalCase, **eventos custom em camelCase** (`close`, `encaminhar`).
  - Só classes Tailwind (nada de hex no template) e nada de string solta (i18n).
  - Testes com `TZ=UTC npx vitest run <arquivo>` no worktree (Git Bash; o `pnpm test` do CI roda com `TZ=UTC`, e é assim que um `new Date('…T10:00:00')` sem fuso aparece errado também na máquina, que está em hora de SP); lint com `npx eslint <arquivos>`.
  - Conventional Commits `feat(escritorio): …`; um worktree para o PR, a partir de `origin/ramon`.

## Review Focus

1. **Nome longo** (cliente "Maria Aparecida de Fátima Rodrigues dos Santos", advogada "Dra. Ana Cristina Albuquerque Wolff", número de processo de 25 caracteres) em 340 px.
   - Risco: o ⋯ some, o valor invade o rótulo ou o painel rola na horizontal.
   - Esperado: nome e valores truncam com reticências; o ⋯ e a coluna de 132 ficam no lugar.
   - Teste: Task 4 (`nome longo trunca sem empurrar a coluna de valores`) + Variant `nome-longo` no print.
2. **Troca rápida de conversa** (a Recepção passando a fila).
   - Risco: a resposta atrasada da conversa anterior pinta o cliente errado.
   - Esperado: só a resposta da conversa atual entra.
   - Teste: Task 4 (`resposta atrasada da conversa anterior é descartada`).
3. **Sábado, cliente nunca consultado** (`fora_do_expediente`).
   - Risco: o painel diz "Cliente não encontrado no ADVBOX" para quem é cliente há anos.
   - Esperado: aviso `SEM_CACHE`, sem a busca.
   - Teste: Task 4 (`fora do expediente sem guardado não diz que não achou`).
4. **Tema escuro.**
   - Risco: `--rh-text-3` sobre `bg-n-sunken` (#888 sobre #282828 = 4,2:1) no bloco do cartão e nos avisos.
   - Esperado: `text-n-slate-11` dentro de todo fundo rebaixado.
   - Teste: Task 2 (`texto dentro do bloco usa slate-11`) + print escuro.
5. **Triagem com cliente achado** (conversa nova, sem responsável e sem time).
   - Risco: a Recepção não acha "Encaminhar ao comercial", ou vê um aviso de atribuição vazio.
   - Esperado: sem aviso de atribuição; o ⋯ com "Encaminhar ao comercial"; "Atribuir a…" visível.
   - Teste: Task 5 (`triagem: sem aviso, com o ⋯ e Encaminhar ao comercial`).

---

### Task 1: `helpers/clienteAdvbox.js` — formatos e regras do painel

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/clienteAdvbox.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/clienteAdvbox.spec.js`

**Interfaces:**
- Produces (todas puras, fuso `America/Sao_Paulo`):
  - `mesAno(dia: 'YYYY-MM-DD'|null) -> string|null`: `'2024-03-12'` → `'mar 2024'` (sem ponto).
  - `diaMesAno(dia: 'YYYY-MM-DD'|null) -> string|null`: `'2024-03-12'` → `'12 mar 2024'`. Implementar com o `dataCurta` do P09 (`dataLocal.js`), passando `` `${dia}T12:00:00-03:00` `` para o dia civil não escorregar.
  - `quando(valor: string, agora: Date) -> { hoje: boolean, dia: 'DD/MM', hora: 'HH:MM'|null }`.
    - Aceita ISO com fuso (`…Z`), data e hora do ADVBOX sem fuso, com espaço **ou** com `T` (as duas lidas como SP), e só data (devolve `hora: null`).
    - "Hoje" = mesmo dia civil em SP.
  - `dataHoraCompromisso(quando: string) -> { data: 'DD/MM/AAAA', hora: string|null }`:
    - `'2027-01-12 09:00:00'` → `{ data: '12/01/2027', hora: '9h' }`;
    - `'… 14:30:00'` → `'14h30'`;
    - `'… 00:00:00'` ou só a data → `hora: null`.
  - `nomeProprio(texto: string|null) -> string|null`. Só mexe em texto **todo em MAIÚSCULAS**:
    - `'ROSÂNGELA BECKER'` → `'Rosângela Becker'`;
    - `'JOAO DA SILVA'` → `'Joao da Silva'` (da, de, do, das, dos e e ficam em minúscula);
    - `'TUBARÃO/SC'` → `'Tubarão/SC'` (a UF depois da barra fica maiúscula);
    - texto misto volta igual (`'Dra. Camila Rocha'`).
  - `naTriagem(meta: object) -> boolean`: sem `team` e sem `assignee` (regra do `LeadConversationPanel.vue:26-29`, ADR 0004).
  - `mostraSugestao(advogada: object|null, assignee: object|null) -> boolean`: há `advogada.user_id`, e ele é diferente de `assignee?.id`.
  - `tituloProcesso(processo) -> { tipo: 'numero'|'requerimento', valor: string }`: o `numero` se houver; senão o `protocolo`, como requerimento.

- [ ] **Step 0: Worktree e conferência dos contratos** (uma vez, para o PR inteiro)

```bash
cd C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin ramon
git log --oneline origin/ramon | grep -i -E "tokens LiderHub|painel do lead|painel-lead|cliente ADVBOX" | head
git worktree add ../ramon-hub-wt-p11-cliente -b feat/painel-cliente-advbox origin/ramon
cd ../ramon-hub-wt-p11-cliente
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
grep -n -E "LINHA_DADO|ICONE_DADO|ROTULO_DADO|VALOR_DADO|LINHA_DADO_ALTA|SECAO_TITULO|NAV_ICONE|TEXTO_META|TEXTO_UI|TEXTO_NOME|RAIO_MEDIO|SOMBRA_XS|SOMBRA_POP|ramon-atencao-texto" app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js
grep -n "sunken" theme/colors.js
ls app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue app/javascript/dashboard/routes/dashboard/ramon/components/EstadoVazio.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/LinhaDado.vue app/javascript/dashboard/routes/dashboard/ramon/components/lead/SecaoRecolhivel.vue
grep -n "dataCurta" app/javascript/dashboard/routes/dashboard/ramon/helpers/dataLocal.js
grep -n -E "\"(CLOSE|RETRY|PROTOCOLO_COPIAR|PROTOCOLO_COPIADO)\"" app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
grep -n "cliente(" app/javascript/dashboard/api/ramonAndamento.js
grep -n "340" app/javascript/dashboard/components/widgets/conversation/ConversationSidebar.vue
TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js
```

Esperado:
- os PRs do P01, do P04, do P09 e do P10 aparecem no log;
- cada nome da tabela "Contratos" é achado (se algum faltar, seguir a coluna "Valor");
- o `ConversationSidebar` está com 340, e o `RamonAndamentoAPI` já tem `cliente(`;
- anotar o número de testes do `LeadConversationPanel.spec.js` depois do P09 (N): a Task 6 exige N + 7.

Se o P01, o P04, o P09 ou o P10 **não** estiver mergeado: parar e avisar. Este PR não sobe antes deles.

- [ ] **Step 1: Prints do mockup em altura cheia** (o print de 900 corta o fim de PROCESSOS)

```bash
mkdir -p C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/F
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=C:/Users/dudsl/AppData/Local/Temp/chrome-p11 --window-size=1440,1700 --virtual-time-budget=10000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/F/mockup-escritorio-alto-claro.png "file:///C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html?tema=light#escritorio"
```

Repetir com `tema=dark` → `mockup-escritorio-alto-escuro.png`. Abrir com Read: o painel (x 1100–1440) mostra os dois cartões inteiros, com rodapé.

- [ ] **Step 2: Escrever o spec** `helpers/specs/clienteAdvbox.spec.js`

```js
import { mesAno, diaMesAno, quando, dataHoraCompromisso, nomeProprio, naTriagem, mostraSugestao, tituloProcesso } from '../clienteAdvbox';

const AGORA = new Date('2026-12-07T17:00:00Z'); // 14:00 em SP

describe('clienteAdvbox', () => {
  it('mês e ano sem ponto', () => expect(mesAno('2024-03-12')).toBe('mar 2024'));
  it('dia, mês e ano sem ponto', () => expect(diaMesAno('2024-03-12')).toBe('12 mar 2024'));
  it('data vazia volta null', () => {
    expect(mesAno(null)).toBeNull();
    expect(diaMesAno(null)).toBeNull();
  });
  it('ISO em UTC: hoje, hora de SP', () =>
    expect(quando('2026-12-07T16:59:00Z', AGORA)).toEqual({ hoje: true, dia: '07/12', hora: '13:59' }));
  it('data e hora do ADVBOX sem fuso são hora de SP', () =>
    expect(quando('2026-12-07 13:59:00', AGORA)).toEqual({ hoje: true, dia: '07/12', hora: '13:59' }));
  it('com "T" e sem fuso (formato do spec do P10) também é hora de SP', () =>
    expect(quando('2026-12-07T10:00:00', AGORA)).toEqual({ hoje: true, dia: '07/12', hora: '10:00' }));
  it('só data: outro dia, sem hora', () =>
    expect(quando('2026-12-02', AGORA)).toEqual({ hoje: false, dia: '02/12', hora: null }));
  it('23:30 de ontem em SP (02:30 UTC de hoje) não é "hoje"', () =>
    expect(quando('2026-12-07T02:30:00Z', AGORA)).toEqual({ hoje: false, dia: '06/12', hora: '23:30' }));
  it.each([
    ['2027-01-12 09:00:00', { data: '12/01/2027', hora: '9h' }],
    ['2027-01-12 14:30:00', { data: '12/01/2027', hora: '14h30' }],
    ['2027-01-12 00:00:00', { data: '12/01/2027', hora: null }],
    ['2027-01-12', { data: '12/01/2027', hora: null }],
  ])('compromisso %s', (valor, esperado) => expect(dataHoraCompromisso(valor)).toEqual(esperado));
  it.each([
    ['ROSÂNGELA BECKER', 'Rosângela Becker'],
    ['JOAO DA SILVA', 'Joao da Silva'],
    ['TUBARÃO/SC', 'Tubarão/SC'],
    ['Dra. Camila Rocha', 'Dra. Camila Rocha'],
    [null, null],
  ])('nome próprio %s', (entrada, saida) => expect(nomeProprio(entrada)).toBe(saida));
  it('triagem = sem time e sem responsável', () => {
    expect(naTriagem({})).toBe(true);
    expect(naTriagem({ assignee: { id: 9 } })).toBe(false);
    expect(naTriagem({ team: { id: 3 } })).toBe(false);
  });
  it('sugestão só quando a advogada do processo não é a responsável', () => {
    expect(mostraSugestao({ nome: 'Dra. Camila Rocha', user_id: 7 }, { id: 9 })).toBe(true);
    expect(mostraSugestao({ nome: 'Dra. Camila Rocha', user_id: 7 }, { id: 7 })).toBe(false);
    expect(mostraSugestao({ nome: 'CAMILA ROCHA', user_id: null }, null)).toBe(false);
    expect(mostraSugestao(null, null)).toBe(false);
  });
  it('título: número do processo ou protocolo do requerimento', () => {
    expect(tituloProcesso({ numero: '5004321-18.2025.4.04.7207' })).toEqual({ tipo: 'numero', valor: '5004321-18.2025.4.04.7207' });
    expect(tituloProcesso({ numero: null, protocolo: '2026/118.204' })).toEqual({ tipo: 'requerimento', valor: '2026/118.204' });
  });
});
```

- [ ] **Step 3: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/clienteAdvbox.spec.js` → FAIL (`Failed to resolve import "../clienteAdvbox"`).

- [ ] **Step 4: Implementar** `helpers/clienteAdvbox.js` com as assinaturas do Interfaces e o comentário `ponytail:` do fuso.
  - `YYYY-MM-DD` sozinho é dia civil: montar com `T12:00:00-03:00` antes do `Intl`, para não escorregar de dia.
  - `YYYY-MM-DD[ T]HH:MM(:SS)` **sem** `Z` nem `±hh:mm` vira `new Date(\`${d}T${h}-03:00\`)`; com fuso, `new Date(valor)`.
  - Usar `Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', … })` e tirar o ponto do mês curto com `.replace('.', '')`.

- [ ] **Step 5: Rodar e ver passar.** O mesmo comando → PASS (20 testes). `npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/clienteAdvbox.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/clienteAdvbox.spec.js` sem erro.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/clienteAdvbox.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/clienteAdvbox.spec.js
git commit -m "feat(escritorio): formatos e regras do painel de cliente ADVBOX"
```

---

### Task 2: `CartaoProcesso.vue` (fio e painel)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.story.vue`
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json` e `pt_BR/ramon.json` (bloco `RAMON.CARTAO_PROCESSO`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/CartaoProcesso.spec.js`

**Interfaces:**
- Consumes: `tituloProcesso`, `dataHoraCompromisso`, `quando` (Task 1); `CARTAO`, `SOMBRA_XS`, `RAIO_MEDIO`, `TEXTO_META`, `bg-n-sunken`, `AvatarIniciais` (P01).
- Produces: `<CartaoProcesso :processo="p" variante="painel|fio" />` (padrão `painel`), sem eventos.
  - `data-testid`: `cartao-processo`, `cartao-processo-numero`, `cartao-processo-tese`, `cartao-processo-compromisso`, `cartao-processo-quando`, `cartao-processo-rodape`, `cartao-processo-link`.
  - O `<article>` leva `aria-label` `ARIA_PROCESSO` ou `ARIA_REQUERIMENTO` no painel, e `CONSULTADO` no fio. No fio, a raiz ganha `w-full max-w-[440px] mx-auto`, sem margem vertical.

Regras de exibição:

| | `fio` | `painel` |
|---|---|---|
| Cabeçalho | `PROCESSO(numero)` ou `REQUERIMENTO(protocolo)` | só o número, ou `REQUERIMENTO(protocolo)` |
| Tese | não | `[assunto, FASE(fase)]` unidos por " · " (some se os dois estiverem vazios) |
| Bloco | `COMPROMISSO.PERICIA` ou `COMPROMISSO.AUDIENCIA`, depois `QUANDO(data, hora)` (sem hora: só a data) e, se houver formato, ` · ` + `FORMATO.PRESENCIAL` ou `FORMATO.POR_VIDEO`. Sem compromisso: `SEM_COMPROMISSO` (vazio) | igual |
| Rodapé | não | À esquerda, por `quando(ultimo_andamento_em, new Date())`: `ATUALIZADO_HOJE(hora)`, `ATUALIZADO_HOJE_SEM_HORA` ou `ATUALIZADO_EM(dia)`; sem data, sem texto. À direita, link `VER_ADVBOX` para `advbox_url` (`target="_blank" rel="noopener noreferrer"`); sem `advbox_url`, sem link. Sem os dois, sem rodapé |

- [ ] **Step 1: Escrever o spec.** Relógio falso em `2026-12-07T17:00:00Z` e `vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (k, p) => (p ? \`${k}(${Object.values(p).join('|')})\` : k) }) }))`.

```js
const PERICIA = { id: 50, numero: '5004321-18.2025.4.04.7207', protocolo: null, assunto: 'Auxílio-acidente', fase: 'Justiça',
  compromisso: { tipo: 'pericia', quando: '2027-01-12 09:00:00', formato: 'presencial' },
  ultimo_andamento_em: '2026-12-07 13:59:00', advbox_url: 'https://advbox.exemplo/processo/50' };
const REQUERIMENTO = { id: 51, numero: null, protocolo: '2026/118.204', assunto: 'Isenção de IR', fase: 'Pedido no INSS',
  compromisso: null, ultimo_andamento_em: '2026-12-02', advbox_url: null };

it('fio: "Processo <número>" em mono, sem tese e sem rodapé', () => {
  const w = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'fio' } });
  expect(w.get('[data-testid="cartao-processo-numero"]').text()).toBe('RAMON.CARTAO_PROCESSO.PROCESSO(5004321-18.2025.4.04.7207)');
  expect(w.get('[data-testid="cartao-processo-numero"]').classes()).toContain('font-mono');
  expect(w.find('[data-testid="cartao-processo-tese"]').exists()).toBe(false);
  expect(w.find('[data-testid="cartao-processo-rodape"]').exists()).toBe(false);
});
it('fio: até 440 e centrado, com o aria-label de processo consultado', () => {
  const w = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'fio' } });
  expect(w.classes()).toEqual(expect.arrayContaining(['w-full', 'max-w-[440px]', 'mx-auto']));
  expect(w.classes()).not.toContain('mb-4'); // a margem vertical é do RASTRO_CARTAO do P17
  expect(w.attributes('aria-label')).toBe('RAMON.CARTAO_PROCESSO.CONSULTADO');
});
it('painel: número sem prefixo e tese com a fase', () => {
  const w = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'painel' } });
  expect(w.get('[data-testid="cartao-processo-numero"]').text()).toBe('5004321-18.2025.4.04.7207');
  expect(w.get('[data-testid="cartao-processo-tese"]').text()).toBe('Auxílio-acidente · RAMON.CARTAO_PROCESSO.FASE(Justiça)');
});
it('bloco: "Perícia médica designada" e "12/01/2027, às 9h · presencial"', () => {
  const w = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'painel' } });
  expect(w.get('[data-testid="cartao-processo-compromisso"]').text()).toContain('RAMON.CARTAO_PROCESSO.COMPROMISSO.PERICIA');
  expect(w.get('[data-testid="cartao-processo-quando"]').text())
    .toBe('RAMON.CARTAO_PROCESSO.QUANDO(12/01/2027|9h) · RAMON.CARTAO_PROCESSO.FORMATO.PRESENCIAL');
});
it('requerimento sem compromisso: título de requerimento e "Nenhum compromisso marcado"', () => {
  const w = mount(CartaoProcesso, { props: { processo: REQUERIMENTO, variante: 'painel' } });
  expect(w.get('[data-testid="cartao-processo-numero"]').text()).toBe('RAMON.CARTAO_PROCESSO.REQUERIMENTO(2026/118.204)');
  expect(w.get('[data-testid="cartao-processo-compromisso"]').text()).toBe('RAMON.CARTAO_PROCESSO.SEM_COMPROMISSO');
  expect(w.find('[data-testid="cartao-processo-quando"]').exists()).toBe(false);
});
it('rodapé: "Atualizado hoje, 13:59" hoje e "Atualizado em 02/12" em outro dia', () => {
  expect(mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'painel' } })
    .get('[data-testid="cartao-processo-rodape"]').text()).toContain('RAMON.CARTAO_PROCESSO.ATUALIZADO_HOJE(13:59)');
  expect(mount(CartaoProcesso, { props: { processo: REQUERIMENTO, variante: 'painel' } })
    .get('[data-testid="cartao-processo-rodape"]').text()).toBe('RAMON.CARTAO_PROCESSO.ATUALIZADO_EM(02/12)');
});
it('"Ver no ADVBOX" abre em nova aba; sem advbox_url, sem link', () => {
  const a = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'painel' } }).get('[data-testid="cartao-processo-link"]');
  expect(a.attributes()).toMatchObject({ href: PERICIA.advbox_url, target: '_blank', rel: 'noopener noreferrer' });
  expect(mount(CartaoProcesso, { props: { processo: REQUERIMENTO, variante: 'painel' } })
    .find('[data-testid="cartao-processo-link"]').exists()).toBe(false);
});
it('texto dentro do bloco usa slate-11, nunca slate-10 (contraste no escuro)', () => {
  const el = mount(CartaoProcesso, { props: { processo: PERICIA, variante: 'fio' } }).get('[data-testid="cartao-processo-quando"]');
  expect(el.classes()).toContain('text-n-slate-11');
  expect(el.classes()).not.toContain('text-n-slate-10');
});
```

- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/CartaoProcesso.spec.js` → FAIL (o componente não existe).

- [ ] **Step 3: Implementar** `CartaoProcesso.vue`, com `defineOptions({ name: 'CartaoProcesso' })`.
  - Props: `processo: { type: Object, required: true }` e `variante: { type: String, default: 'painel', validator: v => ['painel', 'fio'].includes(v) }`.
  - Formato → chave: `{ presencial: 'PRESENCIAL', 'por vídeo': 'POR_VIDEO' }`. Valor desconhecido não aparece.
  - Usar as classes da tabela "Classes exatas" e pôr as chaves `RAMON.CARTAO_PROCESSO.*` nos dois `ramon.json`.

- [ ] **Step 4: Rodar e ver passar.** O mesmo comando → PASS (8). `npx eslint` nos três arquivos novos.

- [ ] **Step 5: Story e aceite contra os prints.**
  - `CartaoProcesso.story.vue`: título "Ramon/Cartão de processo", locale `pt_BR`, como `LeadPanelBody.story.vue`. Variants:
    - `painel`: os dois cartões numa coluna de **316** (340 − 2×12), gap 12; `PERICIA` com `ultimo_andamento_em` de hoje;
    - `fio`: um cartão `max-w-[440px] mx-auto` numa área de 502.
  - O `tmp/` é ignorado pelo git, então o worktree nasce sem harness: `mkdir -p tmp/design-harness && cp docs/superpowers/specs/2026-12-07-visual-liderhub/harness/* tmp/design-harness/`. Subir com `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180; a Variant é achada pelo `title`, que tem de ser igual ao `v=`) e fotografar:

```bash
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=C:/Users/dudsl/AppData/Local/Temp/chrome-p11 --window-size=340,520 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/F/depois-cartao-painel-claro.png "http://localhost:6180/?s=CartaoProcesso&v=painel"
```

  - Repetir com `&tema=dark`, e para `v=fio` com `--window-size=502,260`.
  - Comparar com o mockup alto (Task 1, Step 1, região x 1112–1428 a partir de PROCESSOS) e com `P/ia-conversa-claro/escuro.png` (o cartão do fio). Conferir:
    - raio 12 e padding 16;
    - marca "A" de 20, com raio 5;
    - número 14/500 em mono e tese recuada 32;
    - bloco com raio 10 e bolinha azul 6;
    - linha do quando em 12, `slate-11`;
    - rodapé em 12, com link azul e ícone 12;
    - vazio com bolinha cinza e texto regular;
    - no escuro, sem sombra.
  - Diferença aceita: "· presencial" no lugar de "· Justiça Federal, Tubarão/SC" (ver Contratos).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.story.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/CartaoProcesso.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(escritorio): CartaoProcesso (fio e painel)"
```

---

### Task 3: `useBuscaClienteAdvbox`, extraído do `BotaoAndamento`

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/composables/useBuscaClienteAdvbox.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue:17-18,29-31,67-103` (constantes, refs e `watch(termo)` vão para o composable)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useBuscaClienteAdvbox.spec.js`. O `specs/BotaoAndamento.spec.js` fica **sem edição**: é a rede de segurança da extração.

**Interfaces:**
- Consumes: `RamonAndamentoAPI.clientes(conversationId, q)` (já existe).
- Produces: `useBuscaClienteAdvbox(conversaId: () => number|string, { aoFalhar: (situacao: 'advbox_fora'|'erro') => void }) -> { termo: Ref<string>, clientes: Ref<Array<{ id, nome, cidade }>>, buscou: Ref<boolean>, limpar(): void }`.
  - Constantes: `BUSCA_MIN = 3` e `BUSCA_ESPERA_MS = 400`.
  - A resposta de um termo velho é descartada (regra de hoje do `BotaoAndamento.vue:74-103`).

- [ ] **Step 1: Escrever o spec.**
  - Usar `vi.useFakeTimers()` e `vi.mock('dashboard/api/ramonAndamento', () => ({ default: { clientes: vi.fn() } }))`.
  - O composable roda dentro de um componente de teste mínimo, montado com `mount`.
  - Cada `it` tem exatamente as asserções do comentário:

```js
it('não busca com menos de 3 letras', async () => { /* termo 'ab' → avança 400 ms → clientes não chamado; buscou false */ });
it('espera 400 ms parado e busca com o termo aparado', async () => {
  /* termo ' maria ' → em 399 ms não chamou; em 400 ms chamou com (318, 'maria');
     resolve { clientes: [{ id: 1, nome: 'Maria', cidade: 'Tubarão' }] } → clientes igual a essa lista, buscou true */
});
it('resposta de busca velha é descartada', async () => { /* 'mar' resolve depois de 'maria' → clientes fica com o resultado de 'maria' */ });
it('ADVBOX fora chama aoFalhar("advbox_fora") e não lista', async () => { /* resolve { situacao: 'advbox_fora' } → aoFalhar('advbox_fora'); clientes [] */ });
it('erro de rede chama aoFalhar("erro")', async () => { /* rejeita → aoFalhar('erro') */ });
it('limpar zera termo, lista e buscou', () => { /* depois de uma busca, limpar() → '' , [], false */ });
```

- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useBuscaClienteAdvbox.spec.js` → FAIL.

- [ ] **Step 3: Implementar.**
  - Mover o `watch(termo)` do `BotaoAndamento.vue` para o composable, sem mudar a regra.
  - O `BotaoAndamento` passa a usar:

```js
const { termo, clientes, buscou, limpar } = useBuscaClienteAdvbox(() => currentChat.value?.id, {
  aoFalhar: s => {
    if (s === 'advbox_fora') dialogRef.value?.close(); // hoje o erro de rede só avisa, sem fechar a janela
    useAlert(t(s === 'advbox_fora' ? 'RAMON.ANDAMENTO.ADVBOX_FORA' : 'RAMON.ANDAMENTO.ERRO'));
  },
});
```

  - `limpar()` entra em `iniciar` e em `aoFechar`.
  - Só o `<script>` muda. O P07 (Task 4) mexe no template e nas props do `BotaoAndamento`; se ele já estiver no `origin/ramon`, o rebase não conflita.

- [ ] **Step 4: Rodar e ver passar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useBuscaClienteAdvbox.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js` → PASS: os 6 novos e todos os do `BotaoAndamento` (5 em 07/12, mais os 2 do P07 se ele já entrou), sem edição. `npx eslint` nos três arquivos.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/composables/useBuscaClienteAdvbox.js app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useBuscaClienteAdvbox.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue
git commit -m "refactor(escritorio): busca de cliente do ADVBOX num composable"
```

---

### Task 4: `ClientePanel.vue` — abas, identidade, seções, processos e estados

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.vue`. Base: `git show ca84cb7:app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.vue`, reescrito no kit. Não levar `px-[18px]`, `rounded-[9px]`, `text-[12.5px]` nem `BTN_CHEIO`/`BTN_TINT` do `hoje`.
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/fixtures/clienteAdvbox.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.story.vue`
- Modify: `en/ramon.json` e `pt_BR/ramon.json` (bloco `RAMON.CLIENTE_PANEL`, menos as chaves de aviso e de atribuição, que entram na Task 5)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ClientePanel.spec.js`

**Interfaces:**
- Consumes:
  - Task 1: `mesAno`, `diaMesAno`, `quando`, `nomeProprio`.
  - Task 2: `CartaoProcesso` com `variante="painel"`.
  - Task 3: `useBuscaClienteAdvbox`, com `aoFalhar: s => useAlert(t(s === 'advbox_fora' ? 'RAMON.ANDAMENTO.ADVBOX_FORA' : 'RAMON.CLIENTE_PANEL.ERRO'))` (o `ANDAMENTO.ERRO` fala de "andamento", não de cliente).
  - P10: `RamonAndamentoAPI.cliente`.
  - P01, P04 e P09: o que está na tabela "Contratos" (`AvatarIniciais`, `EstadoVazio`, `LinhaDado`, `SecaoRecolhivel`, `NAV_ICONE*`).
  - Helpers do hub: `formatPhoneBr` (`helpers/phone.js`, o mesmo formato da identidade do painel do lead), `copyTextToClipboard` (`shared/helpers/clipboard`), `useAlert` (`dashboard/composables`).
  - Core: `ContactConversations.vue` (`contact-id`, `conversation-id`) e `SharedFiles.vue`.
- Produces: `<ClientePanel :conversation-id="id" :encaminhando="bool" @close @encaminhar />` (`defineOptions({ name: 'ClientePanel' })`).
  - Store lida: `getSelectedChat` (`id`, `status`, `inbox_id`, `meta.sender`, `meta.assignee`, `meta.team`, `additional_attributes.ramon_escritorio`) e `inboxes/getInbox`.
  - `data-testid`:
    - casca: `cliente-panel`, `cliente-aba-{cliente|processos|conversas|arquivos}`, `cliente-panel-close`, `cliente-esqueleto`, `cliente-aviso-cache`;
    - identidade: `cliente-identidade`, `cliente-nome`, `cliente-telefone`, `cliente-desde`;
    - seções e linhas: `cliente-secao-{atendimento|cliente|processos}` (na raiz do `SecaoRecolhivel`; o `aria-expanded` fica no `button` de dentro), `cliente-linha-{protocolo|atribuida|time|status|canal|cpf|advogada|cidade|desde}` (na raiz do `LinhaDado`);
    - estados: `cliente-nao-encontrado`, `cliente-buscar`, `cliente-resultado`, `cliente-sem-cache`, `cliente-erro`, `cliente-retry`.

Conteúdo das linhas (valores do mockup; vazio em `text-n-slate-10`):

| Seção | Linha | Ícone | Valor |
|---|---|---|---|
| ATENDIMENTO | Protocolo | `i-lucide-ticket` | `#<currentChat.id>` em mono. `title` `LEAD_PANEL.PROTOCOLO_COPIAR`; o clique copia `String(id)` (sem o "#", como no P09) e avisa `LEAD_PANEL.PROTOCOLO_COPIADO` |
| | Atribuída a | `i-lucide-user-check` | `AvatarIniciais` 20 + nome do `meta.assignee`, ou `SEM_RESPONSAVEL`. `LinhaDado alta`; a 2ª linha vem na Task 5 |
| | Time | `i-lucide-users` | `meta.team.name` com `capitalize`, ou `LEAD_PANEL.VAZIO.TIME`. Na Task 5 ganha o slot `menu` (e com ele o chevron do P09) |
| | Status | `i-lucide-circle-dot` | Ícone 14 + `STATUS.<status>`. Pending: `i-lucide-clock` na cor de texto do `TOM.amber` + 2ª linha `CONFERIR` (linha alta). Open `i-lucide-circle-dot`, snoozed `i-lucide-alarm-clock`, resolved `i-lucide-circle-check`, todos em `text-n-slate-10` |
| | Canal | `i-lucide-message-circle` | `CANAL_VALOR({ caixa: inbox.name })` |
| CLIENTE | CPF | `i-lucide-id-card` | `cliente.cpf_mascarado` em mono, ou `SEM_CPF` (a linha não é botão) |
| | Advogada | `i-lucide-gavel` | `AvatarIniciais` 20 + `nomeProprio(cliente.advogada.nome)`, ou `SEM_ADVOGADA` |
| | Cidade | `i-lucide-map-pin` | `nomeProprio(cliente.cidade)`, ou `SEM_CIDADE` |
| | Cliente desde | `i-lucide-hourglass` | `diaMesAno(cliente.desde)`, ou `SEM_DATA` |
| PROCESSOS | — | — | um `CartaoProcesso variante="painel"` por item de `processos`, na ordem do P10 |

A identidade usa o nome e o telefone do **contato** (`meta.sender`), em qualquer estado. "Cliente desde {mesAno}" só aparece quando há `cliente.desde`.

Estados (um por vez; ATENDIMENTO aparece em todos, menos no carregando):

| Resposta | O que aparece |
|---|---|
| carregando | Esqueleto (`cliente-esqueleto`); abas e X já funcionam |
| `ok` | Tudo da tabela. Com `em_cache: true`, aviso `CACHE({ quando })` no topo do corpo, acima da identidade (`quando` = `hora` se for hoje, senão `"dia, hora"`) |
| `escolher` | No lugar de CLIENTE e PROCESSOS, o `EstadoVazio` do P04 (prompt §6.2: "usar o componente de vazio (6.1.6)") com `icone="i-lucide-search-x"`, `:titulo="NAO_ENCONTRADO"` (`cliente-nao-encontrado`, na raiz) e, no slot, o botão `BUSCAR` (`Button sm outline slate !h-7 !px-2.5 !text-xs`, `cliente-buscar`). O botão abre um campo `CAMPO` com placeholder `RAMON.ANDAMENTO.BUSCAR` e a lista `cliente-resultado` "nome · cidade" (com `nomeProprio`); se `buscou` e a lista vier vazia, `RAMON.ANDAMENTO.NENHUM`. Escolher → `cliente(id, customerId)` |
| `fora_do_expediente` | Aviso neutro `SEM_CACHE` (`cliente-sem-cache`), sem busca |
| `advbox_fora` | Aviso neutro `RAMON.ANDAMENTO.ADVBOX_FORA` + `RETRY` |
| erro de rede | Aviso de erro `ERRO` (`cliente-erro`) + `RETRY` (`cliente-retry` refaz a chamada) |

Abas: `cliente` (padrão, tudo acima) · `processos` (só a seção PROCESSOS) · `conversas` (`ContactConversations` com `meta.sender.id` e a conversa) · `arquivos` (`SharedFiles`). Ao trocar de conversa, a aba volta a `cliente`; não fica guardada. O conteúdo das três últimas **não está desenhado** no mockup: no PR, vai como decisão a confirmar no print.

- [ ] **Step 1: Fixture.** `specs/fixtures/clienteAdvbox.js` exporta:
  - `CLIENTE_OK` = o exemplo JSON do plano P10 (Task 3), com `advogada.user_id: 7` e com `advbox_url` fictícios preenchidos (`'https://advbox.exemplo/cliente/1'`, `'https://advbox.exemplo/processo/50'`), para os botões aparecerem como no mockup. O 2º processo fica com `advbox_url: null`.
  - `CHAT_ESCRITORIO = { id: 318, inbox_id: 2, status: 'pending', additional_attributes: { ramon_escritorio: 'meu_processo' }, meta: { sender: { id: 77, name: 'Rosângela Becker', phone_number: '+5548996310742' }, assignee: { id: 9, name: 'Helena Duarte' }, team: { id: 3, name: 'Recepção' } } }`.
  - `INBOX_ESCRITORIO = { id: 2, name: 'Escritório', portaria_enabled: true, channel_type: 'Channel::Whatsapp' }`.
  - `AGORA = new Date('2026-12-07T17:00:00Z')`.

- [ ] **Step 2: Escrever o spec.** Montagem:
  - `vi.mock('dashboard/api/ramonAndamento')` e `vi.mock('vue-i18n')` com o `t` que interpola (Task 2).
  - Store com os getters do Produces, mais `teams/getTeams`, `teamMembers/getTeamMembers` e actions vazias.
  - Stubs: `ContactConversations`, `SharedFiles`, `CartaoProcesso`. `LinhaDado`, `SecaoRecolhivel` e `EstadoVazio` montam de verdade (o texto e os `data-testid` passam por eles). Relógio em `AGORA`.

  Cada corpo comentado tem exatamente essas asserções:

```js
it('busca o cliente uma vez por conversa e de novo quando a conversa muda', async () => {
  const w = montar(); await flushPromises();
  expect(API.cliente).toHaveBeenCalledTimes(1);
  expect(API.cliente).toHaveBeenCalledWith(318, undefined);
  await w.setProps({ conversationId: 319 }); await flushPromises();
  expect(API.cliente).toHaveBeenLastCalledWith(319, undefined);
});
it('resposta atrasada da conversa anterior é descartada', async () => {
  /* a promessa de 318 resolve depois da de 319 (a de 318 com cidade 'LAGUNA/SC', a de 319 com 'TUBARÃO/SC')
     → cliente-linha-cidade mostra 'Tubarão/SC' */
});
it('carregando: esqueleto e nenhuma seção', () => { /* API pendente → cliente-esqueleto existe; cliente-secao-atendimento não */ });
it('identidade: nome do contato, telefone e "Cliente desde mar 2024 · ADVBOX"', async () => {
  expect(w.get('[data-testid="cliente-nome"]').text()).toBe('Rosângela Becker');
  expect(w.get('[data-testid="cliente-telefone"]').text()).toBe('+55 (48) 99631-0742');
  expect(w.get('[data-testid="cliente-desde"]').text()).toBe('RAMON.CLIENTE_PANEL.DESDE(mar 2024)');
});
it('nome longo trunca sem empurrar a coluna de valores', async () => {
  /* sender.name com 48 letras → cliente-nome tem 'truncate' e 'min-w-0';
     advogada com 40 letras → o nome dela em cliente-linha-advogada tem 'truncate' */
});
it('seções na ordem ATENDIMENTO, CLIENTE, PROCESSOS', async () => {
  const ids = w.findAll('[data-testid^="cliente-secao-"]').map(s => s.attributes('data-testid'));
  expect(ids).toEqual(['cliente-secao-atendimento', 'cliente-secao-cliente', 'cliente-secao-processos']);
});
it('ATENDIMENTO: protocolo #318 em mono, Pendente com "Conferir andamento", canal da caixa', async () => {
  expect(w.get('[data-testid="cliente-linha-protocolo"]').text()).toContain('#318');
  expect(w.get('[data-testid="cliente-linha-status"]').text()).toContain('RAMON.CLIENTE_PANEL.STATUS.pending');
  expect(w.get('[data-testid="cliente-linha-status"]').text()).toContain('RAMON.CLIENTE_PANEL.CONFERIR');
  expect(w.get('[data-testid="cliente-linha-canal"]').text()).toContain('RAMON.CLIENTE_PANEL.CANAL_VALOR(Escritório)');
});
it('status Aberta não tem a 2ª linha', async () => { /* status 'open' → sem CONFERIR */ });
it('CLIENTE: CPF mascarado como veio, cidade formatada e "12 mar 2024"', async () => {
  expect(w.get('[data-testid="cliente-linha-cpf"]').text()).toContain('•••.456.789-••');
  expect(w.get('[data-testid="cliente-linha-cidade"]').text()).toContain('Tubarão/SC');
  expect(w.get('[data-testid="cliente-linha-desde"]').text()).toContain('12 mar 2024');
});
it('PROCESSOS: um CartaoProcesso de painel por processo, na ordem', async () => {
  const cartoes = w.findAllComponents({ name: 'CartaoProcesso' });
  expect(cartoes.map(c => c.props('variante'))).toEqual(['painel', 'painel']);
  expect(cartoes[1].props('processo').protocolo).toBe('2026/118.204');
});
it('recolher ATENDIMENTO esconde as linhas e marca aria-expanded=false', async () => { /* clicar [data-testid="cliente-secao-atendimento"] button → cliente-linha-protocolo some; aria-expanded do button 'false' */ });
it('Protocolo copia o número sem o "#" e avisa', async () => { /* clicar cliente-linha-protocolo → copyTextToClipboard('318'); useAlert('RAMON.LEAD_PANEL.PROTOCOLO_COPIADO') */ });
it('abas: Processos só com os cartões; Conversas com o contato; Arquivos com SharedFiles', async () => {
  /* clicar cliente-aba-processos → cliente-secao-atendimento some, cartões ficam;
     clicar cliente-aba-conversas → ContactConversations com contactId 77 e conversationId 318;
     clicar cliente-aba-arquivos → SharedFiles existe; aria-selected 'true' só na aba ativa */
});
it('X emite close', async () => { /* cliente-panel-close → emitted('close') */ });
it('em cache: aviso "Dados do ADVBOX de 13:59" acima da identidade', async () => {
  /* { ...CLIENTE_OK, em_cache: true } → cliente-aviso-cache = 'RAMON.CLIENTE_PANEL.CACHE(13:59)',
     antes de cliente-identidade no DOM (compareDocumentPosition) */
});
it('fora do expediente sem guardado não diz que não achou', async () => {
  /* { situacao: 'fora_do_expediente', cliente: null, processos: [], atualizado_em: null, em_cache: false }
     → cliente-sem-cache existe; cliente-nao-encontrado e cliente-buscar não */
});
it('escolher: busca por CPF/nome e escolher refaz com customer_id', async () => {
  /* situacao 'escolher' → cliente-nao-encontrado; clicar cliente-buscar, digitar 'rosangela', avançar 400 ms;
     API.clientes resolve { clientes: [{ id: 1, nome: 'ROSÂNGELA BECKER', cidade: 'TUBARÃO/SC' }] }
     → cliente-resultado com 'Rosângela Becker · Tubarão/SC'; clicar → API.cliente chamado com (318, 1) */
});
it('erro: aviso e Tentar de novo chama a API outra vez', async () => { /* rejeita → cliente-erro; clicar cliente-retry → 2 chamadas */ });
it('ADVBOX fora: aviso ADVBOX_FORA com Tentar de novo', async () => { /* situacao 'advbox_fora' → texto RAMON.ANDAMENTO.ADVBOX_FORA e cliente-retry */ });
```

- [ ] **Step 3: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ClientePanel.spec.js` → FAIL.

- [ ] **Step 4: Implementar** `ClientePanel.vue` com as classes da tabela "Classes exatas", as duas tabelas acima e as chaves `RAMON.CLIENTE_PANEL.*` (en + pt_BR).
  - Carregar com guarda de conversa: `const pedido = props.conversationId; const { data } = await API.cliente(pedido, customerId); if (pedido !== props.conversationId) return;`.
  - Seções = `SecaoRecolhivel` (o estado aberto mora nele); linhas = `LinhaDado`; vazio = `EstadoVazio`. Nada disso é reimplementado aqui.

- [ ] **Step 5: Rodar e ver passar.** O mesmo comando → PASS (19). `npx eslint` nos arquivos da task.

- [ ] **Step 6: Story e aceite contra os prints.**
  - `ClientePanel.story.vue`: título "Ramon/Painel de cliente ADVBOX". O `window.axios` responde por URL, como no `LeadPanelBody.story.vue`. Semear a store com `SET_ALL_CONVERSATION` + `SET_CURRENT_CHAT_WINDOW` (`CHAT_ESCRITORIO`), a caixa `INBOX_ESCRITORIO` e os times Recepção/Advogados/Controladoria. Cada Variant fica num `div class="flex h-screen w-[340px] bg-n-surface-2"`.
  - Variants:
    - `escritorio`: `CLIENTE_OK`, com `ultimo_andamento_em` de hoje;
    - `nome-longo`;
    - `carregando`: o axios nunca resolve;
    - `vazio`: `escolher`;
    - `fora-do-expediente`: `em_cache: true`, `atualizado_em` `…T21:02:00Z` → "18:02";
    - `sem-cache`: `fora_do_expediente`;
    - `erro`.
  - Fotografar `?s=ClientePanel&v=escritorio` a `--window-size=340,900` e a `340,1700`, claro e `&tema=dark`, em `prints\F\depois-escritorio-{claro|escuro}[-alto].png`. Fotografar também os outros estados a 340×900.
  - Comparar com `P/conversas-escritorio-claro.png` / `-escuro.png` (região x 1100–1440) e com o mockup alto. Lista de conferência (diferença de 0 px nas medidas fixas):
    - [ ] barra de 48 alinhada com o cabeçalho da conversa; 4 abas de 32 com gap 4; Cliente em `bg-n-sunken`; X de 32 à direita;
    - [ ] identidade: avatar 40 "RB" pastel e redondo, nome 14/600, telefone 13 em mono, ⋯ de 28 (vem na Task 5); "Cliente desde mar 2024 · ADVBOX" em 12, sem itálico; sem botão de ficha;
    - [ ] ATENDIMENTO e CLIENTE em linhas de 32: ícone a 12, rótulo a 36, valor a 132. Títulos 11/600 em caixa alta, com chevron 12 e texto a 28; 24 entre seções;
    - [ ] Atribuída a e Status em 2 linhas; Pendente com relógio âmbar; CPF `•••.456.789-••` em mono;
    - [ ] PROCESSOS com os dois `CartaoProcesso` iguais aos da Task 2, gap 12;
    - [ ] no escuro, nenhum `slate-10` sobre `n-sunken`; contraste ≥ 4,5:1 no checador do DevTools;
    - [ ] sem rolagem horizontal; o nome longo trunca.
  - Diferenças esperadas e aceitas:
    - a linha de atribuição e as ações só aparecem na Task 5;
    - o selo "Não existe no hub" não existe;
    - a fase e o formato do compromisso vêm do dado real (ver Contratos).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.story.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ClientePanel.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/fixtures/clienteAdvbox.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(escritorio): painel de cliente ADVBOX (abas, identidade, seções e estados)"
```

---

### Task 5: Atribuição (aviso + Devolver, Atribuir a…, sugestão do processo, Time) e ⋯ "Encaminhar ao comercial"

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.vue`
- Modify: `en/ramon.json` e `pt_BR/ramon.json` (as chaves de aviso e de ações das Global Constraints)
- Modify: `ClientePanel.story.vue` (Variant `menu-cliente`)
- Test: `specs/ClientePanel.spec.js` (describe novo `atribuição e menu`)

**Interfaces:**
- Consumes:
  - Task 1: `naTriagem`, `mostraSugestao`, `nomeProprio`.
  - Actions: `assignAgent({ conversationId, agentId })`, `assignTeam({ conversationId, teamId })` e `teamMembers/get({ teamId })`.
  - Getters: `teams/getTeams` e `teamMembers/getTeamMembers`.
- Produces:
  - `data-testid`: `cliente-aviso-atribuicao`, `cliente-devolver`, `cliente-atribuir`, `cliente-menu-pessoas`, `cliente-pessoa`, `cliente-controladoria`, `cliente-atribuir-sugestao`, `cliente-time-opcao`, `cliente-abrir-advbox`, `cliente-mais` e **`lead-panel-encaminhar-comercial`** (o mesmo de hoje).
  - Evento `encaminhar`.

Regras (vêm do `ca84cb7`, conferidas contra o ADR 0004):
- **Aviso:** só aparece com `meta.assignee`, e é montado em pedaços:
  1. `AVISO_ATRIBUIDA_A` + **nome** (em `<b>`);
  2. ` (<time>)`, se houver time;
  3. ` · AVISO_MENU(MENU_MEU_PROCESSO|MENU_RECEPCAO)`, conforme `additional_attributes.ramon_escritorio` (`meu_processo`/`recepcao`; com outro valor, esse pedaço não entra);
  4. ` · ` + link `DEVOLVER`.

  Não há "pela IA" (ver Contratos).
- **Devolver:** `assignTeam(teamId: 0)` **e depois** `assignAgent(agentId: null)`, nessa ordem. Quem devolve ainda é a responsável, então o acesso está garantido, e nenhum dos dois passos regrava quem atribuiu.
- **Atribuir a…** (sempre visível): menu com os membros do time `advogados`, achado pelo nome sem acento como no `ca84cb7` (`timeChamado('advogados')`).
  - A advogada do processo vem **primeiro**, com `DO_PROCESSO` à direita. Depois vem um divisor e `CONTROLADORIA` (time `controladoria` → `assignTeam`).
  - Membros que faltam carregam com `teamMembers/get`. Se der erro, ele é engolido: o menu fica vazio e o painel segue.
- **Sugestão** (2ª linha de "Atribuída a"): só se `mostraSugestao(cliente.advogada, meta.assignee)`. Texto: `SUGESTAO(nomeProprio(nome)) · ` + link `ATRIBUIR_SUGESTAO` → `assignAgent(advogada.user_id)`.
- **Time:** slot `menu` do `LinhaDado` (`#menu="{ fechar }"`), com a lista de `teams/getTeams` em itens de 32 (`cliente-time-opcao`); a opção chama `assignTeam` e depois `fechar()`. Popover, teclado e chevron são os do P09 (o mesmo do Time no painel do lead).
- **Conferência pelo estado:** as actions engolem o erro, então toda atribuição confere o resultado pelo estado.
  - Mudou → `useAlert(t('CONVERSATION.CHANGE_AGENT'|'CONVERSATION.CHANGE_TEAM'))`.
  - Não mudou → `useAlert(t('RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'))`.
- **⋯:** só quando `naTriagem(meta)`. Fora da triagem, o único item some e o botão some junto: menu vazio não aparece.
  - Item: `i-lucide-send` + `RAMON.LEAD_PANEL.ENCAMINHAR_COMERCIAL`, `disabled` enquanto `encaminhando`. O clique faz `emit('encaminhar')` e fecha o menu.
  - O mockup mostra o item desabilitado, com nota, só para ilustrar a regra. No hub, ele não aparece fora da triagem (prompt §6.2 item 2).
- **Abrir no ADVBOX:** só com `cliente.advbox_url`.

- [ ] **Step 1: Escrever os testes** (describe `atribuição e menu`)

```js
it('aviso: "Atribuída a Helena Duarte (Recepção) · menu Meu processo · Devolver"', async () => {
  const aviso = w.get('[data-testid="cliente-aviso-atribuicao"]');
  expect(aviso.get('b').text()).toBe('Helena Duarte');
  expect(aviso.text().replace(/\s+/g, ' ')).toBe(
    'RAMON.CLIENTE_PANEL.AVISO_ATRIBUIDA_A Helena Duarte (Recepção) · RAMON.CLIENTE_PANEL.AVISO_MENU(RAMON.CLIENTE_PANEL.MENU_MEU_PROCESSO) · RAMON.CLIENTE_PANEL.DEVOLVER');
});
it('aviso sem menu do escritório e sem time mostra só o nome e Devolver', async () => { /* ramon_escritorio undefined, team null → sem AVISO_MENU e sem parênteses */ });
it('triagem: sem aviso, com o ⋯ e Encaminhar ao comercial', async () => {
  /* meta sem assignee e sem team → cliente-aviso-atribuicao não existe; cliente-atribuir existe;
     clicar cliente-mais → lead-panel-encaminhar-comercial existe; clicar nele → emitted('encaminhar') */
});
it.each([
  ['com responsável', { assignee: { id: 9, name: 'Helena Duarte' } }],
  ['com time', { team: { id: 4, name: 'controladoria' } }],
])('fora da triagem (%s) o ⋯ some', async (_, meta) => { /* cliente-mais não existe */ });
it('Encaminhar fica desabilitado enquanto encaminhando', async () => { /* prop encaminhando true, triagem, menu aberto → atributo disabled */ });
it('Devolver tira o time e depois o responsável, nessa ordem', async () => {
  /* ordem das chamadas: assignTeam { conversationId: 318, teamId: 0 } antes de assignAgent { conversationId: 318, agentId: null } */
});
it('sugestão só quando a advogada do processo não é a responsável; Atribuir atribui a ela', async () => {
  /* assignee 9, advogada.user_id 7 → texto SUGESTAO(Dra. Camila Rocha); clicar cliente-atribuir-sugestao → assignAgent agentId 7;
     assignee 7 → cliente-atribuir-sugestao não existe */
});
it('Atribuir a… lista a advogada do processo primeiro e a Controladoria no fim', async () => {
  /* membros de advogados [{ id: 5, name: 'Dr. Paulo Mendes' }, { id: 7, name: 'Dra. Camila Rocha' }]
     → cliente-pessoa na ordem [7, 5], o 1º com DO_PROCESSO; cliente-controladoria por último */
});
it('atribuição que não mudou o estado avisa o erro', async () => { /* assignAgent não altera meta → useAlert('RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR') */ });
it('Time troca pelo assignTeam', async () => { /* clicar cliente-linha-time → cliente-time-opcao "Controladoria" (id 4) → assignTeam teamId 4 */ });
it('Abrir no ADVBOX aponta para advbox_url em nova aba; sem url, sem botão', async () => {
  /* cliente-abrir-advbox: href 'https://advbox.exemplo/cliente/1', target _blank, rel 'noopener noreferrer'; advbox_url null → não existe */
});
```

- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ClientePanel.spec.js` → os novos FAIL; os 19 da Task 4 PASS.

- [ ] **Step 3: Implementar** as regras acima no `ClientePanel.vue`, com as classes de "Menus" da tabela para o ⋯ e o "Atribuir a…" (Esc e clique fora fecham). O Time vai pelo slot do `LinhaDado`.

- [ ] **Step 4: Rodar e ver passar.** O mesmo comando → PASS (19 + 12). `npx eslint`.

- [ ] **Step 5: Aceite contra os prints.**
  - Variant `menu-cliente`: conversa **na triagem** (sem `assignee` e sem `team`), com o ⋯ aberto por clique no `cliente-mais` (o padrão `clicando()` do `LeadPanelBody.story.vue`).
  - Fotografar `escritorio` e `menu-cliente`, claro e escuro, a 340×900. Comparar com `P/conversas-escritorio-claro.png`, `-escuro.png` e `P/conversas-escritorio-menu-cliente.png`:
    - [ ] aviso de atribuição a 12 das bordas, raio 8, padding 8/10, texto 12/16; "Helena Duarte" em 600 e "Devolver" azul;
    - [ ] "Atribuir a…" e "Abrir no ADVBOX" com 28 de altura e gap 8, 12 abaixo do aviso;
    - [ ] "do processo: Dra. Camila Rocha · Atribuir" em 12 `slate-10`, com "Atribuir" azul, abaixo de "Helena Duarte";
    - [ ] menu do ⋯ com 232 de largura, encostado à direita, 32 abaixo do botão; item de 32 com `send` 16.
  - Diferenças esperadas (registrar no PR):
    - o aviso não tem "pela IA" (ver Contratos);
    - no mockup, o item do ⋯ aparece desabilitado com a nota "Só para a Recepção…", porque a Rosângela está com a Helena. No hub, a Variant usa uma conversa na triagem e o item vem habilitado; fora da triagem, ele não aparece.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ClientePanel.story.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ClientePanel.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(escritorio): atribuição com Devolver e Encaminhar ao comercial só na triagem"
```

---

### Task 6: Montar o `ClientePanel` no `LeadConversationPanel`

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue`, no bloco do estado sem lead (hoje `:107-118`). Depois do P09 as linhas mudam: achar o bloco pelo `RAMON.LEAD_PANEL.SEM_LEAD`.
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js`, com describe novo. **Os N testes que o P09 deixou (contados na Task 1, Step 0) ficam sem edição.**

**Interfaces:**
- Consumes:
  - `ClientePanel` (Tasks 4–5): props `conversation-id` e `encaminhando`; eventos `close` e `encaminhar`.
  - `useAlert` (`dashboard/composables`) e `useI18n` (o `LeadConversationPanel` hoje só usa `$t` no template).
  - O `encaminhar()` e o `encaminhando` que já existem no `LeadConversationPanel` (`:46-58`).
- Produces:
  - `escritorio = computed(() => !!inboxGetter.value?.(currentChat.value?.inbox_id)?.portaria_enabled)`. O `?.()` mantém verdes os testes de hoje, cuja store não tem `inboxes`.
  - `mostraCliente = computed(() => escritorio.value && !lead.value && (semLead.value || ensureFailed.value))`.
  - No `catch` do `encaminhar()`: com `escritorio`, `useAlert(t('RAMON.CLIENTE_PANEL.ERRO_ENCAMINHAR'))`. Sem isso a falha fica muda, porque o `ensureFailed = true` de hoje continua mostrando o `ClientePanel` (antes ele mostrava o erro do lead). Fora do Escritório, nada muda.

Montagem:
- Com `mostraCliente`, o `ClientePanel` é o **único** filho do painel: ele substitui a barra e o título do lead e todo o resto, porque traz a própria barra de 48 e o X.
- Sem `mostraCliente`, fica tudo como o P09 deixou.
- Com lead (conversa encaminhada), vence o `LeadPanelBody`.
- Fora do Escritório, conversa sem lead mantém a frase de hoje, com o botão de encaminhar.

- [ ] **Step 1: Escrever os testes.** Describe `caixa do escritório com portaria_enabled`, com store `inboxes: { namespaced: true, getters: { getInbox: () => () => INBOX_ESCRITORIO } }`, `getSelectedChat` = `CHAT_ESCRITORIO` e stub `ClientePanel`:

```js
it('sem lead monta o ClientePanel no lugar da frase', async () => {
  const cliente = w.findComponent({ name: 'ClientePanel' });
  expect(cliente.exists()).toBe(true);
  expect(cliente.props('conversationId')).toBe(42);
  expect(w.text()).not.toContain('RAMON.LEAD_PANEL.SEM_LEAD');
});
it('com lead (encaminhada) segue no LeadPanelBody', async () => { /* getLeadByConversationId → lead → LeadPanelBody existe; ClientePanel não */ });
it('falha no ensure também monta o ClientePanel, sem o erro do lead', async () => { /* ensure rejeita → ClientePanel existe; lead-panel-retry não */ });
it('encaminhar do ClientePanel dispara leads/encaminharComercial com a conversa', async () => {
  /* emitir 'encaminhar' → action chamada com { conversationId: 42 }; a prop encaminhando volta a false no fim */
});
it('encaminhar que falha avisa, e o ClientePanel continua', async () => {
  /* encaminharComercial rejeita → useAlert('RAMON.CLIENTE_PANEL.ERRO_ENCAMINHAR'); ClientePanel existe; encaminhando false */
});
it('close do ClientePanel repassa close', async () => { /* emitted('close') */ });
it('fora do escritório (portaria_enabled false), sem lead, mantém a frase de hoje', async () => {
  /* getInbox → { portaria_enabled: false } → texto SEM_LEAD; ClientePanel não existe */
});
```

- [ ] **Step 2: Rodar e ver falhar.** `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js` → os 7 novos FAIL; os N de hoje PASS.

- [ ] **Step 3: Implementar** `escritorio`, `mostraCliente`, o aviso no `catch` do `encaminhar()` e o `v-if` do `ClientePanel`, acima do conteúdo atual.

- [ ] **Step 4: Rodar e ver passar.**
  - O mesmo comando → PASS (N + 7).
  - Rodar também a pasta inteira, tudo verde (inclui `ConversationSidebar.spec.js`, `LeadPanelToggle.spec.js` e `FaixaQuemAtende.spec.js`):

```bash
TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/clienteAdvbox.spec.js app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useBuscaClienteAdvbox.spec.js app/javascript/dashboard/components/widgets/conversation/
```

  - `npx eslint` nos arquivos tocados.

- [ ] **Step 5: Aceite contra o print do painel fechado.** Fechar e abrir o painel é trabalho do `ConversationView` (`v-if` do sidebar) e do botão do cabeçalho (P05); este PR não mexe nisso. Conferir no smoke (Task 7, item 6), contra `P/conversas-escritorio-painel-fechado-escuro.png`:
  - com o painel fechado, não sobra faixa nem borda;
  - ao reabrir, aparece o mesmo cliente; a chamada a `…/cliente` se repete (o sidebar remonta), mas volta com o mesmo `atualizado_em` (cache de 15 min do P10, sem ir ao ADVBOX).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadConversationPanel.spec.js
git commit -m "feat(escritorio): painel de cliente ADVBOX na conversa da caixa do escritório"
```

---

### Task 7: Revisão, PR, página comparar do pacote F, smoke e deploy

**Files:**
- Create: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\F\comparar.html` (o mesmo caminho que o plano P10 cita)
- Modify: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md`, com uma seção nova na próxima letra livre. Se o P10 já abriu a seção dele, esta vem logo depois.
- Fora do repo, sem commit: uma story temporária do "antes"

- [ ] **Step 1: Prints do "antes".** Usar uma worktree destacada em `origin/ramon` (nunca `git checkout origin/ramon -- arquivos` com edição não commitada):

```bash
cd C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git worktree add --detach ../ramon-hub-wt-p11-antes origin/ramon
```

  - Instalar como no Step 0 da Task 1.
  - Criar ali, sem commit, a story `LeadConversationPanelAntes.story.vue` ao lado do `LeadConversationPanel.vue`. Ela monta o painel com a store semeada por `CHAT_ESCRITORIO`/`INBOX_ESCRITORIO` e o `window.axios` respondendo `{ status: 204 }` em `leads/for_conversation`. O resultado é a frase "Esta conversa é do atendimento do escritório e não está no funil comercial." (`RAMON.LEAD_PANEL.SEM_LEAD`).
  - Fotografar a 340×900, claro e escuro, em `prints\F\antes-escritorio-{claro|escuro}.png`.
  - Depois: `git worktree remove --force ../ramon-hub-wt-p11-antes`.

- [ ] **Step 2: `comparar.html` do pacote F.**
  - Formato: uma linha por estado e três colunas, **antes | depois | mockup**; primeiro todas no claro, depois no escuro.
  - A coluna mockup recorta o print por CSS, na mesma largura: `<div style="width:340px;height:900px;background:url(../conversas-escritorio-claro.png) -1100px 0">`.
  - Linhas:
    1. `escritorio` (900 e alto). Mockup: `conversas-escritorio-*.png` e `F/mockup-escritorio-alto-*.png`.
    2. `menu-cliente`. Mockup: `conversas-escritorio-menu-cliente.png` (só claro), com a nota da diferença esperada (Task 5, Step 5).
    3. `CartaoProcesso`, painel e fio. Mockup: o print alto e `ia-conversa-*.png` (recorte do cartão).
    4. Estados não desenhados: `carregando`, `vazio`, `fora-do-expediente`, `sem-cache`, `erro`, `nome-longo`. Sem coluna mockup; cada um vem com a frase do prompt §6.2 que o define.
    5. Painel fechado: "conferido no smoke, item 6" + `conversas-escritorio-painel-fechado-escuro.png`.
    6. Uma linha de texto: "P10 · backend do cliente ADVBOX: sem print; a prova é o smoke dele".
  - Abaixo das linhas, a lista "Decisões a confirmar no print":
    - (a) conteúdo das abas Processos, Conversas e Arquivos: não está desenhado, e usa o `ContactConversations` e o `SharedFiles` do core;
    - (b) o ⋯ some fora da triagem;
    - (c) telefone no formato do painel do lead (`+55 (48) 99631-0742`) × o do mockup (`+55 48 99631-0742`);
    - (d) aviso `SEM_CACHE` (texto novo, interno);
    - (e) o nome da identidade vem do contato; o nome da advogada e a cidade são convertidos de MAIÚSCULAS;
    - (f) sem "pela IA" no aviso e sem o local da perícia, porque o dado não existe (pergunta 1 do P10);
    - (g) sem "clique mostra o CPF";
    - (h) "Abrir no ADVBOX" e "Ver no ADVBOX" só aparecem quando o P10 tiver as URLs;
    - (i) vazio "Cliente não encontrado no ADVBOX" no `EstadoVazio` com o ícone `search-x` (o mockup não desenha este estado);
    - (j) a "Fase" do cartão é a da IA ("Justiça", "Pedido no INSS"), não a do mockup ("perícia", "administrativo") — pergunta 5 do P10.

- [ ] **Step 3: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon`, nos dois eixos:
  - Standards: o `CLAUDE.md` do hub + as Global Constraints deste plano;
  - Spec: §6.2 e §9 "PR 6b" do prompt.

  Corrigir o que for confirmado, com commits `fix(escritorio): …`. Conferir que nenhum arquivo do Chatwoot foi modificado: o `git diff --stat origin/ramon` só pode ter `routes/dashboard/ramon/` e `i18n/locale/*/ramon.json`. Assim, o `FORK-PONTOS-DE-REGISTRO.md` fica sem linha nova.

- [ ] **Step 4: Push e PR.**
  - Push: `git push -u origin feat/painel-cliente-advbox`. Hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`.
  - Título: `feat(escritorio): painel de cliente ADVBOX`.
  - Corpo com `mattpocock-skills:pr`, contendo:
    - as dependências: P10 (endpoint e `cliente()`), P09 (340, barra, `LinhaDado`, `SecaoRecolhivel`) e P04 (`EstadoVazio`);
    - que o `CartaoProcesso` é o mesmo que o P17 vai usar no fio (variante `fio` entregue sem margem vertical; o P17 passa `variante="fio"` e a margem);
    - a lista "Decisões a confirmar no print" do Step 2;
    - o aceite marcado:
      - [ ] Painel na ordem: abas Cliente/Processos/Conversas/Arquivos + X; identidade (D22); ⋯ com "Encaminhar ao comercial" só na triagem; aviso de atribuição com "Devolver"; "Atribuir a…" e "Abrir no ADVBOX"; ATENDIMENTO (com "do processo: … · Atribuir" e Status em 2 linhas); CLIENTE (CPF mascarado em mono); PROCESSOS com `CartaoProcesso` igual ao do fio, mais tese e rodapé.
      - [ ] Mostra cliente, atribuição com "Devolver" e processos com o cartão de processo.
      - [ ] Fora do expediente, mostra o aviso de dado em cache e não chama o ADVBOX (P10 + Variants `fora-do-expediente` e `sem-cache`).
  - CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 5: Merge** com CI verde (merge contínuo; antes do `gh pr checks <n> --watch`, esperar o `gh pr checks <n>` listar ao menos um check, senão o watch sai "verde" vazio — lição de 06/10). **Sem deploy próprio:** o PR sobe no deploy do pacote **F · Escritório** (P10 + P11), depois que o Eduardo aprovar o `comparar.html`. Se ele reprovar algo, corrigir num PR `fix(escritorio): …` antes do deploy.

- [ ] **Step 6: Smoke no consolidado.**
  - Título: `## <letra>. Painel de cliente ADVBOX (P11, PR #<n> — pacote F, sem migração)`.
  - Quem roda: o Eduardo, no hub, depois do deploy. Usar um cliente real **sem copiar dado dele para o doc**.
  - Roteiro:
    1. Caixa Escritório, conversa de cliente conhecido, atribuída a alguém. Esperado: painel de 340 com a aba Cliente ativa, identidade compacta, aviso "Atribuída a … (time) · menu … · Devolver", "Atribuir a…", ATENDIMENTO, CLIENTE com CPF mascarado e PROCESSOS com o cartão (data, hora, formato e "Atualizado …").
    2. Conversa em que a advogada do processo não é a responsável: "do processo: … · Atribuir" atribui a ela, com aviso de sucesso.
    3. "Devolver": a conversa fica sem responsável e sem time, e volta para a fila da Recepção.
    4. Conversa nova na triagem (sem responsável e sem time): o ⋯ traz "Encaminhar ao comercial", e encaminhar vira o painel do lead. Com responsável ou com time, o ⋯ não aparece.
    5. Número que não é cliente: "Cliente não encontrado no ADVBOX" + busca por CPF ou nome. Escolher um cliente mostra os dados dele.
    6. Fechar o painel pelo X e reabrir pelo botão do cabeçalho: mesmo cliente. Em DevTools › Network a chamada a `…/cliente` se repete, com o mesmo `atualizado_em` da primeira (cache do P10, sem ir ao ADVBOX). Com o painel fechado, a conversa ocupa a largura (print `conversas-escritorio-painel-fechado-escuro.png`).
    7. Fora do expediente (depois das 20h ou no fim de semana): aviso "Dados do ADVBOX de HH:MM. Atualiza no próximo horário de expediente.". Um cliente que nunca foi aberto mostra o aviso `SEM_CACHE`, não "não encontrado".
    8. As abas Processos, Conversas e Arquivos abrem o que a decisão (a) do comparar disse. No tema escuro, nenhum texto apagado sobre cinza.
    9. Caixa Comercial: o painel do lead está igual ao do P09 (nada mudou).

- [ ] **Step 7: Deploy (pacote F).** Comando para o Eduardo rodar com `!` depois de aprovar o comparar. Este PR não tem migração nem env nova:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Esperado:
- a revisão impressa é o squash do último PR do pacote F. P10 e P11 mergeiam perto um do outro, e os dois builds publicam na mesma tag flutuante (lição de 20/07): se a revisão vier a do outro PR, esperar o workflow "Publica imagem do fork" do último merge terminar e puxar a tag fixa, `docker pull ghcr.io/doods-maker/ramon-hub:sha-<7 do squash>` + `docker tag` para `v4.15.1-ramon` + `docker compose up -d chatwoot-web chatwoot-worker` (pull com "connection reset" no GHCR: repetir);
- depois de ~2 min, `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`;
- então, o smoke do P10 (Step 4 do plano dele) e o do Step 6 acima.

- [ ] **Step 8: Limpar.** Depois do merge, `git worktree remove ../ramon-hub-wt-p11-cliente`. Registrar na memória do hub o que subiu (PR, squash, smoke).
