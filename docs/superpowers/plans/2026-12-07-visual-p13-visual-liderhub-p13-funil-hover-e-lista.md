# P13 · Funil: ações no hover do cartão e vista Lista — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O cartão do funil ganha, no hover e no foco, a barra de 4 ações do mockup (Abrir conversa · Mover etapa · Atribuir · ⋯) com o menu "MOVER PARA", e a vista Lista vira a tabela densa do mockup (`funil.html#hover` e `#lista`), igual aos prints `funil-hover-*` e `funil-lista-*` a 1440, claro e escuro.

**Architecture:** Este pacote se apoia nas costuras que o **P12** cria (`helpers/cartaoLead.js`, `proximoPasso` em `nextAction.js`, `brlInteiro` em `currency.js`, `composables/useRelogio.js`, `FunilSemResultado.vue`) e acrescenta só o que falta: `riscoDoLead` em `cartaoLead.js` e a `PilulaSla.vue` (as duas saem do `LeadCard` do P12, para o cartão e a Lista mostrarem o mesmo), `MenuMoverPara.vue` (só apresentação) e `AcoesDoCartao.vue` (barra + três menus teleportados; emite, não grava). O "Mover etapa" do cartão **não grava sozinho**: emite o mesmo `move { id, leadStageId, newIndex }` do arrasto, que sobe até `KanbanBoard.onMove`, a costura única onde já vivem as portas de ganho/perda/pular Documentos. `LeadListView.vue` é reescrito sobre os helpers do P12.

**Tech Stack:** Vue 3 `<script setup>`, Tailwind (classes do hub + constantes de `R/helpers/ui.js` do P01/P12), Vuex (`leads/*`, `leadConfig/getStages`, `agents/getAgents`, `leadTasks/create`), vitest + @vue/test-utils, harness de prints `tmp/design-harness` + Chrome headless. `R/` = `app/javascript/dashboard/routes/dashboard/ramon`.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§5.3 decisões menores d e e, §6 linha "Funil · hover e Lista", §8, §9) + anexo `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` (v7.1 no topo; §6.3 "Ações" e "Estados"; §6.3.1 inteira; "Não desenhado no mockup"; "Aceite dos estados da 6.3" itens `#hover` e `#lista`). Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/funil.html` (CSS `.lc-av`…`.menu-ab` nas linhas 95–118 e `.lista-wrap`/`.tl` nas 149–172; `cartao()` 338–369, `menuMover()` 371–378, `lista()` 447–466) e a pele `.tabela` em `base.css:867-876`, `.pop`/`.pop-item` em `base.css:474-478`. Prints (alvo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\funil-hover-claro.png`, `funil-hover-escuro.png`, `funil-lista-claro.png`, `funil-lista-escuro.png` (refeitos na v7.1).

**Regra de engenharia (Eduardo):** neste PR, `mattpocock-skills:tdd` (teste antes do código em cada task, uma fatia por vez), `mattpocock-skills:codebase-design` (costuras: `KanbanBoard.onMove` para mover; `cartaoLead.js` para as regras de linha; `AcoesDoCartao` não toca a store), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica) e `mattpocock-skills:pr` no corpo.

**Depende de:** **P12** mergeado (cartão de 4 linhas com o checkbox no lugar do avatar e a prop `lote`, `cartaoLead.js`, `proximoPasso`, `brlInteiro`, `useRelogio`, `FILETE_RISCO`, `FunilSemResultado`, story com os dados do mockup) e, por ele, **P01** (`AvatarIniciais`, `SOBRESCRITO`, `ANEL`, `SOMBRA_XS`). O spec lista o **P05** (`useTrocaEtapa`) como dependência; este plano **não** usa o composable (ver Task 1, Step 1), então o P05 não trava o P13. Backend: nenhum. Pacote de aprovação: **G · Funil** (um deploy só, junto com o P12, depois do merge do P13).

