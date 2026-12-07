# Visual LiderHub · P05: cabeçalho da conversa + `useTrocaEtapa` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O cabeçalho da conversa fica igual ao mockup aprovado (`conversas.html#comercial`, `#menu-etapa`, `#menu-ia`, `#menu-macros`, `#menu-resolver`, `#menu-mais`, `#perdido`, `#escritorio`, o cabeçalho-esqueleto do `#carregando` e o cabeçalho do `ligacao.html` a ~792 com o "›" apagado em Jurídico): barra de 48 alinhada com a do painel, seletor de etapa com "›" que respeita os gates (D18 = com), chip da IA também no Escritório (resposta 11), pílula de status, Macros visível com o painel aberto, Resolver/Abrir com a pele nova e a regra de recolhimento que deixa o nome inteiro de 342 a 842 (resposta 15). Antes, a troca de etapa com gates vira um módulo só (`useTrocaEtapa`), usado pelo cabeçalho, pelo painel do lead, pelo Funil e pelo lote.

**Architecture:** (1) Um módulo profundo `useTrocaEtapa({ salvar, salvarDireto })` guarda a regra inteira da troca de etapa (perda pede motivo, entrar no ganho pede valor, pular Documentos pede motivo e vira nota, "Ir para Documentos" divide o lote); quem chama só fornece o adaptador que grava (`leads/update`, `leads/move` + desfazer, ou `leads/bulkAction`). As regras puras (`tipoDaTroca`, `entradaNoGanho`, `proximaEtapa`) moram em `helpers/stage.js`, ao lado de `entraNoGanho`. (2) O cabeçalho mede a própria largura (é a largura da coluna da conversa) e um helper puro `recolhimento(largura, { escritorio, painelAberto })` devolve os degraus; os componentes ramon recebem os degraus por prop. Os pontos de extensão entram por uma linha cada no `ConversationHeader.vue`.

**Tech Stack:** Vue 3 `<script setup>`, Vuex, Tailwind (cores `n-*` de `theme/colors.js`), vue-i18n, Vitest + @vue/test-utils, `@vueuse/core` (`useElementSize`, `onKeyStroke`), `@vueuse/components` (`vOnClickOutside`), date-fns (`findSnoozeTime` do core). Sem backend.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (lei; §5.1 D18, §5.2 respostas 11 e 15, §5.3 c e i, §6 linha "Cabeçalho + menus abertos", §8 aceite) + anexo `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.1.4 inteiro (item a item e "Regra de recolhimento"), §6.2 "Cabeçalho", §9 PR 3 e o aceite "*Conversas: cabeçalho (PR 3)*". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html` (marcação do cabeçalho nas linhas 647–732, menus 1143–1208, CSS dos degraus em `base.css` 647–700 e `conversas.html` 92–120 e 173–175). Precedência: detalhe visual = mockup; comportamento divergente = parar e perguntar.

**Pacote de aprovação:** D · Conversa (P05 + P06 + P07: um `comparar.html` e um deploy). Depende de P01 (tokens e kit). Não entra: "Manter a IA atendendo" (P07), painel do lead (P09), painel de cliente ADVBOX (P11).

**Regra de engenharia (Eduardo):** neste PR, `mattpocock-skills:tdd` (teste antes do código em cada task), `mattpocock-skills:codebase-design` (a costura é `useTrocaEtapa`; o cabeçalho não decide gate nenhum), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

## Global Constraints

