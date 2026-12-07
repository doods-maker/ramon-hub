# Visual LiderHub · P16 — Automações: pele QUANDO/SE/ENTÃO, lista de fluxos e estados · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar à lista de fluxos, ao editor (quadro, nós, conectores, painel do passo, cabeçalho) e à tela de execução das Automações em fluxo a pele aprovada no mockup (`automacoes.html` e os estados `#lista`, `#erro`, `#desligada`, `#executada`, `#limite-quando`), com o "Limite por dia" no painel do passo QUANDO (pergunta 8) e o indicador "Salvo/Salvando…", **sem tocar no motor nem no backend**.

**Architecture:** Toda a lógica nova é pura e mora em `captain/automacoes/fluxo.js` (o módulo profundo que o quadro já usa): escala dos fluxos salvos com nó de 212 (x × 440/212 só no front, com o marcador `largura_no: 440` gravado no próximo save), posição de passo novo (eixo ou lado), inserir passo numa seta, leitura do quadro (lado da saída, rótulo de seção QUANDO/SE/ENTÃO · N/ESCOLHA/SENÃO/CASO/OUTRO, nó compacto de 204), cor/ícone/título por tipo, geometria do conector, estado da chave, status e "última execução" da lista, resumo de execução, valor do limite e formatos de hora. Os componentes só desenham o que essas funções devolvem: `NoPasso.vue` (nó de 440 / compacto de 204), `SetaConector.vue` (novo: aresta do Vue Flow pelo slot `#edge-default`), `Quadro.vue` (canvas, barra flutuante, minimapa), `Editor.vue` (cabeçalho 52, faixa "Desligada", execuções recentes), `PainelPasso.vue` + `LimitePorDia.vue` (novo), `Lista.vue`, `Execucao.vue` e `Chave.vue` (novo: o interruptor 36×20 do mockup). `useFluxoEditor.js` ganha `estadoSalvo` e `estadoRascunho`.

**Tech Stack:** Vue 3 `<script setup>`, Tailwind 3 (só classes; cores novas em `_ramon-brand.scss` como canais RGB), `@vue-flow/core` 1.48.2 + `@vue-flow/minimap` 1.5.4, vue-i18n (`CAPTAIN_RAMON.FLUXOS` em `en/ramon.json` **e** `pt_BR/ramon.json`), Vitest + @vue/test-utils, harness de prints `tmp/design-harness` (Vite 6180) + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§2, §5.2 resposta 8, §5.3 decisões menores f, g, h, §6 linhas "Automações", §8, §12). Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.4.0, §6.4, §6.4.1, "Aceite da 6.4 contra os prints", "Aceite dos estados da 6.4", §9 "PR 8" e "Critérios de aceite · Automações (PR 8)", §10 (resposta 8, decisões f, g, h). Alvo visual: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/automacoes.html` (+ `base.css` blocos `.no`, `.conector`, `.tabela`, `.switch`, `.chip`) e os prints em `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`: `automacoes-claro.png`, `automacoes-escuro.png`, `automacoes-lista-{claro,escuro}.png`, `automacoes-erro-{claro,escuro}.png`, `automacoes-desligada-{claro,escuro}.png`, `automacoes-executada-{claro,escuro}.png`, `p8-quando-claro.png` (só claro). Pacote de aprovação **I · Automações** (só este PR). Depende de: **P01** (tokens e kit) e **P02** (casca da Intranet) mergeados. Backend: não. **Não implementar** `#limite-cabecalho` (alternativa reprovada, só registro).

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em toda lógica: Tasks 1, 2, 4–11), `mattpocock-skills:codebase-design` (a costura é `fluxo.js`: componentes não calculam layout nem regra), `mattpocock-skills:code-review` antes do merge (dois eixos, nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano; nenhum teste fora delas):**
1. **Funções puras de `fluxo.js`** (`specs/fluxo.spec.js`) — pegam escala que reaplica a cada abertura, sobreposição, ENTÃO fora de ordem, rótulo de caso errado, nó compacto que continua, "+" num vão curto, chave liberada sem versão, hora no fuso errado, limite 0 indo ao back. Não pegam pixel (fica no print).
2. **Componente montado → DOM e eventos** (`NoPasso`, `SetaConector`, `PainelPasso`, `Paleta`, `Editor`, `Lista`, `Execucao`): pegam texto/i18n errado, estado que some (erro só por cor), botão que não emite, `data-testid` perdido, chamada de API errada. Não pegam o Vue Flow real (o `Quadro` fica stub nos specs do Editor/Execução; o quadro real é conferido no print).
3. **`useFluxoEditor`** (`specs/useFluxoEditor.spec.js`): pega "Salvo" mentiroso quando o autosave falha, "Publicado" depois de editar, erros escondidos num fluxo nunca publicado.
4. **`specs/i18n.spec.js`**: en × pt_BR com as mesmas chaves, sem `@ | { }` soltos, tudo compila no vue-i18n de produção.

## Global Constraints