**Como rodar (worktree próprio, a partir de `origin/ramon` já com o P12 mergeado):**
- `git worktree add ../ramon-hub-wt-p13 -b feat/funil-hover-lista origin/ramon`; dentro dele: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install` (junção de `node_modules` quebra o vitest).
- Teste de um arquivo: `npx vitest run <arquivo>` · tudo: `pnpm test` (roda com `TZ=UTC`) · lint: `npx eslint <arquivos>`. Sem Ruby neste PR.
- Harness: se `tmp/design-harness/` não existir no worktree, `cp docs/superpowers/specs/2026-12-07-visual-liderhub/harness/* tmp/design-harness/` e, da raiz, `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180; se ocupada, outra alta com `strictPort`).

## Global Constraints

- Mapa de tokens = o do P12 (Global Constraints dele): `--rh-card` = `bg-n-solid-1` · `--rh-border`/`--rh-border-subtle` = `border-n-weak` · `--rh-border-strong` = `border-n-strong` · `--rh-text-1/2/3` = `text-n-slate-12/11/10` · `--rh-icon`/`--rh-icon-strong` = `text-n-slate-10`/`text-n-slate-12` · `--rh-hover` = `bg-n-alpha-1` · `--rh-selected` = `bg-n-alpha-2` · `--rh-column` = `.ramon-column` · `--rh-pop` = `MENU` (`bg-n-solid-2`) · `--rh-danger-fg` = `text-[rgb(var(--ramon-perigo-texto))]` (P01, o mesmo do P12) · `--rh-ia` = `AvatarIniciais tipo="ia"` · `--rh-shadow-xs` = `SOMBRA_XS` · `--rh-ring` = `ANEL`. Nada de `shadow-[…]` ou hex solto no template; cor da etapa só por `:style` com `DEFAULT_STAGE_COLOR`.
- **Barra de ações** (`.lc-acoes`): `absolute top-2 end-2 z-[2] flex items-center p-px bg-n-solid-1 border border-n-weak rounded-lg` + `SOMBRA_XS` (altura total 32). 4 botões ghost **28×28** (`size-7 grid place-items-center rounded-md`), ícone 16 (`size-4`) `text-n-slate-10`; hover `bg-n-alpha-1` + ícone `text-n-slate-12`; botão com menu aberto: `bg-n-alpha-2` + ícone `text-n-slate-12` + `aria-expanded="true"`. **Sem azul cheio.**
- Ordem e ícones: `i-lucide-message-square` "Abrir conversa" · `i-lucide-arrow-right-left` "Mover etapa" · `i-lucide-user-round-plus` "Atribuir" · `i-lucide-ellipsis` "Mais ações". `role="toolbar"`, `aria-label` "Ações de {nome}"; cada botão com `title` = `aria-label`; os três últimos com `aria-haspopup="menu"`.
- A barra aparece no **hover** e no **`:focus-within`** do cartão e fica à vista **enquanto um menu dela estiver aberto** (o menu é teleportado: o mouse dentro dele sai do hover do cartão). Com menu aberto o cartão também fica com `border-n-strong` (o `.is-hover` do mockup). Nunca no clone do arraste (`[.ramon-drag-lift_&]:!hidden`, a mesma variante que o P12 usa no checkbox).
- Com a barra à vista, a coluna do meio da linha 1 (nome + tese) ganha `pe-[84px]`: nome e tese truncam antes da barra (o botão 24 de conversa do P12 fica embaixo dela).
- **Checkbox de lote:** é o do P12 (16, raio 4, `border-[1.5px] border-n-strong`, `bg-n-solid-1`, `absolute inset-1` na caixa 24 do avatar; marcado `bg-n-brand border-n-brand` + check branco). Este pacote só acrescenta **menu aberto** às condições que já o forçam à vista (`lote` ou `selected`).
- **Menu "Mover para":** `fixed` teleportado para o `body`, largura **224** (`w-56`), pele `MENU` com padding 4 (`!p-1`), **4 px** abaixo da barra (no mockup: barra top 8 + 32 = 40, menu em top 44) e alinhado à direita dela (right 8 = right da barra); vira para cima se não couber. Cabeçalho "MOVER PARA" = `SOBRESCRITO` `text-n-slate-10`, padding 6 8 4 (`pt-1.5 px-2 pb-1`). Itens 32 (`flex w-full h-8 items-center gap-2 px-2 rounded-md text-[13px] text-n-slate-12 hover:bg-n-alpha-1`): bolinha 8 (`size-2 rounded-full shrink-0`, `stage.color` ou `DEFAULT_STAGE_COLOR`) + nome; a atual em **600** com `i-lucide-check size-4 ms-auto text-n-slate-12` e `aria-checked="true"`; divisor `h-px my-1 bg-n-weak`; dica `ms-auto text-[11px] text-n-slate-10`.
- Grupos: **abertas** (nem `is_won` nem `is_lost`) em cima, **finais** (`is_won` ou `is_lost`) embaixo, cada grupo pela `position`. "pede valor" = `entraNoGanho(etapa, atual)` (Fechado, Documentos e Jurídico vindos de etapa aberta; v7.1). "pede motivo" = etapa `is_lost` diferente da atual. **Nunca achar etapa pelo nome**; a interface não supõe 9 etapas (até o E3 as duas de reunião continuam no banco e aparecem entre as abertas).
- Mover passa por `KanbanBoard.onMove({ id, leadStageId, newIndex: 0, lead })` (mesmo caminho do arrasto: perda → janela de motivo; ganho vindo de aberta → janela de valor; ganho que pula Documentos → motivo; troca simples → "Etapa alterada · Desfazer"). Escolher a etapa atual não faz nada. Lead movido pelo menu entra no **topo** da coluna.
- **Atribuir** = trocar o **SDR** do lead (mesmo campo `sdr_id`, mesma lista `agents/getAgents`, mesma regra de papel do `BulkActionsBar`: só `administrator`). Para não-admin o botão fica **desabilitado no lugar** (`aria-disabled="true"`, `opacity-40 cursor-not-allowed`, dica no `title`), como a D23. Grava por `leads/update { id, sdr_id }` (o `leads/bulkAction` limparia a seleção do usuário).
- **⋯ Mais ações** (224, mesma pele, sem cabeçalho, itens `role="menuitem"` com ícone 16 `text-n-slate-10`): "Responder agora" `i-lucide-reply` (só com SLA estourado e conversa, regra de hoje) · "Agendar follow-up" `i-lucide-bell-plus` (abre o `TaskBellMenu` ancorado no ⋯) · "Dossiê 30s" `i-lucide-file-text` · "Copiar telefone" `i-lucide-copy` (desabilitado sem telefone). "Abrir conversa" sem `conversation_id`: desabilitado no lugar (a barra tem sempre 4 botões).
- **Lista:** caixa `mx-4 mb-3 flex-1 min-h-0 overflow-auto rounded-xl border border-n-weak bg-n-solid-1`, `tabindex="0"` com `focus-visible:outline-none focus-visible:border-n-strong` (o rolador não leva anel; o foco fica nas linhas). Tabela `w-full min-w-[1051px] table-fixed border-separate border-spacing-0` (991 de colunas fixas + Tese mínima 60: a 1366 cabe sem rolagem; abaixo disso, rolagem horizontal em vez de Tese com 0).
- Células e cabeçalhos com **padding 0 12** (`px-3`, pele `.tabela`), menos ☐ (`ps-3.5 pe-0`, 0 0 0 14) e ação (`px-2`); `whitespace-nowrap overflow-hidden text-ellipsis` em toda célula.
- Cabeçalho **sticky de 36** (`sticky top-0 z-[1] h-9`), fundo `.ramon-column`, `border-b border-n-weak`, 12/16/500 `text-n-slate-11`, texto à esquerda. Título = botão de ordenar de 24 (`inline-flex h-6 items-center gap-1 px-1 -ms-1 rounded-md hover:bg-n-alpha-1 hover:text-n-slate-12`; nas colunas à direita `-me-1` no lugar do `-ms-1`); o ordenado em 600 `text-n-slate-12` com `i-lucide-chevron-up`/`-down` 12 `text-n-slate-12`; `aria-sort` no `<th>`. Padrão: **Etapa ↑** (ordem do quadro).
- Linhas de **40** (`h-10`), `border-b border-n-weak` (a última sem borda), 13/20 `text-n-slate-11`, hover `bg-n-alpha-1`; `tabindex="0"`, Enter abre o lead; foco = `focus-visible:outline focus-visible:outline-[1.5px] focus-visible:-outline-offset-[1.5px] focus-visible:outline-n-brand` na `<tr>` (o `ANEL` é sombra e não pinta em `<tr>`).
- Colunas a 1440 (`<colgroup>`): ☐ **40** · Lead **240** · Etapa **139** · Tese **o resto** (121 a 1440) · Valor **96** à direita · Responsável **156** · Próximo passo **196** · Na etapa **80** à direita · ação **44**.
- Células: ☐ checkbox 16 sempre visível (a mesma pele do cartão; no cabeçalho "Selecionar todos", `aria-checked` true/false/`mixed`) · Lead: `AvatarIniciais` 24 + nome 13/500 `text-n-slate-12` truncado + `PilulaSla`, tudo com gap 10 (`gap-2.5`) · Etapa: bolinha 8 + nome `text-n-slate-12`, gap 8 (D5) · Tese: `thesis_name` com `title` = `thesis_name` (o índice não traz cidade; P12 Task 1, Step 2) · Valor: `brlInteiro` 13/20/600 `font-mono tabular-nums text-n-slate-12` ("R$ 4.800") ou "Sem valor" (`RAMON.KANBAN.CARD.SEM_VALOR`) 12 `text-n-slate-10` em Geist; **sem `n-blue-11` e sem "—"** · Responsável: `responsavelDoLead` do P12 (uma pessoa: `closer_name || sdr_name`; nenhum = IA): `AvatarIniciais` 20 + nome, gap 8; IA = `AvatarIniciais tipo="ia"` 20 + "IA" · Próximo passo: `i-lucide-calendar` 12 + `proximoPasso().texto` 12 `text-n-slate-10`, gap 6; atrasado em `text-n-ruby-11` (texto e ícone, o texto já vem com "· atrasado"); vazio "Sem próximo passo" · Na etapa: 12/16 `font-mono tabular-nums text-n-slate-10` à direita na célula inteira ("3d" e também "agora", como `.idade` do mockup) · ação: ghost 24 `i-lucide-message-square` 16, `invisible group-hover:visible group-focus-within:visible`, só com `conversation_id`.
- Risco da linha: `box-shadow: inset 3px 0 0` na **1ª célula** (`riscoDoLead`: perigo = `--rh-danger-fg`, alerta = `--rh-warning-fg`) pela constante de risco do P12 (`FILETE_RISCO`, ou `FILETE_CELULA` se a do P12 vier somada à `SOMBRA_XS`; Task 1). **Telefone fora da tabela.**
- `data-testid` mantidos: `lead-list`, `list-row`, `list-value`, `list-select-toggle`, `list-empty`, `list-sort-*` (chaves: `name`, `stage`, `thesis`, `value`, `responsavel`, `next`, `age`; saem `sdr`, `closer`, `phone` com as colunas) · no cartão: os do P12 (`select-toggle`, `open-conversation`, `lead-value`, `sla-pill`…) e, de volta pelo ⋯, `open-dossie`, `sla-respond-now`, `task-bell-*`.
- i18n: chave nova em `app/javascript/dashboard/i18n/locale/en/ramon.json` (inglês) **e** a mesma em `.../pt_BR/ramon.json` com o texto do mockup (como o P12). Nada de string solta; sem `@`, `|` ou `{` soltos fora de parâmetro (trava `helpers/specs/equipeI18n.spec.js`, que entra nos comandos de teste das tasks que mexem no i18n).
- Eventos custom em camelCase (`menuChange`, `openConversation`, `selectMany`, `clearSelection`, `copyPhone`, `openDossie`).
- Só arquivos de `R/`, `i18n/.../ramon.json` e a story: nenhum arquivo do Chatwoot (sem linha nova em `docs/FORK-PONTOS-DE-REGISTRO.md`, sem par `enterprise/`). Sem migração (sem `schema.rb`).
- Repo público: dados da story fictícios (os do mockup; único nome real "Eduardo Schlata"). Nenhum texto que fala com cliente. Conventional Commits `feat(funil): …`.

## Review Focus

1. **Nome longo + SLA com a barra à vista** ("Osmar Fernandes" com "há 2h" a 280 de coluna): nome e tese truncam com reticências **antes** da barra, nada fica embaixo dela. Teste na Task 4 (`pe-[84px]` com menu aberto) + print `#hover`.
2. **Lead sem conversa, sem telefone, ou usuário agente (não admin):** a barra continua com 4 botões; "Abrir conversa" e "Atribuir" desabilitados com dica, "Copiar telefone" desabilitado; nada some e nada quebra. Testes na Task 3.
3. **Menu aberto no último cartão de uma coluna longa, a 1366×768:** o menu não é cortado pela rolagem da coluna (teleport) e vira para cima; a barra e o checkbox continuam à vista com o mouse dentro do menu. Testes na Task 3 (posição com `innerHeight` pequeno) e Task 4 (barra forçada com menu aberto).
4. **Lead já em etapa de ganho ou em Perdido:** no menu, Documentos/Jurídico **sem** "pede valor" vindo de Fechado; Perdido atual com check e sem dica; clicar na atual não move. Testes na Task 2. **Lead da Fila do dia** (fora do store do quadro): mover pede valor/motivo com o lead certo e a fila recarrega. Teste na Task 4.
5. **Lista a 1366 (área 1088) e a 1280 (área 1002):** a 1366 a Tese fica com ~63 px, trunca com `title` e não há rolagem horizontal; a 1280 aparece rolagem horizontal pequena com a Tese em 60 e a ação de 44 alcançável. Teste do `min-w` e do `title` na Task 5 + prints a 1366 e 1280 na Task 6. Se o Eduardo preferir Tese inteira (121) com rolagem já a 1366, é decisão nova (não implementar sem ele).

---

### Task 1: Preflight e as duas peças que o cartão e a Lista dividem

O P12 já pôs as regras de linha em `cartaoLead.js` (`responsavelDoLead`, `diasNaEtapa`, `estadoSla`, `duracaoCurta`), `proximoPasso` e `brlInteiro`. Faltam duas coisas que hoje (P12) ficam dentro do `LeadCard`: a regra de **risco** e a **pílula de SLA**. Elas saem para a Lista usar as mesmas.

**Files:**
- Modify: `R/helpers/cartaoLead.js` (acrescenta `riscoDoLead`)
- Create: `R/components/kanban/PilulaSla.vue` (a marcação da pílula do P12, sem mudar classe nem texto)
- Modify: `R/components/kanban/LeadCard.vue` (usa os dois)
- Modify (só se preciso): `R/helpers/ui.js` (`FILETE_CELULA`)
- Test: `R/helpers/specs/cartaoLead.spec.js` (existe, do P12)

**Interfaces:**
- Consumes (P12): `diasNaEtapa(lead, agora)`, `estadoSla(lead, etapas, agora)`, `duracaoCurta(ms)`, `prescriptionInfo` (`helpers/prescription.js`, existe), `FILETE_RISCO` (`ui.js`), `useRelogio()`.
- Produces:
  - `riscoDoLead(lead, { etapa, etapas, agora }) -> 'perigo' | 'alerta' | null` — perigo = parcelas prescritas (`prescriptionInfo(lead)?.lostInstallments > 0`) **ou** apodrecido (`diasNaEtapa > 2 × etapa.stalled_after_days`) **ou** `estadoSla(...)?.tipo === 'estourado'`; alerta = `lead.stalled`; senão `null` (a regra de hoje, `LeadCard.vue:227-235` em `0ec32d4`).
  - `<PilulaSla :estado="{ tipo: 'restam'|'estourado', ms } | null" />` — nada com `null`; `data-testid="sla-pill"`; classes, ícone `i-lucide-timer` 12, textos (`DURACAO_*`, `SLA.HA`) e `title` (`SLA.REMAINING`, `SLA.OVERDUE_SINCE`) exatamente os do P12.
  - `FILETE_CELULA = { perigo, alerta }` (só o `inset 3px 0 0`), **apenas** se o `FILETE_RISCO` do P12 vier com a `SOMBRA_XS` embutida; senão a Lista usa o `FILETE_RISCO` direto.

- [ ] **Step 1: Preflight (registrar o resultado no corpo do PR)**

Run: `git log --oneline -3 origin/ramon -- app/javascript/dashboard/routes/dashboard/ramon/helpers/cartaoLead.js app/javascript/dashboard/routes/dashboard/ramon/composables/useRelogio.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/FunilSemResultado.vue; git grep -n "Rosana Becker" -- app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue; git grep -n "FILETE_RISCO" -- app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js; git grep -n "useTrocaEtapa" -- app/javascript/dashboard/routes/dashboard/ramon/components/kanban/`
Expected: (a) os três arquivos do P12 com commit e a story com os dados do mockup — sem isso, **parar** (o P13 não começa antes do P12); (b) a definição do `FILETE_RISCO` (decide se precisa de `FILETE_CELULA`); (c) `useTrocaEtapa` **ausente** do `kanban/` — se o P05 tiver ligado o board nele, o menu passa por ele sem mudar nada aqui; se não, o menu passa pelo `onMove` de sempre e o PR diz isso (não religar o board: mexeria no arrasto e no Ctrl K).

- [ ] **Step 2: Escrever os testes de `riscoDoLead`** em `cartaoLead.spec.js` (datas locais com `new Date(ano, mês, dia, h, min)`, como o P12):

```js
it('perigo com parcelas prescritas', ...);           // prescription_* que dá lostInstallments 2
it('perigo apodrecido: 7 dias com stalled_after_days 3', ...);
it('perigo com SLA estourado na etapa de entrada', ...); // Osmar: há 2h, sem replied_at
it('alerta só parado (stalled) sem outro risco', ...);
it('sem nada: null; SLA fora da etapa de entrada não conta', ...);
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cartaoLead.spec.js`
Expected: FAIL (`riscoDoLead is not a function`).

- [ ] **Step 4: Implementar** `riscoDoLead` e a `PilulaSla.vue` **movendo** o que está no `LeadCard.vue` do P12 (sem mudar regra, classe ou texto); o cartão passa a ler `riscoDoLead` num `computed` e a desenhar `<PilulaSla :estado="sla" />`.

- [ ] **Step 5: Rodar o helper e o cartão**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cartaoLead.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadCard.spec.js`
Expected: PASS (o `LeadCard.spec.js` do P12 verde **sem edição** = prova de que o cartão não mudou).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/cartaoLead.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cartaoLead.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/PilulaSla.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadCard.vue
git commit -m "refactor(funil): risco e pílula de SLA fora do cartão (cartão e Lista)"
```
(Acrescentar `helpers/ui.js` se criou `FILETE_CELULA`.)

---

### Task 2: `MenuMoverPara.vue`

**Files:**
- Create: `R/components/kanban/MenuMoverPara.vue`
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `.../pt_BR/ramon.json`
- Test: `R/components/kanban/specs/MenuMoverPara.spec.js`

**Interfaces:**
- Consumes: `entraNoGanho`, `DEFAULT_STAGE_COLOR` de `R/helpers/stage.js` (existem); `SOBRESCRITO` do `ui.js`.
- Produces: `<MenuMoverPara :stages="Stage[]" :atual-id="number|null" @pick="(stage) => void" />`. Só o conteúdo (a caixa e a posição são da Task 3). `data-testid`: `move-menu` (raiz, `role="menu"`, `aria-label` "Mover para"), `move-option` (cada item, `role="menuitemradio"`, `:data-stage-id`), `move-hint`. Atual = `stages.find(s => s.id === atualId)`.
- i18n novo (`RAMON.KANBAN.MOVER_PARA.*`, en / pt_BR): `TITULO` "Move to" / "Mover para" · `PEDE_VALOR` "asks for value" / "pede valor" · `PEDE_MOTIVO` "asks for reason" / "pede motivo". (O caixa alta vem do `SOBRESCRITO`.)

- [ ] **Step 1: Escrever os testes**

Etapas de teste (flags e `label`, nunca nome): Novo(1) · Qualificação(2) · Proposta(3) · Assinatura(4) · Última chance(5) abertas; Fechado(6, won) · Documentos(7, won, `label: 'fase-documentos'`) · Jurídico(8, won) · Perdido(9, lost); passadas fora de ordem para provar a ordenação por `position`.

```js
it('abertas em cima e finais embaixo, cada grupo pela position, com um divisor entre eles', ...);
// ordem dos move-option = [Novo, Qualificação, Proposta, Assinatura, Última chance, Fechado, Documentos, Jurídico, Perdido]; 1 divisor
it('a atual sai em 600 com check e aria-checked', ...); // atualId = Qualificação
it('vindo de etapa aberta, Fechado, Documentos e Jurídico pedem valor; Perdido pede motivo', ...);
// move-hint: 'RAMON.KANBAN.MOVER_PARA.PEDE_VALOR' ×3 e 'RAMON.KANBAN.MOVER_PARA.PEDE_MOTIVO' ×1
it('vindo de Fechado, Documentos e Jurídico não pedem valor (ganho → ganho não é ganho novo)', ...);
it('em Perdido: Perdido com check e sem dica', ...);
it('clicar na atual não emite pick; clicar noutra emite pick com a etapa', ...);
it('sem etapas finais, não desenha o divisor', ...);
it('etapa sem cor pinta a bolinha com DEFAULT_STAGE_COLOR', ...);
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/MenuMoverPara.spec.js`
Expected: FAIL (componente não existe).

- [ ] **Step 3: Implementar** com os valores da Global Constraints ("Menu Mover para", "Grupos"). Dica = `entraNoGanho(etapa, atual) ? PEDE_VALOR : (etapa.is_lost && etapa.id !== atualId ? PEDE_MOTIVO : null)`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/MenuMoverPara.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/kanban/MenuMoverPara.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/MenuMoverPara.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(funil): menu Mover para com a etapa atual e as dicas de valor e motivo"
```

---

### Task 3: `AcoesDoCartao.vue` (barra + menus) e `TaskBellMenu` abrível de fora

**Files:**
- Create: `R/components/kanban/AcoesDoCartao.vue`
- Modify: `R/components/kanban/TaskBellMenu.vue` (prop `semGatilho` + `defineExpose({ abrirEm })`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `R/components/kanban/specs/AcoesDoCartao.spec.js`, `R/components/kanban/specs/TaskBellMenu.spec.js` (novo)

**Interfaces:**
- Consumes: `MenuMoverPara` (Task 2); `TaskBellMenu` (existe, `toggle` em `TaskBellMenu.vue:55-69`); `MENU`, `SOBRESCRITO` do `ui.js`; `vOnClickOutside` de `@vueuse/components` (já usado no `TaskBellMenu`).
- Produces: `<AcoesDoCartao :lead :stages :agents :pode-atribuir="Boolean" :sla-estourado="Boolean" @open-conversation="(conversationId) => void" @move="({ id, leadStageId, newIndex: 0, lead }) => void" @assign="(agentId) => void" @open-dossie="(lead) => void" @schedule="({ dueAt, title }) => void" @copy-phone="() => void" @menu-change="(aberto: boolean) => void" />`. Não lê nem grava a store.
  - `data-testid`: `card-actions` (toolbar), `card-action-conversation`, `card-action-move`, `card-action-assign`, `card-action-more`, `assign-menu`, `assign-option`, `more-menu`; itens do ⋯: `sla-respond-now`, `card-more-follow-up`, `open-dossie`, `card-more-copy-phone` (os dois existentes ficam com o mesmo id).
  - Um menu por vez: `menu: 'mover' | 'atribuir' | 'mais' | null`; teleportado ao `body`, `fixed`, `w-56`, `z-50`. Posição: `top = barra.bottom + 4`; se `top + altura > innerHeight - 8`, `top = max(8, barra.top - 4 - altura)`; `left = max(8, barra.right - 224)`. Altura estimada: mover `8 + 26 + 32·etapas + 9`; atribuir `min(320, 8 + 26 + 32·agentes)` (lista com `max-h-80 overflow-y-auto`); mais `8 + 32·itens`. Fecha com Esc (devolve o foco ao botão que abriu), clique fora (ignorando a barra), rolagem (captura) e resize, como o `TaskBellMenu`. Abrir/fechar emite `menuChange`.
  - Menu "Atribuir" (não desenhado no mockup; segue o texto do prompt): cabeçalho `SOBRESCRITO` "Atribuir SDR", agentes de `agents` com `AvatarIniciais` 20 + nome; o SDR atual (`lead.sdr_id`) em 600 + check (mesma pele do "Mover para").
- `TaskBellMenu`: `abrirEm(rect: DOMRect) -> void` (o `toggle` de hoje passa a chamá-lo com o retângulo do sino); `semGatilho: Boolean` faz `v-if="!semGatilho"` no `<span ref="bellRef">`. `LeadNextAction.vue` e `StageHeaderMenu.vue` não mudam.
- i18n novo (`RAMON.KANBAN.CARD_ACOES.*`, en / pt_BR): `TOOLBAR` "Actions for {name}" / "Ações de {name}" · `MOVER` "Move stage" / "Mover etapa" · `ATRIBUIR` "Assign" / "Atribuir" · `MAIS` "More actions" / "Mais ações" · `ATRIBUIR_SDR` "Assign SDR" / "Atribuir SDR" · `SEM_CONVERSA` "This lead has no conversation" / "Lead sem conversa" · `SO_GESTOR` "Only managers change the SDR" / "Só o gestor troca o SDR" · `SEM_TELEFONE` "This lead has no phone number" / "Lead sem telefone" · `ATRIBUIDO` "SDR updated" / "SDR atualizado" (usada na Task 4). Reaproveitadas (existem em `0ec32d4`): `RAMON.FUNIL.OPEN_CONVERSATION` ("Abrir conversa"), `RAMON.KANBAN.SLA.RESPOND_NOW` ("Responder agora"), `RAMON.KANBAN.BELL.TITLE` ("Agendar follow-up"), `RAMON.KANBAN.CARD.DOSSIE` ("Dossiê 30s"), `RAMON.KANBAN.CARD.COPY_PHONE` ("Copiar telefone").

- [ ] **Step 1: Escrever os testes** (montar com `global: { stubs: { teleport: true }, mocks: { $t: k => k } }`)

```js
it('mostra os 4 botões na ordem, com title e aria-label, e a toolbar com o nome do lead', ...);
it('Abrir conversa emite openConversation com o conversation_id', ...);
it('sem conversation_id, Abrir conversa fica desabilitado no lugar com a dica e não emite', ...);
// aria-disabled="true", title 'RAMON.KANBAN.CARD_ACOES.SEM_CONVERSA', continuam 4 botões
it('Mover etapa abre o move-menu, marca aria-expanded e emite menuChange(true)', ...);
it('escolher uma etapa emite move { id, leadStageId, newIndex: 0, lead } e fecha o menu (menuChange(false))', ...);
it('escolher a etapa atual não emite move', ...);
it('Atribuir sem permissão fica desabilitado com "Só o gestor troca o SDR" e não abre menu', ...);
it('Atribuir com permissão lista os agentes, marca o SDR atual e emite assign(agentId)', ...);
it('⋯ sem SLA estourado não tem "Responder agora"; com SLA estourado e conversa, tem e emite openConversation', ...);
it('⋯ Dossiê 30s emite openDossie; Copiar telefone emite copyPhone; sem telefone, desabilitado', ...);
it('⋯ Agendar follow-up chama abrirEm do TaskBellMenu e repassa schedule', ...);
it('um menu por vez: abrir Atribuir fecha Mover', ...);
it('Esc fecha o menu e devolve o foco ao botão que o abriu', ...);
it('menu abre 4 px abaixo da barra, alinhado à direita dela', ...);
// barra { top: 100, bottom: 132, right: 1200 }, innerHeight 900 → top 136, left 976
it('menu vira para cima quando não cabe abaixo da barra', ...);
// barra { top: 700, bottom: 732, right: 1200 }, innerHeight 768, 9 etapas → altura 331, top = 700 - 4 - 331 = 365; left 976
```

`TaskBellMenu.spec.js`: `it('abrirEm abre o menu no retângulo dado, sem o botão do sino quando semGatilho')` e `it('o sino continua abrindo e emitindo schedule como hoje')`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/AcoesDoCartao.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/TaskBellMenu.spec.js`
Expected: FAIL.

- [ ] **Step 3: Implementar o `TaskBellMenu`** (extrair `abrirEm(rect)` do `toggle`; `semGatilho` some com o gatilho).

- [ ] **Step 4: Implementar `AcoesDoCartao.vue`** com os valores da Global Constraints ("Barra de ações", "Menu Mover para", "Atribuir", "⋯ Mais ações"). Botões como `<button type="button">` (o `Button` do components-next não tem 28 quadrado); desabilitado = `aria-disabled="true"` + `opacity-40 cursor-not-allowed`, o clique retorna sem emitir (continua focável para a dica ser lida). Todo `@click.stop` (o cartão abre o lead no clique).

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/AcoesDoCartao.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/TaskBellMenu.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadNextAction.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/StageHeaderMenu.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS (os dois outros donos do sino sem mudança).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/kanban/AcoesDoCartao.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/TaskBellMenu.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/AcoesDoCartao.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/TaskBellMenu.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(funil): barra de ações do cartão (Abrir conversa, Mover etapa, Atribuir, mais ações)"
```

---

### Task 4: Barra no `LeadCard` + "Mover" até o `onMove`

**Files:**
- Modify: `R/components/kanban/LeadCard.vue` (do P12)
- Modify: `R/components/kanban/KanbanColumn.vue` (repassa `move` do cartão; o `lote` o P12 já passa)
- Modify: `R/components/kanban/SwimlaneCell.vue` (repassa `move` do cartão; passa `:lote="selectedLeadIds.length > 0"`)
- Modify: `R/components/kanban/KanbanBoard.vue` (`onMove` aceita `lead` no pedido; cartões da Fila do dia com `@move="onMove"`)
- Test: `R/components/kanban/specs/LeadCard.spec.js`, `.../specs/KanbanColumn.spec.js`, `.../specs/SwimlaneBoard.spec.js`, `.../specs/KanbanBoard.spec.js`

**Interfaces:**
- Consumes: `AcoesDoCartao` (Task 3), `riscoDoLead`/`estadoSla` (Task 1/P12), `KanbanBoard.onMove({ id, leadStageId, newIndex })` (existe, `KanbanBoard.vue:146`).
- Produces: `LeadCard` com o evento novo `move` (`{ id, leadStageId, newIndex: 0, lead }`) e as props do P12 (`lead`, `focused`, `selectable`, `selected`, `lote`); raiz com `data-testid="lead-card"`, `:data-lead-id="lead.id"` e `tabindex="0"` (o `<article tabindex="0">` do mockup; se o P12 já pôs, manter). `KanbanColumn` e `SwimlaneCell`: `@move="p => emit('move', p)"` no `<LeadCard>` (o `SwimlaneBoard` já repassa o `move` da célula). `KanbanBoard.onMove`: `const lead = findLead(id) ?? payload.lead`, `pendingMove` guarda o `lead` (o `pendingLead` de hoje já cai nele) e, se `filaAberta`, `loadFila()` depois de mover, ganhar ou perder com sucesso.
- Efeitos no `LeadCard` (o único que toca a store aqui): `assign(agentId)` → `store.dispatch('leads/update', { id: lead.id, sdr_id: agentId })` + `useAlert(t('RAMON.KANBAN.CARD_ACOES.ATRIBUIDO'))` (falha → `RAMON.FUNIL.SAVE_ERROR`); `copyPhone` → `copyTextToClipboard(lead.contact_phone)` (`shared/helpers/clipboard`) + `RAMON.KANBAN.CARD.PHONE_COPIED` (falha → `RAMON.DOCS.COPY_FAILED`); `schedule` → `leadTasks/create` como o `onSchedule` de `LeadCard.vue:267-280` em `0ec32d4` (o P12 tirou o sino do rosto; se apagou o `onSchedule`, volta igual); `openDossie` → o emit que o P12 deixou declarado. `pode-atribuir` = `getters.getCurrentRole === 'administrator'`; `agents` = `agents/getAgents`; `sla-estourado` = `estadoSla(...)?.tipo === 'estourado'`.

- [ ] **Step 1: Escrever/ajustar os testes**

`LeadCard.spec.js`:

```js
it('renderiza a barra de ações e repassa move { id, leadStageId, newIndex: 0, lead }', ...);
it('com menu aberto (menuChange true): barra e checkbox forçados à vista, borda forte e pe-[84px] no bloco do nome', ...);
it('sem menu aberto: barra e pe-[84px] só no group-hover/group-focus-within', ...);
it('checkbox continua do P12: forçado com lote ou selected; não selectable = sem checkbox', ...);
it('barra escondida no clone do arraste ([.ramon-drag-lift_&]:!hidden)', ...);
it('assign despacha leads/update com sdr_id e avisa "SDR atualizado"', ...);
it('copyPhone copia o contact_phone e avisa "Telefone copiado"', ...);
it('agente (não admin): pode-atribuir false na barra', ...);
```

O ⋯ traz de volta o que o P12 tirou do rosto: `it('⋯ → Dossiê 30s emite openDossie')` e `it('SLA estourado com conversa: ⋯ → Responder agora emite openConversation')` (abrir `card-action-more` antes de clicar em `open-dossie` / `sla-respond-now`). `KanbanColumn.spec.js`: `it('repassa o move vindo do cartão para o board')`. `SwimlaneBoard.spec.js`: `it('o move do cartão na raia chega ao board')` e `it('a célula passa lote quando há seleção')`. `KanbanBoard.spec.js`: `it('move da Fila do dia de lead fora do store usa o lead do pedido: ganho vindo de Fechado não pede valor')` e `it('depois de mover pela Fila do dia, a fila recarrega')`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadCard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/SwimlaneBoard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js`
Expected: FAIL.

- [ ] **Step 3: Implementar no `LeadCard.vue`** (por cima do P12, sem refazer o que ele fez):
  - `menuAberto = ref(false)` alimentado por `@menu-change`; `forcado = lote || selected || menuAberto` no checkbox e no avatar `invisible` (só acrescentar `menuAberto` à condição do P12).
  - `<AcoesDoCartao>` como último filho da raiz, num wrapper `hidden group-hover:flex group-focus-within:flex` (+ `!flex` com `menuAberto`) com `[.ramon-drag-lift_&]:!hidden`.
  - Coluna do meio da linha 1: `group-hover:pe-[84px] group-focus-within:pe-[84px]` (+ `pe-[84px]` com `menuAberto`). Raiz: `!border-n-strong` com `menuAberto`.

- [ ] **Step 4: Ligar `KanbanColumn`, `SwimlaneCell` e o `KanbanBoard`** (ver Interfaces).

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/`
Expected: PASS (inclui `BulkActionsBar.spec.js` sem mudança).

- [ ] **Step 6: Lint e commit**

Run: `npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/kanban/ app/javascript/dashboard/routes/dashboard/ramon/helpers/cartaoLead.js` → sem erros.

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadCard.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanColumn.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/SwimlaneCell.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadCard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/SwimlaneBoard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js
git commit -m "feat(funil): ações no hover e no foco do cartão, mover pelo mesmo caminho do arrasto"
```

---

### Task 5: Vista Lista (`LeadListView.vue`)

**Files:**
- Modify: `R/components/kanban/LeadListView.vue` (reescrita do template e da ordenação)
- Modify: `R/components/kanban/KanbanBoard.vue` (`<LeadListView>`: `@open-conversation="onOpenConversation"`, `@select-many="ids => store.dispatch('leads/selectMany', ids)"`, `@clear-selection="store.dispatch('leads/clearSelection')"`; na Lista com filtro sem resultado, o `FunilSemResultado` do P12 no lugar da tabela, com os mesmos handlers do quadro)
- Modify (se ficar sem uso): `R/helpers/nextAction.js` (sai `nextActionInfo`, que o P12 deixou só para a Lista) e o teste dele
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `R/components/kanban/specs/LeadListView.spec.js`, `.../specs/KanbanBoard.spec.js`

**Interfaces:**
- Consumes: `responsavelDoLead`, `diasNaEtapa`, `estadoSla` (P12), `riscoDoLead` e `PilulaSla` (Task 1), `proximoPasso(lead, t, agora)` e `brlInteiro` (P12), `useRelogio()` (P12), `AvatarIniciais` (P01), `FILETE_RISCO`/`FILETE_CELULA`, `FunilSemResultado` (P12, props `{ total, filters, quadro }`; na Lista recebe `:total="totalSemFiltro"` e `:quadro="quadro"` do `KanbanBoard`, como no quadro, decisão 1f do P12).
- Produces: `LeadListView` props iguais (`leads`, `stages` já ordenadas pelo board, `selectedLeadIds`); emits `openLead(lead)`, `toggleSelect(lead)`, `openConversation(conversationId)`, `selectMany(ids: number[])`, `clearSelection()`.
- Ordenação (cliente): `stage` (padrão, ↑) = índice da etapa em `stages`, desempate `lead.position` e nome; `name`, `thesis` e `responsavel` (`responsavelDoLead`, IA = "IA") por `localeCompare('pt-BR')`; `value` = `Number(value) || 0`; `next` = `next_task_due_at` (vazio por último no ↑); `age` = `diasNaEtapa` (sem data = 0). Clicar no ordenado inverte; noutro, ↑.
- i18n (`RAMON.KANBAN.LIST.*`): novas `LEAD` "Lead"/"Lead" · `RESPONSAVEL` "Owner"/"Responsável" · `AGE` "In stage"/"Na etapa" · `ACTIONS` "Actions"/"Ações" (só leitor de tela) · `SELECT_ALL` "Select all"/"Selecionar todos" · `SELECT` "Select {name}"/"Selecionar {name}" · `IA` "AI"/"IA"; muda `NEXT` → "Next step"/"Próximo passo"; ficam `STAGE`, `VALUE`, `THESIS`, `EMPTY`; saem `NAME`, `SDR`, `CLOSER`, `PHONE` (antes, `git grep -n "KANBAN.LIST\." -- app/javascript` mostra que só a Lista usa). "Sem valor" e "Sem próximo passo": as chaves do P12 (`RAMON.KANBAN.CARD.SEM_VALOR`, `SEM_PROXIMO_PASSO`).

- [ ] **Step 1: Ajustar os testes de hoje e escrever os novos**

Ajustes (mesma intenção, valor novo da spec): "ordenada por nome" vira `it('ordena por Etapa ↑ (ordem do quadro) por padrão, com aria-sort ascending no th da Etapa')`; "clicar na linha emite openLead" e "marca o checkbox das linhas selecionadas" passam a usar a ordem por etapa; "mostra SDR e Closer em colunas próprias" vira `it('Responsável é um só (Closer, senão SDR, senão IA); sem colunas SDR, Closer e Telefone')` (existe `list-sort-responsavel`; não existem `list-sort-sdr`, `list-sort-closer`, `list-sort-phone`; o texto da linha não tem o telefone); o da próxima ação usa o texto do `proximoPasso`. Novos:

```js
it('colunas na ordem e larguras do mockup: 40, 240, 139, auto, 96, 156, 196, 80, 44; tabela com min-w-[1051px]', ...);
it('Valor: mono à direita sem centavos ("R$ 4.800"); sem valor = "Sem valor", nunca "—" nem n-blue-11', ...);
it('Responsável IA: avatar tipo ia + "IA"; pessoa: avatar 20 + nome', ...);
it('próximo passo atrasado em ruby com "· atrasado"; sem tarefa, "Sem próximo passo"', ...);
it('risco no inset da 1ª célula: perigo e alerta', ...);
it('SLA na célula Lead com a mesma pílula do cartão (sla-pill)', ...);
it('Tese mostra thesis_name com title igual', ...);
it('Na etapa em mono à direita ("3d", "agora"); ordenar: menos dias primeiro no ↑, inverte no 2º clique', ...);
it('a ação de conversa emite openConversation sem abrir o lead; sem conversa, sem botão', ...);
it('Enter na linha emite openLead', ...);
it('Selecionar todos: emite selectMany com os ids na ordem da tela; com todos marcados, emite clearSelection', ...);
it('Selecionar todos fica aria-checked "mixed" com parte marcada', ...);
```

`KanbanBoard.spec.js`: `it('na Lista, filtro sem resultado mostra o FunilSemResultado e não a tabela')`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadListView.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js`
Expected: FAIL.

- [ ] **Step 3: Implementar** com os valores da Global Constraints ("Lista" até "Risco"). A ação da linha: `invisible group-hover:visible group-focus-within:visible` na `<tr class="group">`. O botão de ordenar é `<button type="button">` com `:data-testid="`list-sort-${key}`"`. Sem lead e sem filtro: `list-empty` com `RAMON.KANBAN.LIST.EMPTY` (como hoje).

- [ ] **Step 4: Ligar no `KanbanBoard.vue`** (ver Files) e tirar `nextActionInfo` se `git grep -n nextActionInfo -- app/javascript` só mostrar o próprio helper e o teste dele.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/ app/javascript/dashboard/routes/dashboard/ramon/helpers/ app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS.

- [ ] **Step 6: Lint e commit**

Run: `npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadListView.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/nextAction.js` → sem erros.

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadListView.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadListView.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(funil): vista Lista no padrão LiderHub (Responsável único, sem telefone)"
```
(Acrescentar `helpers/nextAction.js` e o teste dele se saíram.)

---

### Task 6: Stories `hover` e `lista` + prints e aceite

**Files:**
- Modify: `R/components/kanban/Funil.story.vue`
- Saída (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\G-funil\` (a pasta do P12)

**Interfaces:**
- Consumes: dados do mockup na story (P12), `estado()` e `semResize()` (existem, `Funil.story.vue:451-475`).
- Produces: Variants `hover` e `lista` (nomes = sub-rota do mockup). A Variant "Lista" de hoje é **renomeada** para `lista` (o "antes" usa `v=Lista` no worktree de antes).

- [ ] **Step 1: Escrever as Variants**
  - `hover`: `estado()` + `semResize()`; depois de 2000 ms, `.click()` em `[data-testid="lead-card"][data-lead-id="<id da Rosana Becker>"] [data-testid="card-action-move"]` (o `.click()` dispara mesmo com a barra escondida; menu aberto, barra forçada, borda forte) e, 300 ms depois, `focus({ focusVisible: true })` em `[data-testid="lead-card"][data-lead-id="<id do Gilmar Schmitt>"]` (foco de teclado: barra + `ANEL`).
  - `lista`: `estado({ view: 'list' })`, sem seleção (o print do mockup não tem linha marcada; a linha em hover da Rosana não se força no headless).

- [ ] **Step 2: Prints do "depois"** (harness no ar; área do funil a 1440 = **1162 × 856**, sem a faixa de abas de 44, que é do P02; saída com caminho absoluto; perfil próprio do Chrome)

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<pasta-temp-propria> --window-size=1162,856 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/G-funil/depois-hover-claro.png "http://localhost:6180/?s=Funil&v=hover"
```

Repetir: `&tema=dark` → `depois-hover-escuro.png`; `v=lista` → `depois-lista-claro.png` / `-escuro.png`; `v=lista` a 1366 (`--window-size=1088,724`) → `depois-lista-1366.png` e a 1280 (`--window-size=1002,724`) → `depois-lista-1280.png`, só claro. Abrir cada PNG com a ferramenta Read e conferir que a Geist carregou (não Courier).

- [ ] **Step 3: Prints do "antes"** no worktree de antes do pacote G (o do P12: `../ramon-hub-antes`, destacado no commit anterior ao merge do P12; se não existir, `git worktree add --detach ../ramon-hub-antes <sha-do-merge-do-P12>^1`; nunca `git checkout origin/ramon -- arquivos` com edição não commitada): `v=Lista`, claro e escuro, mesmas medidas → `antes-lista-claro.png` / `-escuro.png`. O `#hover` não existia: a coluna "antes" dessa linha usa o `antes-Colunas-*` que o P12 já tirou.

- [ ] **Step 4: Aceite contra os prints** (abrir cada trio com a ferramenta Read, claro e depois escuro; medidas com a régua do DevTools no navegador; o PR cola a lista marcada)

`#hover` (prompt §6.3 "Ações" e aceite dos estados):
- [ ] Barra de 4 ghost de 28 no canto (top 8, right 8), fundo do cartão + borda + raio 8, sem azul cheio; "Mover etapa" com o fundo de selecionado e ícone forte.
- [ ] Rosana com borda forte e menu aberto; Gilmar com o anel; a barra aparece nos dois.
- [ ] Checkbox 16 no lugar do avatar 24 nos dois; nome e tese truncados antes da barra ("Rosana Bec…", "Gilmar Schm…").
- [ ] Menu de 224 a 4 px da barra, alinhado à direita dela: "MOVER PARA" 11/600 caps; Novo · Qualificação (600 + check) · Proposta · Assinatura · Última chance | divisor | Fechado, Documentos, Jurídico com "pede valor" e Perdido com "pede motivo". (Enquanto o E3 não sai, as duas etapas de reunião aparecem entre as abertas: diferença aceita, spec §8.3.)

`#lista` (prompt §6.3.1 e aceite dos estados):
- [ ] Caixa com borda e raio 12 a 16 das laterais e 12 do pé; cabeçalho sticky de 36 em `--rh-column`; "Etapa ↑" em 600 com chevron.
- [ ] Linhas de 40; colunas 40 · 240 · 139 · resto · 96 · 156 · 196 · 80 · 44 (régua); padding 12 nas células.
- [ ] Valor em mono à direita, sem centavos; "Sem valor" em Geist 12; atrasado em vermelho com "· atrasado"; "Sem próximo passo"; "Na etapa" em mono à direita.
- [ ] Responsável único (Bruno Teixeira no Sérgio Wagner e na Luciana Back, Larissa Prado nos de SDR); IA com o quadrado petróleo; sem telefone.
- [ ] Risco no inset da 1ª célula (Osmar, Valdir, Marcos); SLA na célula Lead (Cleber "12 min", Osmar "há 2h"); ação de conversa só na linha em hover (conferir à mão no harness: o headless não força hover).
- [ ] A 1366: sem rolagem horizontal, Tese truncada com `title`. A 1280: rolagem horizontal com Tese em 60.
- [ ] Contraste ≥ 4,5:1 nos textos tocados (checador do DevTools, nos dois temas): dica "pede valor", "Sem valor", "Sem próximo passo", "Na etapa", cabeçalho da tabela.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue
git commit -m "test(funil): stories hover e lista para os prints do pacote G"
```

---

### Task 7: Página comparar do pacote G, revisão, PR, smoke e deploy

**Files:**
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\G-funil\comparar.html` (a do P12; o P13 acrescenta linhas)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção "Visual LiderHub · G Funil", depois dos itens do P12)
- Add (no repo, neste PR): este plano

- [ ] **Step 1: `comparar.html`** — acrescentar as linhas `#hover` e `#lista` (antes | depois | mockup), primeiro claro, depois escuro, junto das do P12, e duas linhas só "depois" com a Lista a 1366 e a 1280. O mockup é o print inteiro recortado por CSS na mesma região, como o P12 faz: `<div style="width:1162px;height:856px;overflow:hidden"><img src="../funil-hover-claro.png" style="display:block;margin:-44px 0 0 -278px"></div>` (idem `funil-hover-escuro`, `funil-lista-claro`, `funil-lista-escuro`). Abaixo de cada linha, a lista de aceite da Task 6 marcada.

- [ ] **Step 2: Suíte e lint**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon` e `npx eslint app/javascript/dashboard/routes/dashboard/ramon app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json`
Expected: tudo verde.

- [ ] **Step 3: Commit do plano** — `git add docs/superpowers/plans/2026-12-07-visual-p13-visual-liderhub-p13-funil-hover-e-lista.md && git commit -m "docs(funil): plano do P13 (ações no hover e vista Lista)"`.

- [ ] **Step 4: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: `CLAUDE.md` do hub + `docs/regras-de-design.md`; Spec: prompt §6.3 "Ações", §6.3.1 e a Global Constraints deste plano). Corrigir o que for confirmado; rodar o Step 2 de novo.

- [ ] **Step 5: Push e PR** — `git push -u origin feat/funil-hover-lista` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`); título `feat(funil): ações no hover do cartão e vista Lista`; corpo com `mattpocock-skills:pr` (se o classificador barrar `gh pr create`, deixar o comando com `--body-file` para o Eduardo rodar com `!`). O corpo traz: o caminho do `comparar.html`; a lista de aceite marcada; as decisões menores **d** (barra de 4, Mover/Atribuir para 1 lead) e **e** (Responsável único, telefone fora), aplicadas como no mockup, para ele confirmar no print (spec §5.3); o que este plano escolheu sem ele: Atribuir = SDR por `leads/update`, desabilitado para não-admin; "Selecionar todos" no cabeçalho da Lista (está no mockup); lead movido pelo menu entra no topo da coluna; Lista com `min-w` de 1051 (sem rolagem a 1366, com rolagem a 1280); "Na etapa" inteira em mono como no mockup; `BulkActionsBar.vue` sem mudança; o resultado do preflight da Task 1 (`useTrocaEtapa` no board ou não); o aviso "não deployar antes do OK do pacote G". CI 100% verde; merge contínuo.

- [ ] **Step 6: Smoke do pacote G (parte P13)** no consolidado, para o Eduardo, depois do deploy (Ctrl+Shift+R antes; lead de teste da conta):
  a. Funil, mouse num cartão: 4 botões no canto, checkbox no lugar do avatar, nome truncado; tirar o mouse: tudo some.
  b. Tab até um cartão: anel + a mesma barra; Tab percorre os 4 botões.
  c. Mover etapa de um lead em Qualificação → Proposta: muda na hora, com "Desfazer"; → Fechado: janela de valor; → Perdido: janela de motivo; lead em Fechado → Documentos: sem janela.
  d. Atribuir (como admin): o SDR muda; entrar como agente: o botão fica apagado com "Só o gestor troca o SDR".
  e. ⋯ → Agendar follow-up "Amanhã 9h": tarefa criada; Dossiê 30s abre; Copiar telefone: "Telefone copiado".
  f. Arrastar um cartão: o clone não mostra barra nem checkbox.
  g. Marcar 1 cartão: os checkboxes de todos ficam à vista (modo lote).
  h. Fila do dia: Mover etapa num lead da fila; a fila atualiza.
  i. Lista: abre em Etapa ↑; ordenar por Valor e por Na etapa; rolar: o cabeçalho fica; ícone de conversa no hover abre a conversa ao lado; "Selecionar todos" mostra a barra de lote; Enter numa linha abre o lead.
  j. Escuro: repetir a e i. k. Num PC de 1366: Lista sem rolagem horizontal.

- [ ] **Step 7: Deploy (um por pacote)** — o deploy do pacote G é **um só** (P12, Task 10, Step 11), depois de P12 e P13 mergeados **e** do "aprovado" do Eduardo no `comparar.html`. Sem migração. Comando pronto para ele rodar com `!` (trocar `<SHA>` pelo sha curto do merge do P13, o último do pacote; a tag `sha-` evita a imagem velha da tag flutuante):

```
! ssh root@185.194.216.67 "cd /opt/intranet-ramon && docker pull ghcr.io/doods-maker/ramon-hub:sha-<SHA> && docker tag ghcr.io/doods-maker/ramon-hub:sha-<SHA> ghcr.io/doods-maker/ramon-hub:v4.15.1-ramon && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format '{{.Image}}' intranet-ramon-chatwoot-web-1 && docker image inspect --format '{{.Id}}' ghcr.io/doods-maker/ramon-hub:sha-<SHA>"
```

Expected: os dois ids batem; ~2 min depois, `curl -s -o /dev/null -w '%{http_code}' https://chat.ramonantonio.adv.br/app/login` → `200`. Avisar o Eduardo para dar Ctrl+Shift+R e registrar no consolidado o que subiu (PRs, SHA) junto do roteiro do Step 6.