- Fork do Chatwoot v4.15.1, branch `ramon`. Um worktree por PR a partir de `origin/ramon`: `git worktree add ../ramon-hub-wt-p05-cabecalho -b feat/conversas-cabecalho origin/ramon`, depois `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install` (junção de `node_modules` quebra o vitest).
- Testes: `npx vitest run <arquivo>` (rodar com `TZ=UTC`, como o `pnpm test`); lint: `npx eslint <arquivos>`. Sem Ruby neste PR.
- Vue 3 `<script setup>`, PascalCase, **eventos custom em camelCase**. No vitest, `useToggle` do @vueuse não é reativo (duas cópias do Vue): usar `ref`.
- **Só classes Tailwind.** Cor de etapa vem do banco (`lead_stages.color`) por `:style` com `DEFAULT_STAGE_COLOR` de reserva (padrão de hoje). Hex só dentro de constante do kit (`ui.js`), nunca no template.
- **Tokens → classes do hub** (prompt §5; valores de fundo são os de hoje, D2): `--rh-border` → `border-n-weak` · `--rh-border-strong` → `border-n-strong` · `--rh-field` → `bg-n-alpha-black2` · `--rh-hover` → `bg-n-alpha-1` · `--rh-selected` → `bg-n-alpha-2` · `--rh-sunken` → `bg-n-sunken` (P01) · `--rh-pop` → `bg-n-solid-2` · `--rh-surface` dentro da coluna da conversa → `bg-n-surface-1` · `--rh-text-1/2/3` → `text-n-slate-12/11/10` · `--rh-icon` → `text-n-slate-10` · `--rh-icon-strong` → `text-n-slate-12` · `--rh-text-disabled` → `text-n-slate-8` · `--rh-accent` → `bg-n-brand` · `--rh-accent-text` → `text-n-blue-11` · `--rh-ia` → `bg-n-ia` (P01) · `--rh-warning-fg` → `text-[rgb(var(--ramon-atencao-texto))]` (#92400E/#FBBF24) · `--rh-danger-fg` → `text-[rgb(var(--ramon-perigo-texto))]` (#B4232F/#FF8A8F) · `--rh-success-fg` → `text-[rgb(var(--ramon-sucesso-texto))]` (#0F766E/#2DD4BF) (variáveis do P01; como bolinha, o mesmo `bg-[rgb(var(…))]`) · `--rh-shadow-pop` → `SOMBRA_POP` do P01. Raios: 6 `rounded-md`, 8 `rounded-lg`, 12 `rounded-xl`, pílula `rounded-full`.
- **Tipografia** (constantes do P01 em `ui.js`): 11/16 600 caps .06em = `SOBRESCRITO`; 12/16 = `TEXTO_META` (`text-xs leading-4`); 13/20 = `TEXTO_UI` (`text-[13px] leading-5`); 14/20 = `TEXTO_NOME` (`text-sm leading-5`). Pesos 400/500/600 (sem 700). Número em mono só no número (`font-mono tabular-nums`).
- **Regra de contraste:** `text-n-slate-10` nunca sobre `bg-n-alpha-2`, `bg-n-sunken` ou campo: ali vira `text-n-slate-11` (ex.: a dica da linha atual no menu de etapa).
- **Medidas do cabeçalho:** altura 48 (`h-12`), padding 0 16 (`px-4`), sem fundo próprio, borda inferior `border-n-weak`; gap 6 entre peças; avatar 36 redondo + selo WhatsApp 16 e 12 até o nome (gap 6 + `mr-1.5`); antes do grupo da direita 8 (gap 6 + `ml-0.5`); botões 32 (`h-8`).
- **Degraus** (largura da coluna da conversa, "menor que"): 960 só Escritório: chip da IA sem rótulo · 900: Resolver sem ⌄ (Adiar/Pendente no ⋯), chip da IA só ícone + bolinha (44) com painel aberto **ou fechado** · 780: Escritório com painel fechado, pílula só "Pendente" e motivo no subtítulo ("Conferir andamento · #318") · 720: Macros só ícone · 680: pílula só ícone (24) · 640: Resolver/Abrir só ícone · 560: avatar some · 480: pílula e Macros vão para o ⋯ · 420: Resolver/Abrir vai para o ⋯; etapa = bolinha + nome truncado (mín. 96, sem ⌄ e sem ›). Nunca somem: nome (mín. 72), seletor de etapa, ⋯. Painel aberto ⇒ subtítulo some em qualquer largura.
- Larguras de conferência (prompt §6.0 item 9): 1440 painel aberto **502**, painel fechado **842**, menu recolhido **702**; 1366 painel aberto **428**; 1280 painel aberto **342**, painel fechado **682**.
- **Etapa no código nunca pelo nome:** pelo `label` (`fase-fechado`, `fase-documentos`, `fase-juridico`, `fase-ultima-chance`) ou por `is_won`/`is_lost`. A interface não supõe 9 etapas: até o E3, Reunião agendada e Reunião realizada continuam no banco e aparecem no menu e no "›" pela posição.
- "Caixa do escritório" = `inbox.portaria_enabled`. Caixa Equipe (`inbox.equipe`) mantém o cabeçalho de hoje (spec `equipeCaixaETopo.spec.js`).
- **i18n:** chaves novas em `RAMON.CABECALHO.*` e `RAMON.IA_CONVERSA.*`, em `app/javascript/dashboard/i18n/locale/en/ramon.json` (inglês) **e** em `pt_BR/ramon.json` com o texto PT exato do mockup (o fork mantém o pt_BR junto desde os PRs #376–#389; o harness e a equipe usam `pt_BR`). Regra decidida pelo Eduardo em 07/12 (índice §6, pendência 9) e já escrita no `CLAUDE.md` do hub: front em `en.json` **e** `pt_BR.json`, inclusive os `ramon.json`; sem a chave em `pt_BR` a tela da equipe sairia em inglês. Mesma prática de P02, P04, P06, P07, P09 e P18. Nada de string solta. Nenhum `@` cru em string (lição #307).
- **Texto que fala com cliente:** nenhum neste PR (todas as chaves são de tela interna; a nota `RAMON.FUNIL.WON.NOTA_PULA_DOCUMENTOS` é nota interna do lead e não muda).
- **Microcopy PT (exata):** "Buscar etapa…" · "Funil Comercial" (exibido em caixa alta pelo CSS) · "pede valor" · "pede motivo" · "Avançar para {etapa}" · "{etapa} é a última etapa" · "Etapa: {etapa}. Trocar etapa" · "Aberta" · "Pendente" · "Conferir andamento" · "Adiada até {quando}" · "Adiada" · "Resolvida" · "Status: {status}" · "Macros" · "Buscar macro…" · "Gerenciar macros" · "Adiar até…" · "Adiar até" · "Daqui a 1 hora" · "Amanhã de manhã" · "Próxima semana" · "Escolher data e hora…" · "Marcar como pendente" · "Adiar ou marcar como pendente" · "Adiar · Marcar como pendente" · "Abrir painel do lead" / "Painel do lead" · "Abrir painel do cliente" / "Painel do cliente" · chip: "IA atendendo" · "IA de andamento" · "Só rascunho" · "Pausada" · "Aguardando a equipe" · "{nome} atendendo" · "{titulo}. Mudar quem atende" · menu da IA: "IA do Comercial" · "IA de andamento" · "IA atendendo" / "Responde sozinha nas conversas Pendentes" · "Só rascunho" / "A IA escreve; a equipe revisa e envia" · "Pausar IA nesta conversa" / "Ela para de responder até alguém devolver" · "Assumir a conversa" / "Você vira o atendente e a IA para" · "Devolver à IA" · "Perfil da IA". Resolver/Abrir/Reabrir/Mais ações reusam `CONVERSATION.HEADER.*` do core.
- Arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (este PR: `ConversationHeader.vue`, `ResolveAction.vue`, `MoreActions.vue`, `ConversationBox.vue`). Sem par em `enterprise/` (só front).
- `data-testid` existentes ficam: `ia-conversa-btn`, `ia-conversa-devolver`, `ia-conversa-pausar`, `ia-conversa-rascunho`, `ia-conversa-voltar`, `ia-conversa-assumir`, `ia-conversa-trilha`, `resolver-direto`, `lead-panel-toggle`, `lead-follow-up-banner`, `lead-sla-chip`, `stage-won-prompt`, `stage-won-value`, `stage-won-save`, `stage-won-skip`, `panel-stage`, `pula-documentos-*`, `bulk-*`.
- Conventional Commits (`refactor(funil): …`, `feat(conversas): …`). Repo **público**: dados de exemplo fictícios nas stories e specs (o único nome real permitido é "Eduardo Schlata").
- **Divergências do mockup que este PR assume (listar no corpo do PR para o Eduardo confirmar no print):** (1) menu da IA sem "Atendendo desde ontem, 19:42": o hub não tem esse dado (backend fora do P05); a segunda linha do cabeçalho do menu fica a linha de perfil de hoje ("Perfil: … (…)"); (2) decisão menor c ("Ver o que a IA anotou" e "Perfil da IA" entram, spec §5.3) aplicada pela metade: "Perfil da IA" entra, só para admin (a rota de hoje é de admin); "Ver o que a IA anotou" **não** entra porque a Memória do contato (A5) está desligada e o cartão `IaAnotou` só nasce no P18 (prompt §6.5.3): sem destino nem contagem, o link seria um botão morto. Quem cria o cartão (P18, linha "Link 'Ver o que a IA anotou'…") acrescenta o item no menu do chip, entre "Assumir" e "Perfil da IA", com a contagem; o spec do P05 deixa o teste "não mostra 'Ver o que a IA anotou'" para o P18 inverter; (3) Macros numa lista só (a API não diz caixa; "senão uma lista só", §6.1.4 item 7); (4) ⋯ com os itens do `MoreActions` de hoje + os que saem nos degraus ("vale a pele, não a lista"); (5) o recolhimento é medido pela largura da coluna por `ResizeObserver` (`useElementSize`), não por `@container`: a medida é a mesma, o ⋯ precisa saber em JS o que entrou nele e o jsdom não avalia container query; (6) até o E3 o "›" de Qualificação leva a Reunião agendada (ordem do banco), não a Proposta.

## Review Focus

1. **Nome longo** ("Maria Aparecida dos Santos Oliveira") a 342/428/502: o nome trunca com reticências, mas etapa e ⋯ continuam; Resolver, pílula e Macros vão para o ⋯ sem sobrepor nada. Teste na Task 8 (`ConversationHeader.spec.js`: largura 342 → `EtapaNoCabecalho` com `compacta`, ⋯ presente, pílula/Macros/Resolver fora da barra e dentro do ⋯) + helper `recolhimento` na Task 8.
2. **Conversa comercial sem lead** (204, 403, falha de rede, lead ainda carregando) e **painel aberto e fechado ao mesmo tempo pedindo o lead**: nada de seletor quebrado, e o `for_conversation` (que cria lead) sai **uma** vez por conversa (o índice `leads.conversation_id` não é único: dois POSTs simultâneos podem criar dois leads). Testes na Task 4 (dedupe em `leads/ensureForConversation`; `EtapaNoCabecalho` com ensure → `null` e com rejeição não renderiza nada).
3. **Tema escuro nos menus**: menus em `bg-n-solid-2` (#222), dica da linha atual em `text-n-slate-11` (nunca `slate-10` sobre o selecionado), destrutivo em `TOM.ruby`. Teste na Task 4 (classe da dica na linha atual) + prints escuros em cada task.
4. **1366 com o painel aberto (428)**: pílula e Macros no ⋯; dá para rodar uma macro pelo ⋯. Teste na Task 7 (`MoreActions` com `pilulaEMacrosNoMais` mostra "Macros" e, clicado, a lista do `MenuMacros`).
5. **Atalhos Alt+E / ⌘+Alt+E com o Resolver dentro do ⋯ (< 420)**: continuam resolvendo, porque o `ResolveAction` fica montado (`v-show`). Teste na Task 7 (com `resolverNoMais`, o `ResolveAction` existe e está oculto; o item "Resolver" do ⋯ emite `CMD_RESOLVE_CONVERSATION`).

---

### Task 1: Regras puras da troca de etapa + `useTrocaEtapa`

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/composables/useTrocaEtapa.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js` (estender)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useTrocaEtapa.spec.js` (novo; mocks no padrão de `usePulaDocumentos.spec.js`: `useMapGetter` lendo um objeto `getters`, `useI18n`, `useAlert`, `LeadsAPI.createNote`)

**Interfaces:**
- Consumes: `entraNoGanho(destino, origem)`, `pulaDocumentos(...)`, `DOCUMENTOS` (stage.js); `usePulaDocumentos() -> { pedeMotivo, anotar, documentos }`; getters `leadConfig/getStages`, `leadConfig/getEtapaDocumentos`.
- Produces (stage.js, puras):
  - `tipoDaTroca(destino, origem) -> 'perda' | 'ganho' | 'direto'` — perda: `destino.is_lost && origem?.id !== destino.id`; ganho: `entraNoGanho(destino, origem)`; o resto (inclusive reordenar na mesma etapa) é direto.
  - `entradaNoGanho(lead, etapas, ligada) -> LeadStage | null` — espelho de `Ramon::EtapaDeGanho.entrada`: Documentos (`label === 'fase-documentos' && is_won`) se `ligada && lead.thesis_passa_documentos && Number(lead.docs_total) > 0` e a etapa existe; senão a de `label === 'fase-fechado' && is_won`; senão a primeira `is_won` por `position`.
  - `proximaEtapa(atual, etapas, lead, ligada) -> LeadStage | null` — `null` em perda; em ganho, a próxima `is_won` por posição (`null` na última); em aberta, a próxima aberta por posição pulando `fase-ultima-chance`; da última aberta ou de Última chance, `entradaNoGanho(...)`. Ordena por `position` e, no empate, por `id`.
  - `ULTIMA_CHANCE = 'fase-ultima-chance'`.
- Produces (composable):
  - `useTrocaEtapa({ salvar, salvarDireto = salvar })`, com `salvar(lote) -> Promise<boolean>` e `lote = { ids: number[] | null, destino: LeadStage, extra: object }` (`ids: null` = todos os leads do pedido; `extra` = `{}` | `{ lost_reason }` | `{ value }`). O adaptador avisa o erro e devolve `false`; o composable nunca chama `useAlert` de gravação.
  - Retorna `{ pedido, trocar, confirmarPerda, confirmarGanho, cancelar, proxima }`:
    - `pedido: Ref<null | { tipo: 'perda' | 'ganho', leads, destino, pulando: number[], pedeMotivo: boolean, valorInicial: number | string | null }>` (`valorInicial` = `leads[0].value ?? null` com 1 lead; `null` no lote).
    - `trocar(leads: Lead[], destino) -> Promise<'perda' | 'ganho' | 'direto'>` — `leads` aceita `{ id }` sem etapa (lote com lead fora da lista: conta como entrar no ganho, como hoje).
    - `confirmarPerda({ lostReason }) -> Promise<boolean>`; `confirmarGanho({ value = null, motivo = '', paraDocumentos = false }) -> Promise<boolean>` (o mesmo formato do `confirmValue` do `WonValueModal`); `cancelar() -> void`; `proxima(lead) -> LeadStage | null`.

- [ ] **Step 1: Escrever os testes das regras puras** (em `stage.spec.js`)

Fixture com as etapas do Desenho 2 (ids 1–9: Novo `fase-novo`, Qualificação `fase-qualificacao`, Proposta `fase-negociacao`, Assinatura `fase-assinatura`, Última chance `fase-ultima-chance`, Fechado `fase-fechado` won, Documentos `fase-documentos` won, Jurídico `fase-juridico` won, Perdido lost; `position` = id) e a de hoje (Novo, Qualificação, Reunião agendada, Reunião realizada, Negociação, Última chance, Fechado, Documentos, Jurídico, Perdido).

```js
describe('tipoDaTroca', () => {
  it('perda quando entra no Perdido; reordenar dentro do Perdido é direto', () => {
    expect(tipoDaTroca(perdido, proposta)).toBe('perda');
    expect(tipoDaTroca(perdido, perdido)).toBe('direto');
  });
  it('ganho só vindo de aberta (ou de etapa desconhecida); ganho → ganho é direto', () => {
    expect(tipoDaTroca(fechado, assinatura)).toBe('ganho');
    expect(tipoDaTroca(fechado, undefined)).toBe('ganho');
    expect(tipoDaTroca(juridico, documentos)).toBe('direto');
  });
});
describe('proximaEtapa', () => {
  it('Novo → Qualificação → Proposta → Assinatura', () => { /* 3 expects pelos ids 2, 3, 4 */ });
  it('Assinatura e Última chance vão ao ganho (Fechado), pulando Última chance', () => {
    expect(proximaEtapa(assinatura, etapas, leadSemDocs, true)).toBe(fechado);
    expect(proximaEtapa(ultimaChance, etapas, leadSemDocs, true)).toBe(fechado);
  });
  it('tese que passa por Documentos, com checklist e chave ligada: o ganho entra em Documentos', () => {
    expect(proximaEtapa(assinatura, etapas, { thesis_passa_documentos: true, docs_total: 2 }, true)).toBe(documentos);
    expect(proximaEtapa(assinatura, etapas, { thesis_passa_documentos: true, docs_total: 2 }, false)).toBe(fechado);
  });
  it('funil de hoje (antes do E2): Negociação vai ao ganho; Qualificação vai a Reunião agendada', () => {});
  it('entre ganhos avança pela posição; Jurídico é a última (null); Perdido não tem próxima (null)', () => {});
  it('acha pelo label, nunca pelo nome: Fechado renomeado continua sendo a entrada do ganho', () => {
    expect(proximaEtapa(assinatura, [...semFechado, { ...fechado, name: 'Ganhou' }], leadSemDocs, true).label).toBe('fase-fechado');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js`
Expected: FAIL (`tipoDaTroca is not a function`).

- [ ] **Step 3: Implementar `tipoDaTroca`, `entradaNoGanho`, `proximaEtapa` e `ULTIMA_CHANCE` em `helpers/stage.js`**

Funções puras, sem importar Vue. `proximaEtapa` ordena uma cópia (`[...etapas].sort`), nunca a lista do store.

- [ ] **Step 4: Rodar e ver passar** (mesmo comando) — Expected: PASS.

- [ ] **Step 5: Escrever os testes do composable** (`useTrocaEtapa.spec.js`)

Etapas no getter: `novo {id:1}`, `fechado {id:7, label:'fase-fechado', is_won}`, `documentos {id:8, label:'fase-documentos', is_won}`, `juridico {id:9, label:'fase-juridico', is_won}`, `perdido {id:10, is_lost}`; `getEtapaDocumentos = true`. `salvar = vi.fn(async () => true)`, `salvarDireto = vi.fn(async () => true)`.

```js
it('aberta → aberta grava direto pelo salvarDireto, sem pedido', async () => {
  expect(await t.trocar([{ id: 5, lead_stage_id: 1 }], qualif)).toBe('direto');
  expect(salvarDireto).toHaveBeenCalledWith({ ids: null, destino: qualif, extra: {} });
  expect(t.pedido.value).toBeNull();
});
it('entrar no Perdido segura num pedido de perda e só grava no confirmar, com o motivo', async () => {
  await t.trocar([lead], perdido);
  expect(t.pedido.value).toMatchObject({ tipo: 'perda' });
  expect(salvar).not.toHaveBeenCalled();
  expect(await t.confirmarPerda({ lostReason: 'Preço' })).toBe(true);
  expect(salvar).toHaveBeenCalledWith({ ids: null, destino: perdido, extra: { lost_reason: 'Preço' } });
  expect(t.pedido.value).toBeNull();
});
it('aberta → ganho abre o pedido com o valor do lead; confirmar grava o valor num lote só', async () => {
  await t.trocar([{ id: 5, lead_stage_id: 1, value: '7200' }], fechado);
  expect(t.pedido.value).toMatchObject({ tipo: 'ganho', valorInicial: '7200', pedeMotivo: false });
  await t.confirmarGanho({ value: 7200 });
  expect(salvar).toHaveBeenCalledTimes(1);
  expect(salvar).toHaveBeenCalledWith({ ids: null, destino: fechado, extra: { value: 7200 } });
});
it('Pular (value null) não manda value', async () => { /* extra: {} */ });
it('ganho → ganho vai direto, sem pedido', async () => { /* lead em fechado → juridico: salvarDireto */ });
it('pula Documentos e fica no Fechado: grava na coluna escolhida e anota cada lead que pulou', async () => {
  await t.trocar([pulador /* thesis_passa_documentos, docs_total 2 */, comum], fechado);
  expect(t.pedido.value).toMatchObject({ pedeMotivo: true, pulando: [pulador.id] });
  await t.confirmarGanho({ motivo: 'Pasta pronta' });
  expect(salvar).toHaveBeenCalledWith({ ids: null, destino: fechado, extra: {} });
  expect(LeadsAPI.createNote).toHaveBeenCalledTimes(1);
  expect(LeadsAPI.createNote).toHaveBeenCalledWith(pulador.id, expect.stringContaining('Pasta pronta'));
});
it('"Ir para Documentos": quem pula vai para Documentos, o resto para a escolhida, sem nota', async () => {
  await t.trocar([pulador, comum], fechado);
  await t.confirmarGanho({ paraDocumentos: true });
  expect(salvar).toHaveBeenCalledWith({ ids: [comum.id], destino: fechado, extra: {} });
  expect(salvar).toHaveBeenCalledWith({ ids: [pulador.id], destino: documentos, extra: {} });
  expect(LeadsAPI.createNote).not.toHaveBeenCalled();
});
it('lote de um lead só que pula: "Ir para Documentos" grava um lote só, em Documentos', async () => {});
it('falha ao gravar mantém o pedido aberto (retry) e não anota', async () => {
  salvar.mockResolvedValueOnce(false);
  // trocar(pulador, fechado); confirmarGanho({ motivo: 'x' }) → false; pedido segue; createNote não chamado
});
it('cancelar limpa o pedido sem gravar', async () => {});
it('proxima(lead) usa as etapas e a chave do store', () => {
  expect(t.proxima({ lead_stage_id: 9 })).toBeNull();
  expect(t.proxima({ lead_stage_id: 4, thesis_passa_documentos: true, docs_total: 2 })).toEqual(documentos);
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useTrocaEtapa.spec.js`
Expected: FAIL (módulo não existe).

- [ ] **Step 7: Implementar `useTrocaEtapa` em `composables/useTrocaEtapa.js`**

`trocar`: origem de cada lead = `etapas.find(s => s.id === lead.lead_stage_id)`; perda se algum `tipoDaTroca` é perda; senão ganho se algum é ganho (`pulando` = ids com `pedeMotivo(destino, origem, lead)`); senão `await salvarDireto({ ids: null, destino, extra: {} })`. `confirmarGanho`: lotes = `paraDocumentos && pulando.length` ? `[{ ids: resto, destino }, { ids: pulando, destino: documentos.value }]` (sem lote vazio) : `[{ ids: null, destino }]`; `extra = value != null ? { value } : {}`; `ok = (await Promise.all(lotes.map(l => salvar({ ...l, extra })))).every(Boolean)`; com `ok && motivo && !paraDocumentos`, `await Promise.all(pulando.map(id => anotar(id, destino, motivo)))`; `ok` limpa o pedido. Comentário no topo: a regra vale para os 4 lugares (cabeçalho, painel, Funil, lote) e o atalho Ctrl K usa `tipoDaTroca`.

- [ ] **Step 8: Rodar e ver passar** (os dois specs) — Expected: PASS. Rodar também `usePulaDocumentos.spec.js` (não muda).

- [ ] **Step 9: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js app/javascript/dashboard/routes/dashboard/ramon/composables/useTrocaEtapa.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js app/javascript/dashboard/routes/dashboard/ramon/composables/specs/useTrocaEtapa.spec.js
git add <os 4 arquivos>
git commit -m "refactor(funil): useTrocaEtapa reúne perda com motivo, ganho com valor e pular Documentos"
```

---

### Task 2: Funil (arrastar, Ctrl K) e paleta passam pelo `useTrocaEtapa`

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue:16-30, 88-278, 775-805`
- Modify: `app/javascript/dashboard/composables/commands/useRamonLeadHotKeys.js:8, 71-98`
- Test (sem mudar nenhuma asserção): `components/kanban/specs/KanbanBoard.spec.js`, `composables/commands/spec/useRamonLeadHotKeys.spec.js`

**Interfaces:**
- Consumes: `useTrocaEtapa({ salvar, salvarDireto })`, `tipoDaTroca` (Task 1).
- Produces: nada novo; o Funil continua dono do `leads/getWonRequest` (Ctrl K).

- [ ] **Step 1: Rodar os specs antes (rede de segurança verde)**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/KanbanBoard.spec.js app/javascript/dashboard/composables/commands/spec/useRamonLeadHotKeys.spec.js`
Expected: PASS (estado de `origin/ramon`).

- [ ] **Step 2: Migrar o `KanbanBoard.vue`**

Um `ref` `movimento = { id, leadStageId, position }` gravado no início do `onMove`. `salvarDireto` = o caminho de hoje (`leads/move` com `position: newIndex`, toast com desfazer só quando troca de coluna, `boardVersion += 1` no erro). `salvar` = `leads/update` com `lead_stage_id: destino.id`, `position` só quando `destino.id === movimento.leadStageId` e há posição, e `...extra`; erro → `useAlert(RAMON.FUNIL.SAVE_ERROR)` e `false` (o modal fica aberto). `onMove` vira `troca.trocar([findLead(id) ?? { id }], findStage(leadStageId))`. Saem `pendingMove`, `lostModalOpen`, `wonModalOpen`, `confirmLost`, `confirmWon`, `wonPedeMotivo`, `pendingLead`; os modais abrem por `troca.pedido.value?.tipo === 'perda' | 'ganho'` com `:initial-value="troca.pedido.value.valorInicial"` e `:pede-motivo="troca.pedido.value.pedeMotivo"`. Cancelar = `troca.cancelar(); boardVersion.value += 1`. O watcher do `getWonRequest` grava `movimento = { id: request.id, leadStageId: request.leadStageId, position: request.position }` (o `salvar` precisa dele também no Ctrl K), chama `troca.trocar([request.lead ?? findLead(request.id) ?? { id: request.id }], findStage(request.leadStageId))` e limpa o pedido do store como hoje.

- [ ] **Step 3: Migrar o `useRamonLeadHotKeys.js`**

Trocar `entraNoGanho(stage, origem)` por `tipoDaTroca(stage, origem) === 'ganho'` (import de `helpers/stage`). O resto igual: a paleta não abre janela, então o ganho continua indo ao Funil por `leads/requestWon`, onde o `useTrocaEtapa` abre a janela de valor.

- [ ] **Step 4: Rodar os specs** (comando do Step 1) — Expected: PASS sem tocar em nenhum teste.

- [ ] **Step 5: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanBoard.vue app/javascript/dashboard/composables/commands/useRamonLeadHotKeys.js
git commit -am "refactor(funil): arrastar, Ctrl K e paleta usam useTrocaEtapa"
```

---

### Task 3: Painel do lead e ações em lote passam pelo `useTrocaEtapa`

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue:13-22, 190-215, 331-395` (o template do `stage-won-prompt` 1100–1148 só troca as ligações)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/BulkActionsBar.vue:14-19, 52-145, 298-330`
- Test (sem mudar asserções): `components/lead/specs/LeadPanelBody.spec.js`, `components/kanban/specs/BulkActionsBar.spec.js`

**Interfaces:**
- Consumes: `useTrocaEtapa` (Task 1).
- Produces: nada novo. O P09 vai trocar o bloco ETAPA do painel e herda esta ligação.

- [ ] **Step 1: Rodar os specs antes**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs/BulkActionsBar.spec.js`
Expected: PASS.

- [ ] **Step 2: Migrar o `LeadPanelBody.vue`**

`salvar = salvarDireto` = `leads/update` (`id`, `lead_stage_id: destino.id`, `...extra`); erro → alerta `RAMON.FUNIL.SAVE_ERROR`, `stageId` volta à etapa do lead, `false`. `onStageChange(id)`: `stageId = id`, `tipo = await troca.trocar([props.lead], alvo)`; em `'ganho'`, preenche o estado local do prompt (`wonValue = formatBrl(pedido.valorInicial)`, `wonMotivo = ''`, `wonFicar = false`). `wonPrompt` = `computed(() => troca.pedido.value?.tipo === 'ganho')`, `lostModalOpen` = `... === 'perda'`, `wonPedeMotivo` = `troca.pedido.value?.pedeMotivo`. Salvar/Pular montam `{ value, motivo: wonFicar ? wonMotivo.trim() : '', paraDocumentos: wonPedeMotivo && !wonFicar }` e chamam `troca.confirmarGanho`; `ok && motivo` → `notesTick += 1`; `!ok` → `troca.cancelar()` e `stageId` volta (o prompt fecha, como hoje). Perda: `confirmarPerda`; cancelar = `troca.cancelar()` + `stageId` volta. Troca de lead (watch de `props.lead.id`) chama `troca.cancelar()`. Saem `commitWon`, `confirmLostStage` e os imports de `entraNoGanho`/`usePulaDocumentos`.

- [ ] **Step 3: Migrar o `BulkActionsBar.vue`**

`salvar = salvarDireto` = `({ ids, destino, extra }) => runBulk({ ...(ids ? { ids } : {}), fields: { lead_stage_id: destino.id, ...extra } })`. `pickStage(stage)`: `closeMenus()` e `troca.trocar(selectedIds.value.map(id => leadDe(id) ?? { id }), stage)`. `pendingLostStage`/`pendingWonStage` viram `computed` do `pedido`; `pulandoIds` = `pedido.pulando`. `confirmWon` monta `{ motivo: wonFicar ? wonMotivo.trim() : '', paraDocumentos: pulando.length > 0 && !wonFicar }`. `faltaMotivo`, `wonMotivo` e `wonFicar` ficam locais. Saem `loteComDocumentos`, `wonDocumentos` e o import de `entraNoGanho`.

- [ ] **Step 4: Rodar os specs** (comando do Step 1) — Expected: PASS sem tocar em nenhum teste. Rodar também `useTrocaEtapa.spec.js` e `KanbanBoard.spec.js`.

- [ ] **Step 5: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/BulkActionsBar.vue
git commit -am "refactor(funil): painel do lead e lote usam useTrocaEtapa"
```

---

### Task 4: `EtapaNoCabecalho` (seletor dividido, menu 248, "›" com gates) + lead garantido pela store

**Files:**
- Modify: `app/javascript/dashboard/store/modules/leads.js:263-273` (`ensureForConversation` com uma promessa por conversa em curso)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (constantes do cabeçalho, se o P01 ainda não tiver equivalente)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/EtapaNoCabecalho.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CabecalhoConversa.story.vue` (Variants `menu-etapa` e `perdido`; cresce nas Tasks 5–8)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json` (bloco `RAMON.CABECALHO.ETAPA`)
- Test: `app/javascript/dashboard/store/modules/specs/leads/actions.spec.js` (estender), `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/EtapaNoCabecalho.spec.js` (novo)

**Interfaces:**
- Consumes: `useTrocaEtapa` (Task 1); `ramon/components/kanban/WonValueModal.vue` (`initialValue`, `pedeMotivo`; emite `confirmValue`, `cancelValue`), `ramon/components/kanban/LostReasonModal.vue` (`lostReasons`; emite `confirmMove`, `cancelMove`); getters `leads/getLeadByConversationId`, `leadConfig/getStages`, `leadConfig/getLostReasons`; P01: `SOBRESCRITO`, `TEXTO_UI`, `TEXTO_META`, `SOMBRA_POP`, `.ramon-flash`.
- Produces:
  - `EtapaNoCabecalho.vue` — props `conversationId: Number` (obrigatória), `compacta: Boolean` (degrau 420). Sem emits. Garante o lead (`leads/ensureForConversation`) quando ele não está no store; carrega `leadConfig/get` se as etapas estão vazias; não renderiza nada sem lead.
  - Constantes em `ui.js` (nomes usados pelas Tasks 5–8; antes de criar, `git grep -n "export const <NOME>" -- app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` para cada uma: **o item do menu lateral é do P02 (`ITEM_LATERAL`, `rounded-lg … font-medium`)** e o item de popover daqui chama `ITEM_POP` (o nome `ITEM_MENU` fica sem uso, para não confundir as duas peças; o P09 e o P11 consomem `ITEM_POP`); o `MENU`/`LINHA` antigos ficam para quem já os usa, como o P07). Valores do mockup `.pop.lista`/`.pop-item`/`.mp-*` (`base.css` 474–478, `conversas.html` 92–120): `MENU_FLUTUANTE` = `rounded-xl bg-n-solid-2 p-1 z-50` + `SOMBRA_POP` (sem borda: o anel de 1 px está na sombra); `ITEM_POP` = `flex h-8 w-full items-center gap-2 rounded-md px-2 text-left` + `TEXTO_UI` + `text-n-slate-12 hover:bg-n-alpha-1` (ícone 16 do item em `text-n-slate-10`; seta/check 14 `ml-auto`); `ITEM_POP_ALTO` = `ITEM_POP` sem `h-8`, com `min-h-11 items-start py-1.5`; `ABERTO_SECUNDARIO` = `border-n-strong bg-n-alpha-black2` (âncora secundária com o menu aberto: chip da IA, Macros; `.btn-sec.is-aberto`); `ABERTO_DIVIDIDO` = `border-n-strong` no `BOTAO_DIVIDIDO` + `bg-n-alpha-1` no segmento que abriu (`.btn-div.is-aberto`); `DIVISOR_MENU` = `-mx-1 my-1 h-px bg-n-weak`; `TITULO_MENU` = `px-2 pb-1 pt-2 text-n-slate-10` + `SOBRESCRITO`; `BUSCA_MENU` (campo 32 com lupa: `h-8 rounded-lg border border-n-weak bg-n-alpha-black2 pl-[34px] pr-2.5` + `TEXTO_UI`, lupa 16 `text-n-slate-10` a 11 da esquerda, `placeholder:text-n-slate-10`, foco `border-n-brand`); `BOTAO_CABECALHO` (secundário 32: `inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-n-weak bg-n-surface-1 px-3 font-medium text-n-slate-12 hover:border-n-strong hover:bg-n-alpha-black2` + `TEXTO_UI`); `BOTAO_DIVIDIDO` (`inline-flex h-8 shrink-0 items-stretch overflow-hidden rounded-lg border border-n-weak`; fundo por uso: `bg-n-alpha-black2` na etapa, `bg-n-surface-1` no Resolver); `ICONE_CABECALHO` (ghost 32: `inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-n-slate-10 hover:bg-n-alpha-1 hover:text-n-slate-12`). O `TEXTO_UI` 13/500 dos botões é a razão de não usar o `Button` do components-next aqui (o `sm` dele é 14).
  - `leads/ensureForConversation` passa a devolver a **mesma promessa** para a mesma conversa enquanto a primeira não termina.

- [ ] **Step 1: Teste do dedupe no store** (`actions.spec.js`)

```js
it('ensureForConversation em curso: duas chamadas para a mesma conversa fazem um POST só', async () => {
  let solta; axios.post.mockReturnValue(new Promise(r => { solta = r; }));
  const commit = vi.fn();
  const a = actions.ensureForConversation({ commit }, { conversationId: 99 });
  const b = actions.ensureForConversation({ commit }, { conversationId: '99' });
  solta({ data: { id: 7, conversation_id: 99 } });
  expect(await a).toEqual(await b);
  expect(axios.post).toHaveBeenCalledTimes(1);
  axios.post.mockResolvedValue({ data: { id: 7, conversation_id: 99 } });
  await actions.ensureForConversation({ commit }, { conversationId: 99 });
  expect(axios.post).toHaveBeenCalledTimes(2); // terminada, a próxima chamada busca de novo
});
```

- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/store/modules/specs/leads/actions.spec.js` — Expected: FAIL (2 POSTs).

- [ ] **Step 3: Implementar o dedupe** — `Map` no módulo (`chave = Number(conversationId)`), `.finally` apaga a chave; os dois testes de hoje do `ensureForConversation` seguem verdes. Comentário: o índice `leads.conversation_id` não é único e o painel e o cabeçalho pedem o lead juntos.

- [ ] **Step 4: Rodar e ver passar** (mesmo comando).

- [ ] **Step 5: Testes do `EtapaNoCabecalho`** (store Vuex real com getters/actions falsos, como no `ResolveAction.spec.js`; etapas do Desenho 2 da Task 1; lead `{ id: 5, conversation_id: 42, lead_stage_id: 2 /* Qualificação */ }`)

```js
it('sem lead no store, pede o lead pela store e mostra a etapa quando chega', async () => {
  // getLeadByConversationId → undefined; ensureForConversation resolve e o getter passa a achar
  expect(ensure).toHaveBeenCalledWith(expect.anything(), { conversationId: 42 });
  expect(w.find('[data-testid="etapa-cabecalho"]').text()).toContain('Qualificação');
});
it('ensure devolve null (204) ou falha: não renderiza nada', async () => {});
it('com o lead no store não pede de novo', () => {});
it('menu: busca, título do funil, abertas e ganhos na ordem, divisor e Perdido por último', async () => {
  await w.find('[data-testid="etapa-cabecalho-abrir"]').trigger('click');
  const itens = w.findAll('[data-testid="etapa-opcao"]').map(i => i.text());
  expect(itens[0]).toContain('Novo');
  expect(itens.at(-1)).toContain('Perdido');
  expect(w.find('[data-testid="etapa-busca"]').attributes('placeholder')).toBe('RAMON.CABECALHO.ETAPA.BUSCAR');
});
it('"pede valor" em Fechado, Documentos e Jurídico vindo de etapa aberta; "pede motivo" no Perdido', async () => {});
it('lead já ganho: nenhuma etapa de ganho diz "pede valor" (ganho → ganho não é ganho novo)', async () => {});
it('etapa atual marcada (check) e a dica dela em slate-11, nunca slate-10 sobre o selecionado', async () => {});
it('buscar "doc" deixa só Documentos (sem acento e sem caixa)', async () => {});
it('escolher Fechado abre a janela de valor (WonValueModal) e não grava antes do confirmar', async () => {});
it('escolher Perdido abre o LostReasonModal; confirmar grava lead_stage_id + lost_reason', async () => {});
it('escolher a etapa atual só fecha o menu', async () => {});
it('"›" em Assinatura abre a janela de valor; tooltip "Avançar para Fechado"', async () => {});
it('"›" em Qualificação grava Proposta direto (leads/update)', async () => {});
it('em Jurídico o "›" fica desabilitado (aria-disabled) com "Jurídico é a última etapa"; em Perdido ele some', async () => {});
it('compacta: sem chevron e sem "›", nome truncado com mín. 96', () => {});
it('etapa mudou (IA, automação ou pessoa): flash de 360 ms; trocar de conversa não pisca', async () => {
  vi.useFakeTimers(); /* muda lead_stage_id → classe ramon-flash; avança 360 ms → sai */
});
```

- [ ] **Step 6: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/EtapaNoCabecalho.spec.js` — Expected: FAIL.

- [ ] **Step 7: Implementar `EtapaNoCabecalho.vue` + i18n `RAMON.CABECALHO.ETAPA`**

Valores do mockup (`conversas.html#menu-etapa`, prompt §6.1.4 item 3):
- Seletor: `BOTAO_DIVIDIDO` + `bg-n-alpha-black2`, `data-testid="etapa-cabecalho"`. Segmento esquerdo (`data-testid="etapa-cabecalho-abrir"`, `aria-haspopup="menu"`, `aria-label` = `ETAPA.ARIA`): `px-2.5 gap-1.5`, bolinha 8 (`size-2 rounded-full`, cor da etapa por `:style`), nome `TEXTO_UI font-medium text-n-slate-12`, `i-lucide-chevron-down size-3 text-n-slate-10`; hover `bg-n-alpha-1`; menu aberto = `ABERTO_DIVIDIDO` (borda `border-n-strong` no seletor inteiro + `bg-n-alpha-1` no segmento esquerdo). Divisor `border-l border-n-weak`. Segmento direito (`data-testid="etapa-avancar"`): `w-[30px]`, `i-lucide-chevron-right size-3.5 text-n-slate-12`, `title`/`aria-label` = `ETAPA.AVANCAR` com o nome de `troca.proxima(lead)`; sem próxima em etapa de ganho: `aria-disabled="true"`, `text-n-slate-8 cursor-not-allowed`, título `ETAPA.ULTIMA` com o nome da etapa atual, clique ignorado (não usar `disabled`, para o tooltip aparecer); em perda: o segmento não existe. A largura acompanha o nome.
- `compacta`: sem chevron e sem segmento direito; o botão vira `block min-w-24 truncate` (bolinha inline antes do nome).
- Menu: `MENU_FLUTUANTE w-[248px] absolute left-0 top-full mt-1.5`, `role="menu"`, `aria-label` = `ETAPA.MENU_ARIA`. `BUSCA_MENU` com `data-testid="etapa-busca"`, placeholder `ETAPA.BUSCAR`, foco ao abrir, `mb-1`. `TITULO_MENU` com `ETAPA.FUNIL` (`uppercase tracking-[.06em]`). Itens (`ITEM_POP`, `role="menuitemradio"`, `aria-checked`, `data-testid="etapa-opcao"`): bolinha 8 + nome `TEXTO_UI` 400; atual em `bg-n-alpha-2` + `i-lucide-check size-3.5 text-n-slate-12 ml-auto`; dica `ml-auto TEXTO_META text-n-slate-10` (na atual `text-n-slate-11`): `ETAPA.PEDE_VALOR` quando `tipoDaTroca(etapa, atual) === 'ganho'`, `ETAPA.PEDE_MOTIVO` quando é `'perda'`. Ordem: as não-perdidas por `position`, `DIVISOR_MENU`, as de perda. Busca normaliza (`normalize('NFD')` sem diacríticos, minúsculas) e esconde o divisor se um dos lados ficar vazio; nada achado → linha `TEXTO_META text-n-slate-10` "Nenhuma etapa" (`ETAPA.VAZIO`). Esc e clique fora fecham (`onKeyStroke('Escape')`, `vOnClickOutside`).
- Escolher: fecha o menu; atual = nada; senão `troca.trocar([lead], etapa)`. Adaptador: `salvar = salvarDireto` = `leads/update` (`id`, `lead_stage_id`, `...extra`), erro → `useAlert(t('RAMON.FUNIL.SAVE_ERROR'))` e `false`. Modais por `troca.pedido` (iguais aos do Funil).
- Flash: watch de `lead.lead_stage_id` na mesma conversa liga `ramon-flash` por 360 ms (`setTimeout`); troca de `conversationId` não pisca.
- Chaves (en / pt_BR): `ETAPA.ARIA` "Stage: {etapa}. Change stage" / "Etapa: {etapa}. Trocar etapa" · `BUSCAR` "Search stage…" / "Buscar etapa…" · `FUNIL` "Sales funnel" / "Funil Comercial" · `PEDE_VALOR` "asks value" / "pede valor" · `PEDE_MOTIVO` "asks reason" / "pede motivo" · `AVANCAR` "Move to {etapa}" / "Avançar para {etapa}" · `ULTIMA` "{etapa} is the last stage" / "{etapa} é a última etapa" · `MENU_ARIA` "Change stage" / "Trocar etapa" · `VAZIO` "No stage" / "Nenhuma etapa".

- [ ] **Step 8: Rodar e ver passar** — o spec do Step 5 e `actions.spec.js`. Expected: PASS.

- [ ] **Step 9: Aceite contra os prints (menu de etapa)**

O harness é ignorado pelo git (`/tmp/*`): copiar do checkout principal para o worktree e criar a pasta dos prints (fora do repo): `mkdir -p tmp/design-harness "C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/D-conversa" && cp C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub/tmp/design-harness/{index.html,main.js,vite.config.mjs} tmp/design-harness/` (porta 6180; se estiver ocupada, `--port <alta> --strictPort` e trocar a URL abaixo). Story `CabecalhoConversa.story.vue` (padrão do `LeadPanelBody.story.vue`: `locale = 'pt_BR'`, `window.axios` respondendo por URL, store semeado no `init-state`): Variant `menu-etapa` = o `EtapaNoCabecalho` dentro de uma barra `h-12 px-4 border-b border-n-weak` de 502, lead "Valdir Rosa" em Qualificação, etapas do Desenho 2 com as cores do prompt §5.5, menu aberto no `onMounted` (clique no `etapa-cabecalho-abrir`); Variant `perdido` = lead em Perdido. Rodar `npx vite --config tmp/design-harness/vite.config.mjs` e fotografar claro e escuro:

```bash
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="C:/Users/dudsl/AppData/Local/Temp/chrome-p05" --window-size=1440,480 --virtual-time-budget=20000 --screenshot="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/D-conversa/p05-menu-etapa-depois-claro.png" "http://localhost:6180/?s=CabecalhoConversa&v=menu-etapa"
```

(`&tema=dark` → `-escuro.png`.) Comparar com `prints/conversas-menu-etapa-claro.png` / `-escuro.png` na região x 598–1100, y 0–420: seletor 32 de altura, raio 8, bolinha 8, "Qualificação" 13/500; menu 248 a 6 do botão, alinhado à esquerda; busca 32; "FUNIL COMERCIAL" 11/600; itens de 32; check 14 na atual; "pede valor" em Fechado, Documentos e Jurídico; divisor; Perdido com "pede motivo". Diferença aceita: etapas de reunião no menu enquanto o E3 não sai.

- [ ] **Step 10: Lint e commit**

```bash
C=app/javascript/dashboard/routes/dashboard/ramon/components/conversation
ARQ="app/javascript/dashboard/store/modules/leads.js app/javascript/dashboard/store/modules/specs/leads/actions.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js $C/EtapaNoCabecalho.vue $C/specs/EtapaNoCabecalho.spec.js $C/CabecalhoConversa.story.vue"
npx eslint $ARQ
git add $ARQ app/javascript/dashboard/i18n/locale/{en,pt_BR}/ramon.json
git commit -m "feat(conversas): etapa no cabeçalho com menu e avanço que respeitam os gates"
```

---

### Task 5: Chip da IA (pele nova, menu de 296, também no Escritório)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/IaDaConversa.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/composables/useQuemAtende.js:8-14` (cada estado ganha `ponto`; pessoa passa a `i-lucide-user-round`)
- Modify: `en/ramon.json`, `pt_BR/ramon.json` (`RAMON.IA_CONVERSA.CHIP.*`, `RAMON.IA_CONVERSA.MENU.*`)
- Modify: `CabecalhoConversa.story.vue` (Variant `menu-ia`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/IaDaConversa.spec.js`

**Interfaces:**
- Consumes: `useQuemAtende(pausaServidor) -> { pausa, pessoa, estado, visual, podeDevolver, devolver }`; `RamonIaConversasAPI.get`; P01: `bg-n-ia`, `TEXTO_UI`, `TEXTO_META`, `AvatarIniciais` (`tipo="ia"`); Task 4: `MENU_FLUTUANTE`, `ITEM_POP`, `ITEM_POP_ALTO`, `DIVISOR_MENU`, `BOTAO_CABECALHO`, `ABERTO_SECUNDARIO`.
- Produces: `IaDaConversa.vue` — props `soIcone: Boolean` (degraus 900/960), `escritorio: Boolean` (rótulo "IA de andamento" e nome do menu). `ESTADOS[*].ponto` (classes da bolinha): ia `bg-n-ia` · rascunho `bg-[rgb(var(--ramon-atencao-texto))]` · pausada `bg-n-slate-10` · pessoa `bg-n-brand` · equipe `bg-[rgb(var(--ramon-perigo-texto))]`.

- [ ] **Step 1: Atualizar o spec (mudança de desenho deliberada, §6.1.4 item 5) e escrever os testes novos**

As asserções de rótulo mudam porque o chip não leva mais a etapa (ela está no seletor) e a pessoa aparece pelo primeiro nome. Trocar as traduções falsas por `RAMON.IA_CONVERSA.CHIP.*` e ajustar: "IA atendendo · Qualificação" → "IA atendendo"; "Eduardo atendendo · IA parada" → rótulo "Eduardo" com `title` "Eduardo atendendo"; "Aguardando a equipe · IA parada" → "Aguardando a equipe"; "IA pausada" → "Pausada". Os testes de comportamento (Pausar, Só rascunho, Voltar, Devolver, Assumir, releitura, troca de conversa, Perdido) ficam com as mesmas asserções de dispatch e os mesmos `data-testid`. Novos:

```js
it('aria-label "<título>. Mudar quem atende" e title "<título>"', async () => {});
it('pessoa: ícone user-round, rótulo = primeiro nome ("Larissa"), bolinha bg-n-brand', async () => {});
it('estado IA: ícone bot e bolinha bg-n-ia; rascunho, pausada e equipe com a bolinha de cada um', async () => {});
it('soIcone: só ícone + bolinha, sem rótulo nem chevron', async () => {});
it('escritorio: rótulo "IA de andamento" e menu com "IA de andamento"; comercial: "IA do Comercial"', async () => {});
it('menu: avatar da IA, nome, linha do perfil; 3 estados com explicação; o atual marcado', async () => {});
it('"IA atendendo" com podeDevolver chama devolver (testid ia-conversa-devolver); com rascunho chama Voltar (ia-conversa-voltar)', async () => {});
it('pessoa atendendo: "Assumir" vira "Devolver à IA"', async () => {});
it('"Perfil da IA" só para admin e leva à tela Como a IA atende com ?alvo= (testid ia-conversa-trilha)', async () => {});
it('não mostra "Ver o que a IA anotou" (sem Memória do contato ainda)', async () => {});
```

- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/IaDaConversa.spec.js` — Expected: FAIL.

- [ ] **Step 3: Implementar**

Valores (`conversas.html#comercial`, `#menu-ia`, `#escritorio`; prompt §6.1.4 item 5, §6.2):
- Chip: `BOTAO_CABECALHO` com `px-2 gap-1.5` e `ml-0.5` (os 8 antes do grupo da direita); ícone 16 do estado (`text-n-slate-12`), bolinha `size-1.5 rounded-full` + `ponto`, rótulo `TEXTO_UI font-medium`, `i-lucide-chevron-down size-3 text-n-slate-10`. `soIcone`: `px-[7px]` (44 de largura), sem rótulo nem chevron. Menu aberto: `ABERTO_SECUNDARIO` + `aria-expanded="true"`. Cor só na bolinha (sai o `faded` colorido: D8).
- Rótulo: ia → `CHIP.IA` ("IA atendendo"; no Escritório `CHIP.IA_ANDAMENTO` "IA de andamento") · rascunho `CHIP.RASCUNHO` "Só rascunho" · pausada `CHIP.PAUSADA` "Pausada" · pessoa = primeiro nome · equipe `CHIP.EQUIPE` "Aguardando a equipe". Título: ia "IA atendendo" / "IA de andamento atendendo" · pessoa `CHIP.PESSOA_TITULO` "{nome} atendendo" · os outros = o rótulo. `aria-label` = `CHIP.ARIA` "{titulo}. Mudar quem atende".
- Menu: `MENU_FLUTUANTE w-[296px] absolute right-0 top-full mt-1.5`, `role="menu"`. Cabeçalho `flex items-center gap-2.5 px-2 pb-2.5 pt-2`: avatar da IA 28 (`<AvatarIniciais nome="IA" :tamanho="28" tipo="ia" />` do P01: quadrado 25%, petróleo, robô), nome `TEXTO_UI font-semibold text-n-slate-12` (`MENU.NOME_COMERCIAL` | `MENU.NOME_ANDAMENTO`), segunda linha `TEXTO_META text-n-slate-10` = a linha de perfil de hoje (`RAMON.IA_CONVERSA.PERFIL`). `DIVISOR_MENU`. Três `ITEM_POP_ALTO` `role="menuitemradio"` (ícone 16 com `mt-0.5`; título `TEXTO_UI font-medium`; explicação `TEXTO_META text-n-slate-10`, na atual `text-n-slate-11`; atual em `bg-n-alpha-2` + check 14 `text-n-slate-12`): "IA atendendo" (`i-lucide-bot`; `podeDevolver` → `devolverIa`, testid `ia-conversa-devolver` salvo com pessoa; rascunho sem `podeDevolver` → `escolher(null)`, testid `ia-conversa-voltar`) · "Só rascunho" (`i-lucide-file-pen-line`, `escolher('rascunho')`, `ia-conversa-rascunho`) · "Pausar IA nesta conversa" (`i-lucide-pause`, `escolher('pausada')`, `ia-conversa-pausar`). Atual = `pausada` se `pausa === 'pausada'` ou o servidor diz pausada; `rascunho` se `pausa === 'rascunho'`; senão `ia`. `DIVISOR_MENU`. "Assumir a conversa" (`i-lucide-user-check`, `escolher('pausada', { assumir: true })`, `ia-conversa-assumir`) ou, com pessoa, "Devolver à IA" (`i-lucide-bot`, `devolverIa`, `ia-conversa-devolver`). Se admin: `DIVISOR_MENU` e "Perfil da IA" (`i-lucide-sliders-horizontal` + `i-lucide-external-link size-3.5 ml-auto`, `verNaTrilha`, `ia-conversa-trilha`). Fecha com Esc, clique fora e depois de cada ação.
- Chaves novas en / pt_BR: `CHIP.IA` "AI handling" / "IA atendendo" · `CHIP.IA_ANDAMENTO` "Case-status AI" / "IA de andamento" · `CHIP.IA_ANDAMENTO_TITULO` "Case-status AI handling" / "IA de andamento atendendo" · `CHIP.RASCUNHO` "Drafts only" / "Só rascunho" · `CHIP.PAUSADA` "Paused" / "Pausada" · `CHIP.EQUIPE` "Waiting for the team" / "Aguardando a equipe" · `CHIP.PESSOA_TITULO` "{nome} handling" / "{nome} atendendo" · `CHIP.ARIA` "{titulo}. Change who handles" / "{titulo}. Mudar quem atende" · `MENU.NOME_COMERCIAL` "Sales AI" / "IA do Comercial" · `MENU.NOME_ANDAMENTO` "Case-status AI" / "IA de andamento" · `MENU.IA` "AI handling" / "IA atendendo" · `MENU.IA_SUB` "Replies on its own in Pending conversations" / "Responde sozinha nas conversas Pendentes" · `MENU.RASCUNHO` "Drafts only" / "Só rascunho" · `MENU.RASCUNHO_SUB` "The AI writes; the team reviews and sends" / "A IA escreve; a equipe revisa e envia" · `MENU.PAUSAR` "Pause AI in this conversation" / "Pausar IA nesta conversa" · `MENU.PAUSAR_SUB` "It stops replying until someone gives it back" / "Ela para de responder até alguém devolver" · `MENU.ASSUMIR` "Take over the conversation" / "Assumir a conversa" · `MENU.ASSUMIR_SUB` "You become the handler and the AI stops" / "Você vira o atendente e a IA para" · `MENU.DEVOLVER` "Give back to the AI" / "Devolver à IA" · `MENU.PERFIL` "AI profile" / "Perfil da IA". As chaves `ESTADO.*_ETAPA` e `TRILHA` ficam (outros usos/registro); apagar só o que ficar sem uso (`grep` antes).

- [ ] **Step 4: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/IaDaConversa.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FaixaQuemAtende.spec.js` (a `FaixaQuemAtende` também lê `ESTADOS`; o P09 a remove) — Expected: PASS.

- [ ] **Step 5: Aceite contra os prints (menu da IA)**

Variant `menu-ia` (chip na barra de 502, menu aberto no `onMounted`) e `menu-ia-escritorio-842` (Escritório, 842, sem menu). Fotografar claro/escuro como na Task 4 (`p05-menu-ia-depois-<tema>.png`) e comparar com `conversas-menu-ia-claro.png`/`-escuro.png` (x 598–1100, y 0–440): menu 296 alinhado à direita do chip, 6 abaixo; avatar 28 quadrado petróleo; itens altos ≥ 44; check na atual; divisores; cor da IA só no avatar e na bolinha. No Escritório a 842: robô + bolinha, sem rótulo (`conversas-escritorio-painel-fechado-escuro.png`).

- [ ] **Step 6: Lint e commit**

```bash
npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/conversation/IaDaConversa.vue app/javascript/dashboard/routes/dashboard/ramon/composables/useQuemAtende.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/IaDaConversa.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CabecalhoConversa.story.vue
git commit -am "feat(conversas): chip da IA neutro com menu de quem atende, também no Escritório"
```

---

### Task 6: Pílula de status e botão de Macros

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/cabecalho.js` (helpers puros do cabeçalho; nesta task, `quandoAdiada`, `rotulosAdiar` e `aparenciaDoStatus`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`PILULA_STATUS`, nome reservado pelo P01 para este pacote; conferir com `git grep` antes)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/PilulaStatus.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/MenuMacros.vue`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoMacros.vue`
- Modify: `en/ramon.json`, `pt_BR/ramon.json` (`RAMON.CABECALHO.STATUS.*`, `RAMON.CABECALHO.MACROS.*`)
- Modify: `CabecalhoConversa.story.vue` (Variant `menu-macros`)
- Test: `ramon/helpers/specs/cabecalho.spec.js`, `components/conversation/specs/PilulaStatus.spec.js`, `components/conversation/specs/BotaoMacros.spec.js` (novos)

**Interfaces:**
- Consumes: getters `macros/getMacros`, `macros/getUIFlags`; actions `macros/get`, `macros/execute`; `useUISettings` (`macros_display_order`, a mesma ordem do `Macros/List.vue`); `resolveActionName`, `resolveLabels` de `routes/dashboard/settings/macros/macroHelper`; `useAccount().accountScopedUrl`; `findSnoozeTime` e `SNOOZE_OPTIONS` (core).
- Produces:
  - `quandoAdiada(snoozedUntil: string | null, agora: Date) -> string | null` — hoje: `"14h"` / `"14h30"`; outro dia: `"14/12"`; sem data: `null`.
  - `rotulosAdiar(agora: Date) -> { umaHora: string, amanha: string, proximaSemana: string }` — a partir de `findSnoozeTime(an_hour_from_now | until_tomorrow | until_next_week, agora)`: `"15:06"`, `"seg, 09:00"`, `"seg, 14/12"` (dia da semana `Intl.DateTimeFormat('pt-BR', { weekday: 'short' })` sem o ponto). Usado na Task 7.
  - `aparenciaDoStatus(status, escritorio) -> { icone: string, corIcone: string, chave: string, motivo: boolean }` — a tabela única do item 6 (ícone, cor do ícone, chave i18n do texto, se leva "Conferir andamento"); usada pela `PilulaStatus` e pela linha de status do ⋯ (Task 7).
  - `PilulaStatus.vue` — props `status: 'open' | 'pending' | 'snoozed' | 'resolved'`, `snoozedUntil: String`, `escritorio: Boolean`, `soIcone: Boolean` (680), `semMotivo: Boolean` (780). Usado pela Task 8 e, como linha, pelo ⋯ (Task 7).
  - `MenuMacros.vue` — prop `conversationId: Number`; emite `feito` depois de rodar uma macro. Conteúdo do popover (busca, lista, rodapé); usado pelo `BotaoMacros` e pelo ⋯ (Task 7).
  - `BotaoMacros.vue` — props `conversationId: Number`, `soIcone: Boolean` (720).

- [ ] **Step 1: Testes dos helpers** (`cabecalho.spec.js`; `agora = new Date(2026, 11, 6, 14, 6)`, um domingo, como o mockup)

```js
it('rotulosAdiar: 15:06 · seg, 09:00 · seg, 14/12', () => {
  expect(rotulosAdiar(agora)).toEqual({ umaHora: '15:06', amanha: 'seg, 09:00', proximaSemana: 'seg, 14/12' });
});
it('quandoAdiada: hoje 14:00 → "14h"; 14:30 → "14h30"; outro dia → "14/12"; sem data → null', () => {});
it('aparenciaDoStatus: pendente neutra no comercial e âmbar com motivo no escritório; aberta azul; resolvida verde', () => {
  expect(aparenciaDoStatus('pending', false)).toMatchObject({ icone: 'i-lucide-clock', corIcone: 'text-n-slate-11', motivo: false });
  expect(aparenciaDoStatus('pending', true).motivo).toBe(true);
  expect(aparenciaDoStatus('open', false)).toMatchObject({ icone: 'i-lucide-circle-dot', corIcone: 'text-n-blue-11' });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cabecalho.spec.js` — Expected: FAIL (módulo não existe).

- [ ] **Step 2b: Implementar `quandoAdiada`, `rotulosAdiar` e `aparenciaDoStatus` em `helpers/cabecalho.js`** — `findSnoozeTime` devolve segundos Unix: `new Date(ts * 1000)`.

- [ ] **Step 2c: Rodar e ver passar** (mesmo comando) — Expected: PASS.

- [ ] **Step 3: Testes da pílula** (`PilulaStatus.spec.js`)

```js
it('Pendente no comercial é neutra: relógio e texto em slate-11, sem âmbar', () => {});
it('Pendente no escritório: "Pendente · Conferir andamento" com o relógio âmbar', () => {});
it('escritório com semMotivo: só "Pendente"', () => {});
it('Aberta com circle-dot azul (text-n-blue-11); Resolvida com circle-check no verde de sucesso', () => {});
it('Adiada até 14h (hoje) e "Adiada" sem data', () => {});
it('soIcone: 24×24, sem texto, aria-label e title "Status: Pendente"', () => {});
```

- [ ] **Step 4: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/PilulaStatus.spec.js` — Expected: FAIL.

- [ ] **Step 4b: Implementar `PilulaStatus.vue` e `PILULA_STATUS`**

Valores (prompt §6.1.4 item 6, `base.css` 313–322 `.pil-st`): `PILULA_STATUS` = `inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-n-sunken pl-2 pr-2.5` + `TEXTO_META font-medium text-n-slate-11`; ícone `size-3.5`, pela `aparenciaDoStatus`: aberta `i-lucide-circle-dot text-n-blue-11` · pendente `i-lucide-clock` (`text-n-slate-11` no comercial; `text-[rgb(var(--ramon-atencao-texto))]` no Escritório) · adiada `i-lucide-alarm-clock text-n-slate-10` · resolvida `i-lucide-circle-check text-[rgb(var(--ramon-sucesso-texto))]`. Motivo do Escritório num `<span>` (`STATUS.MOTIVO_ESCRITORIO`) depois de " · ". `soIcone`: `size-6 justify-center p-0`, texto fora do DOM, `aria-label`/`title` = `STATUS.ARIA`. Chaves en / pt_BR: `STATUS.ABERTA` "Open"/"Aberta" · `PENDENTE` "Pending"/"Pendente" · `MOTIVO_ESCRITORIO` "Check case status"/"Conferir andamento" · `ADIADA` "Snoozed until {quando}"/"Adiada até {quando}" · `ADIADA_SEM_DATA` "Snoozed"/"Adiada" · `RESOLVIDA` "Resolved"/"Resolvida" · `ARIA` "Status: {status}"/"Status: {status}".

- [ ] **Step 4c: Rodar e ver passar** (comando do Step 4) — Expected: PASS.

- [ ] **Step 5: Testes de Macros** (`BotaoMacros.spec.js`)

```js
it('botão "Macros" com zap; soIcone: 32×32, sem texto, title "Macros"', () => {});
it('abre o popover de 296 com busca, a lista na ordem salva e "Gerenciar macros" para settings/macros', async () => {});
it('cada linha: nome 13/500 e resumo das ações "Enviar mensagem + Adicionar etiqueta: sem-documentacao"', async () => {});
it('buscar filtra pelo nome sem acento; sem resultado mostra "Nenhuma macro"', async () => {});
it('clicar roda macros/execute nesta conversa, avisa e fecha', async () => {
  expect(execute).toHaveBeenCalledWith(expect.anything(), { macroId: 3, conversationIds: [42] });
});
it('sem macros: texto MACROS.LIST.404 e o link de criar', async () => {});
```

- [ ] **Step 6: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoMacros.spec.js` — Expected: FAIL.

- [ ] **Step 6b: Implementar `MenuMacros.vue` e `BotaoMacros.vue`**

Valores (`conversas.html#menu-macros`, prompt §6.1.4 item 7): botão `BOTAO_CABECALHO` com `i-lucide-zap size-4` + `MACROS.BOTAO` "Macros", `aria-haspopup="menu"`, `title` "Macros"; aberto = `ABERTO_SECUNDARIO` + `aria-expanded="true"`; `soIcone` → `w-8 px-0 justify-center`, sem texto. Popover `MENU_FLUTUANTE w-[296px] absolute right-0 top-full mt-1.5`. `MenuMacros`: `BUSCA_MENU` ("Buscar macro…", `mb-1`), lista de `ITEM_POP_ALTO` (`i-lucide-zap size-4` + título `TEXTO_UI font-medium` truncado + resumo `TEXTO_META text-n-slate-10`, quebra normal), resumo = `macro.actions.map(resolveActionName)` unidos por " + ", com os rótulos (`resolveLabels`) em `add_label`/`remove_label`; ordem pela chave `macros_display_order` do `useUISettings`, igual ao `Macros/List.vue`; `macros/get` ao montar se a lista estiver vazia; carregando = `MACROS.LOADING` + spinner 16. Rodapé `-mx-1 -mb-1 mt-1 flex justify-end border-t border-n-weak px-3 py-2` com o link `TEXTO_META font-medium text-n-blue-11` "Gerenciar macros" (`accountScopedUrl('settings/macros')`). O "Dados de exemplo" do mockup não entra. Execução igual à do `MacroItem.vue` (`macros/execute` + `useTrack(EXECUTED_A_MACRO)` + alertas `MACROS.EXECUTE.EXECUTED_SUCCESSFULLY` / `MACROS.ERROR`). Chaves: `MACROS.BOTAO` "Macros"/"Macros" · `MACROS.BUSCAR` "Search macro…"/"Buscar macro…" · `MACROS.GERENCIAR` "Manage macros"/"Gerenciar macros" · `MACROS.VAZIO_BUSCA` "No macro"/"Nenhuma macro".

- [ ] **Step 6c: Rodar e ver passar** (comando do Step 6 + `cabecalho.spec.js` e `PilulaStatus.spec.js`) — Expected: PASS.

- [ ] **Step 7: Aceite contra os prints (Macros)**

Variant `menu-macros` (botão na barra de 502 com popover aberto; 4 macros fictícias com as ações do mockup). Fotografar claro/escuro (`p05-menu-macros-depois-<tema>.png`) e comparar com `conversas-menu-macros-claro.png`/`-escuro.png`: popover 296 à direita do botão, busca 32, itens altos com zap 16, resumo 12 cinza, rodapé 36 com "Gerenciar macros". Diferença aceita: sem os grupos "COMERCIAL / TODAS AS CAIXAS" e sem "Dados de exemplo".

- [ ] **Step 8: Lint e commit**

```bash
R=app/javascript/dashboard/routes/dashboard/ramon
npx eslint $R/helpers/cabecalho.js $R/helpers/ui.js $R/helpers/specs/cabecalho.spec.js $R/components/conversation/{PilulaStatus,MenuMacros,BotaoMacros}.vue $R/components/conversation/specs/{PilulaStatus,BotaoMacros}.spec.js $R/components/conversation/CabecalhoConversa.story.vue
git add $R/helpers/cabecalho.js $R/helpers/ui.js $R/helpers/specs/cabecalho.spec.js $R/components/conversation/{PilulaStatus,MenuMacros,BotaoMacros}.vue $R/components/conversation/specs/{PilulaStatus,BotaoMacros}.spec.js $R/components/conversation/CabecalhoConversa.story.vue app/javascript/dashboard/i18n/locale/{en,pt_BR}/ramon.json
git commit -m "feat(conversas): pílula de status e botão de Macros no cabeçalho"
```

---

### Task 7: Pele do Resolver (com "Adiar até…") e do ⋯ com os itens que saem nos degraus

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/SubmenuAdiar.vue`
- Modify: `app/javascript/dashboard/components/buttons/ResolveAction.vue:23-28, 189-288` (só pele + props; lógica e o `resolverDireto` do #383 ficam)
- Modify: `app/javascript/dashboard/components/widgets/conversation/MoreActions.vue:110-148` (pele + prop `degraus` + itens que entram nos degraus)
- Modify: `en/ramon.json`, `pt_BR/ramon.json` (`RAMON.CABECALHO.RESOLVER.*`)
- Modify: `CabecalhoConversa.story.vue` (Variants `menu-resolver`, `menu-mais`)
- Test: `app/javascript/dashboard/components/buttons/specs/ResolveAction.spec.js` (estender), `app/javascript/dashboard/components/widgets/conversation/specs/MoreActions.spec.js` (novo)

**Interfaces:**
- Consumes: `rotulosAdiar` e `aparenciaDoStatus` (Task 6), `findSnoozeTime`, `MenuMacros` (Task 6), constantes da Task 4, `emitter` + `CMD_RESOLVE_CONVERSATION` / `CMD_REOPEN_CONVERSATION`.
- Produces:
  - `SubmenuAdiar.vue` — prop `conversationId: Number`; emite `feito`. Grava a soneca (`toggleStatus` com `status: 'snoozed'` e `snoozedUntil = findSnoozeTime(...)`, alerta `CONVERSATION.CHANGE_STATUS`); "Escolher data e hora…" abre a soneca do ninja-keys (`ninja.open({ parent: 'snooze_conversation' })`).
  - `ResolveAction.vue` — props novas `semMenu: Boolean` (900) e `soIcone: Boolean` (640); saem `color`/`variant` (sem uso desde que o 2º `ResolveAction` saiu do painel).
  - `MoreActions.vue` — prop nova `degraus: Object` (default `{}`; o shape é o retorno de `recolhimento`, Task 8: `resolverSemMenu`, `resolverSoIcone`, `resolverNoMais`, `pilulaEMacrosNoMais`, mais `status`, `snoozedUntil`, `escritorio` para a linha de status). Sem a prop, comportamento de hoje com a pele nova.

- [ ] **Step 1: Testes do Resolver** (em `ResolveAction.spec.js`; os 3 de hoje ficam)

```js
it('aberta: botão dividido "Resolver | ⌄"; o ⌄ abre o menu de 232 com Resolver, "Adiar até…" e "Marcar como pendente"', async () => {});
it('"Adiar até…" abre o submenu com "Daqui a 1 hora 15:06", "Amanhã de manhã seg, 09:00", "Próxima semana seg, 14/12" e "Escolher data e hora…"', async () => {
  vi.setSystemTime(new Date(2026, 11, 6, 14, 6));
});
it('"Daqui a 1 hora" grava snoozed com o horário de findSnoozeTime', async () => {});
it('"Marcar como pendente" grava pending', async () => {});
it('semMenu: sem o ⌄', () => {});
it('soIcone: 32×32, só circle-check, aria-label e title "Resolver"; Pendente do comercial vira circle-dot "Abrir"', () => {});
it('Pendente do comercial: "Abrir" secundário com circle-dot, sem ⌄; Escritório: resolver-direto com circle-check', () => {});
```

- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/components/buttons/specs/ResolveAction.spec.js`.

- [ ] **Step 3: Implementar `SubmenuAdiar.vue` e a pele do `ResolveAction.vue`**

Valores (`conversas.html#menu-resolver`, prompt §6.1.4 item 8): aberta = `BOTAO_DIVIDIDO` + `bg-n-surface-1`: segmento "Resolver" (`px-3 gap-1.5`, `i-lucide-circle-check size-4` + `TEXTO_UI font-medium`, hover `bg-n-alpha-1`) e ⌄ (`w-[30px] border-l border-n-weak`, `i-lucide-chevron-down size-3`, `aria-haspopup="menu"`, `aria-label` = `RESOLVER.MENU_ARIA`, `title` = `RESOLVER.MENU_TITLE`; aberto = `ABERTO_DIVIDIDO` no ⌄ + `aria-expanded="true"`); resolvida = o mesmo com `i-lucide-rotate-ccw` + "Reabrir"; Pendente do comercial e adiada = `BOTAO_CABECALHO` `i-lucide-circle-dot` + "Abrir", sem ⌄; Escritório em Pendente = `BOTAO_CABECALHO` `i-lucide-circle-check` + "Resolver" (`data-testid="resolver-direto"`). Sai `shadow`/`outline`. Carregando: o ícone vira `i-lucide-loader-circle animate-spin` e o botão fica `disabled`. `soIcone`: `w-8 px-0 justify-center`, sem texto, `aria-label`/`title` = o rótulo. Menu do ⌄: `MENU_FLUTUANTE w-[232px] absolute right-0 top-full mt-1.5`, `ITEM_POP` com ícone 16: ação principal (Resolver `circle-check` ou Reabrir) · "Adiar até…" (`i-lucide-alarm-clock`, `i-lucide-chevron-right size-3.5 ml-auto`, aberto em `bg-n-alpha-1`) · "Marcar como pendente" (`i-lucide-clock`). `SubmenuAdiar`: `MENU_FLUTUANTE w-[240px] absolute top-0 right-full mr-1` (à esquerda, como no mockup), `TITULO_MENU` "Adiar até", três `ITEM_POP` com o horário à direita (`ml-auto TEXTO_META text-n-slate-10`, só os números em `font-mono tabular-nums`), `DIVISOR_MENU`, "Escolher data e hora…" (`i-lucide-calendar-days`). Alt+M segue clicando o ⌄ quando ele existe. Chaves en / pt_BR: `RESOLVER.ADIAR` "Snooze until…"/"Adiar até…" · `ADIAR_TITULO` "Snooze until"/"Adiar até" · `UMA_HORA` "In 1 hour"/"Daqui a 1 hora" · `AMANHA` "Tomorrow morning"/"Amanhã de manhã" · `PROXIMA_SEMANA` "Next week"/"Próxima semana" · `ESCOLHER` "Pick date and time…"/"Escolher data e hora…" · `PENDENTE` "Mark as pending"/"Marcar como pendente" · `MENU_ARIA` "Snooze or mark as pending"/"Adiar ou marcar como pendente" · `MENU_TITLE` "Snooze · Mark as pending"/"Adiar · Marcar como pendente".

- [ ] **Step 4: Rodar e ver passar** (comando do Step 2) — Expected: PASS, inclusive os 3 testes de hoje (`resolverDireto` do #383).

- [ ] **Step 5: Testes do ⋯** (`MoreActions.spec.js`; store Vuex falso com `getSelectedChat`, `inboxes/getInbox`, `muteConversation`; `useAdmin` mockado; `emitter.emit` espiado)

```js
it('⋯ ghost 32 com ellipsis e "Mais ações"; aberto em bg-n-alpha-2; menu de 224 alinhado à direita', async () => {});
it('itens de hoje: Silenciar (ou Reativar), Enviar transcrição e, para admin, Rodar fluxo', async () => {});
it('resolverSemMenu: entram "Adiar até…" (com o submenu) e "Marcar como pendente" antes de um divisor', async () => {});
it('pilulaEMacrosNoMais: linha "Status: Pendente" (só leitura) e "Macros", que troca o menu pela lista do MenuMacros', async () => {});
it('resolverNoMais: o ResolveAction continua montado e oculto (atalhos vivos); o item "Resolver" emite CMD_RESOLVE_CONVERSATION', async () => {});
it('resolverNoMais em Pendente do comercial: o item é "Abrir" e emite CMD_REOPEN_CONVERSATION; no Escritório é "Resolver"', async () => {});
it('passa semMenu e soIcone ao ResolveAction', () => {});
```

- [ ] **Step 6: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/MoreActions.spec.js` — Expected: FAIL.

- [ ] **Step 6b: Implementar a pele do `MoreActions.vue`**

Valores (`conversas.html#menu-mais`, prompt §6.1.4 item 9): raiz `relative flex items-center gap-1.5`; `ResolveAction` com `v-show="!degraus.resolverNoMais"`, `:sem-menu`, `:so-icone`; ⋯ = `ICONE_CABECALHO` com `i-lucide-ellipsis size-4`, `aria-label`/`title` = `CONVERSATION.HEADER.MORE_ACTIONS`, aberto em `bg-n-alpha-2 text-n-slate-12`. Menu `MENU_FLUTUANTE w-[224px] absolute right-0 top-full mt-1.5`, `ITEM_POP` com ícone 16. Ordem: (a) do degrau, na ordem Resolver/Abrir/Reabrir → linha de status (`aparenciaDoStatus` da Task 6: ícone 16 na cor dele + "Status: …", `cursor-default text-n-slate-11`, sem clique) → "Macros" (`i-lucide-zap`, `i-lucide-chevron-right` à direita) → "Adiar até…" → "Marcar como pendente"; (b) `DIVISOR_MENU` se houve (a); (c) os itens de hoje (`actionMenuItems`, ícones de hoje). Sai o `DropdownMenu`; `handleActionClick`, os `emitter.on` e os modais (transcrição, Rodar fluxo) ficam. Destrutivo (se um dia entrar) em `text-[rgb(var(--ramon-perigo-texto))]` no ícone e no texto, depois de um divisor.

- [ ] **Step 6c: Rodar e ver passar** (comando do Step 6 + `ResolveAction.spec.js`) — Expected: PASS.

- [ ] **Step 7: Aceite contra os prints (Resolver e ⋯)**

Variants `menu-resolver` (barra de **1042**: painel fechado e menu recolhido, conversa Aberta com "Larissa" atendendo, menu do ⌄ e submenu abertos, relógio fixo em 06/12/2026 14:06) e `menu-mais` (502, ⋯ aberto). Fotografar claro/escuro (`p05-menu-resolver-depois-<tema>.png`, `p05-menu-mais-depois-<tema>.png`) e comparar com `conversas-menu-resolver-*.png` (região x 398–1440, y 0–260) e `conversas-menu-mais-*.png` (x 598–1100, y 0–260): dividido 32 "Resolver | ⌄"; menu 232 à direita; submenu 240 à esquerda com "ADIAR ATÉ" e horários em mono; ⋯ aberto selecionado; menu 224 com itens de 32. Diferença aceita: a lista do ⋯ (vale a pele).

- [ ] **Step 8: Lint e commit**

```bash
npx eslint app/javascript/dashboard/components/buttons/ResolveAction.vue app/javascript/dashboard/components/widgets/conversation/MoreActions.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/SubmenuAdiar.vue app/javascript/dashboard/components/buttons/specs/ResolveAction.spec.js app/javascript/dashboard/components/widgets/conversation/specs/MoreActions.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CabecalhoConversa.story.vue
git add app/javascript/dashboard/components/buttons/ResolveAction.vue app/javascript/dashboard/components/widgets/conversation/MoreActions.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/SubmenuAdiar.vue app/javascript/dashboard/components/buttons/specs/ResolveAction.spec.js app/javascript/dashboard/components/widgets/conversation/specs/MoreActions.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CabecalhoConversa.story.vue app/javascript/dashboard/i18n/locale/{en,pt_BR}/ramon.json
git commit -m "feat(conversas): pele do Resolver com Adiar até e do menu Mais ações"
```

---

### Task 8: Montagem do cabeçalho: 48, regra de recolhimento, Escritório, botão do painel

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/cabecalho.js` (+ `recolhimento`)
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationHeader.vue` (layout e uma linha por ponto de extensão)
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationBox.vue:106-113` (tirar `!pt-2` do cabeçalho; a borda fica; `v-else-if` do esqueleto do cabeçalho)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CabecalhoEsqueleto.vue` (estado `#carregando` do cabeçalho: o P04 o deixou para o P05, "cabeçalho/mensagens/painel em esqueleto (P05/P06/P09)")
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadPanelToggle.vue` (só o botão `panel-right`, só com o painel fechado; o banner sai dele)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadFollowUpBanner.vue` (prop `compacto`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadConversationPanel.vue:72` (barra do painel `h-12 px-3`, sem `py-2`: alinha com o cabeçalho; o P09 troca essa barra pela de ícones)
- Create (se não existir em `origin/ramon` vindo do P04/P06): `app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md`
- Modify: `en/ramon.json`, `pt_BR/ramon.json` (`RAMON.CABECALHO.PAINEL.*`)
- Modify: `CabecalhoConversa.story.vue` (Variants completas)
- Test: `ramon/helpers/specs/cabecalho.spec.js` (estender), `components/widgets/conversation/specs/ConversationHeader.spec.js` (novo), `components/widgets/conversation/specs/equipeCaixaETopo.spec.js` (1 asserção), `ramon/components/conversation/specs/LeadPanelToggle.spec.js`, `ramon/components/conversation/specs/LeadFollowUpBanner.spec.js` (estender; os dois já existem)

**Interfaces:**
- Consumes: Tasks 4–7 (`EtapaNoCabecalho`, `IaDaConversa`, `PilulaStatus`, `BotaoMacros`, `MoreActions` com `degraus`); `useElementSize`; `useUISettings` (`is_contact_sidebar_open`); `useInbox().isAWhatsAppChannel`; P01: `bg-n-whats`, `AvatarIniciais` (`tipo="pessoa"`, D21 pastel), `TEXTO_NOME`, `TEXTO_META`; P04: `animate-ramon-pulso` (pulso do esqueleto, com `motion-reduce:animate-none`).
- Produces:
  - `recolhimento(largura: number, { escritorio: boolean, painelAberto: boolean }) -> { iaSoIcone, resolverSemMenu, motivoNoSubtitulo, macrosSoIcone, pilulaSoIcone, resolverSoIcone, semAvatar, pilulaEMacrosNoMais, resolverNoMais, etapaCompacta, subtitulo }` (booleans). `largura` 0 (ainda sem medida, ou jsdom) = sem degrau nenhum. `subtitulo = !painelAberto`; `motivoNoSubtitulo = escritorio && largura < 780` **com o painel aberto ou fechado** (como o `.l-motivo` do `base.css`: a 702 com o painel aberto a pílula do Escritório já sai só "Pendente"); o motivo só aparece no subtítulo quando há subtítulo.
  - `CabecalhoEsqueleto.vue` — sem props; `data-testid="cabecalho-esqueleto"`, `aria-busy="true"`.
  - `LeadPanelToggle.vue` — prop `escritorio: Boolean` (rótulo "painel do cliente"). `LeadFollowUpBanner.vue` — prop `compacto: Boolean` (só ícone abaixo de 720).
  - `SeloWhats.vue` — props `tamanho: 16 | 12` (default 16), `anel: String` (classe do anel na cor do fundo; default `ring-n-surface-1`).

- [ ] **Step 1: Testes do `recolhimento`** (em `cabecalho.spec.js`)

```js
const r = (l, o = {}) => recolhimento(l, { escritorio: false, painelAberto: true, ...o });
it('502 com o painel aberto: sem avatar e sem subtítulo; chip da IA, pílula, Macros e Abrir só ícone; nada no ⋯', () => {
  expect(r(502)).toMatchObject({ semAvatar: true, subtitulo: false, iaSoIcone: true, pilulaSoIcone: true,
    macrosSoIcone: true, resolverSoIcone: true, pilulaEMacrosNoMais: false, resolverNoMais: false, etapaCompacta: false });
});
it('842 com o painel fechado: subtítulo; chip só ícone; Resolver sem ⌄; o resto com rótulo', () => {});
it('702 (menu recolhido): Macros só ícone; pílula e Abrir com rótulo', () => {});
it('428 (1366 com painel aberto): pílula e Macros no ⋯; Resolver só ícone na barra', () => {});
it('342 (1280 com painel aberto): Resolver no ⋯ e etapa compacta', () => {});
it('fronteiras exatas: 900 / 899, 720 / 719, 680 / 679, 640 / 639, 560 / 559, 480 / 479, 420 / 419', () => {});
it('escritório: chip sem rótulo abaixo de 960; motivo sai da pílula abaixo de 780, com painel aberto ou fechado', () => {
  expect(r(959, { escritorio: true }).iaSoIcone).toBe(true);
  expect(r(960, { escritorio: true }).iaSoIcone).toBe(false);
  expect(r(779, { escritorio: true, painelAberto: false })).toMatchObject({ motivoNoSubtitulo: true, subtitulo: true });
  expect(r(702, { escritorio: true, painelAberto: true })).toMatchObject({ motivoNoSubtitulo: true, subtitulo: false });
  expect(r(780, { escritorio: true }).motivoNoSubtitulo).toBe(false);
  expect(r(779).motivoNoSubtitulo).toBe(false);
});
it('792 com o painel fechado (print da Ligação): chip só ícone, Resolver sem ⌄ e com rótulo, pílula e Macros com rótulo', () => {
  expect(r(792, { painelAberto: false })).toMatchObject({ iaSoIcone: true, resolverSemMenu: true, resolverSoIcone: false,
    pilulaSoIcone: false, macrosSoIcone: false, subtitulo: true });
});
it('largura 0 (sem medida): nenhum degrau', () => {});
```

- [ ] **Step 2: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/cabecalho.spec.js` — Expected: FAIL (`recolhimento is not a function`).

- [ ] **Step 2b: Implementar `recolhimento` em `helpers/cabecalho.js`** — tabela de degraus das Global Constraints, comparação "menor que" (`largura < 900`), `largura > 0` como guarda.

- [ ] **Step 2c: Rodar e ver passar** (mesmo comando) — Expected: PASS.

- [ ] **Step 3: Testes do cabeçalho** (`ConversationHeader.spec.js`; stubs por nome para `EtapaNoCabecalho`, `IaDaConversa`, `PilulaStatus`, `BotaoMacros`, `MoreActions`, `LeadPanelToggle`, `LeadFollowUpBanner`, `Avatar`; mock **parcial** do `@vueuse/core` — `vi.mock('@vueuse/core', async orig => ({ ...(await orig()), useElementSize: () => ({ width: larguraFalsa }) }))` com `larguraFalsa = ref(L)` controlável (o resto do @vueuse segue real: `onKeyStroke`, etc.); `useUISettings` mockado)

```js
it('comercial: 48 de altura, etapa, chip, pílula, Macros, ⋯; sem etapa no escritório', () => {});
it('escritório: chip com escritorio, pílula com escritorio e sem seletor de etapa', () => {});
it('painel aberto: sem subtítulo e sem o botão do painel; fechado: "#212 · Comercial" e o botão', () => {});
it('escritório, painel fechado, 700 e Pendente: subtítulo "Conferir andamento · #318" e pílula semMotivo', () => {});
it('escritório, painel aberto, 702 e Pendente: sem subtítulo e pílula semMotivo (só "Pendente")', () => {});
it('a 502 repassa os degraus: IaDaConversa soIcone, PilulaStatus soIcone, BotaoMacros soIcone, MoreActions degraus', () => {});
it('a 342: EtapaNoCabecalho compacta, ⋯ presente, pílula e Macros fora da barra, MoreActions com resolverNoMais', () => {});
it('nome longo: span do nome com truncate e min-w-[72px]', () => {});
it('avatar 36 redondo com o selo do WhatsApp em caixa WhatsApp; some abaixo de 560', () => {});
it('clicar no "#212" copia o id (comportamento de hoje)', async () => {});
```

E em `equipeCaixaETopo.spec.js`, só a asserção que codificava o desenho antigo: "foto redonda de 40 px só na Equipe" passa a esperar, fora da Equipe, `{ size: 36, roundedFull: true }` (D7: pessoa é redonda; avatar do cabeçalho 36). Os outros testes da Equipe ficam iguais.

- [ ] **Step 4: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/ConversationHeader.spec.js app/javascript/dashboard/components/widgets/conversation/specs/equipeCaixaETopo.spec.js`.

- [ ] **Step 5: Implementar a montagem**

`ConversationHeader.vue` (prompt §6.1.4, §6.2; mockup `conversas.html` 647–732):
- `useElementSize(conversationHeader, undefined, { box: 'border-box' })` (a largura da coluna, padding incluso); `escritorio = !!inbox.portaria_enabled`; `painelAberto = Boolean(uiSettings.is_contact_sidebar_open)`; `degraus = recolhimento(width, { escritorio, painelAberto })`.
- Equipe: o cabeçalho de hoje, intocado (classes e `h-16`).
- Os outros: raiz `flex h-12 w-full min-w-0 items-center gap-1.5 px-4`; `ConversationBox` mantém `border-b border-b-n-weak` e perde o `!pt-2`. Da esquerda: `BackButton` (como hoje) · avatar num `<span class="relative mr-1.5 shrink-0">` com `v-if="!degraus.semAvatar"`: com foto, `Avatar` do core `:size="36" rounded-full` (sem bolinha de status); sem foto, `<AvatarIniciais :nome="nomeTopo" :tamanho="36" tipo="pessoa" />` (D21); `SeloWhats` 16 `absolute -bottom-[3px] -right-[3px]` (anel `ring-2 ring-n-surface-1`; `.selo-wa` do `base.css` 362–366) quando `isAWhatsAppChannel` · bloco do nome `flex min-w-[72px] shrink flex-col mr-0.5`: nome `truncate TEXTO_NOME font-semibold text-n-slate-12` (+ o aviso de HMAC de hoje), subtítulo `truncate TEXTO_META text-n-slate-10` só com `degraus.subtitulo`: `#<id>` (botão que copia, como hoje) + " · " + nome da caixa; com `degraus.subtitulo && degraus.motivoNoSubtitulo` e Pendente: `CABECALHO.STATUS.MOTIVO_ESCRITORIO` + " · #<id>" · `<EtapaNoCabecalho v-if="!escritorio" :conversation-id="chat.id" :compacta="degraus.etapaCompacta" />` · `<span class="flex-1" />` · `SLACardLabel` (como hoje) · `<LeadFollowUpBanner :compacto="degraus.macrosSoIcone" />` · `ConversationCallButton` (como hoje; só caixa de voz) · `<IaDaConversa v-if="currentChat.id" :so-icone="degraus.iaSoIcone" :escritorio="escritorio" />` · `<PilulaStatus v-if="!degraus.pilulaEMacrosNoMais" ... :so-icone="degraus.pilulaSoIcone" :sem-motivo="degraus.motivoNoSubtitulo" />` · `<BotaoMacros v-if="!degraus.pilulaEMacrosNoMais" :conversation-id="currentChat.id" :so-icone="degraus.macrosSoIcone" />` · `<MoreActions :conversation-id="currentChat.id" :degraus="{ ...degraus, status, snoozedUntil, escritorio }" />` · `<LeadPanelToggle :escritorio="escritorio" />`. Saem do subtítulo o "•" com `InboxName` e o "Adiada até" (a pílula mostra).
- `LeadPanelToggle.vue`: `ICONE_CABECALHO` com `i-lucide-panel-right size-4`, `data-testid="lead-panel-toggle"`, `v-if="!isOpen"`, `aria-label`/`title` = `PAINEL.ABRIR_LEAD`/`PAINEL.TITULO_LEAD` ("Abrir painel do lead"/"Painel do lead") ou `PAINEL.ABRIR_CLIENTE`/`PAINEL.TITULO_CLIENTE` ("Abrir painel do cliente"/"Painel do cliente"); clicar abre (`is_contact_sidebar_open: true`, `is_copilot_panel_open: false`). Com o painel aberto quem fecha é o X da barra do painel.
- `LeadFollowUpBanner.vue` `compacto`: o botão fica só com o ícone (`aria-label` e `title` = o rótulo) e o chip de SLA só com o ícone (`title` = o texto).
- `SeloWhats.vue`: `data-testid="selo-whatsapp"`, `size-4` (16) ou `size-3` (12) `inline-grid place-items-center rounded-full bg-n-whats text-white ring-2` + anel, com `i-lucide-phone size-[56%]` (sem logo da marca, prompt §5.9; mesma pele do selo de 12 do `AvatarDaMensagem` do P06, que pode passar a usar este componente).
- `LeadConversationPanel.vue`: barra `flex h-12 items-center gap-2 border-b border-n-weak px-3`.
- `CabecalhoEsqueleto.vue` (mockup `conversas.html` 702–711 e `.esq-cab`, linha 199): raiz `flex h-12 items-center gap-1.5 border-b border-n-weak px-4`, filhos `bg-n-sunken animate-ramon-pulso motion-reduce:animate-none`: círculo `size-9 rounded-full mr-1.5` · coluna `flex flex-col gap-2` com barras `h-2.5 w-[132px] rounded` e `h-2 w-[84px] rounded` · `h-7 w-[120px] rounded-lg ml-3` · `flex-1` · `h-8 w-11 rounded-lg` · `size-8 rounded-lg` · `size-8 rounded-lg`. `ConversationBox.vue`: depois do `ConversationHeader v-if="currentChat.id"`, `<CabecalhoEsqueleto v-else-if="$route.params.conversation_id && chatListLoading" />` (`chatListLoading` = getter `getChatListLoadingStatus`; abrir uma conversa por link enquanto a lista carrega, o mesmo momento do `#carregando`). Bolhas-esqueleto e caixa desabilitada do `#carregando` não são deste PR (P06/P07).
- `docs/FORK-PONTOS-DE-REGISTRO.md`: atualizar a linha 271 (`LeadPanelToggle`: botão `panel-right` só com o painel fechado) e acrescentar: `ConversationHeader.vue` (48 numa linha, `recolhimento` pela largura da coluna, uma linha cada: `EtapaNoCabecalho`, `PilulaStatus`, `BotaoMacros`, `LeadFollowUpBanner`; visual LiderHub P05) · `ResolveAction.vue` (pele, `semMenu`/`soIcone`, `SubmenuAdiar`; saem `color`/`variant`; atualizar a linha 471) · `MoreActions.vue` (pele, prop `degraus`, itens que entram nos degraus; `ResolveAction` com `v-show`) · `ConversationBox.vue` (sem `!pt-2` no cabeçalho; `CabecalhoEsqueleto` por `v-else-if` enquanto a lista carrega).
- Chaves: `PAINEL.ABRIR_LEAD` "Open lead panel"/"Abrir painel do lead" · `PAINEL.TITULO_LEAD` "Lead panel"/"Painel do lead" · `PAINEL.ABRIR_CLIENTE` "Open client panel"/"Abrir painel do cliente" · `PAINEL.TITULO_CLIENTE` "Client panel"/"Painel do cliente".

- [ ] **Step 6: Atualizar os specs do toggle e do banner**

`LeadPanelToggle.spec.js`: "abre o painel (e fecha o copiloto) quando fechado" fica; "closes the lead panel when open" vira "com o painel aberto o botão some (quem fecha é o X do painel)"; "rótulo vem do i18n" passa a conferir `aria-label` `RAMON.CABECALHO.PAINEL.ABRIR_LEAD` e, com `escritorio`, `ABRIR_CLIENTE`. Banner: "compacto: só o ícone, com o rótulo no aria-label e no title".

- [ ] **Step 7: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/components/widgets/conversation/specs app/javascript/dashboard/components/buttons/specs app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs app/javascript/dashboard/routes/dashboard/ramon/helpers/specs app/javascript/dashboard/routes/dashboard/ramon/composables/specs app/javascript/dashboard/routes/dashboard/ramon/components/kanban/specs app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs app/javascript/dashboard/composables/commands/spec app/javascript/dashboard/store/modules/specs/leads`
Expected: PASS. Depois a suíte inteira: `pnpm test` → PASS.

- [ ] **Step 8: Aceite contra os prints (cabeçalho inteiro)** — prompt §9 "*Conversas: cabeçalho (PR 3)*"

Variants da `CabecalhoConversa.story.vue` (cada uma numa barra de largura fixa `w-[Npx]`, store semeado: conversa #212 "Valdir Rosa" na caixa "Comercial" WhatsApp, Pendente, IA atendendo, lead em Qualificação; Escritório: #318 "Rosângela Becker", caixa "Escritório" com `portaria_enabled`, Pendente; `is_contact_sidebar_open` conforme a variant):

| Variant | Largura | Painel | Alvo no mockup (região) |
|---|---|---|---|
| `comercial` | 502 | aberto | `conversas-comercial-{claro,escuro}.png` (x 598, y 0, 502×48) |
| `comercial-painel-fechado` | 842 | fechado | `conversas-comercial-painel-fechado.png` (x 598, 842×48) |
| `menu-botao` | 702 | aberto | `conversas-menu-botao.png` (x 398, 702×48) |
| `largura-1366` | 428 | aberto | gerar `conversas.html?tema=light#comercial` com `--window-size=1366,900` (x 598, 428×48) |
| `largura-1280` | 342 | aberto | gerar com `--window-size=1280,900` (x 598, 342×48) |
| `largura-1280-painel-fechado` | 682 | fechado | gerar `?lateral=fechado&vista=abertas#comercial` a 1280 (x 598, 682×48) |
| `perdido` | 502 | aberto | `conversas-perdido-{claro,escuro}.png` (x 598, 502×48) |
| `escritorio` | 502 | aberto | `conversas-escritorio-{claro,escuro}.png` (x 598, 502×48) |
| `escritorio-painel-fechado` | 842 | fechado | `conversas-escritorio-painel-fechado-escuro.png`; claro: gerar `?lateral=fechado#escritorio` (x 598, 842×48) |
| `juridico-pessoa-792` | 792 | fechado | `ligacao-claro.png` / `ligacao-escuro.png` (x 623, y 102, 792×48): #231 "Valdir Schmitz" em Jurídico ("›" apagado), Larissa atendendo (`user-round` + bolinha), Aberta, Macros e "Resolver" com rótulo, sem ⌄ (a faixa verde da ligação abaixo é do P18) |
| `carregando` | 502 | aberto | `conversas-carregando-{claro,escuro}.png` (x 598, y 0, 502×48): `CabecalhoEsqueleto` |

Prints do mockup que faltam: o comando da spec §8.1 com a janela indicada, saída absoluta em `…\prints\D-conversa\mockup-<variant>-<tema>.png`. Prints "depois": Chrome headless `--window-size=1440,480 --virtual-time-budget=20000`, `http://localhost:6180/?s=CabecalhoConversa&v=<variant>[&tema=dark]`, saída `…\prints\D-conversa\p05-<variant>-depois-<tema>.png`. Conferir e marcar no PR:
- [ ] Altura 48 alinhada com a barra do painel (diferença 0 px; a barra do `LeadConversationPanel` também tem 48).
- [ ] A 502: sem avatar, nome, etapa, robô + bolinha, pílula, Macros e "Abrir" só ícone, ⋯; sem subtítulo; sem botão do painel.
- [ ] A ~702 e a 842: nome inteiro, chip da IA só robô + bolinha; a 702 Macros só ícone e "Abrir" com rótulo; a 842 "#212 · Comercial", o resto com rótulo, sem ⌄.
- [ ] A 428 (1366): pílula e Macros no ⋯; a 342 (1280): etapa compacta e Resolver no ⋯; nome "Valdir Rosa" inteiro nas duas.
- [ ] Perdido: sem "›". Jurídico (`juridico-pessoa-792`): "›" apagado com o tooltip "Jurídico é a última etapa"; nome "Valdir Schmitz" inteiro a 792.
- [ ] Carregando: esqueleto de 48 com círculo 36, duas barras, bloco 120×28 e três botões (44, 32, 32); pulso parado com reduced-motion.
- [ ] Escritório: sem etapa; a 502 pílula âmbar só ícone, Macros e Resolver só ícone; a 842 "Pendente · Conferir andamento", "Resolver" sem ⌄, robô + bolinha e nome "Rosângela Becker" inteiro; rótulo "IA de andamento" só a partir de 960.
- [ ] Cores certas nos dois temas; contraste ≥ 4,5:1 nos textos tocados (checador do DevTools).

- [ ] **Step 9: Lint e commit**

```bash
W=app/javascript/dashboard/components/widgets/conversation; R=app/javascript/dashboard/routes/dashboard/ramon
ARQ="$W/ConversationHeader.vue $W/ConversationBox.vue $W/specs/ConversationHeader.spec.js $W/specs/equipeCaixaETopo.spec.js $R/helpers/cabecalho.js $R/helpers/specs/cabecalho.spec.js $R/components/SeloWhats.vue $R/components/conversation/{LeadPanelToggle,LeadFollowUpBanner,LeadConversationPanel,CabecalhoEsqueleto,CabecalhoConversa.story}.vue $R/components/conversation/specs/{LeadPanelToggle,LeadFollowUpBanner}.spec.js"
npx eslint $ARQ
git add $ARQ docs/FORK-PONTOS-DE-REGISTRO.md app/javascript/dashboard/i18n/locale/{en,pt_BR}/ramon.json
git commit -m "feat(conversas): cabeçalho de 48 com regra de recolhimento e botão do painel só com ele fechado"
```

---

### Task 9: Página comparar, revisão, PR, smoke e deploy

**Files:**
- Create/Modify: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\D-conversa\comparar.html` (fora do repo; seção "P05 · Cabeçalho")
- Modify: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, próxima letra livre)

**Interfaces:**
- Consumes: os prints das Tasks 4–8.
- Produces: o `comparar.html` do pacote D, que o P06 e o P07 estendem com as seções deles.

- [ ] **Step 1: Prints "antes"**

Worktree destacada em `origin/ramon` (`git worktree add --detach ../ramon-hub-wt-p05-antes origin/ramon`; nunca `git checkout origin/ramon -- arquivos`), com o harness e uma cópia **não commitada** da `CabecalhoConversa.story.vue` (o cabeçalho antigo recebe a mesma `chat`). Fotografar as mesmas Variants e larguras (`p05-<variant>-antes-<tema>.png`).

- [ ] **Step 2: `comparar.html`**

Uma linha por Variant (as 11 da Task 8 + `menu-etapa`, `menu-ia`, `menu-macros`, `menu-resolver`, `menu-mais`), claro e depois escuro, três colunas **antes | depois | mockup**; cada célula é uma `div` do tamanho da região (48 de altura nas linhas do cabeçalho, 260–440 nas dos menus) com o PNG de fundo deslocado para a região do mockup (`background-position: -598px 0`, `-398px 0` nas de menu recolhido, `-623px -102px` na `juridico-pessoa-792`). Linhas sem "antes" (o esqueleto do cabeçalho não existia) mostram "não existia". Abrir com a ferramenta Read numa captura e conferir que as três colunas mostram a mesma região.

- [ ] **Step 3: Revisão do Matt**

`mattpocock-skills:code-review` contra `origin/ramon` (dois eixos: padrões do repo e spec). Corrigir o que for confirmado e rodar de novo `pnpm test` e o eslint dos arquivos tocados.

- [ ] **Step 4: PR**

Corpo com `mattpocock-skills:pr`: o que muda; a lista "Aceite contra os prints" da Task 8 marcada; decisões aplicadas (D18 = com; respostas 11 e 15; decisões menores c e i na versão do mockup, para o Eduardo confirmar no print); as 6 divergências das Global Constraints; o link para o `comparar.html`. Push com `git push -u origin feat/conversas-cabecalho` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). CI 100% verde → merge (o pacote D só vai ao ar quando P05, P06 e P07 estiverem mergeados e o `comparar.html` aprovado).

- [ ] **Step 5: Roteiro de smoke** (seção nova no consolidado; conversa de teste da caixa Teste, nunca lead real)

1. Comercial, 1440, painel aberto: cabeçalho de 48 alinhado com a barra do painel; sem avatar; etapa; robô + bolinha; pílula, Macros e "Abrir" só ícone; ⋯.
2. Fechar o painel pelo X: aparece o botão do painel à direita; "#id · Comercial"; nome inteiro. Reabrir pelo botão.
3. Etapa ⌄: busca, "FUNIL COMERCIAL", "pede valor" em Fechado/Documentos/Jurídico, Perdido separado com "pede motivo"; buscar "doc".
4. Com o painel **fechado**, "›" num lead de teste em Proposta (ou Assinatura, depois do E2): abre a janela de valor; cancelar não muda nada; confirmar grava e a etapa pisca.
5. Perdido pelo menu: motivo obrigatório; depois disso o "›" some.
6. Macros com o painel aberto: a lista aparece; rodar uma macro inofensiva na conversa de teste.
7. Chip da IA: menu com os 3 estados, Assumir; "Perfil da IA" (admin) abre Como a IA atende.
8. Conversa Aberta, painel fechado, menu recolhido: "Resolver | ⌄" → "Adiar até…" com os horários; "Marcar como pendente".
9. Escritório: sem etapa; "IA de andamento" com rótulo só a partir de 960; pílula âmbar "Pendente · Conferir andamento"; "Resolver" direto.
10. Notebook 1366 com o painel aberto: pílula e Macros no ⋯; Alt+E resolve.
11. Regressão do `useTrocaEtapa`: no Funil, arrastar para Fechado pede valor; lote para Perdido pede motivo uma vez; Ctrl K → etapa de ganho abre a janela no Funil; painel do lead, Etapa → Fechado pede valor.
12. Tema escuro: repetir 1 e 3.
13. Abrir uma conversa de teste por link direto (aba nova, Ctrl+Shift+R): enquanto a lista carrega, o cabeçalho aparece em esqueleto de 48, sem spinner; depois vira o cabeçalho normal.
14. Escritório com o painel aberto e o menu recolhido (~702): pílula só "Pendente" (o motivo não volta à pílula com o painel aberto).

- [ ] **Step 6: Comando de deploy para o Eduardo** (só depois do pacote D aprovado; sem migração)

```
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && for i in 1 2 3; do docker compose pull chatwoot-web chatwoot-worker && break; sleep 10; done && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Conferir que a revisão impressa é o squash do último PR do pacote e, ~2 min depois, `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Avisar a equipe para dar Ctrl+Shift+R. Registrar na memória do hub (estado único) o que subiu e a seção do smoke.