- **Motor e backend intocados.** Nenhum arquivo `app/services/ramon/fluxos/*`, `app/models/fluxo*.rb`, controller, migração ou seed muda. O desenho salvo continua `{ nos, setas }`; a única chave nova é `largura_no: 440` no topo do rascunho (o `Grafo` só lê `nos`/`setas`: `grafo.rb:41-44`; o controller grava o hash inteiro: `ramon_fluxos_controller.rb:93`). O front espelha o back (`validar.js`): **não** acrescentar regra de validação que o `Grafo` não tem.
- **Decisão menor f (conferida no código, 07/12):** o hub **não guarda** a hora em que o fluxo foi desligado (`ramon_fluxos` não tem coluna para isso; `updated_at` muda em qualquer edição). Logo: **sem** "Desligada desde <data>" e **sem** o aviso do painel de execuções recentes. A frase da faixa vale: `Disparo.call` só pega `Fluxo.executaveis` (`ativo: true`, `disparo.rb:22`), então evento com o fluxo desligado não cria execução nem fila, e execução em espera é cancelada ao retomar ("o fluxo foi desligado", `executor.rb:87/98`).
- **Decisão menor g (conferida no código, 07/12):** o motor **não desfaz** passos anteriores: `Executor#andar` grava a execução a cada passo (`executor.rb` `@execucao.save!` dentro do laço) e `tratar_erro` só marca `falhou`/`esperando`, sem reverter. O aviso entra, **só com `status === 'falhou'`** (erro temporário vira `esperando` com nova tentativa).
- **Decisão menor h:** a prévia "Como chega na conversa" entra no painel do rascunho com texto fixo, com "Descartar" e "Colocar na resposta" **inertes** (é prévia: `tabindex="-1"`, `aria-hidden` na linha de botões, `pointer-events-none`); nunca um "Enviar". Na conversa de hoje a nota-rascunho tem Enviar/Editar/Copiar (`components-next/message/RascunhoAcoes.vue`): listar no PR para o Eduardo confirmar no print.
- **Pergunta 8 (Eduardo, 07/12):** "Limite por dia" no painel do passo QUANDO (`#limite-quando`), salvando na hora pelo `salvarSeguro({ limite_dia })` como a chave Ativa, **sem** passar pelo Publicar. Linha no nó QUANDO: `gauge` 12 + "até 20 por dia · 7 hoje" 12 `text-n-slate-10`, só com limite. `#limite-cabecalho` **não** se implementa.
- **Precedência:** decisão = spec §5; detalhe visual = mockup; divergência que muda comportamento = parar e perguntar. Decisões D1–D24 não viram configuração.
- **Mapa token → classe (P01 + este pacote):**
  - Fundos: canvas, cabeçalho 52, abas e corpo da lista = `bg-n-canvas` (#FFF / #121212); painel do passo, barra flutuante, minimapa, botão "+" = `bg-n-surface-2` (#FFF / #181818); nó, tabela, cartão de número, cartão do lead = `bg-n-solid-1` (#FFF / #1C1C1C); bloco de ícone, chip neutro, faixa "Desligada" = `bg-n-sunken` (#EFEFEF / #282828); cabeçalho da tabela = classe `ramon-column` (#FAFAFA / #181818).
  - Borda `border-n-weak` (#EBEBEB / #2C2C2C); forte `border-n-strong` / `bg-n-strong` / `fill-n-strong` (#DCDCDC / #3A3A3A).
  - Texto: `text-n-slate-12` (1), `text-n-slate-11` (2), `text-n-slate-10` (3, só sobre branco/canvas/cartão/surface), desabilitado `text-n-slate-8`, ícone `text-n-slate-10`.
  - Destaque `n-brand` (#2563EB); anel `ANEL` (P01). Sucesso `TOM.teal` (chip) / `text-[rgb(var(--ramon-sucesso-texto))]` (#0F766E / #2DD4BF); atenção `TOM.amber` / `bg-n-amber-9/15` / `text-[rgb(var(--ramon-atencao-texto))]` (#92400E / #FBBF24); perigo `TOM.ruby` / `bg-n-ruby-9/10` / `text-…` e `border-[rgb(var(--ramon-perigo-texto))]` (#B4232F / #FF8A8F); interruptor desligado `bg-[rgb(var(--ramon-switch-off))]` (#8F8F8F / #6B6B6B). Tinta 5% do minimapa `fill-n-blue-9/5`. IA `bg-n-ia` + `text-[rgb(var(--ramon-ia-robo))]`.
  - **Cores de nó (novas, este pacote):** `--ramon-no-gatilho` 79 70 229 / 149 144 239 · `--ramon-no-condicao` 124 58 237 / 176 137 244 · `--ramon-no-mensagem` 2 132 199 / 103 181 221 · `--ramon-no-etapa` 13 148 136 / 110 191 184 · `--ramon-no-atribuir` 192 38 211 / 217 125 229 · `--ramon-no-esperar` 82 82 82 / 151 151 151 (escuro = `color-mix(… 60%, white)` do prompt, já calculado). Classe: `text-[rgb(var(--ramon-no-<tipo>))]`.
  - Tipografia (P01): `SOBRESCRITO` 11/16 600 caps .06em · `TEXTO_META` 12/16 · `TEXTO_UI` 13/20 · `TEXTO_NOME` 14/20 · `TEXTO_TITULO` 16/24 600. Número = `font-mono tabular-nums` (D11). Raios: 6 `rounded-md`, 8 `rounded-lg`, 10 `RAIO_MEDIO`, 12 `rounded-xl`, pílula `rounded-full`. Sombra `SOMBRA_XS`, `SOMBRA_POP`.
- **Medidas fixas (diferença 0 px no print):** cabeçalho de página 52 (`h-[52px]`, `px-4`, `gap-2`); abas 44; nó 440 (`w-[440px]`, `p-4`, `rounded-xl`), bloco de ícone 40 (`size-10 RAIO_MEDIO`, ícone 20); nó compacto 204 (`w-[204px]`, `px-2.5 py-2`, bloco 28 `rounded-lg`, ícone 16, título 13/500, detalhe 12); rótulo de seção 6 acima do nó; conector 1 px `n-strong`, "+" redondo 24 (`plus` 14), seta 5 px no pé, último conector 40 só com "+"; ramo lateral: 32 até o nó de 204 (stub 16 + tique 16), casos empilhados a 82 (54 + 28); grade de pontos 1,2 px a cada 24; barra flutuante embaixo à esquerda (16/16, `p-[3px]`, botões 28); minimapa 168×112 embaixo à direita; painel 340; linha da tabela 56, cabeçalho 36, colunas 64 · auto · 250 · 132 · 150 · 96 · 44; busca 224; interruptor 36×20 (bolinha 16); faixa "Desligada" 40; item de execução 48; textarea do rascunho 172.
- **Ícones Lucide (traço 1,75 pelo P01):** gatilho ZapSign `signature` · condição `filter` · escolha `git-fork` · mensagem `send` · etapa `kanban` · atribuir `user-plus` · etiqueta `tag` · parar `octagon-x` · IA (os de hoje) · aviso do nó `file-pen-line` · trava `shield-check` · limite `gauge` · na hora `zap` · desligada `power-off` / `power` · execuções `history` · caminho `route` · ok `circle-check` · falhou `circle-x` · erro `circle-alert` · Salvo `check` · Versões `history` · Testar `flask-conical` · Publicar `upload` · Só admin `lock` · Só leitura `eye` · prévia `text-cursor-input` · zoom `minus`/`plus`/`maximize`.
- **Textos de tela em PT-BR exatamente como no mockup** (chaves listadas em cada task, valor en e pt_BR). i18n desta tela fica em `app/javascript/dashboard/i18n/locale/en/ramon.json` **e** `pt_BR/ramon.json`, sob `CAPTAIN_RAMON.FLUXOS` (o `i18n.spec.js` exige as duas com as mesmas chaves; `ramonIntel.json` não tem nada das automações). Sem `@`, `|`, `{`, `}` fora de placeholder. Nada de string solta no template (`*.story.vue` é isento).
- **Preservar** todo `data-testid` de hoje (`aba-meus`, `aba-sistema`, `fluxos-resumo`, `fluxo-linha`, `sistema-*`, `editor-erros`, `fluxo-paleta`, `paleta-*`, `no-<id>`, `no-<id>-mais`, `painel-aviso-rascunho`, `painel-excluir`, `rascunho-*`, `var-*`, `trilha-item`, `voltar-editar`, `ficha-*`…) e os 18 arquivos de `captain/automacoes/specs/` (nenhum apagado; asserções só mudam onde o mockup muda o comportamento, com o motivo no commit).
- **Texto que fala com o cliente:** nenhum muda neste pacote (o motor e os rascunhos ficam iguais; tudo aqui é tela interna). A prévia "Como chega na conversa" só mostra o texto que o passo já tem.
- **"Do sistema" (só leitura) sem desenho próprio:** mesma pele; sem chave, sem "+", sem ⋯, sem alças; painel `FichaSistema` de 420 como hoje.
- Testes: `TZ=UTC npx vitest run <arquivo>` (o fuso fixo vale para os formatos de hora); pasta inteira: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes`; suíte: `TZ=UTC npx vitest --no-watch --no-cache --no-coverage`. Lint: `npx eslint <arquivos>`. Sem Ruby. Nenhum arquivo do Chatwoot tocado (`captain/automacoes/*`, `api/ramonFluxos.js`, `ramon/helpers/ui.js`, `_ramon-brand.scss` são do fork): sem linha nova em `docs/FORK-PONTOS-DE-REGISTRO.md`, sem par em `enterprise/`.
- Um worktree a partir de `origin/ramon`: `../ramon-hub-wt-p16-automacoes`, branch `feat/visual-p16-automacoes`. Conventional Commits `feat(automacoes): …`. Repo público: só dados fictícios (os do mockup; nome real só "Eduardo Schlata"). Sem commit/push fora dos passos do plano.

## Review Focus

1. **Fluxo salvo antes deste PR** (nós de 212, passos a 140 px, como os modelos e os 31 do sistema) — esperado: abre sem sobreposição, **não reescala a cada abertura**, e o "+" do conector some quando o vão vertical é menor que 40 (o nó novo é mais alto). Testes na Task 1 (escala, marcador, reabrir) e na Task 2 (`mais` só com vão ≥ 40); print do modelo Pós-contrato na Task 5.
2. **Tela de 1366 (PCs da equipe) com nome de fluxo longo** — área de 1088 com o menu aberto; esperado: o nome encolhe até 160 e trunca com o nome inteiro no `title`, nada do cabeçalho corta nem quebra linha. Teste na Task 6 (classes + `title`) e print a 1088 na Task 6.
3. **Tema escuro** — cores de nó, perigo, sucesso e o interruptor desligado sobre #121212/#181818/#1C1C1C; esperado: texto ≥ 4,5:1, ícone de nó visível. Prints escuros em todas as tasks visuais + checador do DevTools na Task 12.
4. **"Limite por dia" com valor inválido ou falha ao salvar** (0, negativo, 2,5, texto; rede caiu) — esperado: não manda nada ao back, o campo volta ao valor salvo; com 422/erro, alerta e desfaz. Testes na Task 9.
5. **Autosave que falha** (sem rede) — esperado: o indicador vira "Não salvo" (perigo, com dica), nunca "Salvo" mentiroso, e volta a "Salvo" no próximo save que der certo. Teste na Task 6.

---

### Task 1: Layout — fluxo salvo com nó de 212, passo novo no eixo ou ao lado, inserir passo numa seta

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (`paraVueFlow` :403, `deVueFlow` :420, `ESPACO_Y` :471, `adicionarPasso` :473)
- Test: `app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js`, `app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/modelos.spec.js` (só a asserção de ida e volta)

**Interfaces:**
- Consumes: nada.
- Produces:
  - `export const LARGURA_NO = 440`, `LARGURA_NO_ANTIGA = 212`, `LARGURA_RAMO = 204`, `DESVIO_RAMO = 472` (440 + 32: stub 16 + tique 16), `ESPACO_Y = 196` (nó mais alto, mensagem 118 + conector 56 + rótulo 22), `ESPACO_RAMO = 82` (nó compacto 54 + 28).
  - `paraVueFlow(desenho)` — igual a hoje, mas quando `desenho.largura_no !== LARGURA_NO` cada `x` vira `Math.round(x * 440 / 212)`; `y` igual. As arestas não mudam de forma.
  - `deVueFlow(nodes, edges) => { largura_no: 440, nos, setas }`.
  - `ladoDaSaida(tipo, config, saida) => 'eixo' | 'lado'` — `'eixo'` = a primeira de `saidasDe(tipo, config)` (`s`, `sim`, 1º caso); as demais (`nao`, outros casos, `outro`) = `'lado'`. (Usada aqui e na Task 2.)
  - `adicionarPasso(nodes, edges, item, selecionadoId)` — mesma assinatura; posição: com pai e saída livre `'lado'` → `{ x: pai.x + DESVIO_RAMO, y: pai.y + 38 - (k * 54 + (k - 1) * 28) / 2 + i * ESPACO_RAMO }` (`k` = nº de saídas laterais do pai, `i` = índice da saída livre entre elas; 38 = meio do SE/ESCOLHA de uma linha, 76 de altura: a pilha de nós de 54 fica centrada no meio do pai, como o `.ramos` do mockup, e a linha "não" sai reta); senão `{ x: base.x, y: base.y + ESPACO_Y }`.
  - `inserirNaSeta(nodes, edges, item, setaId) => { nodes, edges, id } | null` — seta `A→B` vira `A→N` (mesma porta) + `N→B` (pela 1ª saída de N); N entra na posição de B; B e tudo que se alcança a partir de B descem `ESPACO_Y`. `null` se a seta não existe ou se N não tem saída (`parar`, `webhook`).

- [ ] **Step 1: Criar o worktree e copiar o harness**

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin ramon
git log origin/ramon --oneline | grep -E "feat\(design\): tokens LiderHub|feat\(casca\): trilho, menus e sino" # títulos (squash) dos PRs do P01 e do P02: os dois precisam aparecer; senão, parar
git worktree add ../ramon-hub-wt-p16-automacoes -b feat/visual-p16-automacoes origin/ramon
cd ../ramon-hub-wt-p16-automacoes
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
mkdir -p tmp/design-harness && cp ../ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/harness/* tmp/design-harness/
TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes
```

Expected: `node_modules/` real (não junção); os 18 arquivos verdes **antes** de mexer (se algum já falhar em `origin/ramon`, anotar e não atribuir a este PR).

- [ ] **Step 2: Escrever os testes** (em `fluxo.spec.js`; o `DESENHO` do arquivo é um fluxo antigo, sem `largura_no`)

```js
import { /* …os de hoje…, */ DESVIO_RAMO, ESPACO_Y, LARGURA_NO, inserirNaSeta, ladoDaSaida } from '../fluxo';

const DESENHO_440 = { largura_no: 440, nos: DESENHO.nos, setas: DESENHO.setas };

describe('fluxo salvo com nó de 212 (x × 440/212 só no front)', () => {
  it('desenho antigo abre com x escalado e y igual', () => {
    expect(paraVueFlow(DESENHO).nodes.map(n => n.position)).toEqual([
      { x: 0, y: 0 }, { x: 0, y: 140 }, { x: -270, y: 300 },
      { x: 270, y: 300 }, { x: -540, y: 460 },
    ]);
  });
  it('desenho novo (largura_no 440) abre como está e salvar devolve igual', () => {
    const { nodes, edges } = paraVueFlow(DESENHO_440);
    expect(deVueFlow(nodes, edges)).toEqual(DESENHO_440);
  });
  it('salvar grava o marcador e reabrir não escala de novo', () => {
    const salvo = deVueFlow(...Object.values(paraVueFlow(DESENHO)));
    expect(salvo.largura_no).toBe(440);
    expect(paraVueFlow(salvo).nodes[2].position.x).toBe(-270);
  });
  it('dois passos lado a lado sem sobreposição a 212 continuam sem sobreposição a 440', () => {
    const [a, b] = paraVueFlow({
      nos: [
        { id: 'a', tipo: 'gatilho', config: {}, posicao: { x: 0, y: 0 } },
        { id: 'b', tipo: 'parar', config: {}, posicao: { x: 212, y: 0 } },
      ],
    }).nodes;
    expect(b.position.x - a.position.x).toBeGreaterThanOrEqual(LARGURA_NO);
  });
});

describe('lado da saída', () => {
  it('a 1ª saída desce pelo eixo; as outras saem para o lado', () => {
    expect(ladoDaSaida('nota_privada', {}, 's')).toBe('eixo');
    expect(ladoDaSaida('se', {}, 'sim')).toBe('eixo');
    expect(ladoDaSaida('se', {}, 'nao')).toBe('lado');
    expect(ladoDaSaida('perguntar_ia', {}, 'nao')).toBe('lado');
    const casos = { casos: [{ chave: 'c1' }, { chave: 'c2' }] };
    expect(ladoDaSaida('escolha', casos, 'c1')).toBe('eixo');
    expect(ladoDaSaida('escolha', casos, 'c2')).toBe('lado');
    expect(ladoDaSaida('escolha', casos, 'outro')).toBe('lado');
  });
});

describe('inserir passo numa seta', () => {
  const linha = () => paraVueFlow({
    largura_no: 440,
    nos: [
      { id: 'g', tipo: 'gatilho', config: { tipo: 'manual' }, posicao: { x: 0, y: 0 } },
      { id: 'n2', tipo: 'nota_privada', config: { texto: 'a' }, posicao: { x: 0, y: 196 } },
      { id: 'n3', tipo: 'parar', config: {}, posicao: { x: 0, y: 392 } },
    ],
    setas: [{ de: 'g', saida: 's', para: 'n2' }, { de: 'n2', saida: 's', para: 'n3' }],
  });
  it('A→B vira A→N→B; N fica no lugar de B e o resto desce 196', () => {
    const { nodes, edges } = linha();
    const r = inserirNaSeta(nodes, edges, { tipo: 'esperar' }, 'g:s');
    expect(r.id).toBe('n4');
    const pos = Object.fromEntries(r.nodes.map(n => [n.id, n.position.y]));
    expect(pos).toEqual({ g: 0, n2: 392, n3: 588, n4: 196 });
    expect(r.edges.map(e => e.id).sort()).toEqual(['g:s', 'n2:s', 'n4:s']);
    expect(r.edges.find(e => e.id === 'g:s').target).toBe('n4');
    expect(r.edges.find(e => e.id === 'n4:s').target).toBe('n2');
  });
  it('não insere passo sem saída no meio, nem em seta que não existe', () => {
    const { nodes, edges } = linha();
    expect(inserirNaSeta(nodes, edges, { tipo: 'parar' }, 'g:s')).toBeNull();
    expect(inserirNaSeta(nodes, edges, { tipo: 'webhook' }, 'g:s')).toBeNull();
    expect(inserirNaSeta(nodes, edges, { tipo: 'esperar' }, 'x:s')).toBeNull();
  });
});

it('saída lateral livre: o passo entra à direita (x + 472), centrado no meio do pai', () => {
  const { nodes, edges } = paraVueFlow({
    largura_no: 440,
    nos: [
      { id: 'g', tipo: 'gatilho', config: {}, posicao: { x: 0, y: 0 } },
      { id: 'n2', tipo: 'se', config: { condicoes: [] }, posicao: { x: 0, y: 196 } },
      { id: 'n3', tipo: 'parar', config: {}, posicao: { x: 0, y: 392 } },
    ],
    setas: [{ de: 'g', saida: 's', para: 'n2' }, { de: 'n2', saida: 'sim', para: 'n3' }],
  });
  const r = adicionarPasso(nodes, edges, { tipo: 'parar' }, 'n2');
  expect(r.nodes.find(n => n.id === r.id).position).toEqual({ x: DESVIO_RAMO, y: 207 }); // 196 + 38 − 27
  expect(r.edges).toContainEqual(expect.objectContaining({ id: 'n2:nao', target: r.id }));
});

it('escolha: as saídas laterais empilham a 82, centradas no meio do pai', () => {
  const casos = [{ chave: 'c1' }, { chave: 'c2' }, { chave: 'c3' }];
  const { nodes, edges } = paraVueFlow({
    largura_no: 440,
    nos: [
      { id: 'e', tipo: 'escolha', config: { campo: 'origem', casos }, posicao: { x: 0, y: 0 } },
      { id: 'a', tipo: 'parar', config: {}, posicao: { x: 0, y: 196 } },
      { id: 'b', tipo: 'parar', config: {}, posicao: { x: 472, y: -71 } },
    ],
    setas: [{ de: 'e', saida: 'c1', para: 'a' }, { de: 'e', saida: 'c2', para: 'b' }],
  });
  const r = adicionarPasso(nodes, edges, { tipo: 'parar' }, 'e');
  // laterais c2, c3, outro (k = 3): topo = 38 − (3·54 + 2·28)/2 = −71; c3 (i = 1) = −71 + 82
  expect(r.nodes.find(n => n.id === r.id).position).toEqual({ x: 472, y: 11 });
});
```

Ajustar os testes de hoje que fixam posição (a regra mudou de propósito; o `DESENHO` é de 212): "com passo selecionado: entra embaixo dele…" → `{ x: -270, y: 496 }`; "sem seleção: entra abaixo do passo mais baixo" → `{ x: -540, y: 656 }`; "duplicar cria cópia deslocada, sem setas" → `{ x: 310, y: 340 }` (n4 abre em x 270); "salvar e reabrir devolve o mesmo desenho" → usar `DESENHO_440`. Em `modelos.spec.js`, "abre e salva igual" compara sem posição e sem marcador (os modelos são de 212 e passam a abrir escalados): `const { nos, setas } = deVueFlow(nodes, edges); const semPos = l => l.map(({ posicao, ...n }) => n); expect(semPos(nos)).toEqual(semPos(modelo.desenho.nos)); expect(setas).toEqual(modelo.desenho.setas);`.

- [ ] **Step 3: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js`
Expected: FAIL (`DESVIO_RAMO`/`inserirNaSeta`/`ladoDaSaida` não exportados; posições antigas).

- [ ] **Step 4: Implementar em `fluxo.js`** as constantes e funções do Interfaces. `inserirNaSeta` reaproveita `proximoId`, `configInicial`, `saidasDe`, `idSeta` e `alcancaveis` (com `deVueFlow(nodes, edges).setas` para o conjunto a descer); comentário `// ponytail: desce tudo que B alcança; ramo que reencontra o eixo desce junto (aceito)`. O marcador é só do front: comentário no `paraVueFlow` citando "prompt 6.4: x × 440/212 só no front; o próximo save grava escalado, sem migração".

- [ ] **Step 5: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/modelos.spec.js`
Expected: pasta verde (o `useFluxoEditor.spec` continua verde: carregar não fica sujo porque `salvo` já nasce com o marcador; `modelos.spec` verde com a asserção sem posição); eslint sem saída.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/modelos.spec.js
git commit -m "feat(automacoes): nó de 440 no layout (x × 440/212 só no front), passo ao lado e inserir na seta"
```

---

### Task 2: Leitura do quadro — seções, nó compacto, cor/ícone/título do passo e geometria do conector

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (`GATILHOS` contrato_assinado :38; `PASSOS` se :60, rascunho_texto :62, mover_etapa :74; funções novas no fim)
- Test: `app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js`

**Interfaces:**
- Consumes: `ladoDaSaida`, `LARGURA_NO` (Task 1).
- Produces:
  - `secoesDoQuadro(nodes, edges) => Map<id, { secao: 'QUANDO'|'SE'|'ESCOLHA'|'ENTAO'|'SENAO'|'CASO'|'OUTRO', n?: number, rotulo?: string, compacto: boolean }>` — por seta que chega: pela `nao` → `SENAO`; por caso lateral → `CASO` com `rotulo` = rótulo do caso (ou a chave, se vazio); pela `outro` → `OUTRO`; senão pelo tipo: `gatilho` → `QUANDO`, `se`/`perguntar_ia` → `SE`, `escolha` → `ESCOLHA`, o resto → `ENTAO` com `n` = ordem entre os ENTÃO numa busca **em profundidade (pré-ordem)** a partir do gatilho, visitando as saídas na ordem de `saidasDe` (eixo primeiro: o tronco inteiro numera antes dos ramos laterais; em largura, o `n10` do 3º teste viraria 2). `compacto` = entrou por saída lateral **e** não tem seta saindo. Passo que nenhuma seta alcança fica **fora** do mapa (sem rótulo).
  - `corDoPasso(tipo, config) => 'gatilho'|'condicao'|'mensagem'|'etapa'|'atribuir'|'esperar'|'ia'` (tabela completa: `gatilho` → gatilho; `se`, `escolha` → condicao; `rascunho_texto`, `nota_privada`, `avisar_sino`, `avisar_push` → mensagem; `mover_etapa`, `preencher_campo` e `acao_chatwoot` sem atribuição → etapa; `acao_chatwoot` com `assign_agent`/`assign_team` na 1ª ação, `trocar_responsavel` → atribuir; `perguntar_ia`, `rascunho_ia`, `rodar_skill` → ia; todo o resto (`esperar`, `parar`, `criar_tarefa`, `registrar_*`, `apagar_reuniao`, `rotina`, `advbox`, `webhook`) → esperar, o cinza neutro) e `export const COR_PASSO = { gatilho: 'text-[rgb(var(--ramon-no-gatilho))]', condicao: '…condicao…', mensagem: '…mensagem…', etapa: '…etapa…', atribuir: '…atribuir…', esperar: '…esperar…', ia: 'bg-n-ia text-[rgb(var(--ramon-ia-robo))]' }` (a classe do bloco: `ia` troca o fundo, os outros ficam no `bg-n-sunken`).
  - `iconeDoPasso(tipo, config) => string` — gatilho = ícone do `GATILHOS` (fallback do `PASSOS.gatilho`); `acao_chatwoot` pela 1ª ação: `assign_agent`/`assign_team` → `i-lucide-user-plus`, `add_label`/`remove_label` → `i-lucide-tag`; senão `PASSOS[tipo].icone`.
  - `chaveDoTipo(tipo, config) => string` (caminho i18n sob `CAPTAIN_RAMON.FLUXOS`) — gatilho com tipo → `GATILHOS.<tipo>`, sem tipo → `PASSOS.gatilho`; `acao_chatwoot` com **uma** ação → `ACOES_CHATWOOT.<action_name>`; senão `PASSOS.<tipo>`.
  - `geometriaSeta({ origem, destino, lado }) => { d: string, meio: {x,y}, rotulo: {x,y}, mais: boolean, pe: {x,y} | null }` com `origem`/`destino` = `{ x, y, largura, altura }` (caixa do nó). Eixo: do meio do pé da origem `(x + largura/2, y + altura)` ao meio do topo do destino; mesma coluna → `M x1 y1 L x2 y2`; colunas diferentes → degrau `M x1 y1 L x1 ym L x2 ym L x2 y2` (`ym` = meio do vão); `rotulo` = `meio + (20, 0)`; `mais` = vão ≥ 40; `pe` = ponto de chegada. Lado: do meio da borda direita `(x + largura, y + altura/2)` ao meio da borda esquerda do destino; mesma altura → reta; senão `M x1 y1 L x1+16 y1 L x1+16 y2 L x2 y2`; `rotulo` = `(x1 + 6, y1 - 18)`; `mais: false`; `pe: null`. Números arredondados a inteiro.
  - `mostraRotuloDaSaida(tipo, config, saida) => boolean` — `false` quando o passo tem 1 saída ou quando é saída lateral de `escolha` (o "CASO · …"/"OUTRO" em cima do nó já diz; os rótulos das laterais cairiam no mesmo ponto do stub); senão `true` (o `Quadro` da Task 5 usa).
  - Ícones trocados no catálogo (valem também na `Paleta`): `contrato_assinado` → `i-lucide-signature`; `se` → `i-lucide-filter`; `rascunho_texto` → `i-lucide-send`; `mover_etapa` → `i-lucide-kanban`.

- [ ] **Step 1: Escrever os testes** (um `describe` por função; fatia vertical: escreve o `describe`, vê falhar, implementa, vê passar, próximo)

```js
// O exemplo do mockup (automacoes.html), já com nó de 440: usado aqui e na story.
const MOCKUP = {
  largura_no: 440,
  nos: [
    { id: 'n1', tipo: 'gatilho', config: { tipo: 'contrato_assinado' }, posicao: { x: 0, y: 0 } },
    { id: 'n2', tipo: 'se', config: { juncao: 'e', condicoes: [{ campo: 'etiquetas', operador: 'contem', valor: 'auxilio-acidente' }] }, posicao: { x: 0, y: 156 } },
    { id: 'n3', tipo: 'rascunho_texto', config: { rotulo: 'Pedir documentos do auxílio-acidente', texto: 'Oi, {nome}!' }, posicao: { x: 0, y: 311 } },
    { id: 'n4', tipo: 'escolha', config: { campo: 'origem', casos: [
      { chave: 'c1', rotulo: 'anúncio', valores: ['anuncio'] },
      { chave: 'c2', rotulo: 'Indicação', valores: ['indicacao'] },
      { chave: 'c3', rotulo: 'Balcão', valores: ['balcao'] },
    ] }, posicao: { x: 0, y: 508 } },
    { id: 'n5', tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] }, posicao: { x: 0, y: 663 } },
    { id: 'n6', tipo: 'parar', config: {}, posicao: { x: 472, y: 167 } },
    { id: 'n7', tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [42] }] }, posicao: { x: 472, y: 437 } },
    { id: 'n8', tipo: 'mover_etapa', config: { etapa_id: 7 }, posicao: { x: 472, y: 519 } },
    { id: 'n9', tipo: 'parar', config: {}, posicao: { x: 472, y: 601 } },
  ],
  setas: [
    { de: 'n1', saida: 's', para: 'n2' }, { de: 'n2', saida: 'sim', para: 'n3' },
    { de: 'n2', saida: 'nao', para: 'n6' }, { de: 'n3', saida: 's', para: 'n4' },
    { de: 'n4', saida: 'c1', para: 'n5' }, { de: 'n4', saida: 'c2', para: 'n7' },
    { de: 'n4', saida: 'c3', para: 'n8' }, { de: 'n4', saida: 'outro', para: 'n9' },
  ],
};

describe('seções do quadro', () => {
  it('o exemplo do mockup: QUANDO, SE, ENTÃO · 1, ESCOLHA, ENTÃO · 2, SENÃO, CASO · …, OUTRO', () => {
    const { nodes, edges } = paraVueFlow(MOCKUP);
    expect(Object.fromEntries(secoesDoQuadro(nodes, edges))).toEqual({
      n1: { secao: 'QUANDO', compacto: false },
      n2: { secao: 'SE', compacto: false },
      n3: { secao: 'ENTAO', n: 1, compacto: false },
      n4: { secao: 'ESCOLHA', compacto: false },
      n5: { secao: 'ENTAO', n: 2, compacto: false },
      n6: { secao: 'SENAO', compacto: true },
      n7: { secao: 'CASO', rotulo: 'Indicação', compacto: true },
      n8: { secao: 'CASO', rotulo: 'Balcão', compacto: true },
      n9: { secao: 'OUTRO', compacto: true },
    });
  });
  it('ENTÃO conta pela ordem do eixo, não pela ordem do array', () => {
    const { nodes, edges } = paraVueFlow({ ...MOCKUP, nos: [...MOCKUP.nos].reverse() });
    const s = secoesDoQuadro(nodes, edges);
    expect([s.get('n3').n, s.get('n5').n]).toEqual([1, 2]);
  });
  it('passo solto fica sem rótulo; ramo lateral que continua não é compacto', () => {
    const d = structuredClone(MOCKUP);
    d.nos.push({ id: 'n10', tipo: 'esperar', config: {}, posicao: { x: 900, y: 0 } });
    d.setas.push({ de: 'n6', saida: 's', para: 'n10' });
    d.nos.find(n => n.id === 'n6').tipo = 'nota_privada';
    d.nos.push({ id: 'n11', tipo: 'esperar', config: {}, posicao: { x: 900, y: 400 } });
    const s = secoesDoQuadro(...Object.values(paraVueFlow(d)));
    expect(s.get('n6')).toEqual({ secao: 'SENAO', compacto: false });
    expect(s.get('n10')).toEqual({ secao: 'ENTAO', n: 3, compacto: false });
    expect(s.has('n11')).toBe(false);
  });
});

describe('cor, ícone e título do passo', () => {
  it('cor por tipo (tabela do prompt 6.4)', () => {
    const atribuir = { acoes: [{ action_name: 'assign_agent' }] };
    const etiqueta = { acoes: [{ action_name: 'add_label' }] };
    expect([
      corDoPasso('gatilho', {}), corDoPasso('se', {}), corDoPasso('escolha', {}),
      corDoPasso('rascunho_texto', {}), corDoPasso('nota_privada', {}),
      corDoPasso('mover_etapa', {}), corDoPasso('acao_chatwoot', etiqueta),
      corDoPasso('acao_chatwoot', atribuir), corDoPasso('trocar_responsavel', {}),
      corDoPasso('esperar', {}), corDoPasso('parar', {}), corDoPasso('criar_tarefa', {}),
      corDoPasso('perguntar_ia', {}), corDoPasso('rascunho_ia', {}), corDoPasso('rodar_skill', {}),
    ]).toEqual([
      'gatilho', 'condicao', 'condicao', 'mensagem', 'mensagem', 'etapa', 'etapa',
      'atribuir', 'atribuir', 'esperar', 'esperar', 'esperar', 'ia', 'ia', 'ia',
    ]);
    expect(COR_PASSO.ia).toContain('bg-n-ia');
  });
  it('ícones do mockup', () => {
    expect(iconeDoPasso('gatilho', { tipo: 'contrato_assinado' })).toBe('i-lucide-signature');
    expect(iconeDoPasso('se', {})).toBe('i-lucide-filter');
    expect(iconeDoPasso('escolha', {})).toBe('i-lucide-git-fork');
    expect(iconeDoPasso('rascunho_texto', {})).toBe('i-lucide-send');
    expect(iconeDoPasso('mover_etapa', {})).toBe('i-lucide-kanban');
    expect(iconeDoPasso('acao_chatwoot', { acoes: [{ action_name: 'assign_agent' }] })).toBe('i-lucide-user-plus');
    expect(iconeDoPasso('acao_chatwoot', { acoes: [{ action_name: 'add_label' }] })).toBe('i-lucide-tag');
    expect(iconeDoPasso('parar', {})).toBe('i-lucide-octagon-x');
  });
  it('título vazio = o nome da ação', () => {
    expect(chaveDoTipo('gatilho', { tipo: 'contrato_assinado' })).toBe('GATILHOS.contrato_assinado');
    expect(chaveDoTipo('gatilho', {})).toBe('PASSOS.gatilho');
    expect(chaveDoTipo('acao_chatwoot', { acoes: [{ action_name: 'assign_agent' }] })).toBe('ACOES_CHATWOOT.assign_agent');
    expect(chaveDoTipo('acao_chatwoot', { acoes: [{ action_name: 'add_label' }, { action_name: 'assign_team' }] })).toBe('PASSOS.acao_chatwoot');
    expect(chaveDoTipo('mover_etapa', {})).toBe('PASSOS.mover_etapa');
  });
});

it('rótulo na linha: "sim"/"não" do SE e o caso do eixo; laterais do ESCOLHA e saída única, não', () => {
  const casos = { casos: [{ chave: 'c1' }, { chave: 'c2' }] };
  expect(['s', 'sim', 'nao'].map((s, i) => mostraRotuloDaSaida(i ? 'se' : 'nota_privada', {}, s))).toEqual([false, true, true]);
  expect(['c1', 'c2', 'outro'].map(s => mostraRotuloDaSaida('escolha', casos, s))).toEqual([true, false, false]);
});

describe('geometria do conector', () => {
  const se = { x: 0, y: 196, largura: 440, altura: 76 };
  it('eixo na mesma coluna: reta, "+" no meio, rótulo 20 à direita, seta no pé', () => {
    expect(geometriaSeta({ origem: { x: 0, y: 0, largura: 440, altura: 76 }, destino: { x: 0, y: 196, largura: 440, altura: 118 }, lado: 'eixo' }))
      .toEqual({ d: 'M 220 76 L 220 196', meio: { x: 220, y: 136 }, rotulo: { x: 240, y: 136 }, mais: true, pe: { x: 220, y: 196 } });
  });
  it('eixo com vão menor que 40: sem "+"', () => {
    expect(geometriaSeta({ origem: { x: 0, y: 0, largura: 440, altura: 118 }, destino: { x: 0, y: 140, largura: 440, altura: 76 }, lado: 'eixo' }).mais).toBe(false);
  });
  it('eixo entre colunas: degrau no meio do vão', () => {
    expect(geometriaSeta({ origem: { x: 0, y: 0, largura: 440, altura: 76 }, destino: { x: 100, y: 196, largura: 440, altura: 76 }, lado: 'eixo' }).d)
      .toBe('M 220 76 L 220 136 L 320 136 L 320 196');
  });
  it('lado: do meio da borda direita, reta de 32 até o nó compacto; rótulo em cima', () => {
    expect(geometriaSeta({ origem: se, destino: { x: 472, y: 207, largura: 204, altura: 54 }, lado: 'lado' }))
      .toEqual({ d: 'M 440 234 L 472 234', meio: { x: 456, y: 234 }, rotulo: { x: 446, y: 216 }, mais: false, pe: null });
  });
  it('lado em outra altura: stub 16, tronco, tique 16', () => {
    expect(geometriaSeta({ origem: se, destino: { x: 472, y: 300, largura: 204, altura: 54 }, lado: 'lado' }).d)
      .toBe('M 440 234 L 456 234 L 456 327 L 472 327');
  });
});
```

Exportar `MOCKUP` do spec não é preciso: a story (Task 3) copia o mesmo desenho.

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js`
Expected: FAIL (funções não exportadas).

- [ ] **Step 3: Implementar** as funções e a troca de ícones do Interfaces em `fluxo.js`. `secoesDoQuadro` trabalha sobre `deVueFlow(nodes, edges)` (busca em profundidade com pilha, saídas empilhadas em ordem inversa de `saidasDe` para a 1ª sair primeiro; um nó visitado uma vez só). O `meio` do lado é o ponto médio do stub (`x1 + 16`) na altura de origem.

- [ ] **Step 4: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js`
Expected: pasta verde (o `i18n.spec` "cobre todo o catálogo" não muda: nenhum tipo novo); eslint sem saída.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/fluxo.spec.js
git commit -m "feat(automacoes): leitura do quadro (QUANDO/SE/ENTÃO, nó compacto, cor e ícone por tipo, geometria do conector)"
```

---

### Task 3: Base do pacote — cores de nó, constantes do kit e a story com o exemplo do mockup

**Files:**
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (fim do bloco LiderHub do `:root` e do `.dark`, que o P01 criou)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (bloco "LiderHub" do P01)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Automacoes.story.vue`
- Modify: `docs/regras-de-design.md` (uma linha em "Cor")

**Interfaces:**
- Consumes: P01 (`ANEL`, `SOMBRA_XS`, tokens `--ramon-*`); `MOCKUP` (desenho igual ao da Task 2).
- Produces:
  - Variáveis `--ramon-no-gatilho|condicao|mensagem|etapa|atribuir|esperar` com os canais das Global Constraints (claro no `:root`, escuro no `.dark`).
  - `ui.js`: `CHIP_20 = 'inline-flex h-5 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-md px-1.5 text-xs font-medium'` (o `.chip` do mockup; neutro = `+ bg-n-sunken text-n-slate-11`) · `ROTULO_CAMPO = 'flex flex-col gap-1.5 text-xs font-medium text-n-slate-11'` (rótulo de formulário do painel lateral, 12/500, 6 acima do controle) · `AJUDA_CAMPO = 'text-xs font-normal leading-4 text-n-slate-10'` · `ANEL_PERIGO = 'shadow-[0_0_0_4px_rgba(229,72,77,.12)] dark:shadow-[0_0_0_4px_rgba(229,72,77,.18)]'` (nó com erro selecionado: o erro vence o azul).
  - Story `Captain/Automações` com 7 Variants novas, nomes = sub-rotas do mockup, cada uma num `div class="h-screen"` (como a `Lista` de hoje: a janela do Chrome de 1162×900 é a região 278–1440 do print; a de 1088 é a tela de 1366): `lista` (`<Lista />`), `automacoes` (`<Editor />`, passo `n3` selecionado), `erro` (`<Editor />`), `desligada` (`<Editor />`), `executada` (`<Execucao />`), `limite-quando` (`<Editor />`, passo `n1` selecionado) e `nome-longo` (`<Editor />` do `erro` com `nome: 'Contrato assinado: pedir documentos do auxílio-acidente e avisar a advogada responsável'`, só para o print de 1088, Review Focus 2). As Variants de hoje ficam.

- [ ] **Step 1: Variáveis de nó** no `_ramon-brand.scss`, comentário `// Automações: cor por tipo de passo (prompt 6.4; escuro = color-mix 60% white)`.

- [ ] **Step 2: Constantes no `ui.js`** — antes, `grep -n "CHIP_ETAPA\|CHIP_TAG" app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`: se o P04 já criou `CHIP_ETAPA` (= mesma geometria + `bg-n-sunken text-n-slate-11`), reescrevê-lo como `` `${CHIP_20} bg-n-sunken text-n-slate-11` `` e usar `CHIP_ETAPA` onde este plano diz "`CHIP_20` neutro" (uma geometria só no kit). Depois, as 4 do Interfaces, com uma linha de comentário cada, e, em `docs/regras-de-design.md` → "Cor": "Automações: cor por tipo de passo só no ícone do bloco (`--ramon-no-*`); o nó é neutro; IA = `n-ia`".

- [ ] **Step 3: Dados da story** (todos fictícios, do mockup):
  - Store (acrescentar às listas de hoje, sem tirar nada — as Variants antigas usam a caixa 7 e as etapas 4/5): `agents` += `{ id: 41, name: 'Larissa Prado' }`, `{ id: 42, name: 'Camila Rocha' }`; `inboxes` += Comercial (1), Escritório (2); `store.commit(\`labels/${types.SET_LABELS}\`, [{ id: 1, title: 'auxilio-acidente', color: '#EA580C' }])` (módulo `labels` é namespaced, `store/modules/labels.js:111`); `stages` += `{ id: 7, name: 'Documentos', position: 7 }`.
  - `FLUXO_MOCKUP = { ...FLUXO, id: 21, nome: 'Contrato assinado: pedir documentos', gatilho_tipo: 'contrato_assinado', versao: 3, ativo: true, limite_dia: 20, hoje: 7, rascunho: MOCKUP }` (o `MOCKUP` da Task 2, copiado).
  - `API['ramon_fluxos/21']`, `API['ramon_fluxos/21/execucoes']` (os 4 do `#desligada`: Gilmar Souza `falhou` com trilha terminando em erro no `n5`; João Batista Vieira `concluida` com 5 linhas; Terezinha Luz `concluida` com 3 linhas (`n1`, `n2` saída `nao`, `n6`); Edson Ramos `concluida` com 5 linhas; `created_at` 04/12 21:20Z, 04/12 18:02Z, 03/12 13:47Z, 02/12 19:31Z) e `API['ramon_fluxos/21/execucoes/4821']` (`id: 4821, versao: 3, status: 'falhou', alvo_nome: 'Gilmar Souza', lead_id: 2318, conversation_display_id: 1802, created_at: '2026-12-04T21:20:04Z', updated_at: '2026-12-04T21:20:06Z', erro: 'n5: Não consegui atribuir: Larissa Prado não está na caixa Comercial.', grafo: MOCKUP`, trilha `n1` (21:20:04, `s`, resumo `contrato_assinado`), `n2` (21:20:04, `sim`, "Tem a etiqueta auxilio-acidente → sim"), `n3` (21:20:05, `s`, "Nota RASCUNHO criada na conversa. Ninguém enviou ainda."), `n4` (21:20:05, `c1`, "Origem = anuncio → seguiu pelo eixo."), `n5` (21:20:06, `erro: true`, "erro: Não consegui atribuir: Larissa Prado não está na caixa Comercial.")).
  - `lista` (no `init-state` dela, para não mudar a Variant `Lista` de hoje): `API.ramon_fluxos` com os 12 do mockup (`automacoes.html:707-720`), gatilhos do hub mais próximos (`contrato_assinado`, `lead_criado`, `documento_recebido`, `lead_parado`, `reuniao_marcada`, `lead_ganho`, `chegada_cliente`, `reuniao_gravada`, `contrato_recusado`, `relogio`, `lead_perdido`, `conversa_resolvida`), `hoje` 7·18·3·5·4·0·2·1·0·0·0·0, "Documento recebido" com `falharam_24h: 1` e `ultima_em` = hoje 09:40, "Lead ganho" `versao: null, ativo: false`, "Lead perdido" e "Conversa resolvida" `ativo: false`, `ultima_em` relativos a `Date.now()` (4 min, 12 min, …; os dois "ontem" a −25 h e −26 h, porque o "ontem hh:mm" só aparece depois de 24 h — regra do prompt 6.4.0, `formatoUltima` da Task 10) e fixos 28/11 14:10 e 15/11 11:32 de 2026; `resumo: { ligados: 9, total: 12, hoje: 40, esperando: 6, falharam_24h: 1 }`.
  - `init-state` de cada Variant nova: `rota.params.fluxoId = '21'` (e `execId = '4821'` na `executada`); `erro` troca `n5` por `{ tipo: 'mover_etapa', config: {} }` e põe `versao: null, ativo: false` (o hub não valida pessoa vazia na atribuição — o `Grafo` não tem essa regra —, então o erro real do estado é "Falta preencher a etapa."; diferença aceita, vai no `comparar.html`); `desligada` põe `ativo: false`; `nome-longo` = o `erro` com o nome longo (sem clicar em nó); `automacoes`, `erro` e `limite-quando` clicam no nó depois de 3 s como a `abrePasso` de hoje (`n3`, `n5`, `n1`).

- [ ] **Step 4: Lint e harness**

Run: `npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/Automacoes.story.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`
Expected: sem saída.

Run (outro terminal, raiz do worktree): `npx vite --config tmp/design-harness/vite.config.mjs` e abrir `http://localhost:6180/?s=Automacoes&v=automacoes`.
Expected: a tela de hoje com o fluxo do mockup (nós de 212 ainda), sem overlay de erro.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/assets/scss/_ramon-brand.scss app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/routes/dashboard/captain/automacoes/Automacoes.story.vue docs/regras-de-design.md
git commit -m "feat(automacoes): cores de nó, constantes do kit e story com o exemplo do mockup"
```

---

### Task 4: `NoPasso` — nó de 440 e compacto de 204, rótulo de seção, detalhe, rascunho, erro, limite e hora

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/NoPasso.vue` (template inteiro :149-232; props :12-20; `titulo` :53; `detalhe` :70)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` (`CAPTAIN_RAMON.FLUXOS.NO`, `.SECAO`)
- Test: `app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/NoPasso.spec.js`

**Interfaces:**
- Consumes: `secoesDoQuadro` (o valor de um id), `corDoPasso`, `COR_PASSO`, `iconeDoPasso`, `chaveDoTipo`, `saidasDe`, `ladoDaSaida` (Task 2); `CHIP_20`, `ANEL_PERIGO` (Task 3); `ANEL`, `SOMBRA_XS`, `RAIO_MEDIO`, `SOBRESCRITO`, `TEXTO_*`, `AvatarIniciais` (P01).
- Produces: `<NoPasso>` com props `id`, `tipo`, `config`, `estado: ''|'aceso'|'atual'|'apagado'` (execução), `selecionado: Boolean`, `erro: String` (texto do 1º erro; vazio = sem erro), `secao: Object|null` (valor de `secoesDoQuadro`), `limite: Object|null` (`{ limite, hoje }`, só gatilho), `rodou: Object|null` (`{ em: iso, falhou: Boolean }`), `somenteLeitura`, `folha`, `entrando: Boolean`; emits `adicionar` (o "+" do fim), `configurar`, `duplicar`, `excluir`. Sai a prop `saidaTomada` (o rótulo da saída vai para o conector, Task 5). `data-testid` novos: `no-<id>-opcoes`, `no-<id>-limite`, `no-<id>-erro`.

- [ ] **Step 1: i18n** (en / pt_BR), mesmas chaves nos dois:
  - `NO.SAI_RASCUNHO` → (muda; hoje "sai como rascunho", só o `NoPasso` usa) "Goes as a draft: someone on the team sends it." / "Vai como rascunho: alguém da equipe envia."
  - `NO.PARAR` "Ends the run here." / "Encerra a execução aqui." · `NO.PARAR_OUTRO` "No case matched." / "Nenhum caso bateu." (detalhe do Parar: no `OUTRO` a 2ª, no resto a 1ª — mockup e prompt 6.4)
  - `NO.RODOU_AS` "Ran at {hora}" / "Rodou às {hora}" · `NO.FALHOU_AS` "Failed at {hora}" / "Falhou às {hora}" (title da hora do nó na execução)
  - `NO.SO_NA_CAIXA` "Only in the inbox" / "Só na caixa" · `NO.SO_NAS_CAIXAS` "Only in the inboxes" / "Só nas caixas"
  - `NO.LIMITE` "up to {limite} per day · {hoje} today" / "até {limite} por dia · {hoje} hoje"
  - `NO.NINGUEM` "No one chosen" / "Ninguém escolhido" · `NO.PELA` "by" / "pela" · `NO.CASOS` "{n} cases + other" / "{n} casos + outro"
  - `NO.OPCOES` "Step options" / "Opções do passo" · `NO.CONFIGURAR` "Configure" / "Configurar" · `NO.ADICIONAR_FIM` "Add step at the end" / "Adicionar passo no fim"
  - `SECAO`: `QUANDO` "When"/"Quando" · `SE` "If"/"Se" · `ESCOLHA` "Choose"/"Escolha" · `ENTAO` "Then · {n}"/"Então · {n}" · `SENAO` "Else"/"Senão" · `CASO` "Case · {rotulo}"/"Caso · {rotulo}" · `OUTRO` "Other"/"Outro"
  - No `i18n.spec.js`, acrescentar ao objeto `params` do teste de compilação: `hoje: 1, limite: 1, rotulo: 'x', gatilho: 'x', passo: 'x', hora: 'x'` (servem às Tasks 4–11).

- [ ] **Step 2: Escrever os testes** (o mock do store passa a responder por getter)

```js
import en from 'dashboard/i18n/locale/en/ramon.json';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';

const F = en.CAPTAIN_RAMON.FLUXOS;
const GETTERS = {
  'inboxes/getInboxes': [{ id: 1, name: 'Comercial' }],
  'labels/getLabels': [{ id: 1, title: 'auxilio-acidente', color: '#EA580C' }],
  'agents/getAgents': [{ id: 41, name: 'Larissa Prado' }],
  'leadConfig/getStages': [{ id: 7, name: 'Documentos' }],
};
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: nome => ({ value: GETTERS[nome] ?? [] }),
}));
// montar(props) como hoje, com stubs { Handle: true }

