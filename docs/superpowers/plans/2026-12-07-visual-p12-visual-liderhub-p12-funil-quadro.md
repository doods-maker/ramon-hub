# Visual LiderHub · P12 — Funil: cabeçalho, faixa de quadros, coluna, cartão de 4 linhas e estados — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O quadro do Funil (`funil.html`, `#solto`, `#recolhida`, `#vazio`, `#vazio-filtro`, `#carregando`), posto ao lado do print do mockup na mesma largura (1162×856), no claro e no escuro, **é a mesma tela**: cabeçalho de página 52, faixa de quadros 44, coluna 280 com "● Nome n · %", cartão de 4 linhas, arrasto que levanta (D19) e os quatro estados.

**Architecture:** As regras do cartão e da coluna saem do template para dois módulos puros testáveis (`helpers/cartaoLead.js`, `helpers/quadroFunil.js`) mais `proximoPasso` em `nextAction.js` e `segmentosDaEsteira` em `stage.js`; os componentes só desenham o que eles devolvem. Um relógio único (`composables/useRelogio.js`, `provide` no `KanbanBoard`) substitui os `setInterval` por cartão e por coluna. O cartão central de "filtro sem resultado" vira `FunilSemResultado.vue` (o P13 reusa na Lista). Tudo é front, só arquivos ramon (nenhum arquivo do Chatwoot, nenhum par em `enterprise/`).