describe('NoPasso — pele LiderHub', () => {
  it('nó de 440 com bloco de ícone 40 na cor do tipo, sem o filete do gatilho', () => {
    const w = montar({ tipo: 'gatilho', config: { tipo: 'contrato_assinado' }, estado: '', somenteLeitura: false });
    expect(w.get('[data-testid="no-n1"]').classes()).toEqual(expect.arrayContaining(['w-[440px]', 'p-4', 'rounded-xl']));
    expect(w.get('[data-testid="no-n1"]').classes()).not.toContain('border-l-4');
    const bloco = w.get('[data-testid="no-n1-icone"]');
    expect(bloco.classes()).toEqual(expect.arrayContaining(['size-10', 'bg-n-sunken']));
    expect(bloco.find('i').classes()).toEqual(expect.arrayContaining(['i-lucide-signature', 'size-5', 'text-[rgb(var(--ramon-no-gatilho))]']));
  });
  it('rótulo de seção em caixa alta acima do nó', () => {
    const w = montar({ tipo: 'nota_privada', config: { texto: 'x' }, secao: { secao: 'ENTAO', n: 1, compacto: false } });
    expect(w.get('[data-testid="no-n1-secao"]').text()).toBe('Then · 1');
  });
  it('compacto: 204, bloco 28, sem ⋯', () => {
    const w = montar({ tipo: 'parar', config: {}, secao: { secao: 'SENAO', compacto: true }, somenteLeitura: false });
    expect(w.get('[data-testid="no-n1"]').classes()).toContain('w-[204px]');
    expect(w.get('[data-testid="no-n1-icone"]').classes()).toContain('size-7');
    expect(w.find('[data-testid="no-n1-opcoes"]').exists()).toBe(false);
  });
  it('título = nome do passo; vazio = nome da ação', () => {
    expect(montar({ tipo: 'nota_privada', config: { rotulo: 'Aviso' } }).text()).toContain('Aviso');
    expect(montar({ tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [] }] } }).text())
      .toContain(F.ACOES_CHATWOOT.assign_agent);
  });
  it('atribuir: sem pessoa "Ninguém escolhido"; com pessoa avatar 20 + nome', () => {
    expect(montar({ tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [] }] } }).text()).toContain('No one chosen');
    const w = montar({ tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] } });
    expect(w.text()).toContain('Larissa Prado');
    expect(w.findComponent(AvatarIniciais).props()).toMatchObject({ nome: 'Larissa Prado', tamanho: 20 });
  });
  it('SE de 1 condição: título = campo; detalhe = operador + etiqueta em chip com a cor dela', () => {
    const w = montar({ tipo: 'se', config: { condicoes: [{ campo: 'etiquetas', operador: 'contem', valor: 'auxilio-acidente' }] } });
    expect(w.text()).toContain(F.CAMPOS.etiquetas);
    expect(w.text()).toContain(F.OPERADORES.contem);
    expect(w.get('.ramon-stage-pill').attributes('style')).toContain('--stage: #EA580C');
  });
  it('escolha: "pela <campo> · N casos + outro"', () => {
    const w = montar({ tipo: 'escolha', config: { campo: 'origem', casos: [{ chave: 'c1' }, { chave: 'c2' }, { chave: 'c3' }] } });
    expect(w.text()).toContain('by');
    expect(w.text()).toContain(F.CAMPOS.origem);
    expect(w.text()).toContain('3 cases + other');
  });
  it('Parar diz o que faz (SENÃO × OUTRO); Mover etapa diz "para <etapa>"', () => {
    expect(montar({ tipo: 'parar', config: {}, secao: { secao: 'SENAO', compacto: true } }).text()).toContain('Ends the run here.');
    expect(montar({ tipo: 'parar', config: {}, secao: { secao: 'OUTRO', compacto: true } }).text()).toContain('No case matched.');
    expect(montar({ tipo: 'mover_etapa', config: { etapa_id: 7 } }).text()).toContain('to Documentos'); // NO.PARA (en "to {etapas}")
  });
  it('compacto de atribuir: só o nome, sem avatar', () => {
    const w = montar({ tipo: 'acao_chatwoot', config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] }, secao: { secao: 'CASO', rotulo: 'x', compacto: true } });
    expect(w.text()).toContain('Larissa Prado');
    expect(w.findComponent(AvatarIniciais).exists()).toBe(false);
  });
  it('gatilho com caixa: "Só na caixa" + chip da caixa', () => {
    const w = montar({ tipo: 'gatilho', config: { tipo: 'conversa_criada', caixa_ids: [1] } });
    expect(w.text()).toContain('Only in the inbox');
    expect(w.text()).toContain('Comercial');
  });
  it('mensagem ao cliente traz "Vai como rascunho"', () => {
    expect(montar({ tipo: 'rascunho_texto', config: { texto: 'Oi' } }).text()).toContain('Goes as a draft: someone on the team sends it.');
  });
  it('erro: borda de perigo e o texto do erro embaixo (nunca só cor); selecionado com erro usa o anel de perigo', () => {
    const w = montar({ tipo: 'mover_etapa', config: {}, erro: 'Falta preencher a etapa.', selecionado: true, estado: '' });
    const no = w.get('[data-testid="no-n1"]');
    expect(no.classes()).toContain('border-[rgb(var(--ramon-perigo-texto))]');
    expect(no.classes().join(' ')).toContain('rgba(229,72,77,.12)');
    expect(no.classes()).not.toContain('ring-n-brand');
    expect(w.get('[data-testid="no-n1-erro"]').text()).toBe('Falta preencher a etapa.');
  });
  it('gatilho com limite: linha "até 20 por dia · 7 hoje"; sem limite, nada', () => {
    const com = montar({ tipo: 'gatilho', config: { tipo: 'manual' }, limite: { limite: 20, hoje: 7 } });
    expect(com.get('[data-testid="no-n1-limite"]').text()).toBe('up to 20 per day · 7 today');
    expect(montar({ tipo: 'gatilho', config: { tipo: 'manual' }, limite: null }).find('[data-testid="no-n1-limite"]').exists()).toBe(false);
  });
  it('execução: hora + ✓ no que rodou; ✗ e hora em perigo no que falhou', () => {
    const ok = montar({ rodou: { em: '2026-12-04T18:20:04Z', falhou: false } });
    expect(ok.get('[data-testid="no-n1-hora"]').text()).toBe('18:20:04');
    expect(ok.find('.i-lucide-circle-check').exists()).toBe(true);
    expect(ok.get('[data-testid="no-n1-hora"]').attributes('title')).toBe('Ran at 18:20:04');
    const falhou = montar({ rodou: { em: '2026-12-04T18:20:06Z', falhou: true }, erro: 'Não consegui atribuir.' });
    expect(falhou.get('[data-testid="no-n1-hora"]').classes()).toContain('text-[rgb(var(--ramon-perigo-texto))]');
    expect(falhou.get('[data-testid="no-n1-hora"]').find('.i-lucide-circle-x').exists()).toBe(true);
    // erro de execução usa circle-x (mockup #executada); erro de configuração, circle-alert
    expect(falhou.get('[data-testid="no-n1-erro"]').find('.i-lucide-circle-x').exists()).toBe(true);
  });
  it('⋯ abre Configurar · Duplicar · Excluir passo; no gatilho só Configurar; só leitura sem ⋯ nem "+"', async () => {
    const w = montar({ tipo: 'nota_privada', config: { texto: 'x' }, somenteLeitura: false, folha: true });
    await w.get('[data-testid="no-n1-opcoes"]').trigger('click');
    expect(w.text()).toContain('Configure');
    expect(w.text()).toContain(F.PAINEL.DUPLICAR);
    expect(w.text()).toContain(F.PAINEL.EXCLUIR);
    const g = montar({ tipo: 'gatilho', config: { tipo: 'manual' }, somenteLeitura: false });
    await g.get('[data-testid="no-n1-opcoes"]').trigger('click');
    expect(g.text()).not.toContain(F.PAINEL.EXCLUIR);
    const ro = montar({ tipo: 'nota_privada', config: { texto: 'x' }, somenteLeitura: true, folha: true });
    expect(ro.find('[data-testid="no-n1-opcoes"]').exists()).toBe(false);
    expect(ro.find('[data-testid="no-n1-mais"]').exists()).toBe(false);
  });
});
```

O `describe('NoPasso — saída tomada')` de hoje **sai daqui** e vira teste do `SetaConector` (Task 5): o rótulo da saída mudou de lugar (do pé do nó para o conector, como no mockup). Os demais `describe` (webhook, esperar, rotina, Horário da conta) ficam iguais.

- [ ] **Step 3: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/NoPasso.spec.js`
Expected: FAIL (classes, `data-testid` e textos novos ausentes).

- [ ] **Step 4: Implementar o `NoPasso`** — valores do mockup (`base.css` `.no`, `.no-ico`, `.no-corpo`, `.no-aviso`, `.no-erro`, `automacoes.html` `.ramo-no`):
  - Raiz completa: `relative w-[440px] grid grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-x-3 rounded-xl border bg-n-solid-1 p-4` + `SOMBRA_XS`; compacta: `relative flex w-[204px] items-center gap-2.5 rounded-xl border bg-n-solid-1 px-2.5 py-2 min-h-[54px]` + `SOMBRA_XS`. Moldura: padrão `border-n-weak hover:border-n-strong`; selecionado `border-n-brand` + `ANEL`; com erro `border-[rgb(var(--ramon-perigo-texto))]` (+ `ANEL_PERIGO` se selecionado; o erro vence o azul); `atual` `border-[rgb(var(--ramon-atencao-texto))]`; `apagado` `opacity-[.35]`; `aceso` = padrão.
  - Rótulo de seção: `absolute bottom-full left-0 mb-1.5` + `SOBRESCRITO` + `text-n-slate-10`, texto `t(SECAO.<secao>, { n, rotulo })` (caixa alta pelo CSS).
  - Bloco de ícone: `grid size-10 place-items-center bg-n-sunken` + `RAIO_MEDIO` (compacto `size-7 rounded-lg`); ícone `iconeDoPasso` `size-5` (compacto `size-4`) + `COR_PASSO[corDoPasso]` (no `ia`, o fundo vem da própria classe).
  - Título: `config.rotulo || t(chaveDoTipo)`, `TEXTO_NOME font-medium text-n-slate-12` (compacto `TEXTO_UI font-medium`). Detalhe: `mt-0.5 TEXTO_UI text-n-slate-11 line-clamp-2` (compacto `TEXTO_META text-n-slate-11 truncate`), regras: gatilho com caixas → `SO_NA_CAIXA`/`SO_NAS_CAIXAS` + um `CHIP_20 bg-n-sunken text-n-slate-11` por caixa com `i-lucide-inbox size-3`; `se` com 1 condição → título `CAMPOS.<campo>` (se sem rótulo), detalhe `OPERADORES.<op>` + valor (em `etiquetas`, chip `ramon-stage-pill` com `--stage` da cor da etiqueta e a geometria do P01 + `ramon-stage-dot size-1.5 rounded-full`; em `etapa`, o mesmo com a cor da etapa); `escolha` → `PELA` + chip neutro `CAMPOS.<campo>` + `· CASOS`; `acao_chatwoot` com 1 ação: `assign_agent` → `AvatarIniciais` 20 + nome (no compacto, só o nome, sem avatar, como o `.ramo-no` do mockup; sem pessoa `NINGUEM` em `text-n-slate-10`), `add_label`/`remove_label` → chips das etiquetas, `assign_team` → nome do time; `mover_etapa` → `NO.PARA` com o nome da etapa ("para Documentos"); `parar` → `NO.PARAR_OUTRO` quando `secao.secao === 'OUTRO'`, senão `NO.PARAR`; o resto como hoje (`detalhe` atual).
  - Mensagem ao cliente (`PASSOS[tipo].rascunho`): `mt-1.5 flex items-center gap-1 TEXTO_META text-[rgb(var(--ramon-atencao-texto))]` + `i-lucide-file-pen-line size-3` + `NO.SAI_RASCUNHO` (sai o chip âmbar).
  - Erro: `data-testid="no-<id>-erro"` `mt-1.5 flex items-start gap-1 TEXTO_META text-[rgb(var(--ramon-perigo-texto))]` + ícone `size-3 mt-0.5` (`i-lucide-circle-x` quando `rodou?.falhou`, erro de execução; senão `i-lucide-circle-alert`) + o texto.
  - Limite (gatilho com `limite`): `data-testid="no-<id>-limite"` `mt-0.5 flex items-center gap-1.5 TEXTO_META text-n-slate-10` + `i-lucide-gauge size-3`, `title` = `LIMITE.HOJE` (Task 9; até lá, sem title), texto `<i18n-t keypath="CAPTAIN_RAMON.FLUXOS.NO.LIMITE" scope="global">` com os slots `limite`/`hoje` em `font-mono tabular-nums`.
  - Coluna da direita: ⋯ (`data-testid="no-<id>-opcoes"`, botão `size-6 rounded-md grid place-items-center text-n-slate-10 hover:bg-n-alpha-1 -mr-1 -mt-0.5`, `i-lucide-ellipsis size-3.5`, `aria-label` `NO.OPCOES`, classe `nodrag`) só sem `somenteLeitura` e sem `compacto`; abre um `MENU` (`absolute right-0 top-7 z-10 w-44`) com `NO.CONFIGURAR` (emite `configurar`), `PAINEL.DUPLICAR` e `PAINEL.EXCLUIR` (estes dois só fora do gatilho; excluir em `text-[rgb(var(--ramon-perigo-texto))]`); fecha com `onClickOutside`. Em execução (`rodou`): `data-testid="no-<id>-hora"` (`title` `NO.RODOU_AS`/`NO.FALHOU_AS` com a hora) `inline-flex items-center gap-1.5 text-[11px] leading-4 font-medium font-mono tabular-nums text-n-slate-10` (falhou: a cor de perigo) + `i-lucide-circle-check size-4 text-[rgb(var(--ramon-sucesso-texto))]` ou `i-lucide-circle-x size-4 text-[rgb(var(--ramon-perigo-texto))]`; hora por `horaSegundos` (Task 11; até lá, `Intl` local com `hour/minute/second` 2 dígitos — a Task 11 só move para `fluxo.js`).
  - Alças (Vue Flow): entrada `e` no topo; saída de eixo (`ladoDaSaida === 'eixo'`) no meio do pé; saídas laterais em `Position.Right`, empilhadas a 12 px em volta de 50% da altura, cada uma com `title` = rótulo da saída. Todas `!size-2 !min-h-0 !min-w-0 !rounded-full !border !border-n-strong !bg-n-solid-1`, `opacity-0` e, fora do só leitura, `group-hover:opacity-100` (raiz com `group`). Sem rótulo de saída no nó.
  - "+" do fim (folha com saída, fora do só leitura; `data-testid="no-<id>-mais"` preservado): `absolute left-1/2 top-full flex h-10 w-6 -translate-x-1/2 flex-col items-center` com `<span class="h-5 w-px bg-n-strong" />` e o botão `nodrag -mt-3 grid size-6 place-items-center rounded-full border border-n-weak bg-n-surface-2 text-n-slate-11 hover:border-n-strong hover:text-n-slate-12` (`i-lucide-plus size-3.5`, `aria-label` `NO.ADICIONAR_FIM`).
  - Entrada (só `entrando`): `transition-[opacity,transform] duration-[var(--ramon-dur-sm)] ease-[var(--ramon-ease-out)]`, começando em `opacity-0 translate-y-2` e soltando no `requestAnimationFrame` do `onMounted`. Ao abrir o editor, nada anima (só o passo recém-inserido recebe `entrando`). Sem teste (só visual; o reduced-motion zera a duração pelo P01).

- [ ] **Step 5: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/NoPasso.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/i18n.spec.js && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/NoPasso.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/NoPasso.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/i18n.spec.js`
Expected: verdes; eslint sem saída.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/NoPasso.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/NoPasso.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/i18n.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): nó de 440 e compacto de 204 com rótulo QUANDO/SE/ENTÃO, rascunho visível e erro com texto"
```

(O print do nó sai junto do quadro, na Task 5.)

---

### Task 5: `SetaConector` + `Quadro` (canvas, barra flutuante, minimapa) + `Paleta`

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/captain/automacoes/SetaConector.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Quadro.vue` (inteiro)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Paleta.vue` (prop nova; posição :47)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue` (só a ligação do `Quadro`/`Paleta`, :480-521)
- Modify: i18n en/pt_BR (`EDITOR`, `NO`)
- Test: Create `app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/SetaConector.spec.js`; Modify `specs/Paleta.spec.js`

**Interfaces:**
- Consumes: `geometriaSeta`, `ladoDaSaida`, `secoesDoQuadro`, `mostraRotuloDaSaida` (Task 2); `inserirNaSeta`, `adicionarPasso` (Task 1); `NoPasso` com as props da Task 4.
- Produces:
  - `<SetaConector>` — recebe as props de aresta do Vue Flow (`id`, `sourceNode`, `targetNode`, `sourceHandleId`, `selected`, `data`) + `rotulo: String` (rótulo da saída; vazio quando a origem tem 1 saída), `somenteLeitura: Boolean`; emite `inserir`. Lado = `ladoDaSaida(sourceNode.data.tipo, sourceNode.data.config, sourceHandleId)`; caixas = `computedPosition` + `dimensions` dos nós. `data.seguido` (execução: caminho percorrido) e `data.apagado` (não percorrido) vêm da `Execucao` (Task 11).
  - `<Quadro>` — props: `somenteLeitura`, `selecionado`, `erros: Map<id, texto>` (padrão `new Map()`; Editor e Execução passam `Map`), `acesos: Set|null`, `atual`, `horas: Map<id, {em, falhou}>` (padrão `new Map()`), `limite: Object|null`, `entrou: String|null`; sai `saidasTomadas`. Emits: `selecionar(id|null)`, `conectar`, `adicionar(id)` (o "+" do fim), `inserir(setaId)`, `adicionarSolto` (botão da barra), `duplicar(id)`, `excluir(id)`. `defineExpose({ centralizar(id) })` (Vue Flow `setCenter` no meio do nó, zoom atual).
  - `<Paleta>` — prop nova `soComSaida: Boolean` (some todo item cujo `saidasDe(tipo, config)` é vazio: Parar, Webhook); abre acima da barra flutuante (`absolute bottom-[60px] left-4`).

- [ ] **Step 1: i18n** (en / pt_BR): `NO.ADICIONAR_AQUI` "Add step here" / "Adicionar passo aqui" · `EDITOR.ZOOM_N` "{n}%" / "{n}%" · `EDITOR.FERRAMENTAS` "Board tools" / "Ferramentas do quadro" · `EDITOR.MINIMAPA` "Minimap" / "Minimapa" (os de zoom `ZOOM_IN` "Aproximar", `ZOOM_OUT` "Afastar", `AJUSTAR` "Ajustar à tela" já existem).

- [ ] **Step 2: Escrever os testes**

```js
// SetaConector.spec.js
import { mount } from '@vue/test-utils';
import SetaConector from '../SetaConector.vue';

const no = (x, y, w, h, tipo = 'nota_privada', config = {}) => ({
  computedPosition: { x, y }, dimensions: { width: w, height: h }, data: { tipo, config },
});
const montar = props => mount(SetaConector, {
  props: { id: 'n1:s', sourceHandleId: 's', selected: false, data: {}, rotulo: '', somenteLeitura: false,
    sourceNode: no(0, 0, 440, 76), targetNode: no(0, 196, 440, 118), ...props },
  global: { stubs: { BaseEdge: { props: ['path'], template: '<path :d="path" />' }, EdgeLabelRenderer: { template: '<div><slot /></div>' } } },
});

describe('SetaConector', () => {
  it('eixo: linha do pé do nó ao topo do próximo, "+" no meio e seta no pé', async () => {
    const w = montar();
    expect(w.get('path').attributes('d')).toBe('M 220 76 L 220 196');
    expect(w.find('[data-testid="seta-pe"]').exists()).toBe(true);
    await w.get('[aria-label="Add step here"]').trigger('click');
    expect(w.emitted('inserir')).toHaveLength(1);
  });
  it('vão menor que 40 ou só leitura: sem "+"', () => {
    expect(montar({ targetNode: no(0, 100, 440, 76) }).find('[aria-label="Add step here"]').exists()).toBe(false);
    expect(montar({ somenteLeitura: true }).find('[aria-label="Add step here"]').exists()).toBe(false);
  });
  it('lado: do meio da borda direita, rótulo "não" em cima, sem "+" nem seta', () => {
    const w = montar({ sourceHandleId: 'nao', rotulo: 'no', sourceNode: no(0, 196, 440, 76, 'se'), targetNode: no(472, 207, 204, 54, 'parar') });
    expect(w.get('path').attributes('d')).toBe('M 440 234 L 472 234');
    expect(w.get('[data-testid="seta-rotulo"]').text()).toBe('no');
    expect(w.find('[aria-label="Add step here"]').exists()).toBe(false);
    expect(w.find('[data-testid="seta-pe"]').exists()).toBe(false);
  });
  it('seguido (execução): linha de 2 px e rótulo da saída na cor de sucesso, 600', () => {
    const w = montar({ sourceHandleId: 'sim', rotulo: 'yes', sourceNode: no(0, 0, 440, 76, 'se'), data: { seguido: true } });
    expect(w.get('path').classes().join(' ')).toContain('[stroke-width:2]');
    expect(w.get('[data-testid="seta-rotulo"]').classes()).toEqual(expect.arrayContaining(['font-semibold', 'text-[rgb(var(--ramon-sucesso-texto))]']));
  });
  it('apagado a 35%; selecionada em azul', () => {
    expect(montar({ data: { apagado: true } }).get('[data-testid="seta"]').classes()).toContain('opacity-[.35]');
    expect(montar({ selected: true }).get('path').classes()).toContain('!stroke-n-brand');
  });
});
```

```js
// Paleta.spec.js (novo it)
it('soComSaida tira os passos sem saída (Parar, Webhook)', () => {
  const w = mount(Paleta, { props: { soComSaida: true } });
  expect(w.find('[data-testid="paleta-parar"]').exists()).toBe(false);
  expect(w.find('[data-testid="paleta-webhook"]').exists()).toBe(false);
  expect(w.find('[data-testid="paleta-esperar"]').exists()).toBe(true);
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/SetaConector.spec.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/Paleta.spec.js`
Expected: FAIL (`SetaConector.vue` não existe; Paleta mostra Parar).

- [ ] **Step 4: Implementar `SetaConector.vue`** — raiz `<g data-testid="seta" :class="apagado && 'opacity-[.35]'">`; `<BaseEdge :id :path="g.d" :class="classe" />` com `classe` = `fill-none !stroke-n-strong ![stroke-width:1]`, seguido `!stroke-[rgb(var(--ramon-sucesso-texto))] ![stroke-width:2]`, `selected` `!stroke-n-brand` (o `!` vence o CSS do Vue Flow); seta no pé (só eixo): `<polyline data-testid="seta-pe" :points="`${pe.x-3},${pe.y-4} ${pe.x},${pe.y-1} ${pe.x+3},${pe.y-4}`" class="fill-none stroke-n-strong [stroke-width:1]" />` (seguido: a cor de sucesso). `EdgeLabelRenderer`: "+" (eixo, `g.mais`, fora do só leitura) em `absolute` com `transform: translate(-50%,-50%) translate(${meio.x}px, ${meio.y}px)`, `nodrag nopan pointer-events-auto grid size-6 place-items-center rounded-full border border-n-weak bg-n-surface-2 text-n-slate-11 hover:border-n-strong hover:text-n-slate-12`, `i-lucide-plus size-3.5`, `aria-label` `NO.ADICIONAR_AQUI`; rótulo (`data-testid="seta-rotulo"`, só com `rotulo`): `absolute font-mono text-[11px] leading-4 font-medium text-n-slate-10` no ponto `rotulo` (eixo: `translateY(-50%)`), seguido `text-[rgb(var(--ramon-sucesso-texto))] font-semibold`. Único `style` permitido: o `transform` de posição (número calculado, sem cor).

- [ ] **Step 5: Implementar o `Quadro.vue`** (valores do mockup `.tela`, `.flutua`, `.ferr`, `.mapa`):
  - `VueFlow` com `class="h-full bg-n-canvas [background-image:radial-gradient(rgb(var(--border-strong))_1.2px,transparent_1.3px)] [background-size:24px_24px]"` (sai o `bg-n-surface-2`, os pontos de 20 e as classes `[&_.vue-flow__edge-path]…`).
  - `<template #edge-default="p"><SetaConector v-bind="p" :rotulo="rotuloDaSaida(p)" :somente-leitura="somenteLeitura" @inserir="emit('inserir', p.id)" /></template>` — `rotuloDaSaida` (local) devolve `''` quando `!mostraRotuloDaSaida(tipo, config, saida)` (Task 2); senão `t(SAIDAS.<s>)` para `sim`/`nao`/`outro` ou o rótulo do caso do eixo (a mesma regra do `rotuloSaida` de hoje, que sai do `NoPasso`). Resultado = mockup: "sim" e "anúncio" no eixo, "não" na lateral do SE.
  - `#node-passo`: `NoPasso` com `:secao="secoes.get(id) ?? null"` (`secoes = computed(() => secoesDoQuadro(nodes, edges))`), `:selecionado`, `:erro="erros.get(id) ?? ''"`, `:estado` (execução), `:rodou="horas.get(id) ?? null"`, `:limite="data.tipo === 'gatilho' ? limite : null"`, `:entrando="id === entrou"`, `@adicionar`, `@configurar="emit('selecionar', id)"`, `@duplicar="emit('duplicar', id)"`, `@excluir="emit('excluir', id)"`.
  - Ajuste de entrada: `fitView({ minZoom: 0.75, maxZoom: 1 })` (com nó de 440, fluxo curto não passa de 100%); a regra de ancorar o topo no piso fica.
  - Barra flutuante: `Panel position="bottom-left"` com `!m-4 flex items-center gap-0.5 rounded-lg border border-n-weak bg-n-surface-2 p-[3px]` + `SOMBRA_XS`, `role="toolbar"` `aria-label` `EDITOR.FERRAMENTAS`: (fora do só leitura) `Button ghost slate xs icon="i-lucide-plus"` `EDITOR.ADICIONAR` (emite `adicionarSolto`) + divisor `h-4 w-px bg-n-weak mx-1`; `Button ghost slate xs icon="i-lucide-minus"` (`ZOOM_OUT`, `!size-7`); `<span class="w-9 text-center text-xs font-mono tabular-nums text-n-slate-11">{{ t(EDITOR.ZOOM_N, { n: Math.round(viewport.zoom * 100) }) }}</span>` (`viewport` do `useVueFlow`); `i-lucide-plus` (`ZOOM_IN`); `i-lucide-maximize` (`AJUSTAR`, chama o mesmo `fitView` da entrada).
  - Minimapa: `MiniMap :width="168" :height="112" pannable zoomable :mask-stroke-width="1" :node-class-name="corNoMapa" class="!m-4 overflow-hidden rounded-lg border border-n-weak !bg-n-canvas [&_.vue-flow__minimap-mask]:fill-transparent [&_.vue-flow__minimap-mask]:stroke-n-slate-10"` + `SOMBRA_XS` (fundo = `--rh-canvas` do `.mapa-c`, não a surface: no escuro é #121212; a máscara do `@vue-flow/minimap` 1.5.4 é o retângulo de fora **menos** a área visível, `fill-rule: evenodd`, então pintá-la tingiria o lado de fora: a área visível fica só com a borda `text-3`, sem a tinta azul de 5% — diferença aceita), `aria-label` `EDITOR.MINIMAPA`; `corNoMapa(node)` = `fill-[rgb(var(--ramon-perigo-texto))]` com erro, `fill-n-brand` selecionado, `fill-n-strong` o resto.
  - `centralizar(id)`: `setCenter(x + largura/2, y + altura/2, { zoom: viewport.zoom, duration: 0 })`.

- [ ] **Step 6: `Paleta.vue`** — prop `soComSaida`, filtro dos itens por `saidasDe(item.tipo, item.config).length`, grupo vazio some; posição `absolute bottom-[60px] left-4 z-10` (sai `left-3.5 top-14`).

- [ ] **Step 7: Ligar no `Editor.vue`** — sai o `Button` "Adicionar passo" absoluto de cima (`Editor.vue:493-502`); `Quadro` recebe `:erros="textosErro"` (`computed`: `Map` do 1º texto de erro por nó, a partir de `errosFront` com `mostrarErros` + `errosServidor` com `idDoErro`, o mesmo cálculo de `errosDoNo`), `:limite="{ limite: fluxo.limite_dia, hoje: fluxo.hoje ?? 0 }"` só com `limite_dia`, `:entrou`; `@adicionarSolto="paleta = true"`, `@inserir="id => { setaInserir = id; paleta = true }"`, `@duplicar`/`@excluir` selecionam o nó e chamam `duplicar()`/`excluirPasso()` de hoje. `Paleta` recebe `:so-com-saida="Boolean(setaInserir)"`; ao escolher: com `setaInserir` → `inserirNaSeta(...)` (se `null`, não faz nada), senão `adicionarPasso(...)`; nos dois, `entrou = r.id`, `selecionado = r.id`, `setaInserir = null`, `paleta = false`. O `editor-erros` de cima (`data-testid` preservado) fica igual.

- [ ] **Step 8: Rodar, lint**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/{SetaConector,Quadro,Paleta,Editor}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{SetaConector,Paleta}.spec.js`
Expected: pasta verde; eslint sem saída.

- [ ] **Step 9: Aceite contra os prints (quadro)** — harness no ar; função `foto` da Task 12 Step 2 (`OUT=.../prints/I-automacoes`). `foto 6180 depois Automacoes automacoes light 1162 900` e `dark`; idem `PosContrato` (o modelo antigo de hoje, desenho de 212: Review Focus 1). Abrir com Read ao lado de `automacoes-claro.png`/`automacoes-escuro.png` recortados em x 278–1440 e conferir:
  - [ ] rótulos QUANDO / SE / ENTÃO · 1 / ESCOLHA / ENTÃO · 2 / SENÃO / CASO · INDICAÇÃO / CASO · BALCÃO / OUTRO em 11/600 caixa alta cinza, 6 acima do nó, alinhados à esquerda dele;
  - [ ] nós de 440 a 100% (396 no print a 90%; medir pelo zoom da barra), bloco de ícone 40 na cor do tipo, padding 16, ⋯ no canto; SENÃO e casos em nós de 204 à direita, presos ao tronco (stub 16, tronco, tique 16), empilhados a 28;
  - [ ] conectores de 1 px com "+" redondo de 24 e seta esmaecida no pé; "sim" e "anúncio" em mono à direita do "+"; "não" em cima da linha lateral; último conector só com "+";
  - [ ] nó de mensagem com "Vai como rascunho: alguém da equipe envia." em âmbar; nó selecionado (n3) com borda azul + anel;
  - [ ] grade de pontos de 24; barra flutuante embaixo à esquerda com "+ Adicionar passo | − 90% + ⤢"; minimapa 168×112 embaixo à direita, fundo do canvas, área visível com borda cinza, passo selecionado em azul;
  - [ ] laterais do ESCOLHA sem rótulo na linha (só "CASO · …"/"OUTRO" em cima do nó);
  - [ ] `PosContrato` (fluxo antigo): nenhum nó sobre outro; conectores curtos sem "+";
  - [ ] escuro: ícones de nó visíveis (cores clareadas), pontos `#3A3A3A`, nó `#1C1C1C` sobre canvas `#121212`.

- [ ] **Step 10: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/{SetaConector,Quadro,Paleta,Editor}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{SetaConector,Paleta}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): conector com + e seta, ramos laterais, grade de 24, barra flutuante e minimapa"
```

---

### Task 6: Cabeçalho do editor — chave Ativa/Desligada/"Corrija N passos", indicador Salvo, sem botão Salvar

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Chave.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue` (cabeçalho :305-467; `seloRascunho` :219; exclusão :282-292, :456-464, :588-595; `onBeforeRouteLeave`/`deletado`)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/useFluxoEditor.js`
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (+ `estadoDaChave`)
- Modify: i18n en/pt_BR (`EDITOR`)
- Test: `specs/useFluxoEditor.spec.js`, `specs/Editor.spec.js`, `specs/fluxo.spec.js`

**Interfaces:**
- Consumes: `Quadro` (Task 5, `centralizar`); `CHIP_20` (Task 3); `TEXTO_TITULO` (P01).
- Produces:
  - `estadoDaChave({ versao, ativo, nErros }) => { desabilitada: boolean, rotulo: 'ATIVA'|'DESLIGADA'|'CORRIJA_UM'|'CORRIJA', titulo: 'PUBLIQUE_ANTES'|'EDITOR.CHAVE_BLOQUEADA'|null }` — com versão, a chave liga/desliga a versão no ar (erro do rascunho **não** trava); sem versão, travada: `CORRIJA_UM` se `nErros === 1`, `CORRIJA` se `nErros > 1`, senão `ATIVA` com `PUBLIQUE_ANTES`. (O rótulo visível sai igual ao mockup, "Corrija 1 passo"; `|` de plural é proibido em `FLUXOS` pelo `i18n.spec`, daí a chave `_UM`, como `AJUSTES_UM`.)
  - `useFluxoEditor` devolve também `estadoSalvo: ComputedRef<'salvo'|'salvando'|'erro'>` (`salvando` → `'salvando'`; falha do último autosave → `'erro'`; `sujo` → `'salvando'`; senão `'salvo'`; save bem-sucedido limpa o erro) e `estadoRascunho: ComputedRef<'nunca'|'rascunho'|'publicado'>` (sem versão → `'nunca'`; logo depois de publicar e sem mudança desde então → `'publicado'`; senão `'rascunho'`). `carregar` liga `mostrarErros` quando `!data.versao` (nunca publicado: o erro é o motivo de não poder ligar).
  - `<Chave v-model :disabled :rotulo :descrita-por>` — `button role="switch"`, `aria-checked`, `aria-label=rotulo`, `aria-describedby=descritaPor`.

- [ ] **Step 1: i18n** (en / pt_BR): `EDITOR.SELO_NUNCA` → "Never published" / "Nunca publicado" · `SELO_NUNCA_TITULO` "Draft · never published" / "Rascunho · nunca publicado" · `SELO_RASCUNHO` "Draft" / "Rascunho" · `SELO_PUBLICADO` "Published" / "Publicado" · `SELO_VERSAO` "Live version" / "Versão no ar" · `SO_ADMIN` "Admins only" / "Só admin" · `SO_ADMIN_TITULO` "Only administrators edit automations" / "Só administradores editam automações" · `ATIVA` "On" / "Ativa" · `DESLIGADA` "Off" / "Desligada" · `CORRIJA_UM` "Fix 1 step" / "Corrija 1 passo" · `CORRIJA` "Fix {n} steps" / "Corrija {n} passos" · `CORRIJA_TITULO` "To turn it on, fix {n} step(s) marked in red on the board and publish. Click to go there." / "Para ativar, corrija {n} passo(s) marcado(s) em vermelho no quadro e publique. Clique para ir até ele." · `CORRIJA_TITULO_UM` "To turn it on, fix 1 step marked in red on the board and publish. Click to go there." / "Para ativar, corrija 1 passo marcado em vermelho no quadro e publique. Clique para ir até ele." (o texto exato do mockup) · `ERROS_NOS_UM` "1 step marked in red on the board." / "1 passo marcado em vermelho no quadro." (title do Publicar e faixa `editor-erros` com 1 erro; com mais, a `ERROS_NOS` de hoje) · `CHAVE_BLOQUEADA` "Fix the step with an error and publish to turn it on" / "Corrija o passo com erro e publique para ativar" · `TESTAR_CURTO` "Test" / "Testar" · `SALVO` "Saved" / "Salvo" · `SALVANDO` → "Saving…" / "Salvando…" · `SALVO_DICA` "The editor saves on its own after every change" / "O editor salva sozinho a cada alteração" · `NAO_SALVO` "Not saved" / "Não salvo" · `NAO_SALVO_DICA` "Could not save the draft. I will try again on the next change." / "Não consegui salvar o rascunho. Tento de novo na próxima alteração." Remover das duas línguas as que ficam sem uso (`EDITOR.SELO_PUBLICADA`, `LIGADO`, `LIMITE`, `POR_DIA`), depois de `grep -rn` confirmar zero uso.

- [ ] **Step 2: Escrever os testes**

```js
// fluxo.spec.js
describe('estado da chave Ativa', () => {
  it('com versão: liga/desliga a versão no ar; erro do rascunho não trava', () => {
    expect(estadoDaChave({ versao: 3, ativo: true, nErros: 0 })).toEqual({ desabilitada: false, rotulo: 'ATIVA', titulo: null });
    expect(estadoDaChave({ versao: 3, ativo: false, nErros: 0 })).toEqual({ desabilitada: false, rotulo: 'DESLIGADA', titulo: null });
    expect(estadoDaChave({ versao: 3, ativo: true, nErros: 2 })).toEqual({ desabilitada: false, rotulo: 'ATIVA', titulo: null });
  });
  it('sem versão: travada; com erro o rótulo vira "Corrija N passos"', () => {
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 0 })).toEqual({ desabilitada: true, rotulo: 'ATIVA', titulo: 'PUBLIQUE_ANTES' });
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 1 })).toEqual({ desabilitada: true, rotulo: 'CORRIJA_UM', titulo: 'EDITOR.CHAVE_BLOQUEADA' });
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 2 })).toEqual({ desabilitada: true, rotulo: 'CORRIJA', titulo: 'EDITOR.CHAVE_BLOQUEADA' });
  });
});
```

```js
// useFluxoEditor.spec.js (RASCUNHO, comTexto e o beforeEach de hoje: fake timers, show com versao: null)
const carregado = async () => { // helper novo: o mesmo RASCUNHO, já publicado (versao 1)
  RamonFluxosAPI.show.mockResolvedValueOnce({ data: { id: 7, nome: 'F', versao: 1, versoes: [], rascunho: RASCUNHO } });
  const ed = useFluxoEditor();
  await ed.carregar(7);
  return ed;
};
it('indicador: Salvo → Salvando (até salvar) → Salvo; falha vira "erro" até o próximo save dar certo', async () => {
  const ed = await carregado();
  expect(ed.estadoSalvo.value).toBe('salvo');
  ed.nodes.value = comTexto(ed.nodes.value, 'novo');
  await nextTick();
  expect(ed.estadoSalvo.value).toBe('salvando');
  RamonFluxosAPI.update.mockRejectedValueOnce(new Error('rede'));
  vi.advanceTimersByTime(1000); await flushPromises();
  expect(ed.estadoSalvo.value).toBe('erro');
  ed.nodes.value = comTexto(ed.nodes.value, 'outro');
  RamonFluxosAPI.update.mockResolvedValueOnce({ data: {} });
  vi.advanceTimersByTime(1000); await flushPromises();
  expect(ed.estadoSalvo.value).toBe('salvo');
});
it('selo: nunca publicado → "nunca"; com versão → "rascunho"; logo após publicar → "publicado"; editar volta a "rascunho"', async () => {
  const nunca = useFluxoEditor();
  await nunca.carregar(7);
  expect(nunca.estadoRascunho.value).toBe('nunca');
  const ed = await carregado();
  expect(ed.estadoRascunho.value).toBe('rascunho');
  RamonFluxosAPI.publicar.mockResolvedValueOnce({ data: { versao: 2 } });
  RamonFluxosAPI.show.mockResolvedValueOnce({ data: { id: 7, nome: 'F', versao: 2, versoes: [], rascunho: RASCUNHO } });
  await ed.publicar();
  expect(ed.estadoRascunho.value).toBe('publicado');
  ed.nodes.value = comTexto(ed.nodes.value, 'mudou');
  await nextTick();
  expect(ed.estadoRascunho.value).toBe('rascunho');
});
it('fluxo nunca publicado abre já mostrando os erros do rascunho', async () => {
  RamonFluxosAPI.show.mockResolvedValue({ data: { id: 7, nome: 'F', versao: null, versoes: [], rascunho: {
    nos: [...RASCUNHO.nos, { id: 'n3', tipo: 'mover_etapa', config: {}, posicao: { x: 0, y: 280 } }],
    setas: [...RASCUNHO.setas, { de: 'n2', saida: 's', para: 'n3' }],
  } } });
  const ed = useFluxoEditor(); await ed.carregar(7);
  expect(ed.mostrarErros.value).toBe(true);
  expect(ed.nosComErro.value.has('n3')).toBe(true);
});
```

```js
// Editor.spec.js — describe novo 'Editor — fluxo do usuário (pele LiderHub)', com o mock da API ganhando publicar: vi.fn()
const USUARIO = { ...SISTEMA, origem: 'usuario', sistema_chave: null, alcance: null, fixa: false, versao: 3, ativo: true, limite_dia: 20, hoje: 7, versoes: [] };
const montarEditor = async fluxo => {
  RamonFluxosAPI.show.mockResolvedValue({ data: fluxo });
  const w = mount(Editor, { global: { stubs: { Quadro: true, RouterLink: { name: 'RouterLink', template: '<a><slot /></a>', props: ['to'] } } } });
  await flushPromises();
  return w;
};
beforeEach(() => RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [] } })); // o teste que precisa de execuções sobrescreve antes de montar
it('cabeçalho: v3, Rascunho, Só admin, Ativa, Versões (ícone), Testar, Salvo, Publicar v4 — sem Salvar e sem Excluir', async () => {
  const w = await montarEditor(USUARIO);
  ['v3', 'Draft', 'Admins only', 'On', 'Saved', 'Publish v4'].forEach(t => expect(w.text()).toContain(t));
  expect(w.find('[aria-label="Versions"]').exists()).toBe(true);
  expect(w.get('[data-testid="editor-testar"]').attributes('title')).toBe('Test with a lead…');
  expect(w.findAll('button').some(b => b.text() === 'Save')).toBe(false);
  expect(w.find('[title="Delete flow"]').exists()).toBe(false);
  expect(w.get('[role="status"]').attributes('title')).toBe('The editor saves on its own after every change');
});
it('nunca publicado com erro: "Nunca publicado", chave travada com "Corrija 1 passo", Publicar desabilitado; o clique vai ao passo', async () => {
  const w = await montarEditor({ ...USUARIO, versao: null, ativo: false, rascunho: { nos: [
    { id: 'n1', tipo: 'gatilho', config: { tipo: 'manual' }, posicao: { x: 0, y: 0 } },
    { id: 'n2', tipo: 'mover_etapa', config: {}, posicao: { x: 0, y: 196 } },
  ], setas: [{ de: 'n1', saida: 's', para: 'n2' }] } });
  expect(w.text()).toContain('Never published');
  expect(w.get('[role="switch"]').attributes('disabled')).toBeDefined();
  const motivo = w.get('[data-testid="chave-motivo"]');
  expect(motivo.text()).toBe('Fix 1 step');
  expect(w.get('[role="switch"]').attributes('aria-describedby')).toBe(motivo.attributes('id'));
  const publicar = w.get('[data-testid="editor-publicar"]');
  expect(publicar.attributes('disabled')).toBeDefined();
  expect(publicar.attributes('title')).toBe('Before publishing, fix: 1 step marked in red on the board.');
  expect(motivo.attributes('title')).toBe('To turn it on, fix 1 step marked in red on the board and publish. Click to go there.');
  await motivo.trigger('click');
  expect(w.findComponent({ name: 'Quadro' }).props('selecionado')).toBe('n2');
});
it('nome longo: encolhe até 160 e trunca, com o nome inteiro no title', async () => {
  const nome = 'Contrato assinado: pedir documentos do auxílio-acidente e avisar a advogada responsável';
  const w = await montarEditor({ ...USUARIO, nome });
  const input = w.get('[aria-label="Flow name"]');
  expect(input.attributes('title')).toBe(nome);
  expect(input.classes()).toEqual(expect.arrayContaining(['min-w-[160px]', 'max-w-[380px]', 'truncate', '[field-sizing:content]']));
});
```

Ajustar o teste de hoje "fluxo do usuário: Versões e Testar com um lead presentes…": `wrapper.text()` não traz mais "Versions" nem "Test with a lead" (viraram `aria-label` e `title`) → conferir `[aria-label="Versions"]` e o `title` do `editor-testar`. O resto do teste (Voltar vai à lista sem aba) fica.

- [ ] **Step 3: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,useFluxoEditor,Editor}.spec.js`
Expected: FAIL.