**Tech Stack:** Vue 3 `<script setup>` + Tailwind + Vuex, `vuedraggable` (Sortable), vitest + @vue/test-utils, harness `tmp/design-harness` + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (lei; §5 decisões, §6 mapa, §8 aceite) + anexo `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.3 (menos "Ações" e §6.3.1, que são do P13), §4 D5/D6/D19/D20, §5.3–5.10, §9 "PR 7b" e "Funil (PR 7b)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/funil.html` (+ `base.css`, `tokens.css`). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\` (`funil-claro.png`, `funil-escuro.png`, `funil-solto.png`, `index-funil.png`, `funil-recolhida-*`, `funil-vazio-*`, `funil-vazio-filtro-*`, `funil-carregando-*`). Precedência: detalhe visual = mockup; mudança de comportamento = parar e perguntar ao Eduardo.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em cada task, só nas costuras listadas em cada task), `mattpocock-skills:codebase-design` (as costuras são `cartaoLead.js`, `quadroFunil.js`, `proximoPasso`, `segmentosDaEsteira`, `useRelogio`; componente não decide regra), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Depende de (conferir no `origin/ramon` antes da Task 2):** P01 (tokens e kit: `bg-n-sunken`, `bg-n-ia`, `ANEL`, sombras do kit, `AVATAR_IA`, `.ramon-drag-lift`, avatar de iniciais, `TOM` corrigido, Geist variável), P02 (casca: faixa `AbasIntranet` de 44 "Funil · Radar de prescrição · Pós-venda" sem sino, menu da Intranet), P08a + P08b (prioridade única, opção B: `lead.priority` no índice de leads e `ramon/helpers/prioridade.js`). **Reusa se já estiver mergeado** (conferir com `git grep` no 1º passo da Task 8/9; se não estiver, criar aqui com o valor exato do plano de origem e anotar no PR): P04 — `animate-ramon-pulso` no `tailwind.config.js` (P04 Task 5 Step 4; criar aqui = linha no `docs/FORK-PONTOS-DE-REGISTRO.md`, o arquivo é do Chatwoot) e `components/EstadoVazio.vue`; P05 — `BOTAO_CABECALHO` em `ui.js` (secundário 32 com texto 13/500: o `Button size="sm"` do components-next é 14 px). **A aprovação dos prints** pressupõe o E1/E2 (P14) aplicado em produção: as colunas de reunião que ainda existirem até o E3 são **diferença aceita**. Pacote de aprovação: **G · Funil** (junto com o P13; um deploy só, depois do P13).

## Global Constraints

- Fork Chatwoot v4.15.1, branch `ramon`, **um worktree por PR** a partir de `origin/ramon`: `git worktree add ../ramon-hub-wt-funil-quadro -b feat/funil-quadro origin/ramon`; dentro dele `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest).
- Testes: `npx vitest run <arquivo>` (o `pnpm test` roda tudo com `TZ=UTC`; testes de data deste plano montam datas com `new Date(ano, mês, dia, h, min)` locais, para passar em qualquer fuso). Lint: `npx eslint <arquivos>`. Sem Ruby neste PR.
- Vue 3 `<script setup>`, PascalCase, **eventos custom em camelCase** (`newLead`, `novoLead`, `trocarSoma`, `removerQuadro`; o `'new-lead'` de hoje do `KanbanBoard` vira `newLead`).
- **Só classes Tailwind**; cor nova só via `theme/colors.js`/`_ramon-brand.scss`; nada de hex no template. Exceção que já é padrão do hub: a cor da **etapa** vem do banco (`lead_stages.color`) e entra por `:style` (`backgroundColor` ou `--c`), com `DEFAULT_STAGE_COLOR` (`#737373`) quando vazia.
- **i18n:** nada de string solta. Chaves novas em `app/javascript/dashboard/i18n/locale/en/ramon.json` (inglês) **e** `pt_BR/ramon.json` (o texto PT exato abaixo, que é o que a tela mostra). Sem `@`, `|` ou `{` soltos fora de plural/parâmetro (a trava `helpers/specs/equipeI18n.spec.js` roda em produção).
- Mapa de tokens (mockup → hub): `--rh-canvas` = `bg-n-background` (página, não muda) · `--rh-column` = `.ramon-column` · `--rh-card` = `bg-n-solid-1` (`CARTAO`) · `--rh-border`/`--rh-border-subtle` = `border-n-weak` · `--rh-border-strong` = `border-n-strong` · `--rh-text-1/2/3` = `text-n-slate-12/11/10` · `--rh-icon` = `text-n-slate-10` · `--rh-icon-strong` = `text-n-slate-12` · `--rh-selected` = `bg-n-alpha-2` · `--rh-hover` = `bg-n-alpha-1` · `--rh-sunken` = `bg-n-sunken` (P01) · `--rh-field` = `bg-n-alpha-black2` (`CAMPO`) · `--rh-accent` = `bg-n-brand` / `text-white` · `--rh-accent-tint`+`--rh-accent-text` = `TOM.blue` (P01: `/10`, escuro `/[0.16]`) · `--rh-danger-fg` = `text-[rgb(var(--ramon-perigo-texto))]` · `--rh-warning-fg` = `text-[rgb(var(--ramon-atencao-texto))]` (P01; #92400E / #FBBF24) · `--rh-danger-bg`/`--rh-warning-bg` + texto = `TOM.ruby` / `TOM.amber` (P01) · `--rh-ia` = `bg-n-ia` (P01) · `--rh-ring` = `ANEL` (P01) · `--rh-shadow-xs`/`--rh-shadow-pop` = `SOMBRA_XS` / `SOMBRA_POP` (P01; nunca `shadow-[…]` solto no template) · `--rh-shadow-drag` = `.ramon-drag-lift` (P01) · título de página = `TEXTO_TITULO` (P01) · avatar = `<AvatarIniciais :nome :tamanho :tipo="'pessoa' | 'ia'">` (P01, `components/AvatarIniciais.vue`).
- **Regra de contraste:** `text-n-slate-10` (text-3) **só** sobre cartão/branco; sobre a coluna (`.ramon-column`), `bg-n-sunken` ou `bg-n-alpha-2`, usar `text-n-slate-11` (contagem da coluna, "Soma ⌄", contagem da faixa recolhida, "Arraste um lead para cá").
- Números (D11): `font-mono tabular-nums` **só no número** (valor, contagem, "3d", "12 min", "2/5"); "Sem valor", "Soma", "Sem próximo passo" ficam em Geist. Exceção do mockup: o tempo na etapa do cartão é um span mono inteiro (`.lc-tempo`), então "agora" sai em mono como no print.
- Botões de 32 do cabeçalho com texto **13/500** (`.btn` do mockup): secundário = `BOTAO_CABECALHO` (P05); ghost "CSV" e primário "Novo lead" = `Button size="sm"` com `class="!text-[13px] !font-medium"`. Botão de 28 não existe no `Button` (o `xs` é 24): o de 28 é `button` com `size-7`.
- Nenhum texto que fala com cliente neste PR (tudo é tela interna): sem gate de texto.
- Ícones Lucide, traço 1,75 (P01), tamanhos 12/14/16 conforme cada peça.
- **Medidas fixas (diferença 0 px no print):** cabeçalho de página **52** (`h-[52px]`, padding 0 16, borda inferior `border-n-weak`, gap 8); faixa de quadros **44** (`h-11`, padding 0 16, gap 4); quadro padding **0 16 12**, gap **12** entre colunas, rolagem horizontal; coluna **280** (`w-[280px]`), raio 12, padding lateral 8, cabeçalho **44**, corpo gap 8 e `min-h-[120px]`, rodapé **36** com margem 8 e borda superior; faixa recolhida **40** de largura; cartão raio 12, padding 12; avatar do lead 24, do responsável 20; barra 4 de altura; cartão central do vazio-filtro **400** a ~42% da altura do quadro. Área do quadro a 1440 = **1162** (trilho 78 + menu 200).
- **Busca:** 224 que encolhe até 160; com a área do quadro **< 1050 px** vira botão só com a lupa (≈ 1280 de tela); a 1366 (área 1088) fica inteira.
- **D5** bolinha 8 + nome (sem pílula tingida, sem filete `h-0.5` no topo, sem troféu/✕ no cabeçalho) · **D6** segmentos concluídos na cor da etapa atual · **D19** levantar (`rotate(2deg)` + `--rh-shadow-drag`, vaga de origem aberta, destino sem marcação, reflow 340 ms `cubic-bezier(.55,.05,.35,1)`, sem `.ramon-drag-ghost` iris) · **D20** "n · %" = conversão da etapa (tooltip "Conversão da etapa nos últimos 90 dias"); ponderado vai para o rodapé · **D21** iniciais pastel · **D7/D8** responsável IA = quadrado-arredondado 25% em `bg-n-ia` com robô; pessoa = redondo.
- **Decisões de 07/12 que valem aqui:** Closer de apoio = ícone `user-round-check` no cartão (como no mockup); o plano **não** mexe em extrato/comissão.
- Coluna com **0 leads** e etapa sem conversão: **só a contagem**, nunca "—". Nenhum "—" no cartão ("Sem valor", "Sem próximo passo").
- A interface **nunca supõe 6 nem 9 colunas**: etapa achada por `is_won`/`is_lost`/`label` e pela ordem (`position`), nunca pelo nome.
- `data-testid` que ficam (não renomear): `stage-count`, `stage-total`, `stage-expand`, `stage-collapse-toggle`, `stage-menu-toggle`, `column-empty`, `column-alert-prescribing|sla|stalled`, `lead-value`, `sla-pill`, `lead-card-body`, `select-toggle`, `open-conversation`, `next-action`, `no-next-action`, `stage-age`, `docs-badge`, `follow-up-badge`, `zapsign-seal`, `contrato-limpo-badge`, `prescription-badge`, `temperatura-chip`, `funil-acao-chip`, `funil-acao-desfazer`, `pipeline-summary`, `view-toggle`, `view-toggle-columns|lanes|list`, `funil-search`, `filters-toggle`, `filters-active-count`, `export-csv`, `fila-toggle`, `fila-lista`, `lanes-group-by`, `board-skeleton`, `board-load-error`, `board-item-all`, `board-item`, `board-new`, `board-rename`, `board-remove`, `board-save-current`, `saved-views`, `mini-esteira`, `mini-esteira-barra`.
- Conventional Commits `feat(funil): …`. Todo step "Commit" = `git add` exatamente dos arquivos do bloco **Files** da task (código, spec, story, i18n) e depois o `git commit -m` indicado; nada de `git add -A`. Repo **público**: dados das stories são os fictícios do mockup (único nome real: "Eduardo Schlata").
- Nada de dado de saúde ou pessoal novo no índice; nenhum endpoint novo.

## Review Focus

1. **Nome longo + pílula de SLA + botão de conversa** ("Antônio Carlos Bez de Oliveira Júnior", SLA estourado) → o nome trunca com reticências; a pílula e o botão 24 não encolhem nem saem do cartão. Teste na Task 5 (`truncate` no nome, `shrink-0` na pílula e no botão).
2. **Produção antes do E3 (etapas de reunião ainda no banco)** → a barra do cartão tem 8 segmentos (7 abertas + 1 de ganho), Documentos/Jurídico cheia, Perdido vazia; etapa sem cor pinta `#737373`. Teste na Task 3.
3. **Lead "pelado"** (sem tese, sem valor, sem SDR/Closer, sem tarefa, sem conversa) → "Sem valor", "Sem próximo passo", responsável = IA, sem linha de tese, sem botão de conversa, sem linha de sinais; nenhum "—". Teste na Task 5.
4. **Filtro em produção com anos de leads perdidos** → "N de M" e "Os M leads do funil ficaram de fora" usam o total do quadro sem filtro (fechados ≤ 90 dias), nunca o `funnel` do dashboard (que conta todos os perdidos da história); página aberta já filtrada = sem número. Testes na Task 8 (`totalSemFiltro`) e Task 9 (`sem total mostra só a dica`). (O contraste sobre a coluna continua coberto pelas classes da Task 6 e pelo checador da Task 10.)
5. **1366 e 1280** (PCs da equipe) → a 1366 a busca fica inteira; a 1280 vira lupa e, ao clicar, abre o campo focado; "Última chance 2 · 30%" + 1 alerta + "+ ⋯" cabem em 254 sem cortar o nome. Teste na Task 2 (`buscaCompacta`) e Task 8 (clique na lupa); print a 1280 na Task 10.

---

### Task 1: Decisões antes de codar (não é código)

Sete pontos do mockup não têm dado ou regra no hub, ou acrescentam o que o mockup não desenha (a spec §8.3 só aceita sem perguntar: dado fictício, logo PNG e colunas de reunião até o E3). Levar ao Eduardo **numa mensagem só**, com a recomendação; se ele não responder até a Task 5, seguir a recomendação e listar no corpo do PR para ele confirmar no print (regra das decisões menores, spec §5.3).

- [ ] **Step 1: Mandar as perguntas**

  a. **Fonte do sinal "Closer de apoio" (`user-round-check`).** O índice do funil não diz se o Closer está no lead para a reunião ou para ajudar. Opções: **(A, recomendada, sem backend)** apoio = lead com Closer (`closer_name`) **sem** reunião registrada (`reuniao_registrada_em` vazio) **e** sem tarefa `meeting` aberta (`next_task_kind !== 'meeting'`); motivo pela etapa: etapa aberta → "documentos do contrato", etapa de ganho → "senha do gov.br". (B) campo novo no índice (`closer_apoio`), PR de backend fora desta frente. Avisar junto: se o apoio for dado pelo `closer_id`, o extrato paga o Closer pelo contrato apto; a decisão 4 de 07/12 diz que apoio não gera comissão — este PR não muda nada disso, só mostra o sinal.
  b. **Chip "Últimos 30 dias".** O quadro hoje **não** filtra por data por padrão; o rótulo fixo mentiria. Recomendação: o chip mostra o filtro de criação ativo ("Desde 01/11", "01/11 a 30/11") e, sem filtro de data, "Qualquer data"; clicar abre o painel de filtros. Alternativa: virar preset de 30 dias por padrão (muda o que o quadro mostra: pedir o OK).
  c. **Temperatura e "Aguardando: …"**, que hoje são chips no cartão e não estão na lista de sinais do mockup. Recomendação: temperatura vira sinal `thermometer` neutro com o nível no tooltip ("Temperatura: Quente"); "Aguardando: RG, laudo" entra no tooltip do sinal de documentos.
  d. **"tese · detalhe" no subtítulo** ("Auxílio-acidente · Joinville"; aceite da 6.3). O índice slim não traz cidade nem detalhe. **(A, recomendada, sem backend)** só a tese; (B) tese · cidade do contato (uma linha no `_lead.json.jbuilder` + spec Ruby: PR de backend à parte, antes do P12).
  e. **"95%" e "88%" em Fechado e Documentos.** O `Ramon::CockpitMetrics#conversion` só calcula etapas abertas. **(A, recomendada)** essas colunas mostram só a contagem, como Jurídico e Perdido; (B) estender a conversão às etapas de ganho (backend, PR à parte).
  f. **"0 de 22 leads" e "Os 22 leads do funil ficaram de fora".** O `funnel` do dashboard conta **todos** os leads (`Lead.funil`, inclusive ganhos e perdidos de qualquer data), mas o quadro sem filtro só carrega fechados dos últimos 90 dias: em produção apareceria "0 de 1.480" com o quadro mostrando 300. **(A, recomendada, sem backend)** o `KanbanBoard` guarda o total da última carga **sem filtro e sem quadro** da sessão (`totalSemFiltro`); sem esse número (a página abriu já filtrada), o resumo fica "0 leads · R$ 0" e o cartão central mostra só a dica, sem número. (B) o índice devolve o total sem filtro (backend).
  g. **Gestão dos quadros e paleta da etapa**, que o mockup não desenha: **(recomendado)** faixa de quadros ganha no fim um botão ghost 28 `ellipsis` "Meus quadros" com o menu de hoje (novo, renomear, excluir, salvar no quadro); o ⋯ da etapa mantém a paleta de cor (é por onde a cor da etapa muda). Sem isso, as duas funções somem.

- [ ] **Step 2: Registrar as diferenças que o hub não tem como cobrir (vão no corpo do PR, sem perguntar antes)**
  - Pílula de SLA "respondido" (teal ✓) sai: o mockup só tem "restam" e "estourado".
  - O chip "IA moveu" só tem o robô: a variante ✦ do Assistente (prompt 6.5.4) nasce quando o Assistente existir (P18).
  - "Responder agora", "Agendar follow-up" e "Dossiê 30s" saem do rosto do cartão e voltam no "Mais ações" do **P13** (até lá, a gaveta do lead tem tarefas e o dossiê, e o ícone 24 abre a conversa). P12 e P13 sobem no mesmo deploy (pacote G).

---

### Task 2: Regras puras do cartão e do quadro

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/cartaoLead.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/quadroFunil.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/nextAction.js` (acrescenta `proximoPasso`; `nextActionInfo` **fica** para a `LeadListView` até o P13)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/currency.js` (acrescenta `brlInteiro`)
- Read only: `app/javascript/dashboard/store/modules/leads.js` (`EMPTY_FILTERS` exportado já tem **todas** as chaves, inclusive os atalhos do Centro: é a base do "Limpar filtros" e do `temFiltro`; não criar outra lista)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json`
- Test: `helpers/specs/cartaoLead.spec.js`, `helpers/specs/quadroFunil.spec.js`, `helpers/specs/nextAction.spec.js` (novo), `helpers/specs/currency.spec.js` (existe)

**Interfaces:**
- Consumes: P08a/P08b (opção B, 07/12) — o JSON do lead traz `priority` ∈ `'urgent' | 'high' | 'medium' | 'low' | null` (não há mais `lead_priority_name`) e `chavePrioridade(p)` de `ramon/helpers/prioridade.js` dá a chave nativa `CONVERSATION.PRIORITY.OPTIONS.<P>` (plano P08, Task 3 "Para o P09 e o P12" e Task 8); `prioridadeNoCartao` é o **único** lugar que lê `priority`.
- Produces (usados pelas Tasks 5–9 e pelo **P13**, que importa daqui em vez de criar o `resumoDoLead` dele — P13 Task 1):
  - `responsavelDoLead(lead) -> { ia: true } | { ia: false, nome: string }` — `closer_name || sdr_name` (mesma regra de `leadNaConversa.partesDaLinha`); nenhum → IA.
  - `diasNaEtapa(lead, agora: number) -> number | null` — dias inteiros desde `stage_entered_at`, mínimo 0; `null` sem data ou data inválida.
  - `prioridadeNoCartao(lead) -> { rotulo: string, urgente: boolean } | null` — `priority` `'urgent'` → `{ rotulo: chavePrioridade('urgent'), urgente: true }`, `'high'` → `{ rotulo: chavePrioridade('high'), urgente: false }`, o resto → `null` (Média, Baixa e sem prioridade não aparecem). `rotulo` é chave i18n (como o `rotulo` dos `Sinal`); o cartão faz `t(rotulo)`.
  - `estadoSla(lead, etapas, agora) -> null | { tipo: 'restam' | 'estourado', ms: number }` — lê `lead.sla.due_at` / `lead.sla.replied_at` (objeto `sla` do índice, como o `KanbanColumn` de hoje); só na etapa de entrada (`slaApplies`); sem `lead.sla.due_at` ou com `lead.sla.replied_at` → `null`.
  - `duracaoCurta(ms) -> { n: number, unidade: 'min' | 'h' }` — menos de 60 min → minutos arredondados; senão horas inteiras (`Math.floor`).
  - `closerDeApoio(lead, etapa) -> 'contrato' | 'gov_br' | null` — regra da decisão 1a (A por padrão).
  - `sinaisDoCartao(lead, { etapa, agora }) -> { itens: Sinal[], extra: Sinal[] }`, `Sinal = { chave, icone, numero?: string, perigo?: boolean, rotulo: { key: string, params?: object, plural?: number } }`; ordem fixa: `docs` (`i-lucide-file-check`, "2/5") · `followups` (`i-lucide-history`, "2") · `zapsign` (`i-lucide-pen-line`; `pending` = enviado, `refused` = `perigo: true`) · `contrato` (`i-lucide-badge-check`: ZapSign `signed` ou `contratoLimpoStatus`; o texto do contrato limpo tem prioridade) · `prescricao` (`i-lucide-hourglass`, com os textos `PRESCRIPTION_*` de hoje) · `reuniao` (`i-lucide-users`, se `reuniao_registrada_em`) · `apoio` (`i-lucide-user-round-check`) · `temperatura` (`i-lucide-thermometer`, decisão 1c). `itens` = os 3 primeiros; `extra` = o resto (vira "+N").
  - `proximoPasso(lead, t, agora) -> { texto: string, atrasado: boolean, vazio: boolean }`.
  - `rotuloContagem(n, taxa) -> { texto: string, comTaxa: boolean }`.
  - `alertasDaColuna(leads, { aplicaSla: boolean, agora: number }) -> Array<{ chave: 'prescribing' | 'sla' | 'stalled', icone: string, perigo: boolean, n: number }>` — ordem prescrevendo > SLA > parado, no máximo 2 (regra de hoje).
  - `resumoDoQuadro(leads) -> { n: number, soma: number }` — **todos** os cartões carregados (o mockup soma ganho e perda: "22 leads · R$ 110.400").
  - `buscaCompacta(largura: number) -> boolean` — `largura < 1050`.
  - `temFiltro(filters) -> boolean` — alguma chave de `EMPTY_FILTERS` (store `leads`) com valor verdadeiro em `filters` (busca, responsável, datas, atalhos do Centro…).
  - Sem `totalDoFunil`: o total do "N de M" é o `totalSemFiltro` do `KanbanBoard` (decisão 1f, Task 8).
  - `ESQUELETOS_POR_COLUNA = [3, 2, 3, 2, 2, 2, 2, 1, 1]` (índice da coluna; fora da lista = 1).
  - `brlInteiro(valor) -> string` — `Intl` pt-BR BRL sem centavos ("R$ 7.200"; o separador é `\u00a0`).

- [ ] **Step 1: Escrever os testes** (um `it` por linha; valores do mockup)

```js
// cartaoLead.spec.js
const agora = new Date(2026, 11, 6, 10, 0).getTime();
const aberta = { is_won: false, is_lost: false };
const ganho = { is_won: true, is_lost: false };
it('responsável: Closer antes do SDR; ninguém = IA', () => {
  expect(responsavelDoLead({ sdr_name: 'Larissa Prado', closer_name: 'Bruno Teixeira' })).toEqual({ ia: false, nome: 'Bruno Teixeira' });
  expect(responsavelDoLead({ sdr_name: 'Larissa Prado' })).toEqual({ ia: false, nome: 'Larissa Prado' });
  expect(responsavelDoLead({})).toEqual({ ia: true });
});
it('dias na etapa: 0 no mesmo dia, 3 depois de 3 dias, null sem data', () => {
  expect(diasNaEtapa({ stage_entered_at: new Date(2026, 11, 6, 8).toISOString() }, agora)).toBe(0);
  expect(diasNaEtapa({ stage_entered_at: new Date(2026, 11, 3, 9).toISOString() }, agora)).toBe(3);
  expect(diasNaEtapa({}, agora)).toBeNull();
  expect(diasNaEtapa({ stage_entered_at: 'x' }, agora)).toBeNull();
});
it('prioridade no cartão: só Alta e Urgente, com o rótulo nativo', () => { /* { priority: 'urgent' } → { rotulo: 'CONVERSATION.PRIORITY.OPTIONS.URGENT', urgente: true }; { priority: 'high' } → { rotulo: 'CONVERSATION.PRIORITY.OPTIONS.HIGH', urgente: false }; 'medium'/'low'/null → null */ });
it('SLA: restam 12 min na etapa de entrada; estourado há 2h; some fora da entrada e depois de respondido', () => {
  // etapas = [{ id: 1, position: 1 }, { id: 2, position: 2 }]; lead_stage_id 1, sla.due_at = agora + 12 min → { tipo: 'restam', ms: 720000 }
  // sla.due_at = agora − 2h05 → { tipo: 'estourado', ms: 7500000 }; lead_stage_id 2 → null; sla.replied_at preenchido → null; sem sla → null
});
it('duração curta: 12 min, 59 min, 2h (2h47 vira 2h)', () => {
  expect(duracaoCurta(12 * 60000)).toEqual({ n: 12, unidade: 'min' });
  expect(duracaoCurta(59 * 60000)).toEqual({ n: 59, unidade: 'min' });
  expect(duracaoCurta(167 * 60000)).toEqual({ n: 2, unidade: 'h' });
});
it('closer de apoio (A): Closer sem reunião; motivo pela etapa', () => {
  expect(closerDeApoio({ closer_name: 'Bruno Teixeira' }, aberta)).toBe('contrato');
  expect(closerDeApoio({ closer_name: 'Bruno Teixeira' }, ganho)).toBe('gov_br');
  expect(closerDeApoio({ closer_name: 'Bruno Teixeira', next_task_kind: 'meeting' }, aberta)).toBeNull();
  expect(closerDeApoio({ closer_name: 'Bruno Teixeira', reuniao_registrada_em: '2026-12-05T13:00:00Z' }, aberta)).toBeNull();
  expect(closerDeApoio({ sdr_name: 'Larissa Prado' }, aberta)).toBeNull();
});
it('sinais na ordem do mockup: Rosana = docs 2/5, follow-ups 2', () => {
  const { itens, extra } = sinaisDoCartao({ docs_total: 5, docs_received: 2, follow_up_count: 2 }, { etapa: aberta, agora });
  expect(itens.map(s => [s.chave, s.icone, s.numero])).toEqual([
    ['docs', 'i-lucide-file-check', '2/5'], ['followups', 'i-lucide-history', '2']]);
  expect(extra).toEqual([]);
});
it('sinais: Gilmar = follow-up + teve reunião (sem número)', () => { /* follow_up_count 1 + reuniao_registrada_em → ['followups','reuniao'], reuniao.numero undefined */ });
it('sinais: mais de 3 vira itens(3) + extra', () => { /* docs, followups, zapsign pending, prescrição, reunião → itens 3, extra 2 */ });
it('sinais: ZapSign pending = enviado; refused = perigo; signed vira contrato', () => { /* chaves e perigo */ });
it('sinais: "Aguardando" entra no rótulo dos documentos', () => { /* pendencias_docs ['RG'] → rotulo de docs carrega o item */ });
it('sinais: lead sem nada → itens e extra vazios', () => { expect(sinaisDoCartao({}, { etapa: aberta, agora })).toEqual({ itens: [], extra: [] }); });
```

```js
// nextAction.spec.js — proximoPasso (t = (k, p) => `${k}|${JSON.stringify(p ?? {})}` para ver chave e parâmetros)
const agora = new Date(2026, 11, 6, 10, 0).getTime();
it('tarefa futura: "Retomar 09/12"', () => {
  const r = proximoPasso({ next_task_title: 'Retomar', next_task_due_at: new Date(2026, 11, 9, 9).toISOString() }, t, agora);
  expect(r).toEqual({ texto: 'Retomar 09/12', atrasado: false, vazio: false });
});
it('vencida: sufixo "· atrasado" pela chave PASSO_ATRASADO', () => {
  const r = proximoPasso({ next_task_title: 'Retomar', next_task_due_at: new Date(2026, 11, 5, 9).toISOString() }, t, agora);
  expect(r.atrasado).toBe(true);
  expect(r.texto).toBe('RAMON.KANBAN.CARD.PASSO_ATRASADO|{"passo":"Retomar 05/12"}');
});
it('reunião marcada: data, hora e primeiro nome do Closer', () => {
  const r = proximoPasso({ next_task_kind: 'meeting', next_task_due_at: new Date(2026, 11, 10, 14, 0).toISOString(), closer_name: 'Bruno Teixeira' }, t, agora);
  expect(r.texto).toBe('RAMON.KANBAN.CARD.PASSO_REUNIAO|{"data":"10/12","hora":"14h","closer":"Bruno"}');
});
it('reunião às 14h30 → hora "14h30"; sem Closer → PASSO_REUNIAO_SO', () => {});
it('reunião que passou sem registro também fica atrasada', () => {});
it('tarefa sem data: só o título ("Assinatura no ZapSign")', () => {});
it('sem tarefa: vazio, com SEM_PROXIMO_PASSO', () => {
  expect(proximoPasso({}, t, agora)).toEqual({ texto: 'RAMON.KANBAN.CARD.SEM_PROXIMO_PASSO|{}', atrasado: false, vazio: true });
});
```

`data` e `hora` são formatação pt-BR montada em `proximoPasso`, como o "dd/MM" de hoje (não são chave i18n): `hora` = `${getHours()}h` na hora cheia, `${getHours()}h${mm}` com minutos ("14h", "14h30"); `closer` = primeiro nome de `closer_name`.

```js
// quadroFunil.spec.js
it('contagem · conversão: "4 · 62%"; 0 leads e etapa sem taxa = só a contagem', () => {
  expect(rotuloContagem(4, 62)).toEqual({ texto: '4 · 62%', comTaxa: true });
  expect(rotuloContagem(0, 72)).toEqual({ texto: '0', comTaxa: false });
  expect(rotuloContagem(1, null)).toEqual({ texto: '1', comTaxa: false });
});
it('alertas: prescrevendo > SLA > parado, no máximo 2, com a contagem de leads', () => { /* 1 prescrevendo, 2 fora do SLA, 1 parado → [prescribing n1, sla n2] */ });
it('alertas: fora da etapa de entrada não conta SLA', () => { /* aplicaSla false → sem 'sla' */ });
it('resumo do quadro soma todos os cartões, inclusive ganho e perda', () => {
  expect(resumoDoQuadro([{ value: 4800 }, { value: null }, { value: '7200' }])).toEqual({ n: 3, soma: 12000 });
});
it('busca compacta abaixo de 1050 de área (1280 de tela); inteira a 1366', () => {
  expect(buscaCompacta(1049)).toBe(true);
  expect(buscaCompacta(1050)).toBe(false);
  expect(buscaCompacta(1088)).toBe(false);
});
it('temFiltro: busca, responsável ou atalho do Centro contam; tudo vazio não', () => {
  expect(temFiltro(EMPTY_FILTERS)).toBe(false);
  expect(temFiltro({ ...EMPTY_FILTERS, q: 'Kowalski' })).toBe(true);
  expect(temFiltro({ ...EMPTY_FILTERS, agentId: 3 })).toBe(true);
  expect(temFiltro({ ...EMPTY_FILTERS, overdueTask: true })).toBe(true);
});

// currency.spec.js (acrescentar)
it('brlInteiro sem centavos', () => { expect(brlInteiro(7200)).toBe('R$\u00a07.200'); expect(brlInteiro(0)).toBe('R$\u00a00'); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cartaoLead.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/quadroFunil.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/nextAction.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/currency.spec.js`
Expected: FAIL (`cartaoLead.js`/`quadroFunil.js` não existem; `proximoPasso`/`brlInteiro` não exportados).

- [ ] **Step 3: Implementar** as funções da seção Interfaces nos arquivos listados. `estadoSla` e a conta de alertas reaproveitam `slaApplies` e `prescriptionInfo` (não duplicar a regra). Data "dd/MM" com `toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })`. O `EMPTY_FILTERS` local do `SavedViews.vue` (subconjunto, sem os atalhos do Centro) fica como está: não é o mesmo conceito do "Limpar filtros".

- [ ] **Step 4: Chaves i18n** (en em inglês; pt_BR exatamente assim):

| Chave | pt_BR |
|---|---|
| `RAMON.KANBAN.CARD.SEM_VALOR` | `Sem valor` |
| `RAMON.KANBAN.CARD.AGE_NOW` | `agora` |
| `RAMON.KANBAN.CARD.AGE_TIP` | `Tempo nesta etapa` |
| `RAMON.KANBAN.CARD.RESPONSAVEL` | `Responsável: {nome}` |
| `RAMON.KANBAN.CARD.RESPONSAVEL_IA` | `Responsável: IA` |
| `RAMON.KANBAN.CARD.ABRIR_CONVERSA` | `Abrir conversa com {nome}` |
| `RAMON.KANBAN.CARD.SEM_PROXIMO_PASSO` | `Sem próximo passo` |
| `RAMON.KANBAN.CARD.PASSO_ATRASADO` | `{passo} · atrasado` |
| `RAMON.KANBAN.CARD.PASSO_REUNIAO` | `Reunião {data} {hora} · {closer}` |
| `RAMON.KANBAN.CARD.PASSO_REUNIAO_SO` | `Reunião {data} {hora}` |
| `RAMON.KANBAN.CARD.PRIORIDADE` | `Prioridade: {nome}` |
| `RAMON.KANBAN.CARD.SINAL_REUNIAO` | `Teve reunião (registrada em {data})` |
| `RAMON.KANBAN.CARD.SINAL_APOIO_CONTRATO` | `Closer atribuído para ajudar com os documentos do contrato` |
| `RAMON.KANBAN.CARD.SINAL_APOIO_GOVBR` | `Closer atribuído para ajudar com a senha do gov.br` |
| `RAMON.KANBAN.CARD.SINAL_ZAPSIGN_ENVIADO` | `Contrato enviado no ZapSign` |
| `RAMON.KANBAN.CARD.SINAL_TEMPERATURA` | `Temperatura: {nivel}` |
| `RAMON.KANBAN.CARD.DURACAO_MIN` | `{n} min` |
| `RAMON.KANBAN.CARD.DURACAO_H` | `{n}h` |
| `RAMON.KANBAN.SLA.HA` | `há {tempo}` |
| `RAMON.FUNIL_AUTO.IA_MOVEU_CURTO` | `IA moveu ·` |

Reusadas sem mudar: `KANBAN.CARD.AGE` ("{days}d"), `DOCS.CARD_TITLE`, `FOLLOW_UP.CARD_TITLE*`, `ZAPSIGN.SEAL_*`, `CONTRATO.*`, `KANBAN.CARD.PRESCRIPTION_*`, `FUNIL_AUTO.AGUARDANDO`, `FUNIL_AUTO.TEMPERATURA.*`, `FUNIL_AUTO.DESFAZER`, `KANBAN.SLA.REMAINING` ("SLA · restam {time}"), `KANBAN.SLA.OVERDUE_SINCE` ("SLA estourado há {time}").

- [ ] **Step 5: Rodar e ver passar** (mesmo comando do Step 2 + `helpers/specs/equipeI18n.spec.js`). Expected: PASS.

- [ ] **Step 6: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers
git add app/javascript/dashboard/routes/dashboard/ramon/helpers app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(funil): regras puras do cartão e do quadro"
```

---

### Task 3: `MiniEsteira` por `is_won`, na cor da etapa (D6)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js` (acrescenta `segmentosDaEsteira`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/MiniEsteira.vue`
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (classe `.ramon-prog`)
- Test: `components/lead/specs/MiniEsteira.spec.js`, `helpers/specs/stage.spec.js` (criar se não existir)

**Interfaces:**
- Produces: `segmentosDaEsteira(stages, currentId) -> { total: number, feitos: number, cor: string }` — `total` = nº de etapas abertas (nem `is_won` nem `is_lost`) + 1 se existir etapa de ganho; `feitos`: etapa atual aberta = posição dela entre as abertas ordenadas por `position` (1-based); atual de ganho = `total` (cheia); atual de perda ou ausente = 0. `cor` = `color` da etapa atual ou `DEFAULT_STAGE_COLOR`. Props do `MiniEsteira` não mudam (`stages`, `currentId`): o `LeadPanelBody` continua chamando igual e também passa a mostrar a cor da etapa (entra no `comparar` do pacote).

- [ ] **Step 1: Testes**

```js
// stage.spec.js
const D2 = [ // Desenho 2 (depois do E2): 5 abertas + 3 de ganho + perda
  { id: 1, position: 1, color: '#737373' }, { id: 2, position: 2, color: '#0EA5E9' },
  { id: 3, position: 3, color: '#F59E0B' }, { id: 4, position: 4, color: '#8B5CF6' },
  { id: 5, position: 5, color: '#F97316' }, { id: 6, position: 6, is_won: true, color: '#14B8A6' },
  { id: 7, position: 7, is_won: true, color: '#D946EF' }, { id: 8, position: 8, is_won: true, color: '#0F766E' },
  { id: 9, position: 9, is_lost: true, color: '#E5484D' },
];
it('Desenho 2: 6 segmentos; Proposta = 3 feitos na cor âmbar', () => {
  expect(segmentosDaEsteira(D2, 3)).toEqual({ total: 6, feitos: 3, cor: '#F59E0B' });
});
it('ganho (Fechado, Documentos, Jurídico) = cheia; Perdido = vazia', () => {
  expect(segmentosDaEsteira(D2, 7).feitos).toBe(6);
  expect(segmentosDaEsteira(D2, 8).feitos).toBe(6);
  expect(segmentosDaEsteira(D2, 9).feitos).toBe(0);
});
it('antes do E3 (2 etapas de reunião no banco): 8 segmentos; antes do E2: 7', () => {
  // D2 + { id: 10, position: 2.5 } + { id: 11, position: 2.6 } (abertas) → total 8
  // o mesmo sem a etapa 4 (Assinatura) → total 7
});
it('sem etapa de ganho: só as abertas; etapa sem cor = #737373; atual desconhecida = 0', () => {});
```

```js
// MiniEsteira.spec.js — reescrever os 2 testes de hoje (o "bronze/bg-n-blue-9" sai)
it('desenha total segmentos e pinta os feitos com a cor da etapa atual', () => {
  const w = mount(MiniEsteira, { props: { stages: D2, currentId: 2 } });
  const barras = w.findAll('[data-testid="mini-esteira-barra"]');
  expect(barras).toHaveLength(6);
  expect(barras[1].attributes('style')).toContain('background-color: rgb(14, 165, 233)');
  expect(barras[2].attributes('style') ?? '').not.toContain('background-color');
  expect(barras[2].classes()).toContain('bg-n-sunken');
});
it('tem rótulo acessível "Etapa 3 de 6"', () => { /* role="img" + aria-label */ });
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/MiniEsteira.spec.js` → FAIL.

- [ ] **Step 3: Implementar.** `MiniEsteira`: `<div class="ramon-prog" data-testid="mini-esteira" role="img" :aria-label>` com `total` `<i data-testid="mini-esteira-barra">`; feito = `:style="{ backgroundColor: cor }"`, resto = `bg-n-sunken`. Em `_ramon-brand.scss`, CSS puro (sem `color-mix` por segmento):

```scss
/* Barra do cartão do funil (D6): 4 de altura, raio pílula, gap 2, recortes em "›" de 3 px */
.ramon-prog { display: flex; gap: 2px; height: 4px; border-radius: 9999px; overflow: hidden; }
.ramon-prog > i { flex: 1; clip-path: polygon(0 0, calc(100% - 3px) 0, 100% 50%, calc(100% - 3px) 100%, 0 100%, 3px 50%); margin-right: -3px; }
.ramon-prog > i:first-child { clip-path: polygon(0 0, calc(100% - 3px) 0, 100% 50%, calc(100% - 3px) 100%, 0 100%); }
.ramon-prog > i:last-child { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 3px 50%); margin-right: 0; }
```

- [ ] **Step 4: Rodar e ver passar** (mesmo comando + `components/lead/specs/LeadPanelBody.spec.js`, que só procura o componente pelo nome). Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(funil): barra do cartão por is_won na cor da etapa"`.

---

### Task 4: Um relógio só para o quadro

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/composables/useRelogio.js`
- Modify: `KanbanBoard.vue` (chama `provideRelogio()` no setup), `LeadCard.vue:160-169` e `KanbanColumn.vue:91-99` (saem os `setInterval`; usam `useRelogio()`)
- Test: `composables/specs/useRelogio.spec.js`, `components/kanban/specs/LeadCard.spec.js`, `KanbanColumn.spec.js`

**Interfaces:**
- Produces: `provideRelogio(intervaloMs = 30000) -> Ref<number>` (um `setInterval` só, limpo no `onUnmounted` do provedor); `useRelogio() -> Ref<number>` (sem provedor: `ref(Date.now())` parado — testes e telas fora do quadro).
- `LeadCard` e `KanbanColumn` leem `agora.value` e passam para `estadoSla`, `diasNaEtapa`, `proximoPasso`, `alertasDaColuna`.

- [ ] **Step 1: Testes**

```js
// useRelogio.spec.js (vi.useFakeTimers)
it('um provedor, vários leitores, um setInterval só, que anda a cada 30 s', async () => {
  const spy = vi.spyOn(globalThis, 'setInterval');
  // Host: provideRelogio(); 3 filhos com useRelogio() mostram agora.value
  // montar → spy chamado 1 vez com 30000; vi.advanceTimersByTime(30000) → os 3 filhos mostram o valor novo
});
it('desmontar o provedor limpa o intervalo', () => { /* spy em clearInterval chamado 1 vez */ });
it('sem provedor devolve a hora fixa (não cria intervalo)', () => {});

// LeadCard.spec.js / KanbanColumn.spec.js (acrescentar)
it('o cartão não cria setInterval', () => {
  const spy = vi.spyOn(globalThis, 'setInterval');
  mount(LeadCard, { props: { lead } });
  expect(spy).not.toHaveBeenCalled();
});
it('a coluna não cria setInterval', () => { /* idem com KanbanColumn */ });
```

- [ ] **Step 2: Rodar e ver falhar**; **Step 3: Implementar** (`provide`/`inject` com um `Symbol`); **Step 4: Rodar e ver passar**:

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useRelogio.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadCard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js`
Expected: PASS (os testes de SLA do cartão e da coluna que dependiam do relógio continuam verdes: eles usam `vi.setSystemTime` antes de montar).

- [ ] **Step 5: Commit** — `git commit -m "perf(funil): um relógio compartilhado no lugar de um setInterval por cartão"`.

---

### Task 5: Cartão de 4 linhas (`LeadCard.vue:282-519`)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadCard.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`FILETE_RISCO = { perigo: 'shadow-[inset_3px_0_0_rgb(var(--ramon-perigo-texto)),0_1px_2px_rgba(16,24,40,.05)] dark:shadow-[inset_3px_0_0_rgb(var(--ramon-perigo-texto))]', alerta: <o mesmo com --ramon-atencao-texto> }` — já traz a sombra xs: o cartão com risco usa `FILETE_RISCO.x` **no lugar** de `SOMBRA_XS`, nunca os dois, porque duas `shadow-[…]` não se somam no Tailwind; o P13 cria o `FILETE_CELULA` sem a sombra para a Lista)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue` (dados do mockup + Variant `funil`)
- Test: `components/kanban/specs/LeadCard.spec.js`

**Interfaces:**
- Consumes: Task 2 (`responsavelDoLead`, `diasNaEtapa`, `prioridadeNoCartao`, `estadoSla`, `duracaoCurta`, `sinaisDoCartao`, `proximoPasso`, `brlInteiro`), Task 3 (`MiniEsteira`), Task 4 (`useRelogio`); P01: `<AvatarIniciais :nome :tamanho="24|20" :tipo="'pessoa'|'ia'">`, `ANEL`, `SOMBRA_XS`, `TOM.amber`/`TOM.ruby`.
- Produces: props `lead`, `focused`, `selectable`, `selected` (iguais) + **`lote: Boolean`** (há seleção ativa no quadro: checkbox sempre à vista; é o nome que o P13 usa em todo o plano dele); emits iguais (`openConversation`, `openLead`, `openDossie`, `toggleSelect`; `openDossie` fica declarado para o P13 religar no "Mais ações"). O P13 põe a barra `.lc-acoes` por cima; este cartão deixa o nome com `pe-0` para o P13 trocar por `pe-[84px]` no hover.

**Anatomia (valores exatos, mockup `funil.html` `.lc*`):**
- Raiz: `group relative cursor-pointer rounded-xl border border-n-weak bg-n-solid-1 p-3` + (`FILETE_RISCO.x` se houver risco, senão `SOMBRA_XS`) + `hover:border-n-strong` + `transition-colors`; foco do j/k (`focused`) = `ANEL` (a constante não aceita prefixo `focus-within:`; o `tabindex` e o foco por Tab do cartão chegam com o P13). Sai o `active:scale-[0.97]` e o `mb-1.5` (o espaço é o gap 8 do corpo da coluna). Risco = `FILETE_RISCO.perigo` (prescrevendo, apodrecido > 2× `stalled_after_days`, SLA estourado) ou `FILETE_RISCO.alerta` (parado): `inset 3px 0 0` na cor `--rh-danger-fg`/`--rh-warning-fg` (não mexe no layout; sai o `border-l-4`).
- **Linha 1** (`flex items-start gap-2.5`): caixa 24 (`relative size-6 shrink-0 mt-0.5`) com `<AvatarIniciais :nome="lead.name" :tamanho="24" tipo="pessoa" aria-hidden="true" />` (o nome já está no texto) e, por cima, o checkbox de lote (`absolute inset-1`, 16, raio 4, borda 1,5 `border-n-strong`, `bg-n-solid-1`; marcado = `bg-n-brand border-n-brand` + `i-lucide-check` 10 branco; `data-testid="select-toggle"`, `@click.stop`) que aparece no `group-hover`/`group-focus-within` e **sempre** com `lote` ou `selected` (o avatar fica `invisible` nesses casos). No clone do arraste o checkbox some e o avatar volta: o clone é o **invólucro** `ramon-drag-item` (Task 7), ancestral do cartão, então a variante é `[.ramon-drag-lift_&]:!hidden` no checkbox e `[.ramon-drag-lift_&]:!visible` no avatar (não `group-[…]`, que exigiria a classe no próprio cartão). Coluna do meio `min-w-0 flex-1`: nome `text-[13px] leading-5 font-semibold text-n-slate-12 truncate` dentro do `button` `lead-card-body` + pílula de SLA ao lado (gap 6) + subtítulo `text-xs text-n-slate-10 truncate` = `thesis_name` (sem tese: a linha não aparece). Direita: `Button` ghost slate 24 (`size-6 rounded-md`, `-mt-0.5 -me-1`) com `i-lucide-message-square` 16 `text-n-slate-10`, `data-testid="open-conversation"`, `aria-label`/`title` = `ABRIR_CONVERSA`, `@click.stop` → `openConversation(conversation_id)`; só com `conversation_id`.
- **Pílula de SLA** (`sla-pill`): `inline-flex items-center gap-[3px] h-[18px] px-[5px] rounded-md shrink-0 text-[11px] font-medium font-mono tabular-nums leading-none` + `i-lucide-timer` 12; `restam` = fundo/texto de atenção (`TOM.amber` do P01), texto `DURACAO_*` ("12 min"), `title` = `SLA.REMAINING`; `estourado` = `TOM.ruby`, texto `SLA.HA` ("há 2h"), `title` = `SLA.OVERDUE_SINCE`.
- **Linha 2** (`flex items-center gap-2 mt-2.5 h-5`): valor `flex-1 font-mono tabular-nums text-[13px] leading-5 font-semibold text-n-slate-12` = `brlInteiro(value)` ("R$ 7.200", `lead-value`) ou "Sem valor" `flex-1 text-xs text-n-slate-10` em Geist (o mesmo `lead-value`); tempo `inline-flex items-center gap-1 font-mono tabular-nums text-xs text-n-slate-10` com `i-lucide-clock` 12 + `AGE` ("3d") ou `AGE_NOW` ("agora"), `title` = `AGE_TIP`, `data-testid="stage-age"`; avatar do **responsável** 20: `<span data-testid="lead-responsavel" role="img" :aria-label :title>` (= `RESPONSAVEL` com o nome / `RESPONSAVEL_IA`) envolvendo `<AvatarIniciais :tamanho="20" aria-hidden="true">` com `tipo="ia"` e `:nome="t('RAMON.KANBAN.CARD.RESPONSAVEL_IA')"` (quadrado petróleo com robô) ou `tipo="pessoa"` e `:nome="responsavel.nome"` (iniciais D21). O rótulo fica no invólucro porque o `AvatarIniciais` usa o `nome` para as iniciais **e** para o `aria-label` (passar "Responsável: Bruno Teixeira" daria "RT"). Saem as siglas `owner-sdr`/`owner-closer`.
- **Linha 3** (`flex items-center gap-1.5 mt-2 text-xs leading-4`): `i-lucide-calendar` 12 + `proximoPasso().texto` em `truncate`; normal `text-n-slate-10`; `atrasado` = `text-[rgb(var(--ramon-perigo-texto))]` (texto e ícone); `data-testid` = `next-action` ou, quando `vazio`, `no-next-action` (texto "Sem próximo passo" em `text-n-slate-10`, sem vermelho: some a regra "sem próxima ação" em ruby).
- **Sinais** (`flex items-center gap-2.5 mt-2 h-5`, só quando há algum): 1º a prioridade (`data-testid="sinal-prioridade"`, `inline-flex items-center gap-[5px] text-[11px] font-medium text-n-slate-11` em Geist: bolinha 6 `bg-[rgb(var(--ramon-perigo-texto))]` quando `urgente`, senão `bg-[rgb(var(--ramon-atencao-texto))]`, + `t(rotulo)` ("Urgente"/"Alta", chave nativa `CONVERSATION.PRIORITY.OPTIONS.*`); `title` = `t('RAMON.KANBAN.CARD.PRIORIDADE', { nome: t(rotulo) })`); depois `itens` (`inline-flex items-center gap-[3px]`, ícone 14 `text-n-slate-10` — `perigo` = `text-[rgb(var(--ramon-perigo-texto))]` —, número `text-[11px] font-medium font-mono tabular-nums text-n-slate-11`; `title` e `aria-label` = rótulo; testids `docs-badge`, `follow-up-badge`, `zapsign-seal`, `contrato-limpo-badge`, `prescription-badge`, `sinal-reuniao`, `sinal-apoio`, `temperatura-chip`); `extra` = "+N" (`data-testid="sinais-mais"`, mesmo estilo do número, `title` = rótulos do extra juntos por " · "); por último "IA moveu · Desfazer" (`funil-acao-chip`): chip neutro `inline-flex items-center gap-[5px] h-5 px-1.5 rounded-md bg-n-sunken text-xs font-medium text-n-slate-11` com o quadrado da IA de 12 (`AVATAR_IA` do P01 + `size-3 !rounded-[3px] inline-grid place-items-center` com `<span class="i-lucide-bot size-[62%]" />`; o `AvatarIniciais` não tem 12) + `IA_MOVEU_CURTO` + link `Desfazer` (`funil-acao-desfazer`, `text-n-blue-11 hover:underline`, `@click.stop`, desabilitado enquanto desfaz); `title` = `IA_MOVEU` com o texto da ação. Sai o iris/✨.
- **Linha 4** (`mt-2.5`): `<MiniEsteira :stages :current-id="lead.lead_stage_id" />`.
- Sai do rosto: linha de ações (`sla-respond-now`, `TaskBellMenu`, `open-dossie`) e o chip "Aguardando" (vai para o tooltip de docs) — Task 1, Step 2.

- [ ] **Step 1: Atualizar e escrever os testes** em `LeadCard.spec.js` (os de hoje sobre "—", siglas, cores de próxima ação, `sla-respond-now`, `open-dossie` e pílula "respondido" são **substituídos** por estes; os de seleção, risco, SLA na etapa de entrada e follow-up continuam com as asserções novas):

```js
it('valor inteiro em mono: "R$ 7.200"', () => { /* lead-value text 'R$\u00a07.200', classes font-mono */ });
it('sem valor: "Sem valor" em Geist e nenhum "—" no cartão', () => {
  const w = mount(LeadCard, { props: { lead: { ...lead, value: null } }, ...opts });
  expect(w.find('[data-testid="lead-value"]').text()).toBe('Sem valor');
  expect(w.text()).not.toContain('—');
});
it('lead pelado: IA responsável, "Sem próximo passo", sem tese, sem conversa, sem sinais', () => {
  // lead = { id, name, lead_stage_id: 1 } → lead-responsavel aria-label 'Responsável: IA',
  // no-next-action 'Sem próximo passo', sem open-conversation, sem sinal-*, sem 'sinais-mais'
});
it('"agora" com menos de 1 dia e "3d" com 3 dias', () => {});
it('próximo passo atrasado em vermelho com "· atrasado"', () => { /* next-action classes text-[rgb(var(--ramon-perigo-texto))], texto termina com '· atrasado' */ });
it('reunião como próximo passo: "Reunião 10/12 14h · Bruno"', () => { /* vi.setSystemTime(2026-12-06 10h) */ });
it('prioridade Urgente como 1º sinal; Média não aparece', () => {});
it('no máximo 3 ícones + "+N"', () => { /* 5 sinais → 3 ícones + sinais-mais '+2' */ });
it('Closer de apoio mostra user-round-check com o motivo no title', () => {});
it('nome longo trunca; pílula de SLA e botão de conversa não encolhem', () => {
  // nome 'Antônio Carlos Bez de Oliveira Júnior' → p do nome tem 'truncate'; sla-pill e open-conversation têm 'shrink-0'
});
it('pílula de SLA: "12 min" restando e "há 2h" estourado; respondido não mostra pílula', () => {});
it('checkbox de lote: sempre visível com lote, só no hover sem lote; some no clone do arraste', () => {
  // lote false → select-toggle tem 'hidden group-hover:grid'; lote true → tem 'grid' e o avatar 'invisible'
  // nos dois casos o select-toggle tem '[.ramon-drag-lift_&]:!hidden'
});
it('responsável: rótulo no invólucro, iniciais do nome puro', () => {
  // closer_name 'Bruno Teixeira' → lead-responsavel aria-label 'Responsável: Bruno Teixeira'; o AvatarIniciais dentro recebe nome 'Bruno Teixeira'
});
it('ícone de conversa emite openConversation sem abrir o lead', () => {});
it('filete de risco por box-shadow no lugar da sombra xs, sem border-l-4', () => {
  // lead prescrevendo → raiz tem as classes de FILETE_RISCO.perigo e não tem as de SOMBRA_XS; sem 'border-l-4'
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/LeadCard.spec.js` → FAIL.

- [ ] **Step 3: Implementar o template e o script** com os valores da Anatomia; o script só chama as funções da Task 2 (nenhuma regra nova no componente).

- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Expected: PASS.

- [ ] **Step 5: Story — dados do mockup e Variant `funil`.** Em `Funil.story.vue`, trocar `STAGES`/`LEADS` pelos do `funil.html` (`ETAPAS`, linhas 270–312), mantendo as Variants que existem (a `Colunas` passa a ser o `funil-claro.png` sem o arrasto: o P13 confere isso na Task 1 dele):
  - `ui_settings.ramon_lead_boards` vira os 4 quadros do mockup, nesta ordem: Auxílio-acidente, Isenção de IR, Trabalhista (`filters: { agentId: <id do Bruno>, q: 'Kowalski' }`, usado pelo `vazio-filtro` da Task 9), BPC/LOAS (os outros com `filters: {}`); o `responder` do `window.axios` devolve `payload: []` quando `config.params.q` vem preenchido.
  - 9 etapas do Desenho 2 com os labels e as cores da §5.5 (`fase-novo` #737373 · `fase-qualificacao` #0EA5E9 · Proposta = `fase-negociacao` #F59E0B · `fase-assinatura` #8B5CF6 · `fase-ultima-chance` #F97316 · `fase-fechado` #14B8A6 `is_won` · `fase-documentos` #D946EF `is_won` · `fase-juridico` #0F766E `is_won` · Perdido #E5484D `is_lost`); `stalled_after_days: 3` em Qualificação.
  - 22 leads com nome, `thesis_name` (a parte antes do " · "), `value` (`null` = "Sem valor"), `stage_entered_at` pelo `d`, responsável (`'IA'` = sem SDR/Closer; Larissa Prado = SDR; Bruno Teixeira = Closer; Eduardo Schlata e Camila Duarte = Closer), próximo passo relativo a hoje (atrasados no passado), Sérgio Wagner com tarefa `meeting` daqui a 4 dias às 14h e Closer Bruno, SLA do Cleber (+12 min) e do Osmar (−2h05), `priority: 'high'` na Rosana e `priority: 'urgent'` no Osmar (campo do P08a), docs/follow-ups/ZapSign `pending` (Ivone)/`signed` (Edson)/`reuniao_registrada_em` (Gilmar)/Closer sem reunião (Luciana em Assinatura, Terezinha em Documentos)/prescrição (Marcos: `dcb_em` de 6 anos atrás + `benefit_monthly_value`)/`stalled` (Valdir)/`funil_acao` (Patrícia).
  - Dashboard falso (`ramonDashboard`) com `conversion` só das abertas: Novo 62, Qualificação 48, Proposta 58, Assinatura 72, Última chance 30 (`entered > 0`); `funnel` com as contagens (soma 22).
  - Variant **`funil`** (wrapper `h-screen flex flex-col bg-n-background`): depois de montar (2 s, como as Variants de hoje), clonar o **invólucro** `.ramon-drag-item` da Jéssica Kowalski, pôr no clone `ramon-drag-lift sortable-fallback fixed z-50` com a largura do original, anexar ao `body` (como o `fallbackOnBody`), posicionar sobre a fronteira Novo → Qualificação (left = coluna de Qualificação − 64, top = logo abaixo do 1º cartão de Qualificação − 30) e pôr `ramon-drag-vaga` no original: é o DOM do arrasto real (Task 7). Esta Variant só fica de pé depois da Task 7; até lá o Step 6 confere os cartões na Variant `Colunas`.

- [ ] **Step 6: Aceite contra os prints (cartão).** Subir o harness (Task 10, Step 1) e fotografar `?s=Funil&v=Colunas` e `&tema=dark` a **1162×856**; comparar com `funil-claro.png` / `funil-escuro.png` recortados em x 278, y 44 (mesma região). Conferir, cartão a cartão: iniciais 24 + nome 13/600 + tese 12; linha 2 valor ou "Sem valor" + relógio + dias + responsável 20 (IA quadrado petróleo); linha 3 (Osmar e Valdir em vermelho com "· atrasado"; Sérgio "Reunião … · Bruno"); sinais só quando há (Rosana "● Alta 2/5 ⟲2"; Gilmar ⟲1 + users; Luciana e Terezinha com `user-round-check`; Osmar "● Urgente"); barra de 6 na cor da etapa; filete do Osmar/Marcos (perigo) e do Valdir (alerta); nenhum "—".

- [ ] **Step 7: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadCard.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js
git commit -m "feat(funil): cartão de 4 linhas no padrão LiderHub"
```

---

### Task 6: Coluna — cabeçalho, rodapé, vazia, recolhida e menu da etapa

**Files:**
- Modify: `components/kanban/KanbanColumn.vue` (todo o template; `:161-320`)
- Modify: `components/kanban/StageHeaderMenu.vue` (prop `editable`, item "Recolher coluna", ícones, toggle `ellipsis`)
- Modify: `components/kanban/NewLeadModal.vue` (prop `stageId`)
- Modify: `components/kanban/KanbanBoard.vue` (passa as props novas; `newLead` com a etapa; `modoSoma`), `components/kanban/SwimlaneBoard.vue` + `SwimlaneCell.vue` (só o repasse de `lote` ao cartão) e `pages/Funil.vue` (abre o modal com a etapa)
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `specs/KanbanColumn.spec.js`, `specs/StageHeaderMenu.spec.js`, `specs/NewLeadModal.spec.js`, `specs/KanbanBoard.spec.js`

**Interfaces:**
- Consumes: Task 2 (`rotuloContagem`, `alertasDaColuna`), Task 4 (`useRelogio`), `formatBrl` (com centavos, "R$ 43.200,00").
- Produces:
  - `KanbanColumn` props novas: `quadroTemLeads: Boolean` (há leads em outra coluna: liga o tracejado), `modoSoma: 'soma' | 'ponderado'` (default `'soma'`), `carregando: Boolean` e `indice: Number` (Task 9), `lote: Boolean` (repasse ao cartão: `selectedLeadIds.length > 0`; mesmo nome que o P13 usa; `SwimlaneCell` recebe e repassa igual). `editable` continua só para renomear/cor/tipo/remover e arrastar a coluna. Emits novos: `novoLead(stageId)`, `trocarSoma(modo)`.
  - `StageHeaderMenu` prop `editable: Boolean` (default `false`) e emit `collapse`; o toggle aparece **para todos**; sem `editable` o menu só tem "Recolher coluna".
  - `NewLeadModal` prop `stageId: Number` (default `null` = 1ª etapa, como hoje).
  - `KanbanBoard` emit `newLead(stageId | null)` (sai o `'new-lead'`); `Funil.vue` guarda a etapa e passa `:stage-id`.

**Valores (mockup `.col*`, `#recolhida`, `#vazio`):**
- Raiz: `flex flex-col w-[280px] max-h-full shrink-0 rounded-xl ramon-column border border-n-weak px-2 overflow-hidden`. Sai o filete `h-0.5` e a pílula `.ramon-stage-pill` do nome.
- Cabeçalho `flex items-center gap-2 h-11 px-1 shrink-0`: bolinha `size-2 rounded-full shrink-0` (`:style` cor da etapa) · nome `text-[13px] leading-5 font-semibold text-n-slate-12 truncate min-w-0 stage-drag-handle` (`cursor-grab` só com `editable`) · contagem `stage-count` `font-mono tabular-nums text-[13px] leading-5 text-n-slate-11 whitespace-nowrap` = `rotuloContagem(n, conversionRate).texto`, `title` = `CONVERSION_TIP` só com `comTaxa` · espaçador `flex-1 -ms-2` (não gasta gap) · alertas `column-alert-*`: `inline-flex items-center gap-[3px] text-xs font-medium font-mono tabular-nums whitespace-nowrap` com ícone 14 (`i-lucide-hourglass` / `i-lucide-timer` perigo `text-[rgb(var(--ramon-perigo-texto))]`; `i-lucide-clock` atenção) + `n`; `title` e `aria-label` = `ALERTA_PRESCREVENDO` / `ALERTA_SLA` / `ALERTA_PARADO` · botões `flex -me-1` (gap 0): `Button` xs slate ghost 24 `i-lucide-plus` (ícone 14) `data-testid="stage-new-lead"`, `aria-label`/`title` = `NOVO_LEAD` → `novoLead(stage.id)`; `StageHeaderMenu` (toggle ghost 24 `i-lucide-ellipsis` 14, `stage-menu-toggle`, `aria-label` = `OPCOES`, aberto = `bg-n-alpha-2`).
- Corpo: `Draggable` `flex flex-col gap-2 flex-1 min-h-[120px] overflow-y-auto overflow-x-hidden -mx-1 px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`. Coluna vazia **com** `quadroTemLeads`: no slot `#footer` do `Draggable` (continua alvo de soltura), `column-empty`: `flex flex-col items-center justify-center gap-1.5 min-h-[120px] px-3 py-4 border border-dashed border-n-strong rounded-[10px] text-center text-xs leading-4 text-n-slate-11` com `i-lucide-hand` 16 `text-n-slate-10` + `COLUMN.VAZIA`. Vazia **sem** leads no quadro (filtro sem resultado): só o fundo.
- Rodapé `relative flex items-center justify-between h-9 mt-2 px-1 border-t border-n-weak shrink-0`: botão "Soma ⌄"/"Ponderado ⌄" `inline-flex items-center gap-0.5 h-6 px-1 -ms-1 rounded-md text-xs text-n-slate-11 hover:bg-n-alpha-1 hover:text-n-slate-12` + `i-lucide-chevron-down` 12, `aria-label` = `SOMA_TROCAR`, `aria-haspopup="menu"`; menu `MENU` `absolute bottom-full mb-1 start-0 w-40` com dois `LINHA` (Soma, Ponderado; o atual com `i-lucide-check`), fecha no clique fora/Esc, escolha → `trocarSoma(modo)`. Valor `stage-total` `font-mono tabular-nums text-[13px] leading-5 font-semibold text-n-slate-12` = `formatBrl(soma)` ou `formatBrl(soma × probability/100)` ("R$ 0,00" na vazia). Sai o bloco `:264-290` do cabeçalho (compacto, ponderado azul, `↳ %`).
- Recolhida (`stage-expand`): `button` `flex flex-col items-center gap-2 w-10 shrink-0 h-full pt-3.5 pb-3 ramon-column border border-solid border-n-weak rounded-xl hover:border-n-strong hover:bg-n-alpha-1 transition-colors` com bolinha 8, contagem `stage-count` `font-mono tabular-nums text-xs text-n-slate-11`, nome `[writing-mode:vertical-rl] whitespace-nowrap text-[13px] font-semibold text-n-slate-12`, alertas (ícone 14) abaixo do nome e `i-lucide-chevrons-left-right` 14 `text-n-slate-10 mt-auto`; `title` = `COLUMN.EXPAND`, `aria-label` = `COLUMN.EXPANDIR_ROTULO`. Continua lembrado em `ramon_kanban_collapsed`.
- Menu da etapa (`StageHeaderMenu`, pele `.pop.lista`: itens 32, 13 px, ícone `text-n-slate-10`): **1º** "Recolher coluna" (`i-lucide-fold-horizontal`, `data-testid="stage-collapse-toggle"`) → `collapse`; com `editable`, o resto como hoje: Renomear (`i-lucide-pencil`) · Nome para o cliente (`i-lucide-user-round`) · paleta de cor | Etapa normal (`i-lucide-circle-dot`) ✓ · Marcar como ganho (`i-lucide-trophy`) · Marcar como perda (`i-lucide-circle-x`) | Remover etapa (`i-lucide-trash-2`, `text-[rgb(var(--ramon-perigo-texto))]`; travado nas etapas das automações como hoje). Check em `text-n-slate-12` (não azul).

**Chaves i18n** (pt_BR):

| Chave | pt_BR |
|---|---|
| `RAMON.KANBAN.COLUMN.CONVERSION_TIP` (troca o valor) | `Conversão da etapa nos últimos 90 dias` |
| `RAMON.KANBAN.COLUMN.ALERTA_SLA` | `1 lead fora do SLA de 1º contato \| {count} leads fora do SLA de 1º contato` |
| `RAMON.KANBAN.COLUMN.ALERTA_PARADO` | `1 lead parado há mais de {dias} dias \| {count} leads parados há mais de {dias} dias` |
| `RAMON.KANBAN.COLUMN.ALERTA_PRESCREVENDO` | `1 lead com parcelas prescrevendo \| {count} leads com parcelas prescrevendo` |
| `RAMON.KANBAN.COLUMN.NOVO_LEAD` | `Novo lead em {etapa}` |
| `RAMON.KANBAN.COLUMN.OPCOES` | `Opções da etapa {etapa}` |
| `RAMON.KANBAN.COLUMN.EXPANDIR_ROTULO` | `Expandir coluna {etapa}, 1 lead \| Expandir coluna {etapa}, {count} leads` |
| `RAMON.KANBAN.COLUMN.VAZIA` | `Arraste um lead para cá` |
| `RAMON.KANBAN.COLUMN.SOMA` | `Soma` |
| `RAMON.KANBAN.COLUMN.PONDERADO` | `Ponderado` |
| `RAMON.KANBAN.COLUMN.SOMA_TROCAR` | `Trocar entre Soma e Ponderado` |

(O `\|` da tabela é o `|` de plural do vue-i18n.) `COLUMN.EMPTY` sai dos dois arquivos (único uso era a coluna); `COLUMN.STALLED`, `PRESCRIBING` e `SLA.COL_BREACHED` saem se o `grep` não achar outro uso.

- [ ] **Step 1: Testes** (os de hoje sobre "soma compacta no header", "ponderado visível" e "texto dos alertas" são **substituídos**; os de `move`, sincronia, colapso persistido e repasse de eventos ficam)

```js
it('cabeçalho "4 · 62%" em text-2 com o tooltip da conversão', () => {
  const w = mountColumn({ leads: quatro, conversionRate: 62 });
  const c = w.find('[data-testid="stage-count"]');
  expect(c.text()).toBe('4 · 62%');
  expect(c.classes()).toContain('text-n-slate-11');
  expect(c.attributes('title')).toBe('Conversão da etapa nos últimos 90 dias');
});
it('coluna com 0 leads mostra só "0", mesmo com taxa', () => {});
it('etapa sem conversão (Jurídico/Perdido/ganho) mostra só a contagem, sem "—"', () => {});
it('alertas viram ícone + número com o texto no aria-label', () => {
  // 1 lead stalled, stage.stalled_after_days 3 → column-alert-stalled text '1', aria-label '1 lead parado há mais de 3 dias'
});
it('rodapé "Soma" com centavos: R$ 43.200,00', () => { /* stage-total 'R$\u00a043.200,00' */ });
it('modo ponderado mostra soma × probabilidade e o menu emite trocarSoma', () => {});
it('vazia com leads em outras colunas: tracejado "Arraste um lead para cá" em text-2 e R$ 0,00', () => {});
it('vazia sem leads no quadro: sem tracejado', () => {});
it('"+" emite novoLead com o id da etapa', () => {});
it('recolher pelo menu ⋯ e expandir pela faixa de 40 (persistido)', () => { /* stage-collapse-toggle dentro do menu */ });
it('faixa recolhida: aria-label "Expandir coluna Proposta, 4 leads" e contagem em text-2', () => {});
it('sem filete no topo e sem pílula tingida no nome', () => { /* nenhum elemento com h-0.5; nenhum .ramon-stage-pill */ });

// StageHeaderMenu.spec.js
it('"Recolher coluna" é o 1º item e emite collapse', () => {});
it('sem editable só aparece "Recolher coluna"', () => { /* sem stage-rename, stage-type-*, stage-remove */ });

// NewLeadModal.spec.js
it('cria na etapa recebida por stageId', () => { /* payload lead_stage_id = stageId */ });

// KanbanBoard.spec.js — o teste "agente não vê + Etapa nem o menu da etapa" passa a ser:
it('agente não vê + Etapa, vê o ⋯ só com Recolher coluna e não reordena colunas', () => {});
it('"+" da coluna emite newLead com a etapa', () => {});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/StageHeaderMenu.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/NewLeadModal.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js` → FAIL.

- [ ] **Step 3: Implementar** com os valores acima. `modoSoma` vive no `KanbanBoard` (um `ref('soma')` para todas as colunas; não persiste).

- [ ] **Step 4: Rodar e ver passar** (mesmo comando + `equipeI18n.spec.js`). Expected: PASS.

- [ ] **Step 5: Story** — Variants **`recolhida`** (`localStorage.ramon_kanban_collapsed = [id de Proposta, id de Assinatura]` **depois** do `estado()` da story, que zera essa chave, e antes de montar; depois de 2 s, clicar o `stage-menu-toggle` de Novo para o menu aberto do print) e **`vazio`** (sem os leads de Assinatura).

- [ ] **Step 6: Aceite contra os prints (coluna).** `?s=Funil&v=recolhida` e `?s=Funil&v=vazio`, claro e escuro, 1162×856, contra `funil-recolhida-*` e `funil-vazio-*` (recorte x 278, y 44): coluna 280 em `.ramon-column`, raio 12; "● Novo 4 · 62%" (números em text-2) + alerta em ícone + "+ ⋯" juntos; "Última chance 2 · 30%" com o alerta e o nome inteiro; rodapé "Soma ⌄ … R$ 4.800,00"; faixas de 40 com bolinha, contagem mono, nome girado e `chevrons-left-right` no pé; ⋯ com "Recolher coluna" em 1º; Assinatura "0" (sem taxa) com o tracejado e "R$ 0,00"; resumo "20 leads · R$ 96.000" (vem da Task 8).

- [ ] **Step 7: Lint e commit** — `npx eslint` nos arquivos da task; `git commit -m "feat(funil): coluna com contagem e conversão, rodapé Soma e faixa recolhida"`.

---

### Task 7: Arrasto que levanta (D19) e Raias com a pele

**Files:**
- Modify: `helpers/ui.js` (`opcoesDeArrasto`)
- Modify: `components/kanban/KanbanColumn.vue:298-318`, `components/kanban/SwimlaneCell.vue` (`ghost-class="ramon-drag-ghost"` sai), `components/kanban/KanbanBoard.vue:692-702` (reordenar colunas: `ghost-class` → `ramon-drag-vaga`)
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (sai `.ramon-drag-ghost` `:147-156`; entram `.ramon-drag-vaga` e as regras do invólucro `.ramon-drag-item`)
- Modify: `components/kanban/SwimlaneBoard.vue` (só a pele: rótulos de raia `text-[13px] font-semibold text-n-slate-12`, contagem `font-mono tabular-nums text-n-slate-11`, células em `.ramon-column` com borda `border-n-weak` e raio 12; nada de estrutura)
- Test: `helpers/specs/ui.spec.js` (criar se não existir), `specs/KanbanColumn.spec.js`, `specs/SwimlaneBoard.spec.js`

**Interfaces:**
- Consumes: P01 `.ramon-drag-lift` (`transform: rotate(2deg); box-shadow: <--rh-shadow-drag>`; sem giro com `prefers-reduced-motion`).
- Produces: `opcoesDeArrasto(reduzido: boolean) -> { animation: 340 | 0, easing: 'cubic-bezier(.55,.05,.35,1)', forceFallback: true, fallbackOnBody: true, fallbackTolerance: 3, dragClass: 'ramon-drag-lift', ghostClass: 'ramon-drag-vaga' }`. Usado com `v-bind` no `Draggable` dos cartões (coluna e célula de raia); `reduzido` = `window.matchMedia('(prefers-reduced-motion: reduce)').matches`. `fallbackOnBody` é obrigatório: sem ele o clone nasce dentro da coluna (`overflow-hidden`) e é cortado. `fallbackTolerance: 3`: com o fallback, 1 px de tremida no clique já viraria arrasto e engoliria o "abrir lead" (o arrasto nativo de hoje tinha a folga do navegador).
- **Invólucro do arrasto (obrigatório).** No modo fallback o Sortable 1.14 escreve no clone `style="transform: matrix(…); opacity: 0.8"` (`sortable.esm.js` `_appendGhost` e `_onTouchMove`): o `transform: rotate(2deg)` da `.ramon-drag-lift` (P01) é apagado a cada movimento e o clone fica translúcido, ao contrário do print (clone opaco e girado). Por isso o item do `Draggable` vira `<div class="ramon-drag-item">` com o `LeadCard` dentro (coluna e célula de raia; `data-testid`s continuam no cartão), e em `_ramon-brand.scss`, logo depois do bloco da `.ramon-drag-lift` do P01:

```scss
/* Arrasto real (D19): o Sortable move o clone por transform inline e põe opacity .8;
   o giro e a sombra vão no cartão de dentro, o invólucro só anda. */
.ramon-drag-item.ramon-drag-lift { transform: none; box-shadow: none; opacity: 1 !important; }
.ramon-drag-item.ramon-drag-lift > * { @extend .ramon-drag-lift; }
```

  (o `@extend` leva junto a sombra do escuro e o "sem giro" do `prefers-reduced-motion` do P01; a primeira regra vem depois do `.dark .ramon-drag-lift` para ganhar dele na mesma especificidade.)
- `.ramon-drag-vaga { opacity: 0; }` — a vaga é o próprio invólucro invisível, com a altura do cartão, sem fundo nem borda. É o comportamento do Sortable: enquanto o ponteiro não entra em outra coluna, a vaga fica na origem (o print `funil-claro.png`); ao entrar, ela passa para o destino e as duas colunas fazem o reflow de 340 ms. Não reimplementar o arrasto.
- Ao soltar: contagem, %, soma e barra trocam **na hora**, sem flash e sem animar número (o `move` de hoje já atualiza a store); modais de ganho/perda, desfazer e "devolve à origem" como hoje.

- [ ] **Step 1: Testes**

```js
// ui.spec.js
it('arrasto levanta: fallback no body, classe de levantar, vaga invisível, reflow 340', () => {
  expect(opcoesDeArrasto(false)).toEqual({ animation: 340, easing: 'cubic-bezier(.55,.05,.35,1)', forceFallback: true, fallbackOnBody: true, fallbackTolerance: 3, dragClass: 'ramon-drag-lift', ghostClass: 'ramon-drag-vaga' });
});
it('com movimento reduzido o reflow é 0', () => { expect(opcoesDeArrasto(true).animation).toBe(0); });

// KanbanColumn.spec.js / SwimlaneBoard.spec.js
it('o Draggable dos cartões recebe as opções de arrasto', () => {
  expect(w.findComponent(Draggable).vm.$attrs).toMatchObject({ forceFallback: true, dragClass: 'ramon-drag-lift', ghostClass: 'ramon-drag-vaga' });
});
it('cada cartão vai dentro do invólucro ramon-drag-item', () => {
  // w.findAll('.ramon-drag-item') tem o mesmo tamanho que a lista de leads e cada um contém um [data-testid="lead-card-body"]
});
it('nenhum Draggable usa ramon-drag-ghost', () => {});
```

- [ ] **Step 2: Rodar e ver falhar**; **Step 3: Implementar**; **Step 4: Rodar e ver passar**:

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/ui.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/SwimlaneBoard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js`
Expected: PASS (os testes de ganho/perda/desfazer do board continuam verdes sem mudança).

- [ ] **Step 5: Story** — Variant **`solto`**: Jéssica Kowalski já em Qualificação (2ª posição, `stage_entered_at` agora).

- [ ] **Step 6: Aceite contra os prints (arrasto).** `?s=Funil&v=funil` contra `funil-claro.png`/`-escuro.png`: clone girado 2° com a sombra de arrasto, vaga aberta em Novo, Qualificação sem marcação, sem tracejado iris. `?s=Funil&v=solto` contra `funil-solto.png`: Novo "3 · 62%" / R$ 0,00, Qualificação "5 · 48%" / R$ 22.800,00, total do topo igual (22 leads). **Prova manual** no `vite` da story (Variant `Colunas`): arrastar de verdade um cartão entre colunas e dentro da coluna — **durante o movimento** o clone segue o cursor girado 2°, opaco e com a sombra de arrasto (no DevTools, o `.sortable-fallback` tem `transform: matrix(…)` inline e o cartão de dentro `rotate(2deg)`); um clique sem mover abre o lead; com o Windows em "Mostrar animações" ligado e desligado (desligado: sem giro, sem reflow); soltar em Perdido abre o motivo e cancelar devolve; Raias arrastam igual.

- [ ] **Step 7: Lint e commit** — `git commit -m "feat(funil): arrastar levanta o cartão (D19) e Raias com a pele nova"`.

---

### Task 8: Cabeçalho de página 52 e faixa de quadros 44

**Files:**
- Modify: `components/kanban/KanbanBoard.vue:520-641` (sai o `RamonPageHeader` e a linha de controle; entram o cabeçalho e a faixa; o painel `KanbanFilters` continua abrindo logo abaixo da faixa, com `v-show`)
- Modify: `components/kanban/SavedViews.vue` (modo abas + `v-model:quadro` + botão "Meus quadros")
- Modify: `components/kanban/FilterChips.vue` (sai o resumo; Task 9 muda a pele)
- Modify: `helpers/ui.js` (`SEGMENTADO`/`SEGMENTADO_BOTAO`/`SEGMENTADO_ATIVO` só se o P04 ainda não os criou e, se o P05 não estiver mergeado, `BOTAO_CABECALHO` com o valor do plano do P05), `en/ramon.json`, `pt_BR/ramon.json`
- Test: `specs/KanbanBoard.spec.js`, `specs/SavedViews.spec.js`, `specs/FilterChips.spec.js`

**Interfaces:**
- Consumes: Task 2 (`resumoDoQuadro`, `buscaCompacta`, `temFiltro`, `brlInteiro`), `useElementSize` de `@vueuse/core` (largura da área; já é dependência), `CAMPO`, `TOM.blue` (P01), `BOTAO_CABECALHO` (P05; ver "Depende de"), `Button size="sm"` com `!text-[13px] !font-medium` (ghost e primário). Segmentado: **consome** do P04 (`ui.js`, Task 4 dele) `SEGMENTADO` (trilho), `SEGMENTADO_BOTAO` (botão) e `SEGMENTADO_ATIVO` (ativo, já com o `bg-n-surface-1 dark:bg-n-alpha-2`); aqui cada botão leva `px-3` (largura do texto, `.seg.auto`) e o ativo `+ SOMBRA_XS`, como no P04. Conferir com `git grep -n "SEGMENTADO" -- app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`; se o P04 ainda não entrou, criar os três com os valores das Global Constraints do P04, sem nome novo.
- Produces: `SavedViews` com `defineModel('quadro', { type: Object, default: null })` — escreve o quadro ativo (lido do `localStorage` na montagem e a cada aplicação); se o pai puser `null` com um quadro ativo, aplica "Todos". O `KanbanBoard` guarda `quadro` (usado pela Task 9) e **`totalSemFiltro = ref(null)`** (decisão 1f): ao fim de cada carga bem-sucedida dos leads com `!temFiltro(filters) && !quadro`, recebe `allLeads.length`; nunca é zerado na sessão. É o `total` do resumo filtrado e do `FunilSemResultado`. A contagem do botão Filtros **deixa de contar a busca** (`q`): a busca já aparece no campo (mockup: "Filtros 1" com responsável + busca).

**Cabeçalho (`header` `flex items-center gap-2 h-[52px] px-4 border-b border-n-weak shrink-0`, sobre o fundo da página):**
- "Funil" (`FUNIL.TITLE`) 16/600 `text-n-slate-12` (`TEXTO_TITULO`) + resumo `pipeline-summary` 13 `text-n-slate-10 whitespace-nowrap`, números em `font-mono tabular-nums` via `<i18n-t>` com slots: `FUNIL.RESUMO` (`{n} lead · {valor} | {n} leads · {valor}`) ou, com (`temFiltro(filters)` ou `quadro`) e `totalSemFiltro` conhecido, `FUNIL.RESUMO_FILTRADO` (`{n} de {total} lead · {valor} | {n} de {total} leads · {valor}`, plural pelo total); valor = `brlInteiro(soma)` ("R$ 110.400"; "R$ 0").
- espaçador `flex-1`;
- busca (`funil-search`): `label` `relative flex items-center basis-[224px] shrink min-w-[160px]` com `i-lucide-search` 16 `text-n-slate-10` em `start-[11px]` e `input` `CAMPO !ps-[34px] !text-[13px]` (o `CAMPO` é 14; a busca do mockup é 13), placeholder `FUNIL.BUSCA` ("Buscar leads…"), `aria-label` `FUNIL.BUSCA_ROTULO` ("Buscar no funil"), `title` = atalhos de hoje. Com `buscaCompacta(larguraDaArea)`: some e entra o secundário 32 só com a lupa (`BOTAO_CABECALHO` + `w-8 px-0 justify-center`, `i-lucide-search` 16) (`aria-label` `FUNIL.BUSCA_ROTULO`, `title` `FUNIL.BUSCA_CURTA` "Buscar"); clicar mostra o campo no lugar, focado; sair dele vazio volta à lupa. Debounce de 300 ms como hoje.
- "Filtros" (`filters-toggle`): `BOTAO_CABECALHO`, `i-lucide-list-filter` 16, `FUNIL.FILTERS.TOGGLE` (chave que já existe), `aria-expanded`; com filtro, `filters-active-count` = pílula `inline-grid place-items-center min-w-[18px] h-[18px] px-[5px] ms-0.5 rounded-full bg-n-brand text-white text-[11px] font-semibold font-mono leading-none`, `aria-label` `FUNIL.FILTROS_ATIVOS` (`1 filtro ativo | {n} filtros ativos`). O botão não fica azul (sai o `:color` blue).
- segmentado `view-toggle` (`role="group"`, `aria-label` `FUNIL.VISAO` "Visão"): Colunas · Raias · Lista (`view-toggle-columns|lanes|list`, `aria-pressed`), com `SEGMENTADO` / `SEGMENTADO_BOTAO` + `px-3` / `SEGMENTADO_ATIVO` + `SOMBRA_XS` no ativo; cada botão com a largura do texto (`.seg.auto`).
- chip de período: `BOTAO_CABECALHO` `i-lucide-calendar` 16 + rótulo da decisão 1b; clicar abre o painel de filtros.
- "CSV" (`export-csv`): `Button size="sm" color="slate" variant="ghost"` + `!text-[13px] !font-medium`, `i-lucide-download`, texto `FUNIL.CSV` ("CSV"), `title` `FUNIL.EXPORT_CSV` (já existe: "Exportar CSV").
- "Novo lead": `Button size="sm"` primário + `!text-[13px] !font-medium` com `i-lucide-plus` **à direita** (`trailing-icon`) → `newLead(null)`.

**Faixa de quadros (`flex items-center gap-1 h-11 px-4 shrink-0`):**
- `SavedViews` em abas: "Todos" (`board-item-all`, texto `FUNIL.BOARDS.TODOS` "Todos") + um botão por quadro (`board-item`): `h-7 px-2.5 rounded-lg text-[13px] font-medium text-n-slate-11 whitespace-nowrap hover:bg-n-alpha-1 hover:text-n-slate-12`; ativo (`aria-pressed="true"`) `bg-n-alpha-2 text-n-slate-12 font-semibold`; sem o quadradinho de cor. No fim (decisão 1g), `button` ghost 28 `size-7 grid place-items-center rounded-lg text-n-slate-10 hover:bg-n-alpha-1 hover:text-n-slate-12` com `i-lucide-ellipsis` 16 (`board-dropdown-toggle`, `aria-label`/`title` `FUNIL.BOARDS.TITLE` "Meus quadros"; o `Button xs` é 24, não serve) que abre o menu de hoje (novo quadro, renomear/excluir por quadro) e, com filtro diferente do quadro ativo, "Salvar no quadro" (`board-save-current`) fica nesse menu.
- "Agrupar por" (`lanes-group-by`) só nas Raias, logo depois das abas, com a mesma pele das abas (ativo `bg-n-alpha-2`, sem azul).
- espaçador; "Fila do dia" (`fila-toggle`, `aria-pressed`): `inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[13px] font-medium whitespace-nowrap` + `TOM.blue` + `i-lucide-list-todo` 14.
- Sai a linha do `FilterChips` do topo (os chips vão para o vazio-filtro, Task 9).

**Chaves i18n novas** (todas sob `RAMON.`; pt_BR): `FUNIL.RESUMO`, `FUNIL.RESUMO_FILTRADO` (acima), `FUNIL.RESUMO_CARREGANDO` "Carregando o funil…", `FUNIL.BUSCA` "Buscar leads…", `FUNIL.BUSCA_ROTULO` "Buscar no funil", `FUNIL.BUSCA_CURTA` "Buscar", `FUNIL.FILTROS_ATIVOS`, `FUNIL.VISAO` "Visão", `FUNIL.CSV` "CSV", `FUNIL.BOARDS.TODOS` "Todos", `FUNIL.PERIODO_*` (pela decisão 1b; recomendação: `PERIODO_QUALQUER` "Qualquer data", `PERIODO_DESDE` "Desde {data}", `PERIODO_ENTRE` "{de} a {ate}"). `FUNIL.CHIPS.SUMMARY`/`FORECAST` saem se não houver outro uso.

- [ ] **Step 1: Testes**

```js
// KanbanBoard.spec.js
it('resumo "22 leads · R$ 110.400" soma todos os cartões, números em mono', () => {});
it('com filtro depois de uma carga sem filtro: "0 de 22 leads · R$ 0" (totalSemFiltro)', () => {
  // 1ª carga sem filtro devolve 22 leads; setFilters({ q: 'Kowalski' }) e a carga devolve [] → pipeline-summary '0 de 22 leads · R$ 0'
});
it('página aberta já filtrada: sem total conhecido, "0 leads · R$ 0" sem "de"', () => {});
it('o total não usa o funnel do dashboard', () => { /* ramonDashboard.funnel somando 1480 não muda o "de 22" */ });
it('Filtros conta 1 com responsável + busca (a busca não conta)', () => {});
it('a 1049 de área a busca vira lupa; clicar mostra o campo focado', async () => {
  // mockar useElementSize → width 1049: sem funil-search, com o botão da lupa; clicar → funil-search visível e focado
});
it('a 1088 de área (1366) a busca fica inteira', () => {});
it('Novo lead do cabeçalho emite newLead(null)', () => {});
it('Fila do dia continua abrindo a lista ordenada', () => { /* fila-toggle → fila-lista, dispatch como hoje */ });

// SavedViews.spec.js — "lista os quadros e aplica ao clicar" passa a clicar a aba direto
it('mostra Todos + os quadros como abas e marca a ativa com aria-pressed', () => {});
it('escreve o quadro ativo no v-model e volta para Todos quando o pai põe null', () => {});
it('novo/renomear/excluir ficam no menu "Meus quadros"', () => {});

// FilterChips.spec.js — o teste do resumo sai daqui (foi para quadroFunil)
```

- [ ] **Step 2: Rodar e ver falhar**; **Step 3: Implementar**; **Step 4: Rodar e ver passar**:

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/SavedViews.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/FilterChips.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS.

- [ ] **Step 5: Aceite contra os prints (cabeçalho e faixa).** `?s=Funil&v=funil` claro/escuro contra `funil-*.png` e `index-funil.png`: abaixo da faixa de abas do P02, cabeçalho 52 → faixa de quadros 44 → quadro; "Funil 22 leads · R$ 110.400"; busca 224; Filtros, segmentado (Colunas ativo), período, CSV ghost, "Novo lead +" azul; abas Todos (ativa) · Auxílio-acidente · Isenção de IR · Trabalhista · BPC/LOAS (quadros da story); "Fila do dia" à direita. Print extra a **1280** (Chrome `--window-size=1002,856` na story = área de 1002): busca só com a lupa; e a **1366** (`1088,856`): busca inteira.

- [ ] **Step 6: Lint e commit** — `git commit -m "feat(funil): cabeçalho de página 52 e faixa de quadros em abas"`.

---

### Task 9: Estados do quadro — carregando e filtro sem resultado

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/FunilSemResultado.vue`
- Modify: `components/kanban/FilterChips.vue` (chips neutros com rótulo + valor e × de 16; recebe `quadro`)
- Modify: `components/kanban/KanbanColumn.vue` (`carregando`), `components/kanban/KanbanBoard.vue:660-671` (sai o esqueleto genérico de 4 blocos `w-72`)
- Modify (só se o P04 não estiver mergeado): `tailwind.config.js` (`keyframes['ramon-pulso']` + `animation['ramon-pulso']`, valores do P04 Task 5 Step 4) + linha no `docs/FORK-PONTOS-DE-REGISTRO.md`
- Modify: `en/ramon.json`, `pt_BR/ramon.json`
- Test: `specs/FunilSemResultado.spec.js`, `specs/FilterChips.spec.js`, `specs/KanbanColumn.spec.js`, `specs/KanbanBoard.spec.js`

**Interfaces:**
- Consumes: Task 2 (`temFiltro`, `ESQUELETOS_POR_COLUNA`), `EMPTY_FILTERS` (store `leads`), Task 8 (`quadro`, `totalSemFiltro`), P04 (`animate-ramon-pulso`; `EstadoVazio.vue` se mergeado).
- Produces (o P13 reusa na Lista no lugar de `RAMON.KANBAN.LIST.EMPTY`):
  - `FunilSemResultado.vue` props `{ total: Number | null, filters: Object, quadro: Object | null }`, emits `update(parcial)` (× de um filtro), `removerQuadro()`, `limpar()`.
  - `FilterChips.vue` props `{ filters, quadro }`, emits `update(parcial)`, `removerQuadro()`; cada chip `{ key, rotulo, valor, cleared }` (o chip do quadro vem primeiro: "Quadro: Trabalhista").
  - Barra de esqueleto (`.esq` do mockup) = só Tailwind, numa constante local do `KanbanColumn`/`KanbanBoard`: `block h-2.5 rounded bg-n-sunken animate-ramon-pulso motion-reduce:animate-none` (raio 4, `--rh-sunken`, pulso 1 → .55 em 1,4 s; o mesmo utilitário que o P04 usa na lista). Nada de classe SCSS nova.

**Carregando (mockup `#carregando`):** com `initialLoading` e etapas já carregadas, o quadro (`board-skeleton`, `aria-busy="true"`) desenha as colunas reais com `carregando` e `indice`: cabeçalho com bolinha + nome reais, a contagem/% trocada por esqueleto 40×10 (sem alertas) e os botões "+" e "⋯" iguais aos do quadro carregado (o mockup mantém); corpo com `ESQUELETOS_POR_COLUNA[indice] ?? 1` cartões-esqueleto (`rounded-xl border border-n-weak bg-n-solid-1 p-3` + `SOMBRA_XS`, `aria-hidden`): linha 1 (`flex items-center gap-2.5`) círculo 24 + barras de 62/48/70% (h 10) e 44/58/36% (h 8, `mt-1.5`) escolhidas por `(indice + k) % 3`, onde `k` é a posição do esqueleto na coluna (o `card(i + k)` do mockup); linha 2 (`mt-3`) barra 64 + espaçador + barra 28 + círculo 20; linha 3 (`mt-3`) barra 52/40/60% (h 8); linha 4 (`mt-3`) barra 100% × 4; rodapé "Soma ⌄" (texto, sem botão) + esqueleto 84. Resumo do topo = esqueleto 132 + `sr-only` `FUNIL.RESUMO_CARREGANDO`. Sem spinner. Sem etapas ainda: área vazia com `aria-busy` (as etapas chegam antes, `leadConfig/get`).

**Filtro sem resultado (mockup `#vazio-filtro`):** quando carregou, `allLeads` está vazio e (`temFiltro(filters)` ou `quadro`): colunas só com o fundo (sem tracejado, sem alertas) e, por cima, `FunilSemResultado` `absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[400px] z-10` (o quadro ganha `relative`), `role="status"`: cartão `rounded-xl border border-n-weak bg-n-solid-1 p-4` + `SOMBRA_POP` (o `.card` do mockup já tem padding 16 **e** o `.vazio` de dentro soma 24 16 16: no print o círculo fica a 40 px do topo do cartão), conteúdo centrado `flex flex-col items-center text-center pt-6 px-4 pb-4` (com o `EstadoVazio` do P04, se mergeado: `icone="i-lucide-search-x"`, `:titulo`, `texto` vazio, classe `!pt-6 !px-4 !pb-4`, e o parágrafo de 320 + chips + botão no slot padrão, porque o texto dele trava em 240/248): círculo 40 `bg-n-sunken` com `i-lucide-search-x` 16 `text-n-slate-10` (`mb-4`) · título `SEM_RESULTADO.TITULO` 14/600 `text-n-slate-12` (`mb-2`) · texto 13 `text-n-slate-11 max-w-[320px]` = `SEM_RESULTADO.TEXTO` (com `total`) + `SEM_RESULTADO.DICA`; sem `total`, só a dica · chips (`flex flex-wrap justify-center gap-1.5 mt-3.5 mb-4`): chip `inline-flex items-center gap-1 h-5 ps-1.5 pe-0.5 rounded-md bg-n-sunken text-xs font-medium text-n-slate-11`, valor `font-medium text-n-slate-12`, × `grid place-items-center size-4 rounded text-n-slate-10 hover:bg-n-alpha-1 hover:text-n-slate-12` com `i-lucide-x` 12 (`aria-label` `CHIPS.TIRAR`, na busca `CHIPS.LIMPAR_BUSCA`; testids `filter-chip-<key>` e `filter-chip-remove-<key>` de hoje) · "Limpar filtros" secundário 32 com `i-lucide-filter-x`. Ações: × de filtro → `onFilterUpdate(cleared)`; × do quadro → `quadro = null` (SavedViews aplica Todos); "Limpar filtros" → `onFilterUpdate(EMPTY_FILTERS)` (o da store `leads`, que zera também os atalhos do Centro) + `quadro = null`. `total` = `totalSemFiltro` (Task 8; `null` = sem número). "Limpar filtros" = `BOTAO_CABECALHO` com `i-lucide-filter-x` 16.

**Chaves i18n** (pt_BR):

| Chave | pt_BR |
|---|---|
| `RAMON.FUNIL.SEM_RESULTADO.TITULO` | `Nenhum lead com estes filtros` |
| `RAMON.FUNIL.SEM_RESULTADO.TEXTO` | `O único lead do funil ficou de fora. \| Os {n} leads do funil ficaram de fora.` |
| `RAMON.FUNIL.SEM_RESULTADO.DICA` | `Tire um filtro ou limpe todos.` |
| `RAMON.FUNIL.SEM_RESULTADO.LIMPAR` | `Limpar filtros` |
| `RAMON.FUNIL.CHIPS.QUADRO` | `Quadro` |
| `RAMON.FUNIL.CHIPS.BUSCA` | `Busca` |
| `RAMON.FUNIL.CHIPS.BUSCA_VALOR` | `“{q}”` |
| `RAMON.FUNIL.CHIPS.TIRAR` | `Tirar o filtro {nome}` |
| `RAMON.FUNIL.CHIPS.LIMPAR_BUSCA` | `Limpar a busca` |

- [ ] **Step 1: Testes**

```js
// FunilSemResultado.spec.js
it('título, "Os 22 leads do funil ficaram de fora." e a dica', () => {});
it('sem total mostra só a dica (sem número inventado)', () => {});
it('chips Quadro: Trabalhista, Responsável: Bruno Teixeira, Busca: “Kowalski”, nessa ordem', () => {});
it('× do quadro emite removerQuadro; × da busca emite update({ q: "" }); Limpar emite limpar', () => {});

// FilterChips.spec.js — os de hoje ficam, com a pele neutra (sem TOM.blue) e o rótulo separado do valor

// KanbanColumn.spec.js
it('carregando: bolinha e nome reais, contagem em esqueleto, N cartões-esqueleto pelo índice, sem spinner', () => {
  // indice 0 → 3 esqueletos; indice 7 → 1; nenhum '.animate-spin'
});

// KanbanBoard.spec.js
it('primeiro carregamento desenha as colunas reais com aria-busy (board-skeleton)', () => {});
it('filtro sem resultado: colunas sem tracejado e o cartão central; Limpar manda EMPTY_FILTERS e volta para Todos', () => {});
it('funil vazio sem filtro não mostra o cartão central', () => {});
```

- [ ] **Step 2: Rodar e ver falhar**; **Step 3: Implementar**; **Step 4: Rodar e ver passar**:

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/FunilSemResultado.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/FilterChips.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanColumn.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS.

- [ ] **Step 5: Story** — Variants **`vazio-filtro`** (monta sem filtro, como a `Colunas`, para o `totalSemFiltro` pegar os 22; depois de 1,5 s, `clicar` na aba "Trabalhista" — o quadro da story com `{ agentId: <Bruno>, q: 'Kowalski' }`, Task 5 Step 5 —, e o `responder` devolve `[]` para a busca) e **`carregando`** (a URL de leads do `window.axios` falso devolve uma `Promise` que nunca resolve).

- [ ] **Step 6: Aceite contra os prints (estados).** `?s=Funil&v=vazio-filtro` e `?s=Funil&v=carregando`, claro e escuro, contra `funil-vazio-filtro-*` e `funil-carregando-*` (recorte x 278, y 44): "0 de 22 leads · R$ 0", Filtros com o contador 1, aba Trabalhista ativa, busca com "Kowalski", colunas só com o fundo, cartão central de 400 com os 3 chips removíveis e "Limpar filtros"; no carregando, cabeçalho de coluna com bolinha + nome reais e contagem em esqueleto, 3/2/3/2… esqueletos com a anatomia do cartão, resumo em esqueleto, sem spinner, pulso parado com movimento reduzido.

- [ ] **Step 7: Lint e commit** — `git commit -m "feat(funil): carregando com esqueleto do cartão e filtro sem resultado"`.

---

### Task 10: Página comparar do pacote G, revisão, PR, smoke e deploy

**Files:**
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\G-funil\comparar.html` + os PNGs `antes-*.png` / `depois-*.png`
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` — seção nova "Visual LiderHub · G Funil (P12)"
- Add (no repo, neste PR): este plano

- [ ] **Step 1: Harness.** Se `tmp/design-harness/` não existir no worktree, copiar `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para lá (se a pasta do spec ainda não estiver no `origin/ramon`, copiar do checkout principal). Rodar da raiz do worktree: `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180; se ocupada, outra alta com `strictPort`).

- [ ] **Step 2: "Antes".** `git worktree add --detach ../ramon-hub-antes origin/ramon` (reusar se existir; nunca `git checkout origin/ramon -- arquivos` com edição não commitada), instalar como nas Global Constraints, subir o harness lá e fotografar `?s=Funil&v=Colunas` (claro e escuro) em `prints\G-funil\antes-Colunas-claro.png` / `antes-Colunas-escuro.png` (nome que o P13 reusa). Estados sem equivalente no "antes" (recolhida com menu, vazio-filtro, carregando) ficam com "não existia".

- [ ] **Step 3: "Depois".** Para cada Variant `funil`, `solto`, `recolhida`, `vazio`, `vazio-filtro`, `carregando`, claro e escuro (saída com **caminho absoluto**; perfil próprio do Chrome):

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<pasta-temp-propria> --window-size=1162,856 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/G-funil/depois-<variant>-<tema>.png "http://localhost:6180/?s=Funil&v=<variant>[&tema=dark]"
```

  + prints a 1280 (`1002,856`) e 1366 (`1088,856`) da Variant `funil`, e um do painel do lead (`?s=LeadPanelBody&v=<a de hoje>`, 340 de largura) para mostrar a barra na cor da etapa. Abrir cada PNG com a ferramenta Read e conferir que a Geist carregou (não Courier).

- [ ] **Step 4: `comparar.html`.** Uma linha por estado (funil, solto, recolhida, vazio, vazio-filtro, carregando, 1280, 1366, painel), três colunas **antes | depois | mockup**, primeiro todas as linhas claras, depois as escuras. O mockup é o print inteiro recortado por CSS na mesma região: `<div style="width:1162px;height:856px;overflow:hidden"><img src="../funil-claro.png" style="display:block;margin:-44px 0 0 -278px"></div>` (`funil-solto.png` só existe no claro). Cabeçalho da página com a lista "Diferenças aceitas" (colunas de reunião até o E3; logo PNG; dado fictício; as 2 da Task 1, Step 2) e as decisões 1a–1g com o que foi aplicado. O P13 acrescenta as linhas `#hover` e `#lista` nesta mesma página.

- [ ] **Step 5: Conferência de contraste.** No DevTools (checador de contraste), nos prints escuros e claros: contagem da coluna, "Soma ⌄", faixa recolhida, "Sem valor", "Sem próximo passo", resumo do topo e o tracejado ≥ 4,5:1.

- [ ] **Step 6: Suíte e lint.**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon` e `npx eslint app/javascript/dashboard/routes/dashboard/ramon app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json`
Expected: tudo verde; nenhum `setInterval` em `LeadCard.vue`/`KanbanColumn.vue` (`grep -n setInterval` vazio); nenhum `ramon-drag-ghost` no repo (`grep -rn ramon-drag-ghost app/javascript` vazio).

- [ ] **Step 7: Commit do plano** — `git add docs/superpowers/plans/2026-12-07-visual-p12-visual-liderhub-p12-funil-quadro.md && git commit -m "docs(funil): plano do P12 (quadro do funil no visual LiderHub)"`.

- [ ] **Step 8: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: regras do `CLAUDE.md` do hub + `docs/regras-de-design.md`; Spec: prompt §6.3 + "Aceite contra os prints" + §9 "Funil (PR 7b)"). Corrigir o que for confirmado; rodar o Step 6 de novo.

- [ ] **Step 9: Push e PR.** `git push -u origin feat/funil-quadro` com os hooks do husky (o PR tem `.js`/`.vue`/`.scss`: pular hook não vale aqui; se falhar, conferir o `pnpm install` e o `npx husky install` do worktree e corrigir o que o hook acusar); corpo com `mattpocock-skills:pr`, contendo: a lista "Aceite da 6.3 contra os prints" e "Aceite dos estados" (menos `#hover` e `#lista`, que são do P13) **marcada**; as decisões 1a–1g (pergunta, recomendação, o que foi aplicado) e as diferenças da Task 1, Step 2, para o Eduardo confirmar no print; o caminho do `comparar.html`; o aviso "P12 e P13 sobem juntos (pacote G); não deployar o P12 sozinho". Se o classificador barrar `gh pr create`, deixar o comando com `--body-file` para o Eduardo rodar com `!`. CI 100% verde; merge contínuo com CI verde.

- [ ] **Step 10: Smoke** (seção nova no consolidado; roda depois do deploy do pacote G, num lead de teste da conta):
  a. Funil abre com cabeçalho 52, faixa de quadros e colunas 280; "N leads · R$ X" bate com a soma dos cartões.
  b. Um lead sem valor mostra "Sem valor"; um com tarefa vencida mostra "· atrasado" em vermelho; um com reunião marcada mostra "Reunião dd/mm hh h · <Closer>".
  c. Arrastar um cartão de Novo para Qualificação: o cartão levanta inclinado, a vaga fica na origem até entrar na outra coluna; ao soltar, contagem, % e soma mudam na hora; "Desfazer" do aviso devolve.
  d. Arrastar para Fechado/Documentos/Jurídico vindo de etapa aberta pede o valor; para Perdido pede o motivo; cancelar devolve o cartão.
  e. ⋯ da etapa → "Recolher coluna": vira a faixa de 40; recarregar a página mantém; clicar a faixa expande. Como agente (não admin), o ⋯ só tem "Recolher coluna".
  f. "+" da coluna Qualificação abre o Novo lead e cria em Qualificação.
  g. Buscar um nome que não existe + um responsável: aparece o cartão "Nenhum lead com estes filtros" com os chips; × tira um; "Limpar filtros" volta tudo.
  h. Recarregar com rede lenta (DevTools "Slow 4G"): colunas com nome e esqueletos, sem spinner.
  i. Abrir as Raias: cartões novos, arrasto igual.
  j. Escuro: repetir a, c e g.
  k. Na tela de 1366 da equipe: busca inteira; diminuir a janela até ~1280: vira lupa e abre ao clicar.
  l. Painel do lead (conversa): a barra da etapa está na cor da etapa.

- [ ] **Step 11: Aprovação e deploy (pacote G, depois do merge do P13).** O Eduardo aprova o `comparar.html` do pacote G (P12 + P13). Deploy só front (sem migração), comando pronto para ele rodar com `!` (trocar `<SHA>` pelo sha curto do último merge do pacote G; puxar a tag `sha-` evita a imagem velha da tag flutuante):

```
! ssh root@185.194.216.67 "cd /opt/intranet-ramon && docker pull ghcr.io/doods-maker/ramon-hub:sha-<SHA> && docker tag ghcr.io/doods-maker/ramon-hub:sha-<SHA> ghcr.io/doods-maker/ramon-hub:v4.15.1-ramon && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format '{{.Image}}' intranet-ramon-chatwoot-web-1 && docker image inspect --format '{{.Id}}' ghcr.io/doods-maker/ramon-hub:sha-<SHA>"
```

  Conferir que os dois ids batem, esperar ~2 min e `curl -s -o /dev/null -w '%{http_code}' https://chat.ramonantonio.adv.br/app/login` → `200`. Avisar o Eduardo para dar Ctrl+Shift+R. Registrar na memória do hub (`ramon-hub-plano-mestre-e-frentes`) o que subiu e a seção de smoke.