- [ ] **Step 4: Implementar** `estadoDaChave` (`fluxo.js`), `estadoSalvo`/`estadoRascunho`/`mostrarErros` inicial (`useFluxoEditor.js`: um `ref` `erroAutosave` ligado no `catch` do autosave e desligado no sucesso de `salvarAgora`; um `ref` `jsonPublicado` gravado no sucesso de `publicar`), `Chave.vue` (`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-[var(--ramon-dur-xs)] disabled:cursor-not-allowed disabled:opacity-50`, ligado `bg-n-brand`, desligado `bg-[rgb(var(--ramon-switch-off))]`; bolinha `absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)] transition-transform duration-[var(--ramon-dur-sm)]`, ligada `translate-x-4`; clique emite `update:modelValue` com o contrário) e o cabeçalho:
  - Faixa `flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak bg-n-canvas px-4` (seção inteira em `bg-n-canvas`).
  - Voltar (`router-link`, destino de hoje): `-ml-1 inline-flex h-7 items-center gap-0.5 rounded-md pl-0.5 pr-1.5 text-[13px] font-medium text-n-slate-11 hover:bg-n-alpha-1 hover:text-n-slate-12` + `i-lucide-chevron-left size-4 text-n-slate-10` + `EDITOR.VOLTAR`; divisor `mx-1 h-5 w-px shrink-0 bg-n-weak`.
  - Nome (`input` de hoje): `reset-base -ml-1.5 min-w-[160px] max-w-[380px] shrink truncate rounded-md border border-transparent bg-transparent px-1.5 py-0.5 [field-sizing:content] hover:border-n-weak focus:border-n-brand outline-none` + `TEXTO_TITULO text-n-slate-12`, `:title="fluxo.nome"`.
  - Selos (fluxo do usuário): com versão, `CHIP_20 bg-n-sunken text-n-slate-11 font-mono` "v{versao}" (`title` `SELO_VERSAO`) e, conforme `estadoRascunho`, `CHIP_20 bg-n-sunken text-n-slate-11` com bolinha `size-1.5 rounded-full bg-n-slate-10` + `SELO_RASCUNHO`, ou `CHIP_20` + `TOM.teal` + `SELO_PUBLICADO`; sem versão, `CHIP_20` neutro com bolinha + `SELO_NUNCA` (`title` `SELO_NUNCA_TITULO`). Sempre `CHIP_20` neutro `i-lucide-lock size-3` + `SO_ADMIN` (`title` `SO_ADMIN_TITULO`). Fluxo do sistema: os chips de hoje (`SOMENTE_LEITURA`, `sistema-alcance`, `sistema-fixa`, `sistema-no-fluxo`) em `CHIP_20` + o `TOM` de hoje.
  - Espaçador `grow`. À direita (fluxo do usuário): `inline-flex items-center gap-2 text-[13px] font-medium text-n-slate-12` com `Chave` (`rotulo` `EDITOR.ATIVA`, `:disabled`, `:title` do `estadoDaChave`, `descrita-por="chave-motivo"` quando `CORRIJA`/`CORRIJA_UM`) + rótulo `ATIVA`/`DESLIGADA` (`text-n-slate-8` quando travada) ou o botão `data-testid="chave-motivo"` `id="chave-motivo"` `inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium text-[rgb(var(--ramon-perigo-texto))] hover:underline` + `i-lucide-circle-alert size-3.5` + `t('CAPTAIN_RAMON.FLUXOS.EDITOR.' + rotulo, { n })` (`title` `CORRIJA_TITULO_UM` com 1 erro, senão `CORRIJA_TITULO`; clique: `selecionado = 1º id de nosComErro` na ordem de `nodes` e `quadro.value?.centralizar?.(id)` — nos specs o `Quadro` é stub e não expõe nada); divisor; `Button ghost slate sm icon="i-lucide-history"` só ícone com `aria-label` `EDITOR.VERSOES` (o menu de versões de hoje fica); `Button ghost slate sm icon="i-lucide-flask-conical" data-testid="editor-testar"` `TESTAR_CURTO` com `title` `TESTAR`/`TESTAR_CONTA`; indicador `role="status"` `inline-flex items-center gap-1 px-1 text-xs leading-4 text-n-slate-10` (`salvo`: `i-lucide-check size-3` + `SALVO`, `title` `SALVO_DICA`; `salvando`: `SALVANDO`; `erro`: `text-[rgb(var(--ramon-perigo-texto))]` + `i-lucide-circle-alert size-3` + `NAO_SALVO`, `title` `NAO_SALVO_DICA`); `Button sm icon="i-lucide-upload" data-testid="editor-publicar"` `PUBLICAR v{n}` com `:disabled="nosComErro.size > 0"` e, desabilitado, `title` = `ERROS_TITULO` + espaço + (`ERROS_NOS_UM` com 1, senão `ERROS_NOS`); a faixa `editor-erros` usa a mesma escolha.
  - Sai do editor o botão "Excluir fluxo", o `ConfirmModal` e o `deletado` (a exclusão vai para o ⋯ da lista, Task 10: o cabeçalho do mockup não tem lixeira e não caberia a 1366). `onBeforeRouteLeave`/`onBeforeUnmount` voltam a só checar `sujo`.
  - Selo de chave da lista e do editor usam o mesmo `Chave.vue`.

- [ ] **Step 5: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/{Chave,Editor}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/{fluxo,useFluxoEditor}.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,useFluxoEditor,Editor}.spec.js`
Expected: pasta verde (se um teste antigo do `useFluxoEditor` supuser `mostrarErros` falso num rascunho **nunca publicado**, trocar o fixture para `versao: 1`, não a regra); eslint sem saída.

- [ ] **Step 6: Aceite contra os prints (cabeçalho)** — `foto 6180 depois Automacoes automacoes light 1162 900`, `dark`, `erro light/dark`, e a 1088 (1366 − 278): `foto 6180 depois Automacoes nome-longo light 1088 900 -1366` (o nome do exemplo é curto e não trunca; a Variant `nome-longo` da Task 3 tem o nome longo do Review Focus 2). Conferir com `automacoes-*.png` e `automacoes-erro-*.png` (recorte x 278–1440, y 0–52):
  - [ ] altura 52; "‹ Automações" + divisor 1×20 + nome 16/600 + "v3" mono + "• Rascunho" + "🔒 Só admin"; à direita chave 36×20 azul + "Ativa", divisor, Versões só ícone, "Testar" com frasco, "✓ Salvo" cinza 12, "Publicar v4" azul com ⬆; **sem** botão Salvar nem lixeira; nada cortado a 1162 com o menu aberto;
  - [ ] `#erro`: "• Nunca publicado", chave a 50% sem azul e "ⓘ Corrija 1 passo" em vermelho no lugar de "Ativa", "Publicar v1" a 50%;
  - [ ] a 1088: nome truncado com "…", resto inteiro numa linha;
  - [ ] escuro: chave desligada `#6B6B6B`, texto do motivo `#FF8A8F`.

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/{Chave,Editor}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/{fluxo,useFluxoEditor}.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,useFluxoEditor,Editor}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): cabeçalho 52 com chave Ativa, Corrija N passos e indicador Salvo no lugar do botão Salvar"
```

---

### Task 7: Estado "Desligada" e painel "Execuções recentes"

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue` (faixa abaixo do cabeçalho; `aside` sem seleção :538-574; `corStatus` :294)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (+ `resumoDaExecucao`)
- Modify: i18n en/pt_BR (`FAIXA_DESLIGADA`, `EXEC_RESUMO`)
- Test: `specs/fluxo.spec.js`, `specs/Editor.spec.js`

**Interfaces:**
- Consumes: `chaveDoTipo`, `quando` (`fluxo.js`); `Chave` e `salvarSeguro` (Task 6).
- Produces: `resumoDaExecucao(ex) => { chave: 'FALHOU_EM', no, tipo } | { chave: 'CONCLUIDA', n } | { chave: 'ESPERANDO', quando } | { chave: 'STATUS', status }` — falhou → a última linha da trilha com `erro`; concluída → `n` = linhas da trilha; esperando → `retomar_em`; o resto → o status. Faixa com `data-testid="faixa-desligada"`; itens com `data-testid="execucao-recente"`.

- [ ] **Step 1: i18n** (en / pt_BR): `FAIXA_DESLIGADA.TITULO` "Off — nothing will run." / "Desligada — nada vai rodar." · `FAIXA_DESLIGADA.FRASE` "“{gatilho}” events while it is off do not go through this flow." / "Eventos de “{gatilho}” enquanto ela estiver desligada não passam por este fluxo." · `FAIXA_DESLIGADA.LIGAR` "Turn on" / "Ligar" · `EXEC_RESUMO.FALHOU_EM` "Failed at {passo}" / "Falhou em {passo}" · `EXEC_RESUMO.CONCLUIDA` "Done · {n} steps" / "Concluída · {n} passos". (Sem "Desligada desde": decisão f, Global Constraints.)

- [ ] **Step 2: Escrever os testes**

```js
// fluxo.spec.js
describe('resumo de uma execução (painel sem passo selecionado)', () => {
  it('falhou aponta o passo; concluída conta os passos; esperando diz até quando', () => {
    const linha = (no, tipo, erro = false) => ({ no, tipo, erro });
    expect(resumoDaExecucao({ status: 'falhou', trilha: [linha('n1', 'gatilho'), linha('n5', 'acao_chatwoot', true)] }))
      .toEqual({ chave: 'FALHOU_EM', no: 'n5', tipo: 'acao_chatwoot' });
    expect(resumoDaExecucao({ status: 'concluida', trilha: [1, 2, 3, 4, 5].map(i => linha(`n${i}`, 'x')) }))
      .toEqual({ chave: 'CONCLUIDA', n: 5 });
    expect(resumoDaExecucao({ status: 'esperando', retomar_em: '2026-12-05T12:00:00Z', trilha: [] }))
      .toEqual({ chave: 'ESPERANDO', quando: '2026-12-05T12:00:00Z' });
    expect(resumoDaExecucao({ status: 'cancelada', trilha: [] })).toEqual({ chave: 'STATUS', status: 'cancelada' });
  });
});
```

```js
// Editor.spec.js
it('desligada: rótulo "Desligada", faixa de 40 com "Ligar" que liga na hora, quadro a 50%', async () => {
  RamonFluxosAPI.update.mockResolvedValue({ data: { ativo: true } });
  const w = await montarEditor({ ...USUARIO, ativo: false, gatilho_tipo: 'contrato_assinado' });
  expect(w.text()).toContain('Off');
  const faixa = w.get('[data-testid="faixa-desligada"]');
  expect(faixa.text()).toContain('Off — nothing will run.');
  expect(faixa.classes()).toEqual(expect.arrayContaining(['h-10', 'bg-n-sunken']));
  expect(w.get('[data-testid="editor-quadro"]').classes()).toContain('opacity-50');
  await faixa.get('button').trigger('click');
  expect(RamonFluxosAPI.update).toHaveBeenCalledWith(5, { ativo: true });
});
it('ligada ou nunca publicada: sem faixa', async () => {
  expect((await montarEditor(USUARIO)).find('[data-testid="faixa-desligada"]').exists()).toBe(false);
  expect((await montarEditor({ ...USUARIO, versao: null, ativo: false })).find('[data-testid="faixa-desligada"]').exists()).toBe(false);
});
it('sem passo selecionado: Execuções recentes com ✓/✗, resumo e hora em mono', async () => {
  RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [
    { id: 1, status: 'falhou', alvo_nome: 'Gilmar Souza', created_at: '2026-12-04T18:20:00Z', trilha: [{ no: 'n1', tipo: 'gatilho' }, { no: 'n2', tipo: 'mover_etapa', erro: true }] },
    { id: 2, status: 'concluida', alvo_nome: 'Edson Ramos', created_at: '2026-12-02T16:31:00Z', trilha: [1, 2, 3, 4, 5].map(i => ({ no: `n${i}`, tipo: 'x' })) },
  ] } });
  const w = await montarEditor(USUARIO);
  const [falhou, ok] = w.findAll('[data-testid="execucao-recente"]');
  expect(falhou.text()).toContain('Gilmar Souza');
  expect(falhou.text()).toContain('Failed at');
  expect(falhou.find('.i-lucide-circle-x').exists()).toBe(true);
  expect(ok.text()).toContain('Done · 5 steps');
  expect(ok.get('time').classes()).toContain('font-mono');
});
```

- [ ] **Step 3: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Editor}.spec.js` → FAIL.

- [ ] **Step 4: Implementar**:
  - Faixa (fluxo do usuário com `versao && !ativo`): `data-testid="faixa-desligada"` `role="status"` `flex h-10 shrink-0 items-center gap-2 border-b border-n-weak bg-n-sunken pl-4 pr-3 text-[13px] leading-5 text-n-slate-11` + `i-lucide-power-off size-4 text-n-slate-11` + `<b class="font-semibold text-n-slate-12">TITULO</b>` + `<span class="min-w-0 truncate">FRASE</span>` (`gatilho` = `t(GATILHOS.<fluxo.gatilho_tipo>)`) + `grow` + `Button outline slate xs icon="i-lucide-power"` `LIGAR` → `salvarSeguro({ ativo: true })`. Neutra, não âmbar.
  - O `div` do quadro ganha `data-testid="editor-quadro"` e `opacity-50` no mesmo caso (canvas e minimapa a 50%, editáveis).
  - Painel sem seleção (fluxo do usuário): cabeçalho igual ao do painel do passo (Task 8): bloco `size-8 rounded-lg bg-n-sunken grid place-items-center` com `i-lucide-history size-4 text-n-slate-10` + `EDITOR.EXECUCOES` `text-sm font-semibold text-n-slate-12` + `EDITOR.SELECIONE` `TEXTO_META text-n-slate-10`; corpo `p-4`, lista `-mx-2 flex flex-col`; item (`button`, `data-testid="execucao-recente"`) `flex min-h-12 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-n-alpha-1` com ícone 16 (`concluida` `i-lucide-circle-check` sucesso; `falhou` `i-lucide-circle-x` perigo; `esperando` `i-lucide-hourglass` atenção; `rodando`/`cancelada` `i-lucide-circle-dashed` `text-n-slate-10`), coluna com o nome `text-[13px] font-medium text-n-slate-12 truncate` e o resumo `TEXTO_META text-n-slate-10 truncate` (`FALHOU_EM` com `passo` = título do nó do quadro com aquele id, a mesma regra do `NoPasso` — `config.rotulo || t(chaveDoTipo(tipo, config))`, o que dá "Atribuir a uma pessoa" no exemplo —, ou `t(chaveDoTipo(tipo, {}))` se o nó não existe mais; `CONCLUIDA`; `ESPERANDO` → `EXECUCAO.ESPERANDO_ATE`; `STATUS` → `STATUS.<s>`; ensaio acrescenta " · " + `EXECUCAO.ENSAIO`), e `<time class="whitespace-nowrap font-mono tabular-nums text-xs text-n-slate-10">{{ quando(created_at) }}</time>`; clique abre a execução. Vazio = `SEM_EXECUCOES` em `TEXTO_META text-n-slate-10`. Sem aviso no fim (decisão f).

- [ ] **Step 5: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Editor}.spec.js` → verdes, sem saída.

- [ ] **Step 6: Aceite contra os prints** — `foto 6180 depois Automacoes desligada light 1162 900` e `dark`, ao lado de `automacoes-desligada-*.png` (x 278–1440):
  - [ ] chave cinza + "Desligada"; faixa de 40 cinza com ícone, "**Desligada — nada vai rodar.**" + frase truncando + "⏻ Ligar" à direita;
  - [ ] quadro e minimapa a 50%, nenhum passo selecionado;
  - [ ] painel "Execuções recentes" com ✗ vermelho / ✓ verde, nome 13/500, resumo 12 cinza, hora mono à direita; itens de 48;
  - [ ] diferenças aceitas listadas no comparar: sem "Desligada desde…" (o hub não guarda a hora; decisão f); frase da faixa genérica pelo gatilho ("Eventos de “Contrato assinado (ZapSign)” enquanto…" no lugar de "Contratos assinados enquanto…": uma frase por gatilho seria uma chave nova para cada um dos ~30 gatilhos); "Concluída · 3 passos" no lugar de "Concluída · parou no Senão" (a trilha não diz por qual seção saiu sem reler o grafo).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Editor}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): estado Desligada (faixa neutra, quadro a 50%) e Execuções recentes com resumo"
```

---

### Task 8: Painel do passo — cabeçalho, trava âmbar, rótulos, variáveis, prévia e erro por campo

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/PainelPasso.vue` (cabeçalho :135-151, avisos :154-167, campos, rodapé :614-632; props/emits)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/CampoTexto.vue`
- Modify (só a troca `ROTULO` → `ROTULO_CAMPO` e os `<span>` de ajuda dentro dele → `AJUDA_CAMPO`): `ConfigGatilho.vue`, `ConfigCondicoes.vue`, `ConfigCasos.vue`, `ConfigIa.vue`, `ConfigAdvbox.vue`, `ConfigAcoesChatwoot.vue`, `ConfigHorarioConta.vue`, `JanelaHorario.vue` (mesma pasta)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue` (props do `PainelPasso`)
- Modify: i18n en/pt_BR (`PAINEL`)
- Test: `specs/PainelPasso.spec.js`

**Interfaces:**
- Consumes: `corDoPasso`, `COR_PASSO`, `iconeDoPasso`, `chaveDoTipo` (Task 2); `ROTULO_CAMPO`, `AJUDA_CAMPO`, `CHIP_20` (Task 3); `RAIO_BOLHA`, `TEXTO_*` (P01).
- Produces: `<PainelPasso>` com props novas `camposComErro: Set<string>` (os `params.campo` dos erros `FALTA` do nó) e `publicado: Boolean` (o fluxo tem versão); emit novo `fechar`. `<CampoTexto>` com props novas `grande: Boolean` (textarea 172) e `invalido: Boolean` + `idAjuda: String`. `data-testid` novos: `previa-rascunho`, `mais-variaveis`, `painel-fechar`.

- [ ] **Step 1: i18n** (en / pt_BR): `PAINEL.FECHAR` "Close panel" / "Fechar painel" · `ERRO_LIGAR` "Meanwhile the flow cannot be published or turned on." / "Enquanto isso, o fluxo não pode ser publicado nem ligado." · `ERRO_PUBLICAR` "Meanwhile the draft cannot be published." / "Enquanto isso, o rascunho não pode ser publicado." · `AJUDA_ESCOLHA` "Choose {campo}." / "Escolha {campo}." · `AJUDA_PREENCHA` "Fill in {campo}." / "Preencha {campo}." · `COMO_CHEGA` "How it shows up in the conversation" / "Como chega na conversa" · `PREVIA_DICA` "Preview: this is how the draft shows up in the conversation" / "Prévia: é assim que o rascunho aparece na conversa" · `PREVIA_ROTULO` "Draft · Automation" / "Rascunho · Automação" · `DESCARTAR` "Discard" / "Descartar" · `COLOCAR_RESPOSTA` "Put in reply" / "Colocar na resposta" · `COLOCAR_DICA` "The text goes into the reply box for the person to review and send" / "O texto entra na caixa de resposta para a pessoa revisar e enviar" · `MAIS_VARIAVEIS` "+{n} variables" / "+{n} variáveis".

- [ ] **Step 2: Escrever os testes**

```js
import en from 'dashboard/i18n/locale/en/ramon.json';
const F = en.CAPTAIN_RAMON.FLUXOS;
// montarCom(props) = mount(PainelPasso, { props: { erros: [], ...props }, global: { plugins: [store] } })

it('cabeçalho: bloco 32 na cor do tipo, nome do tipo, "categoria · passo N" e X que fecha', async () => {
  const w = montarCom({ no: { id: 'n3', data: { tipo: 'rascunho_texto', config: { texto: 'Oi' } } } });
  expect(w.text()).toContain(F.PASSOS.rascunho_texto);
  expect(w.text()).toContain(`${F.CABECALHO.rascunho_texto} · step 3`);
  expect(w.get('[data-testid="painel-icone"]').classes()).toEqual(expect.arrayContaining(['size-8', 'rounded-lg']));
  await w.get('[data-testid="painel-fechar"]').trigger('click');
  expect(w.emitted('fechar')).toHaveLength(1);
});
it('variáveis: as 5 do mockup e "+22 variáveis" mostra o resto; a ajuda vem antes dos chips', async () => {
  const w = montarCom({ no: { id: 'n3', data: { tipo: 'rascunho_texto', config: { texto: '' } } } });
  ['nome', 'nome_completo', 'responsavel', 'tese', 'etapa'].forEach(v => expect(w.find(`[data-testid="var-${v}"]`).exists()).toBe(true));
  expect(w.find('[data-testid="var-telefone"]').exists()).toBe(false);
  expect(w.get('[data-testid="mais-variaveis"]').text()).toBe('+22 variables');
  await w.get('[data-testid="mais-variaveis"]').trigger('click');
  expect(w.find('[data-testid="var-telefone"]').exists()).toBe(true);
  expect(w.html().indexOf(F.PAINEL.VARIAVEIS_AJUDA)).toBeLessThan(w.html().indexOf('data-testid="var-nome"'));
});
it('prévia "Como chega na conversa": só no rascunho com texto fixo, com o texto e os botões inertes', () => {
  const w = montarCom({ no: { id: 'n3', data: { tipo: 'rascunho_texto', config: { texto: 'Oi, {nome}!' } } } });
  const p = w.get('[data-testid="previa-rascunho"]');
  expect(p.text()).toContain('Draft · Automation');
  expect(p.text()).toContain('Oi, {nome}!');
  const botoes = p.findAll('button');
  expect(botoes.map(b => b.text())).toEqual(['Discard', 'Put in reply']);
  botoes.forEach(b => expect(b.attributes('tabindex')).toBe('-1'));
  expect(montarCom({ no: { id: 'n4', data: { tipo: 'nota_privada', config: { texto: 'x' } } } }).find('[data-testid="previa-rascunho"]').exists()).toBe(false);
});
it('erro: caixa vermelha (role alert) com o 1º erro em negrito + frase; o campo com erro fica inválido com ajuda', () => {
  const w = montarCom({
    no: { id: 'n5', data: { tipo: 'mover_etapa', config: {} } },
    erros: ['Missing the stage.'], camposComErro: new Set(['etapa_id']), publicado: false,
  });
  const alerta = w.get('[role="alert"]');
  expect(alerta.get('b').text()).toBe('Missing the stage.');
  expect(alerta.text()).toContain('Meanwhile the flow cannot be published or turned on.');
  const select = w.get('select');
  expect(select.attributes('aria-invalid')).toBe('true');
  expect(w.get(`#${select.attributes('aria-describedby')}`).text()).toBe('Choose the stage.');
});
it('erro num fluxo publicado: a frase fala só do rascunho', () => {
  const w = montarCom({ no: { id: 'n5', data: { tipo: 'mover_etapa', config: {} } }, erros: ['Missing the stage.'], publicado: true });
  expect(w.get('[role="alert"]').text()).toContain('Meanwhile the draft cannot be published.');
});
```

Os testes de hoje ficam (inclusive `painel-aviso-rascunho`, `var-nome`, `painel-excluir`, "gatilho não tem Duplicar/Excluir", "erros do passo aparecem no topo").

- [ ] **Step 3: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/PainelPasso.spec.js` → FAIL.

- [ ] **Step 4: Implementar** (mockup `.painel-cab`, `.painel-corpo`, `.trava`, `.rot`, `.ajuda`, `.vars`, `.previa`, `.painel-rod`):
  - Cabeçalho `flex items-center gap-2.5 border-b border-n-weak py-3 pl-4 pr-3`: bloco `data-testid="painel-icone"` `grid size-8 place-items-center rounded-lg bg-n-sunken` (no `ia`, a classe do `COR_PASSO`) com `iconeDoPasso` `size-4` + `COR_PASSO`; coluna `min-w-0 grow` com `t(chaveDoTipo(tipo, config))` `block truncate text-sm font-semibold text-n-slate-12` e `CABECALHO.<tipo> · NO.PASSO_N` (`id` = parte numérica do id do nó: `n3` → 3) `TEXTO_META text-n-slate-10`; `Button ghost slate sm icon="i-lucide-x"` `data-testid="painel-fechar"` `aria-label` `PAINEL.FECHAR` (emite `fechar`).
  - Corpo `flex flex-1 flex-col gap-4 overflow-y-auto p-4`.
  - Erros: `role="alert"` `flex gap-2.5 rounded-lg bg-n-ruby-9/10 px-3 py-2.5 text-xs leading-[18px] text-n-slate-12` + `i-lucide-circle-alert size-4 shrink-0 mt-px text-[rgb(var(--ramon-perigo-texto))]` + `<span><b class="font-semibold">{{ erros[0] }}</b> {{ publicado ? ERRO_PUBLICAR : ERRO_LIGAR }}</span>` e os demais erros em `<p>` abaixo.
  - Trava âmbar (`data-testid="painel-aviso-rascunho"` preservado): `flex gap-2.5 rounded-lg bg-n-amber-9/15 px-3 py-2.5 text-xs leading-[18px] text-n-slate-12` + `i-lucide-shield-check size-4 shrink-0 mt-px text-[rgb(var(--ramon-atencao-texto))]` + a string `PAINEL.AVISO_RASCUNHO` **sem mudar** (sem o negrito em "RASCUNHO": mudaria a i18n; diferença aceita).
  - Rótulos: em `PainelPasso` e nos 8 arquivos listados, `ROTULO` → `ROTULO_CAMPO`; todo `<span>`/`<p>` de ajuda dentro de um `ROTULO_CAMPO` ganha `AJUDA_CAMPO`; as ajudas soltas `text-xs text-n-slate-10` ficam (já são 12/400 cinza). Conferir: `grep -n "ROTULO\b" app/javascript/dashboard/routes/dashboard/captain/automacoes/*.vue` → nenhuma ocorrência de `ROTULO` sem `_CAMPO`.
  - Campo inválido (em `PainelPasso`: `etapa_id`, `papel`, `rotina`, `texto` e `titulo` via `CampoTexto`): `:aria-invalid="camposComErro.has(c) || undefined"`, `:aria-describedby` = id da ajuda, classe `!outline-[rgb(var(--ramon-perigo-texto))]`; ajuda `flex items-center gap-1 TEXTO_META text-[rgb(var(--ramon-perigo-texto))]` + `i-lucide-circle-alert size-3` + `AJUDA_ESCOLHA` (select) ou `AJUDA_PREENCHA` (texto), com `campo` = `CAMPOS_OBRIGATORIOS.<c>`. Campos dentro dos `Config*` ficam só com a caixa de cima (pedido fora deste PR).
  - `CampoTexto`: ajuda `VARIAVEIS_AJUDA` **antes** dos chips (`mt-2 TEXTO_META text-n-slate-10`); chips `mt-1.5 flex flex-wrap gap-1.5`, cada um `CHIP_20 bg-n-sunken text-n-slate-11 font-mono font-normal hover:bg-n-selected hover:text-n-slate-12`; principais `['nome', 'nome_completo', 'responsavel', 'tese', 'etapa']` (constante local com comentário "as 5 do mockup; o resto atrás do +N"), depois o chip `data-testid="mais-variaveis"` `MAIS_VARIAVEIS` que mostra as outras; `grande` → textarea `h-[172px] resize-none`; `invalido`/`idAjuda` repassados ao textarea.
  - Rascunho com texto fixo: `CampoTexto grande`; logo abaixo de "Onde o rascunho fica" fica o "Título do rascunho (opcional)" de hoje (não desenhado no mockup). Prévia (`data-testid="previa-rascunho"`, só `rascunho_texto`): rótulo `ROTULO_CAMPO` `COMO_CHEGA`; caixa `rounded-xl border border-n-weak bg-n-canvas px-3 pt-3` com `title` `PREVIA_DICA`; bolha à direita `ml-auto mb-3 max-w-[236px]` `RAIO_BOLHA bg-n-amber-9/15 px-3 py-2.5 text-[13px] leading-5 text-n-slate-12` (a mesma nota do P06) com `PREVIA_ROTULO` `mb-0.5 block text-[11px] font-semibold leading-4 text-[rgb(var(--ramon-atencao-texto))]` (o `.bolha-rot` 11/600) e o texto (`line-clamp-3`, variáveis cruas); **sem hora** (D10 LiderHub: a hora fica fora da bolha e a prévia não tem a linha de fora — o `.bolha-meta` do mockup está escondido); linha de botões `mt-1.5 flex justify-end gap-1.5 pointer-events-none` `aria-hidden="true"` com `Button outline slate xs` `DESCARTAR` e `Button xs icon="i-lucide-text-cursor-input"` `COLOCAR_RESPOSTA` (`title` `COLOCAR_DICA`), ambos `tabindex="-1"`.
  - Rodapé (fora do gatilho) `flex items-center gap-1 border-t border-n-weak px-3 py-2`: `Button ghost slate xs icon="i-lucide-copy"` `PAINEL.DUPLICAR`, `grow`, `Button ghost ruby xs icon="i-lucide-trash-2" data-testid="painel-excluir"` `PAINEL.EXCLUIR`.
  - `Editor.vue`: `aside` do painel `w-[340px] bg-n-surface-2` (o de 420 do sistema fica); `PainelPasso` recebe `:campos-com-erro` (`Set` dos `params.campo` de `errosFront` `FALTA` do nó, com `mostrarErros`), `:publicado="Boolean(fluxo.versao)"`, `@fechar="selecionado = null"`.

- [ ] **Step 5: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/*.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/PainelPasso.spec.js` → verdes, sem saída.

- [ ] **Step 6: Aceite contra os prints** — `foto … automacoes light/dark` e `erro light/dark`; recorte do painel x 1100–1440 de `automacoes-*.png` e `automacoes-erro-*.png`:
  - [ ] painel de 340: cabeçalho com bloco 32 azul-claro `send`, "Rascunho com texto fixo" 14/600, "Mensagem ao cliente · passo 3", X;
  - [ ] trava âmbar com escudo; rótulos 12/500 cinza escuro a 6 do campo, 16 entre blocos; textarea de 172; "Clique numa variável…" e os 5 chips mono;
  - [ ] "Como chega na conversa": bolha âmbar de raio 20 com "Rascunho · Automação" 11/600 âmbar, sem hora dentro, "Descartar" e "Colocar na resposta";
  - [ ] rodapé de 44 com "Duplicar" e "Excluir passo" vermelho;
  - [ ] `#erro`: caixa vermelha com "**Falta preencher a etapa.** Enquanto isso, o fluxo não pode ser publicado nem ligado." e o seletor de etapa com borda vermelha + "ⓘ Escolha a etapa." (diferença aceita: o mockup usa "pessoa"; o hub não valida pessoa — Task 3).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/*.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/PainelPasso.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): painel do passo com trava âmbar, variáveis em mono, prévia do rascunho e erro por campo"
```

---

### Task 9: "Limite por dia" no passo QUANDO (pergunta 8)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/captain/automacoes/LimitePorDia.vue`
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/ListaMarcar.vue` (pele `.marcas`, prop `icone`) e `ConfigGatilho.vue` (passa `icone` na lista de caixas)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/PainelPasso.vue` (depois do `ConfigGatilho`)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Editor.vue` (`mudarLimite` :236; props do `PainelPasso`)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (+ `valorDoLimite`)
- Modify: i18n en/pt_BR (`LIMITE`)
- Test: `specs/fluxo.spec.js`, `specs/PainelPasso.spec.js`, `specs/Editor.spec.js`

**Interfaces:**
- Consumes: `salvarSeguro` (Editor, já existe), `ROTULO_CAMPO`/`AJUDA_CAMPO`/`CAMPO`.
- Produces: `valorDoLimite(texto) => number | null | undefined` (`''` → `null` = sem limite; inteiro ≥ 1 → o número; o resto → `undefined` = inválido). `<LimitePorDia :limite :hoje @mudar>` (só emite valor válido; inválido devolve o campo ao `limite`). `<PainelPasso>` com prop `limite: Object|null` (`{ limite, hoje }`) e emit `update:limite`. `data-testid="limite-dia"` no `input`.

- [ ] **Step 1: i18n** (en / pt_BR): `LIMITE.TITULO` "Daily limit" / "Limite por dia" · `LIMITE.POR_DIA` "runs per day" / "execuções por dia" · `LIMITE.HOJE` "Today: {hoje} of {limite}" / "Hoje: {hoje} de {limite}" · `LIMITE.HOJE_SEM` "Today: {hoje}" / "Hoje: {hoje}" · `LIMITE.AJUDA` "Once it hits the limit, the flow does not run again until midnight. Tests with a lead do not count. Empty = no limit." / "Chegou no limite, o fluxo não roda mais até a meia-noite. Testes com um lead não contam. Vazio = sem limite." · `LIMITE.NA_HORA` "Applies to the whole flow right away, without publishing (like the \"On\" switch)." / "Vale para o fluxo inteiro e na hora, sem publicar (como a chave \"Ativa\")."

- [ ] **Step 2: Escrever os testes**

```js
// fluxo.spec.js
it('valor do limite: vazio = sem limite; inteiro ≥ 1 vale; o resto é inválido', () => {
  expect(valorDoLimite('')).toBeNull();
  expect(valorDoLimite('20')).toBe(20);
  expect(valorDoLimite(' 7 ')).toBe(7);
  ['0', '-3', '2.5', '2,5', 'abc'].forEach(v => expect(valorDoLimite(v)).toBeUndefined());
});
```

```js
// PainelPasso.spec.js
const GATILHO = { id: 'n1', data: { tipo: 'gatilho', config: { tipo: 'manual' } } };
it('gatilho: "Limite por dia" depois dos campos do gatilho, com Hoje: 7 de 20 e as duas ajudas', () => {
  const w = montarCom({ no: GATILHO, limite: { limite: 20, hoje: 7 } });
  expect(w.get('[data-testid="limite-dia"]').element.value).toBe('20');
  expect(w.text()).toContain('Daily limit');
  expect(w.text()).toContain('Today: 7 of 20');
  expect(w.text()).toContain('Empty = no limit.');
  expect(w.text()).toContain('without publishing');
  expect(w.get('[data-testid="limite-dia"]').attributes('aria-describedby').split(' ')).toHaveLength(2);
});
it('mudar emite update:limite (30; vazio = null); 0 não emite e o campo volta a 20', async () => {
  const w = montarCom({ no: GATILHO, limite: { limite: 20, hoje: 7 } });
  const campo = w.get('[data-testid="limite-dia"]');
  await campo.setValue('30'); await campo.trigger('change');
  await campo.setValue(''); await campo.trigger('change');
  expect(w.emitted('update:limite')).toEqual([[30], [null]]);
  await campo.setValue('0'); await campo.trigger('change');
  expect(w.emitted('update:limite')).toHaveLength(2);
  expect(campo.element.value).toBe('20');
});
it('"Só nestas caixas" em linhas de 32 com o ícone da caixa (pele .marcas)', () => {
  const w = montarCom({ no: { id: 'n1', data: { tipo: 'gatilho', config: { tipo: 'conversa_criada' } } }, limite: null });
  const linha = w.get('[data-testid="marca-7"]'); // a caixa 7 do store do spec
  expect(linha.classes()).toEqual(expect.arrayContaining(['h-8', 'rounded-md']));
  expect(linha.find('.i-lucide-inbox').exists()).toBe(true);
});
it('sem limite: "Hoje: 7" sem "de"; passo que não é gatilho não tem o bloco', () => {
  expect(montarCom({ no: GATILHO, limite: { limite: null, hoje: 7 } }).text()).toContain('Today: 7');
  expect(montarCom({ no: { id: 'n2', data: { tipo: 'nota_privada', config: {} } }, limite: { limite: 20, hoje: 7 } })
    .find('[data-testid="limite-dia"]').exists()).toBe(false);
});
```

```js
// Editor.spec.js — Quadro stub; selecionar o gatilho pelo evento do stub
it('Limite por dia salva na hora (só limite_dia), sem publicar', async () => {
  RamonFluxosAPI.update.mockResolvedValue({ data: { limite_dia: 30 } });
  const w = await montarEditor(USUARIO); // o rascunho do USUARIO é 1 gatilho n1
  w.findComponent({ name: 'Quadro' }).vm.$emit('selecionar', 'n1');
  await flushPromises();
  const campo = w.get('[data-testid="limite-dia"]');
  await campo.setValue('30'); await campo.trigger('change'); await flushPromises();
  expect(RamonFluxosAPI.update).toHaveBeenCalledTimes(1);
  expect(RamonFluxosAPI.update).toHaveBeenCalledWith(5, { limite_dia: 30 });
  expect(RamonFluxosAPI.publicar).not.toHaveBeenCalled();
});
```

(O caminho de erro do save — 422/rede → alerta `ERRO_SALVAR` e campo de volta — já é o `salvarSeguro` + `desfazerCampos` de hoje; o `LimitePorDia` relê `limite` da prop a cada mudança, então o `fluxo.value = { ...fluxo.value }` do `desfazerCampos` devolve o valor salvo.)

- [ ] **Step 3: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,PainelPasso,Editor}.spec.js` → FAIL.

- [ ] **Step 4: Implementar** (mockup `#limite-quando`, `.div-h`, `.lim-linha`, `.lim-hoje`, `.ao-vivo`):
  - `PainelPasso`: depois do `ConfigGatilho` (o "Cancelar se sair da etapa" dele fica antes), `<div class="-mx-4 h-px shrink-0 bg-n-weak" aria-hidden="true" />` e `<LimitePorDia v-if="gatilho && limite" :limite="limite.limite" :hoje="limite.hoje" @mudar="v => emit('update:limite', v)" />`.
  - `LimitePorDia.vue`: `<label :for="id" :class="ROTULO_CAMPO">TITULO</label>`; linha `mt-1.5 flex items-center gap-2 text-[13px] text-n-slate-11`: `input` `data-testid="limite-dia"` `:id` `type="number" min="1"` `:class="CAMPO"` + `!w-[72px] text-center font-mono tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`, `:value="limite ?? ''"`, `aria-describedby="<id>-hoje <id>-vivo"`, `@change` → `valorDoLimite` → válido emite `mudar`, inválido repõe `event.target.value = limite ?? ''`; `POR_DIA`; `<span :id="<id>-hoje" class="ml-auto whitespace-nowrap TEXTO_META text-n-slate-11">` com `<i18n-t>` de `HOJE` (ou `HOJE_SEM` sem limite), `hoje` em `<b class="font-mono tabular-nums font-medium text-n-slate-12">` e `limite` em `font-mono tabular-nums`. Ajudas: `<p class="mt-2" :class="AJUDA_CAMPO">AJUDA</p>` e `<p :id="<id>-vivo" class="mt-2 flex gap-2 TEXTO_META text-n-slate-11"><i class="i-lucide-zap size-3 mt-0.5 shrink-0 text-n-slate-10" />NA_HORA</p>`. `id` = `useId()` do Vue (o hub está no `vue` ^3.5.12, que tem `useId`).
  - "Só nestas caixas" com a pele do `.marcas` do mockup (`ListaMarcar.vue`, usada pelo `ConfigGatilho` e pelo `ConfigAcoesChatwoot`): sai a caixa `CAMPO`; lista `-mx-2 flex max-h-40 flex-col gap-0.5 overflow-y-auto`; cada opção `label` `data-testid="marca-<id>"` `flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] text-n-slate-12 hover:bg-n-alpha-1`; checkbox `size-4 accent-n-brand`; prop nova `icone: String` (vazio = sem ícone) em `size-3.5 text-n-slate-10`; o `ConfigGatilho` passa `icone="i-lucide-inbox"` só na lista de caixas. (No exemplo do mockup o gatilho é de contrato, e o hub só filtra caixa em gatilho de conversa — `ConfigGatilho.vue:81` —, então o print do `#limite-quando` não mostra essa lista: diferença aceita; o teste abaixo segura a pele.)
  - `Editor`: `mudarLimite = valor => salvarSeguro({ limite_dia: valor })`; `PainelPasso` recebe `:limite="{ limite: fluxo.limite_dia ?? null, hoje: fluxo.hoje ?? 0 }"` e `@update:limite="mudarLimite"`. O `Quadro` já recebe a linha do nó (Task 5). O "Hoje" mostrado é o `hoje` que o `show` devolve (`Fluxo#execucoes_hoje`, sem ensaios, zera à meia-noite de São Paulo).

- [ ] **Step 5: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/{LimitePorDia,PainelPasso,Editor,ListaMarcar,ConfigGatilho}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,PainelPasso,Editor}.spec.js` → verdes, sem saída.

- [ ] **Step 6: Aceite contra o print** — `foto 6180 depois Automacoes limite-quando light 1162 900` (e `dark`, sem alvo: o mockup não desenhou o escuro do limite; conferir só contraste) ao lado de `p8-quando-claro.png` (x 278–1440):
  - [ ] nó QUANDO selecionado (borda azul + anel) com a 3ª linha "⏲ até 20 por dia · 7 hoje" 12 cinza, números em mono;
  - [ ] painel "Contrato assinado (ZapSign)" · "Gatilho · passo 1"; campos do gatilho (sem "Só nestas caixas": o hub só filtra caixa em gatilho de conversa — diferença aceita, a pele da lista fica no teste); divisor de borda a borda; "Limite por dia" com campo de 72 centrado "20", "execuções por dia", "Hoje: **7** de 20" à direita; as duas ajudas (a 2ª com ⚡).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/{LimitePorDia,PainelPasso,Editor,ListaMarcar,ConfigGatilho}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,PainelPasso,Editor}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): Limite por dia no passo QUANDO, salvando na hora como a chave Ativa"
```

---

### Task 10: Lista de fluxos — cabeçalho com busca, abas, números, tabela densa, status e ⋯

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Lista.vue` (template inteiro :158-437; `selo` :108, `subtitulo` :126, `largura` :133, `ultima` :135, `hojeLimite` :138, `abrir` :76)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/GatilhoCelula.vue`
- Modify: `app/javascript/dashboard/api/ramonFluxos.js` (`execucoes` :28)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (+ `statusDoFluxo`, `formatoUltima`)
- Modify: i18n en/pt_BR (`BUSCAR`, `SELO`, `TABELA`, `ULTIMA`, `NUNCA_PUBLICADO`, `LINHA`)
- Test: `specs/fluxo.spec.js`, `specs/Lista.spec.js`

**Interfaces:**
- Consumes: `Chave` (Task 6), `CHIP_20` (Task 3), `ConfirmModal` (`ramon/components/ConfirmModal.vue`, o que o Editor usava), `dynamicTime`.
- Produces:
  - `statusDoFluxo(f) => 'erro' | 'sombra' | 'ligada' | 'desligada'` (falha nas 24 h → erro; `modo === 'sombra'` ligado → sombra; ligado → ligada; senão desligada — **nunca publicado = desligada**: a lista não conhece o erro de configuração do rascunho, e este PR não tem backend; diferença listada no comparar).
  - `formatoUltima(iso, agora = new Date()) => { tipo: 'nunca' } | { tipo: 'relativo' } | { tipo: 'ontem', hora } | { tipo: 'data', data, hora }` (relativo até 24 h; depois "ontem hh:mm" se foi no dia anterior; senão "dd/mm hh:mm"; fuso local).
  - `RamonFluxosAPI.execucoes(id, params = {})` → `axios.get(url, { params })` (o back já aceita `?status=`: `ramon_fluxo_execucoes_controller.rb:9`).
  - `data-testid` novos: `busca-fluxos`, `fluxo-status`, `fluxo-ultima`, `fluxo-hoje`, `fluxo-opcoes`.

- [ ] **Step 1: i18n** (en / pt_BR): `BUSCAR` "Search flow…" / "Buscar fluxo…" · `SELO.OK` → "On" / "Ligada" · `SELO.DESLIGADO` → "Off" / "Desligada" · `SELO.SOMBRA` → "In shadow" / "Em sombra" · `SELO.ERRO` "Error" / "Erro" · `SELO.FALHOU` → "{n} run(s) failed in the last 24 h" / "{n} execução(ões) falharam nas últimas 24 h" · `TABELA.STATUS` "Status" / "Status" · `TABELA.ULTIMA` → "Last run" / "Última execução" · `TABELA.HOJE` "Today" / "Hoje" · `TABELA.LIGADA` "On" / "Ligada" · `TABELA.ACOES` "Actions" / "Ações" · `TABELA.HOJE_TITULO` "Today: {hoje} of {limite}" / "Hoje: {hoje} de {limite}" · `ULTIMA.NUNCA` "Never ran" / "Nunca rodou" · `ULTIMA.ONTEM` "yesterday {hora}" / "ontem {hora}" · `ULTIMA.FALHOU` "{hora} · failed" / "{hora} · falhou" · `NUNCA_PUBLICADO` → "Draft · never published" / "Rascunho · nunca publicado" · `LINHA.OPCOES` "Options for {nome}" / "Opções de {nome}" · `LINHA.ABRIR` "Open the editor" / "Abrir o editor" · `LINHA.LIGAR` "Turn on {nome}" / "Ligar {nome}" (`aria-label` da chave da linha, como no mockup).

- [ ] **Step 2: Escrever os testes**

```js
// fluxo.spec.js
describe('lista: status e última execução', () => {
  it('status do fluxo', () => {
    expect(statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 1 })).toBe('erro');
    expect(statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 0, modo: 'sombra' })).toBe('sombra');
    expect(statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 0 })).toBe('ligada');
    expect(statusDoFluxo({ ativo: false, versao: 2, falharam_24h: 0 })).toBe('desligada');
    expect(statusDoFluxo({ ativo: false, versao: null, falharam_24h: 0 })).toBe('desligada');
  });
  it('última execução: relativo até 24 h, "ontem hh:mm", depois "dd/mm hh:mm"; sem execução = nunca', () => {
    const agora = new Date('2026-12-07T12:00:00Z');
    expect(formatoUltima(null, agora)).toEqual({ tipo: 'nunca' });
    expect(formatoUltima('2026-12-07T11:56:00Z', agora)).toEqual({ tipo: 'relativo' });
    expect(formatoUltima('2026-12-06T10:00:00Z', agora)).toEqual({ tipo: 'ontem', hora: '10:00' });
    expect(formatoUltima('2026-11-28T14:10:00Z', agora)).toEqual({ tipo: 'data', data: '28/11', hora: '14:10' });
  });
});
```

```js
// Lista.spec.js — o mock da API ganha execucoes e delete
vi.mock('dashboard/api/ramonFluxos', () => ({
  default: { get: vi.fn(), update: vi.fn(), create: vi.fn(), execucoes: vi.fn(), delete: vi.fn() },
}));

it('cabeçalho: título, dica, busca de 224 e "Novo fluxo" com + à direita', async () => {
  const w = mount(Lista); await flushPromises();
  expect(w.get('[data-testid="busca-fluxos"]').attributes('placeholder')).toBe('Search flow…');
  expect(w.text()).toContain('New flow');
});
it('busca filtra por nome, sem acento nem caixa', async () => {
  const w = mount(Lista); await flushPromises();
  await w.get('[data-testid="busca-fluxos"]').setValue('POS-CONTR');
  expect(w.findAll('[data-testid="fluxo-linha"]')).toHaveLength(1);
});
it('colunas Fluxo · Gatilho · Status · Última execução · Hoje; sem Esperando', async () => {
  const w = mount(Lista); await flushPromises();
  const ths = w.findAll('thead th').map(th => th.text());
  expect(ths).toEqual(expect.arrayContaining(['Flow', 'Trigger', 'Status', 'Last run', 'Today']));
  expect(ths).not.toContain('Waiting');
});
it('status: Ligada / Erro com o motivo no title', async () => {
  const w = mount(Lista); await flushPromises();
  const [ok, falhou] = w.findAll('[data-testid="fluxo-status"]');
  expect(ok.text()).toBe('On');
  expect(falhou.text()).toBe('Error');
  expect(falhou.attributes('title')).toBe('1 run(s) failed in the last 24 h');
});
it('Hoje: só o número; o limite vai para o title (sem limite, sem title)', async () => {
  const w = mount(Lista); await flushPromises();
  const hoje = w.get('[data-testid="fluxo-hoje"]');
  expect(hoje.text()).toBe('3');
  expect(hoje.attributes('title')).toBe('Today: 3 of 20');
});
it('última execução: "Nunca rodou" em sans; falha recente "hh:mm · falhou" em perigo', async () => {
  RamonFluxosAPI.get.mockResolvedValue({ data: { payload: [
    { ...FLUXO, ultima_em: null },
    { ...FLUXO, id: 2, nome: 'B', falharam_24h: 1, ultima_em: new Date().toISOString() },
  ], resumo: {} } });
  const w = mount(Lista); await flushPromises();
  const [nunca, falhou] = w.findAll('[data-testid="fluxo-ultima"]');
  expect(nunca.text()).toBe('Never ran');
  expect(nunca.classes()).not.toContain('font-mono');
  expect(falhou.text()).toContain('· failed');
  expect(falhou.classes()).toContain('text-[rgb(var(--ramon-perigo-texto))]');
});
it('linha de fluxo com falha abre a última execução que falhou', async () => {
  RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [{ id: 88, status: 'falhou', ensaio: false }] } });
  const w = mount(Lista); await flushPromises();
  await w.findAll('[data-testid="fluxo-linha"]')[1].trigger('click'); await flushPromises();
  expect(RamonFluxosAPI.execucoes).toHaveBeenCalledWith(2, { status: 'falhou' });
  expect(push).toHaveBeenCalledWith({ name: 'captain_automacoes_execucao', params: { fluxoId: 2, execId: 88 } });
});
it('⋯: "Abrir o editor" e "Excluir fluxo" com confirmação', async () => {
  RamonFluxosAPI.delete.mockResolvedValue({});
  const w = mount(Lista); await flushPromises();
  await w.get('[aria-label="Options for Pós-contrato"]').trigger('click');
  expect(w.text()).toContain('Open the editor');
  await w.findAll('button').find(b => b.text() === 'Delete flow').trigger('click');
  await w.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm'); await flushPromises();
  expect(RamonFluxosAPI.delete).toHaveBeenCalledWith(1);
  expect(RamonFluxosAPI.get).toHaveBeenCalledTimes(2);
});
```

Ajustar os testes de hoje (o mockup mudou a coluna e o selo): em "mostra os 4 números…", `toContain('3 / 20')` → `get('[data-testid="fluxo-hoje"]').text() === '3'` e `toContain('1 failed')` → o status "Error" com o `title`; "Meus fluxos sem limite mostra '3 / —'" vira "sem limite: Hoje mostra só o número, sem title"; "fluxo em sombra tem selo próprio" confere `'In shadow'`. O fluxo 2 do fixture tem `falharam_24h: 1`: quando o teste clica na 1ª linha (`id: 1`), o editor abre como hoje. Os demais (abas, chave, Do sistema, `?aba=`) ficam.

- [ ] **Step 3: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Lista}.spec.js` → FAIL.

- [ ] **Step 4: Implementar** (mockup `#lista`, `.kpis`, `.kpi`, `.tab-wrap`, `.ta`, `.st`, `base.css` `.tabela`, `.abas-pag`, `.aba-pag`):
  - Seção `flex h-full w-full flex-col overflow-hidden bg-n-canvas`.
  - Cabeçalho `flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak px-4`: `TITULO` `TEXTO_TITULO text-n-slate-12 shrink-0`; `DICA` `min-w-0 truncate text-[13px] text-n-slate-10`; `grow`; busca `<label class="relative w-56 shrink">` com `i-lucide-search absolute left-[11px] top-1/2 size-4 -translate-y-1/2 text-n-slate-10` e `input data-testid="busca-fluxos" type="search" :class="CAMPO" class="!pl-[34px]"` `aria-label`/`placeholder` `BUSCAR`; `Button sm trailing-icon icon="i-lucide-plus"` `NOVO`.
  - Abas `flex h-11 shrink-0 items-stretch gap-1 border-b border-n-weak px-4` (sem o fundo da `AbasIntranet`): cada `button` (testids de hoje) `-mb-px flex items-center gap-1.5 border-b-2 border-solid px-2.5 text-[13px] font-medium`, ativa `border-n-slate-12 font-semibold text-n-slate-12`, inativa `border-transparent text-n-slate-11 hover:text-n-slate-12`; contagem `font-mono tabular-nums text-xs text-n-slate-10` (contagem do filtro da busca).
  - Corpo `flex flex-1 flex-col gap-4 overflow-y-auto p-4`. Números (`data-testid="fluxos-resumo"`) `grid grid-cols-4 gap-3`, cartão `rounded-xl border border-n-weak bg-n-solid-1 px-3.5 py-3` + `SOMBRA_XS`: rótulo `block TEXTO_META text-n-slate-10`; número `mt-1 block font-mono tabular-nums text-xl leading-7 font-medium text-n-slate-12` ("9" + `<small class="font-sans text-xs font-normal text-n-slate-10">de 12</small>`); Falharam `text-[rgb(var(--ramon-perigo-texto))]` quando > 0.
  - Tabela: caixa `overflow-hidden rounded-xl border border-n-weak bg-n-solid-1`; `table class="w-full table-fixed border-separate border-spacing-0"` com `colgroup` 64 · auto · 250 · 132 · 150 · 96 · 44. `th` `h-9 whitespace-nowrap border-b border-n-weak px-3 text-left text-xs font-medium text-n-slate-11` sobre `thead tr.ramon-column`; 1ª `th` só com `sr-only` `TABELA.LIGADA`, última `sr-only` `TABELA.ACOES`; "Hoje" `text-right`. `tr` (testid `fluxo-linha`) `group cursor-pointer hover:bg-n-alpha-1`; `td` `h-14 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak px-3 text-[13px] text-n-slate-11` (última linha sem borda: `group-last:border-b-0`).
    - Chave `pl-4`: `Chave` (`rotulo` = `t(LINHA.LIGAR, { nome })`), desabilitada sem versão com `title` `PUBLIQUE_ANTES` (`@click.stop` como hoje).
    - Fluxo: nome `block truncate font-medium text-n-slate-12`; subtítulo `block truncate TEXTO_META text-n-slate-10` = `VERSAO_EDITADO` com data `dd/mm` (`toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })`; o hub só conhece a data de edição, não a de publicação: diferença aceita) ou `NUNCA_PUBLICADO`.
    - Gatilho: `GatilhoCelula` com ícone `size-3.5 shrink-0 text-[rgb(var(--ramon-no-gatilho))]` e rótulo `truncate text-[13px] text-n-slate-11`, `inline-flex max-w-full items-center gap-2` (sem `—` quando vazio: rótulo `PASSOS.gatilho` em `text-n-slate-10`).
    - Status (`data-testid="fluxo-status"`): `CHIP_20` + bolinha `size-1.5 rounded-full bg-current`: ligada `TOM.teal` `SELO.OK`; desligada `bg-n-sunken text-n-slate-11` `SELO.DESLIGADO`; erro `TOM.ruby` `SELO.ERRO` com `title` `SELO.FALHOU`; sombra `TOM.amber` `SELO.SOMBRA`.
    - Última execução (`data-testid="fluxo-ultima"`): `font-mono tabular-nums text-xs text-n-slate-11`; `relativo` → `dynamicTime` de hoje; `ontem` → `ULTIMA.ONTEM`; `data` → "dd/mm hh:mm"; com falha nas 24 h → `ULTIMA.FALHOU` com a hora `hh:mm` de `ultima_em` em `text-[rgb(var(--ramon-perigo-texto))]`; `nunca` → `ULTIMA.NUNCA` `font-sans text-n-slate-10`.
    - Hoje (`data-testid="fluxo-hoje"`): `text-right font-mono tabular-nums text-[13px] font-medium text-n-slate-12` (0 → `font-normal text-n-slate-10`), `title` `TABELA.HOJE_TITULO` só com `limite_dia` (sai a barrinha azul e o "/ limite").
    - ⋯ (`data-testid="fluxo-opcoes"`, `aria-label` `LINHA.OPCOES`): `size-6 rounded-md grid place-items-center text-n-slate-10 hover:bg-n-alpha-1 invisible group-hover:visible group-focus-within:visible` (`@click.stop`); `MENU` com `LINHA.ABRIR` e `EDITOR.EXCLUIR_FLUXO` (perigo) → `ConfirmModal` (`EXCLUIR_TITULO`, `EXCLUIR_MSG`) → `RamonFluxosAPI.delete(id)` → `carregar()`; erro → `useAlert(EDITOR.ERRO_SALVAR)`.
    - `abrir(f)`: com `falharam_24h` → `execucoes(f.id, { status: 'falhou' })`, 1ª sem `ensaio` → rota `captain_automacoes_execucao`; sem nenhuma (ou erro da API) → editor.
  - Sem fluxo / busca vazia: `VAZIO` em `TEXTO_UI text-n-slate-10`.
  - "Do sistema": mesma caixa e mesma tabela (colunas de hoje: Fluxo · Gatilho · Hoje / limite · selo), cabeçalho de grupo `SOBRESCRITO text-n-slate-10 px-3 pt-5 pb-1.5`, linhas de 56, selos em `CHIP_20` + `TOM`; o aviso `sistema-explica` fica (`AVISO` + `TOM.blue`); testids `sistema-*` preservados.

- [ ] **Step 5: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/{Lista,GatilhoCelula}.vue app/javascript/dashboard/api/ramonFluxos.js app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Lista}.spec.js` → verdes, sem saída.

- [ ] **Step 6: Aceite contra os prints** — `foto 6180 depois Automacoes lista light 1162 900` e `dark` ao lado de `automacoes-lista-*.png` (x 278–1440); e `DoSistema` light/dark (mesma pele):
  - [ ] cabeçalho 52 com "Automações" 16/600, dica cinza truncando, busca de 224 e "Novo fluxo +";
  - [ ] abas de 44 sublinhadas em preto "Meus fluxos 12 · Do sistema 9" (contagem mono cinza), sobre o canvas;
  - [ ] 4 números em grade (Ligados "9 de 12", Execuções hoje 40, Esperando 6, Falharam (24h) **1** em vermelho);
  - [ ] tabela em caixa de raio 12, cabeçalho 36 `#FAFAFA`, linhas de 56 com hover; chave azul; gatilho com ícone índigo; selos Ligada (verde) / Desligada (cinza) / Erro (vermelho); "há 4 min" em mono, "09:40 · falhou" em vermelho, "Nunca rodou" em sans; Hoje à direita (0 em cinza);
  - [ ] diferenças aceitas no comparar: "Lead ganho" (nunca publicado) aparece "Desligada", não "Erro"; subtítulo "editado em", não "publicada em".

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/{Lista,GatilhoCelula}.vue app/javascript/dashboard/api/ramonFluxos.js app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Lista}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): lista de fluxos com busca, tabela densa, status Ligada/Desligada/Erro e ⋯ com excluir"
```

---

### Task 11: Execução — cabeçalho, nós com hora, caminho em verde, ramos apagados e "Caminho percorrido"

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/Execucao.vue` (inteiro)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js` (+ `horaSegundos`, `intervaloExecucao`; o `NoPasso` passa a usar `horaSegundos`)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/automacoes/NoPasso.vue` (só a troca para `horaSegundos`)
- Modify: i18n en/pt_BR (`EXECUCAO`)
- Test: `specs/fluxo.spec.js`, `specs/Execucao.spec.js`

**Interfaces:**
- Consumes: `Quadro` (Task 5: `horas`, `acesos`, `erros`; arestas com `class`/`data`), `caminhoAceso`, `paraVueFlow`, `chaveDoTipo`; `AvatarIniciais` (P01); `CHIP_20`.
- Produces: `horaSegundos(iso) => 'HH:MM:SS'` (fuso local); `intervaloExecucao(inicio, fim) => { comData: { inicio, fim }, soHora: { inicio, fim } }` — `comData.inicio` = 'dd/mm HH:MM:SS', `comData.fim` e os dois de `soHora` = 'HH:MM:SS'; em dias diferentes, todos os quatro levam a data. A seta "→" fica na i18n, não no JS (`EXECUCAO.PERIODO` no cabeçalho, `EXECUCAO.INTERVALO` de hoje no painel). `data-testid` novo: `voltar-lista`, `trilha-fim`.

- [ ] **Step 1: i18n** (en / pt_BR): `EXECUCAO.PERIODO` "{inicio} → {fim}" / "{inicio} → {fim}" · `EXECUCAO.VERSAO_DICA` "Version that ran" / "Versão que rodou" · `EXECUCAO.SO_LEITURA` "Read only" / "Só leitura" · `SO_LEITURA_DICA` "History: nothing here changes the flow" / "Histórico: nada aqui muda o fluxo" · `FIM` "End" / "Fim" · `NAO_CHEGOU` "Did not get here." / "Não chegou aqui." · `NAO_DESFAZ` "What ran before the error still stands: the engine does not undo earlier steps." / "O que rodou antes do erro continua valendo: o motor não desfaz os passos anteriores."

- [ ] **Step 2: Escrever os testes**

```js
// fluxo.spec.js (rodar com TZ=UTC)
it('horas da execução com segundos; intervalo com e sem data', () => {
  expect(horaSegundos('2026-12-04T18:20:04Z')).toBe('18:20:04');
  expect(intervaloExecucao('2026-12-04T18:20:04Z', '2026-12-04T18:20:06Z')).toEqual({
    comData: { inicio: '04/12 18:20:04', fim: '18:20:06' }, soHora: { inicio: '18:20:04', fim: '18:20:06' },
  });
  const dias = { inicio: '02/10 17:31:00', fim: '04/10 17:32:00' };
  expect(intervaloExecucao('2026-10-02T17:31:00Z', '2026-10-04T17:32:00Z')).toEqual({ comData: dias, soHora: dias });
});
```

```js
// Execucao.spec.js (fixture de hoje)
it('cabeçalho: "‹ Automações" volta à lista; Execução #id, vN, intervalo com segundos e Só leitura', async () => {
  const w = mount(Execucao, { global: { stubs: { Quadro: true } } }); await flushPromises();
  ['Run #412', 'v3', '02/10 17:31:00 → 04/10 17:32:00', 'Read only'].forEach(t => expect(w.text()).toContain(t));
  await w.get('[data-testid="voltar-lista"]').trigger('click');
  expect(push).toHaveBeenCalledWith({ name: 'captain_automacoes_index', params: {} });
});
it('falhou no meio: trilha termina em "Fim · Não chegou aqui." e vem o aviso de que o motor não desfaz', async () => {
  const base = (await RamonFluxosAPI.execucao()).data;
  RamonFluxosAPI.execucao.mockResolvedValue({ data: { ...base, status: 'falhou', erro: 'n2: boom',
    trilha: [base.trilha[0], { ...base.trilha[1], erro: true, resumo: 'erro: boom' }] } });
  const w = mount(Execucao, { global: { stubs: { Quadro: true } } }); await flushPromises();
  expect(w.get('[data-testid="trilha-fim"]').text()).toContain('End');
  expect(w.get('[data-testid="trilha-fim"]').text()).toContain('Did not get here.');
  expect(w.text()).toContain('What ran before the error still stands: the engine does not undo earlier steps.');
  expect(w.text()).not.toContain('Error: n2: boom'); // o erro já está na trilha e no nó
});
it('o quadro recebe as horas de cada passo e as setas percorridas', async () => {
  const w = mount(Execucao, { global: { stubs: { Quadro: true } } }); await flushPromises();
  const q = w.findComponent({ name: 'Quadro' });
  expect(q.props('horas').get('n1')).toEqual({ em: '2026-10-02T17:31:00Z', falhou: false });
  expect(q.props('edges').find(e => e.id === 'n1:s')).toMatchObject({ class: 'aceso', data: { seguido: true } });
});
```

Os 3 testes de hoje ficam (o "falhou mostra o erro" sem erro na trilha continua mostrando "Error: boom").

- [ ] **Step 3: Rodar e ver falhar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Execucao}.spec.js` → FAIL.

- [ ] **Step 4: Implementar** (mockup `#executada`, `.ex`, `.trilha`, `.lead-ex`, `.ok-ico`):
  - Seção em `bg-n-canvas`. Cabeçalho `flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak px-4`: voltar (`data-testid="voltar-lista"`, mesma pele da Task 6) `EDITOR.VOLTAR` → `captain_automacoes_index`; divisor; `EXECUCAO.TITULO` `TEXTO_TITULO text-n-slate-12 shrink-0`; status `CHIP_20 font-mono` (falhou `TOM.ruby` + `i-lucide-circle-x size-3`; concluída `TOM.teal`; esperando `TOM.amber`; rodando/cancelada `bg-n-sunken text-n-slate-11`) com `STATUS.<s>`; versão `CHIP_20 bg-n-sunken text-n-slate-11 font-mono` (`VERSAO` ou `RASCUNHO`, `title` `VERSAO_DICA`); intervalo `t(EXECUCAO.PERIODO, intervaloExecucao().comData)` `font-mono tabular-nums text-xs text-n-slate-10`; `CHIP_20` neutro `i-lucide-eye size-3` `SO_LEITURA` (`title` `SO_LEITURA_DICA`); ensaio → `CHIP_20` + `TOM.iris` `ENSAIO`; `grow`; nome do fluxo `truncate text-xs text-n-slate-10`; `Button outline slate sm icon="i-lucide-pencil" data-testid="voltar-editar"` `VOLTAR_EDITAR`.
  - Quadro: arestas de `paraVueFlow(grafo)` com `class: 'aceso', data: { seguido: true }` nas de `caminhoAceso().setas` e `class: 'apagado', data: { apagado: true }` nas outras; nós fora do caminho → `estado: 'apagado'` (35%), o que falhou com `erros` = `Map` do texto da linha de erro sem o prefixo "erro: "; `horas` = `Map` id → `{ em, falhou: linha.erro }`; `atual` como hoje. Só leitura: sem "+", sem barra de adicionar, sem ⋯ (Tasks 4–5).
  - Painel `w-[340px] bg-n-surface-2 border-l border-n-weak`: cabeçalho da Task 8 com bloco `size-8 rounded-lg` + `TOM.teal` e `i-lucide-route size-4`, `EXECUCAO.CAMINHO` e `INTERVALO` com `versao` (como hoje) e `inicio`/`fim` de `intervaloExecucao().soHora` (`font-mono text-xs text-n-slate-10`); cartão do lead `flex items-center gap-2.5 rounded-xl border border-n-weak px-3 py-2.5` com `AvatarIniciais :tamanho="28"`, nome `text-[13px] font-medium text-n-slate-12 truncate` e `LEAD_N`/`CONVERSA_N` `TEXTO_META text-n-slate-10` (a tese não vem no `resumo_json` da execução: diferença aceita) + `Button outline slate xs` `ABRIR`; trilha `ol` com itens (`data-testid="trilha-item"` preservado) `relative pb-4 pl-6 last:pb-0`: bolinha `absolute left-1 top-[5px] size-2.5 rounded-full` (ok `bg-[rgb(var(--ramon-sucesso-texto))]`, erro `bg-[rgb(var(--ramon-perigo-texto))]`, esperar `bg-[rgb(var(--ramon-atencao-texto))]`, cancelado `bg-n-slate-8`), linha `absolute left-[8.5px] top-[19px] bottom-px w-px bg-n-strong`, hora `float-right ml-2 font-mono tabular-nums text-xs leading-5 text-n-slate-10` (`horaSegundos`), título `text-[13px] font-medium text-n-slate-12`, resumo `mt-0.5 TEXTO_META text-n-slate-11` (erro na cor de perigo); com `falhou`, item final `data-testid="trilha-fim"` com bolinha vazada (`bg-n-solid-1 shadow-[inset_0_0_0_1.5px_rgb(var(--border-strong))]`) e `FIM`/`NAO_CHEGOU` em `text-n-slate-10`. Avisos: esperando → `ESPERANDO_ATE` (`AVISO` + `TOM.amber`); falhou → `NAO_DESFAZ` (`rounded-lg bg-n-sunken px-2.5 py-2 TEXTO_META text-n-slate-11`); `EXECUCAO.ERRO` (`AVISO` + `TOM.ruby`) só quando nenhuma linha da trilha tem `erro` (ex.: "passou de N passos"). Rodapé (com conversa) `border-t border-n-weak px-3 py-2`: `Button ghost slate xs icon="i-lucide-message-square"` `VER_CONVERSA`.

- [ ] **Step 5: Rodar e ver passar** — `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes/{Execucao,NoPasso}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Execucao}.spec.js` → verdes, sem saída.

- [ ] **Step 6: Aceite contra os prints** — `foto 6180 depois Automacoes executada light 1162 900` e `dark` ao lado de `automacoes-executada-*.png` (x 278–1440):
  - [ ] cabeçalho "‹ Automações | Execução #4821 [ⓧ falhou] [v3] 04/12 18:20:04 → 18:20:06 [👁 Só leitura]" e, à direita, o nome do fluxo cinza + "✎ Voltar a editar";
  - [ ] cada nó que rodou com hora 11 mono + ✓ verde; ENTÃO · 2 com borda vermelha, hora vermelha + ✗ e o erro embaixo;
  - [ ] caminho em verde de 2 px com seta verde e "sim"/"anúncio" verdes 600; SENÃO e os casos não seguidos a 35%; sem "+" nem "Adicionar passo"; barra só com o zoom;
  - [ ] painel "Caminho percorrido" (bloco verde `route`, "v3 · 18:20:04 → 18:20:06"), cartão do Gilmar com "Abrir", trilha com bolinhas verdes/vermelha, "Fim · Não chegou aqui." vazado, aviso cinza do motor, rodapé "Ver na conversa".

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/captain/automacoes/{Execucao,NoPasso}.vue app/javascript/dashboard/routes/dashboard/captain/automacoes/fluxo.js app/javascript/dashboard/routes/dashboard/captain/automacoes/specs/{fluxo,Execucao}.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(automacoes): execução com hora em cada nó, caminho em verde, ramos a 35% e aviso de que o motor não desfaz"
```

---

### Task 12: Página comparar do pacote I, revisão, PR, aprovação, smoke e deploy

**Files:**
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\I-automacoes\` (`comparar.html` + PNGs)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova)

**Interfaces:**
- Consumes: tudo acima.
- Produces: PR `feat(automacoes): pele QUANDO/SE/ENTÃO` mergeado; pacote I aprovado e no ar.

- [ ] **Step 1: Suíte inteira e lint do pacote**

Run: `TZ=UTC npx vitest --no-watch --no-cache --no-coverage && npx eslint app/javascript/dashboard/routes/dashboard/captain/automacoes app/javascript/dashboard/api/ramonFluxos.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`
Expected: suíte verde (os 18 arquivos de hoje + `SetaConector.spec.js`); eslint sem saída. `git diff origin/ramon --stat -- app/services app/models app/controllers db config` → vazio (motor e back intocados).

- [ ] **Step 2: Worktree "antes" e prints** (nunca `git checkout origin/ramon -- arquivos` com edição não commitada):

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git worktree add --detach ../ramon-hub-wt-antes-p16 origin/ramon
cd ../ramon-hub-wt-antes-p16 && npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
mkdir -p tmp/design-harness && cp ../ramon-hub-wt-p16-automacoes/tmp/design-harness/* tmp/design-harness/
npx vite --config tmp/design-harness/vite.config.mjs --port 6181   # deixar no ar; no worktree do PR, a 6180
```

```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
OUT="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/I-automacoes"
mkdir -p "$OUT"
foto() { # porta prefixo story variant tema largura altura [sufixo]
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="C:/Users/dudsl/AppData/Local/Temp/chrome-p16" \
    --window-size=$6,$7 --virtual-time-budget=20000 \
    --screenshot="$OUT/$2-$4-$5$8.png" "http://localhost:$1/?s=$3&v=$4&tema=$5"
}
for t in light dark; do
  for v in lista automacoes erro desligada executada limite-quando PosContrato DoSistema; do foto 6180 depois Automacoes $v $t 1162 900; done
  for v in Lista Editor Execucao PosContrato DoSistema; do foto 6181 antes Automacoes $v $t 1162 900; done
done
foto 6180 depois Automacoes nome-longo light 1088 900 -1366
```

Abrir cada PNG com Read. Expected: nenhuma tela em Courier (fonte carregada), nenhum overlay de erro.

- [ ] **Step 3: `comparar.html`** em `$OUT`: duas tabelas (claro, depois escuro), uma linha por estado, colunas **antes | depois | mockup**. Linhas: `lista` (antes `Lista`; mockup `../automacoes-lista-<claro|escuro>.png`), `editor` (antes `Editor`; mockup `../automacoes-<claro|escuro>.png`), `erro` (antes "não existia"; `../automacoes-erro-*`), `desligada` (antes "não existia"; `../automacoes-desligada-*`), `executada` (antes `Execucao`; `../automacoes-executada-*`), `limite-quando` (antes "limite no cabeçalho"; mockup `../p8-quando-claro.png`, só claro), `fluxo antigo (Pós-contrato)` (antes `PosContrato`; mockup "sem alvo: conferir que nada se sobrepõe"), `Do sistema` (antes `DoSistema`; mockup "mesma pele da lista"), `1366` (só depois). O mockup recortado na mesma região: `<div style="width:1162px;height:900px;overflow:hidden"><img src="../automacoes-claro.png" style="margin-left:-278px"></div>` (sem editar o PNG). Embaixo: o aceite do Step 5 marcado e a lista de **diferenças aceitas**: dados fictícios diferentes (etiqueta em minúsculas, sem "· SDR" depois do nome, sem "Só na caixa" no gatilho de contrato, prévia com `{nome}` cru); `#erro` com "Mover etapa sem etapa" (o hub não valida pessoa na atribuição); sem "Desligada desde…" (decisão f); sem negrito em "RASCUNHO" na trava; "Lead ganho" nunca publicado = "Desligada"; subtítulo "editado em"; chip da Escolha sem ícone; cartão do lead sem a tese; zoom de entrada pelo "ajustar" (pode dar 95–100% em vez de 90%); título do SE = nome do campo ("Etiquetas", não "Etiqueta do lead"); cabeçalho do painel do `#erro` "Lead · passo 5" (categoria de Mover etapa); "Só nestas caixas" fora do painel do gatilho de contrato (o hub só filtra caixa em gatilho de conversa); frase da faixa "Desligada" genérica pelo gatilho; "Concluída · 3 passos" no lugar de "parou no Senão"; aviso da execução que falhou genérico ("o motor não desfaz os passos anteriores", decisão g, no lugar de "o rascunho já está na conversa do Gilmar"); minimapa sem a tinta azul dentro da área visível (a máscara do `@vue-flow/minimap` pinta o lado de fora); chave travada da lista com o title `PUBLIQUE_ANTES`; menu sem o contador "12" em Automações (diferença do P02).

- [ ] **Step 4: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub + `docs/regras-de-design.md` + este plano; Spec: spec §5.2–5.3 e §6 "Automações", prompt §6.4.0/6.4/6.4.1 e §9 "PR 8"). Corrigir o confirmado (`fix(automacoes): …`), rodar de novo o Step 1 e os prints afetados.

- [ ] **Step 5: Push e PR** — `git push -u origin feat/visual-p16-automacoes` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(automacoes): pele QUANDO/SE/ENTÃO`; corpo com `mattpocock-skills:pr`, contendo: o que entra (lista, editor, execução, Limite por dia no QUANDO), o que fica igual (motor, back, validação, "Do sistema"), as decisões aplicadas (pergunta 8 = QUANDO; f = sem data, frase confirmada no código; g = aviso confirmado no código; h = prévia inerte, com a nota de que a conversa de hoje tem Enviar/Editar/Copiar), as mudanças de comportamento (exclusão do fluxo passou do cabeçalho do editor para o ⋯ da lista; "+" em todo conector insere passo; fluxo com falha abre a última execução; fluxo nunca publicado abre mostrando os erros; indicador "Não salvo" quando o autosave falha), as diferenças aceitas do Step 3, o caminho do `comparar.html` e o aceite marcado:
  - [ ] Rótulos QUANDO/SE/ENTÃO/ESCOLHA; nós 440; nó de mensagem com "Vai como rascunho".
  - [ ] "Limite por dia" no painel do passo QUANDO, salvando na hora como a chave Ativa, sem passar pelo Publicar.
  - [ ] Fluxo salvo com nó de 212 abre sem sobreposição (x × 440/212 no front, marcador `largura_no` no próximo save).
  - [ ] Indicador "Salvo"/"Salvando…" no lugar do botão Salvar.
  - [ ] Os 18 specs verdes, inclusive `i18n.spec.js` (+ `SetaConector.spec.js`).
  - [ ] Os blocos "Aceite da 6.4 contra os prints" e "Aceite dos estados da 6.4" (prompt) marcados linha a linha, claro e escuro.
  - [ ] Contraste ≥ 4,5:1 (checador do DevTools, nos dois temas) em: rótulo de seção, detalhe do nó, "Vai como rascunho", erro do nó, rótulo de saída, Salvo, Corrija N passos, faixa Desligada, selos da lista, última execução, trilha.
  CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 6: Aprovação do pacote I** — mandar ao Eduardo o caminho clicável `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\I-automacoes\comparar.html` e esperar o "aprovado". Com o OK e o CI verde: merge (squash).

- [ ] **Step 7: Smoke no consolidado** — seção `## <próxima letra livre>. Automações no padrão LiderHub (P16, PR #<n> — pacote I, sem migração)`. Roteiro em bloco (Intranet → Inteligência → Automações), primeiro claro, depois escuro (Perfil → Aparência):
  1. **Lista:** cabeçalho com busca e "Novo fluxo +"; digitar parte do nome de um fluxo filtra a tabela; 4 números; tabela com chave, gatilho com ícone, Status (Ligada/Desligada/Erro), "Última execução" em mono, "Hoje" à direita; passar o mouse mostra o ⋯ (Abrir o editor · Excluir fluxo — **não confirmar** num fluxo de verdade).
  2. Clicar num fluxo com falha nas 24 h: abre a última execução que falhou. Clicar num fluxo sem falha: abre o editor.
  3. **Editor:** "‹ Automações", nome, "v3", "Rascunho", "Só admin"; chave "Ativa"; Versões só ícone; "Testar"; "✓ Salvo"; "Publicar"; **nenhum botão Salvar**. Mudar um texto de passo: o indicador vira "Salvando…" e volta a "Salvo" em ~1 s.
  4. Quadro: rótulos QUANDO / SE / ENTÃO · 1…; nós largos com ícone colorido; conectores com "+"; ramos "não"/casos à direita; grade de pontos; barra embaixo à esquerda com o zoom em %; minimapa embaixo à direita. Um fluxo antigo (criado antes de hoje) abre sem passo em cima de outro.
  5. Clicar no "+" de um conector → escolher "Esperar": o passo entra entre os dois e os de baixo descem. (Desfazer com ⋯ → Excluir passo no passo novo; o autosave grava.)
  6. Clicar no passo QUANDO: no painel, depois dos campos do gatilho, "Limite por dia" com o campo, "Hoje: N de M" e as duas ajudas. Mudar o número e sair do campo: a linha "até M por dia · N hoje" do nó muda; recarregar a página: o valor ficou (salvou sem publicar). Apagar o valor = sem limite. Digitar 0: volta ao valor anterior.
  7. Num fluxo de teste desligado (versão publicada): faixa cinza "Desligada — nada vai rodar." com "Ligar"; quadro apagado a 50%; painel "Execuções recentes". **Não** ligar um fluxo de verdade só para testar.
  8. Abrir uma execução: horas com segundos em cada nó, caminho verde, ramos não seguidos apagados, painel "Caminho percorrido"; numa que falhou, "Fim · Não chegou aqui." e o aviso de que o motor não desfaz.
  9. Aba "Do sistema": mesma pele; abrir um desenho do sistema: só leitura, sem "+", sem ⋯, ficha à direita.
  10. Num PC de 1366: o cabeçalho do editor cabe numa linha (nome longo trunca com "…").

- [ ] **Step 8: Deploy do pacote I (comando para o Eduardo rodar com `!`)** — só front, sem migração, sem env nova:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Expected: a revisão impressa = o squash do PR. Depois de ~2 min: `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Então o Eduardo roda o smoke do Step 7. Registrar no consolidado o que subiu (squash, VPS web+worker, sem migração) e remover os worktrees (`git worktree remove ../ramon-hub-wt-antes-p16`; o do PR depois do merge).
