# Visual LiderHub · P01 — Tokens e kit (fundação) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pôr no hub a fundação visual da LiderHub (Geist variável, tokens de cor com contraste corrigido, escala de texto, raios, anel, sombras, linha de dado, movimento + reduced-motion, cor de iniciais por nome e o componente `AvatarIniciais`) **sem mudar a estrutura de nenhuma tela nem o valor de nenhum fundo**.

**Architecture:** Três lugares, como manda o prompt §5 ("Regras de leitura"): (a) variáveis `--ramon-*` em canais RGB, par `:root`/`.dark`, e classes de kit (`.ramon-stage-pill`, `.ramon-stage-dot`, `.ramon-avatar-iniciais`, `.ramon-drag-lift`, `.ramon-flash`) em `_ramon-brand.scss`; (b) cinco apelidos `n-*` em `theme/colors.js`; (c) constantes de classe Tailwind em `R/helpers/ui.js`. A única lógica nova mora em dois módulos profundos: `corDoNome(nome)` (hash estável → 1 de 12 matizes) e `AvatarIniciais.vue` (nome + tamanho + tipo → avatar pronto: iniciais, forma D7, cor D8/D21). O resto é valor, conferido por print.

**Tech Stack:** Vue 3 `<script setup>`, Tailwind 3 (+ `@egoist/tailwindcss-icons`), SCSS, Vitest + @vue/test-utils, harness de prints `tmp/design-harness` (Vite, porta 6180) + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` §2, §5.1, §7, §8, §12. Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §3 (P1–P14), §5 inteiro (5.1–5.10), §7 (regras gerais de movimento), §8 itens 2, 3, 13, §9 "PR 1" e "Critérios de aceite · Tokens (PR 1)". Alvo visual: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/tokens.css`, `base.css`, `mock.js` (`cor`, `iniciais`), `_componentes.html`; print `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\_componentes-claro-escuro.png` (1440×5000; metade esquerda = claro, direita = escuro). Pacote de aprovação **A · Fundação** (só este PR). Depende de: nada. Backend: não.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código onde há lógica: Tasks 1 e 4), `mattpocock-skills:codebase-design` (costuras: `corDoNome` e `AvatarIniciais`; o kit é só valor), `mattpocock-skills:code-review` antes do merge (dois eixos, nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano, nenhum teste fora delas):**
1. `corDoNome(nome)` — pega hash instável, acento/caixa mudando a cor, lista de matizes errada, nome vazio quebrando. Não pega como a cor aparece (fica no print).
2. `AvatarIniciais` (props → DOM: texto, classes, `--c`, `role`/`aria-label`) — pega iniciais erradas (partícula, emoji, telefone, nome de uma palavra), forma D7 trocada, IA sem o robô, tamanho errado. Não pega o `color-mix` (CSS, fica no print).
3. Suíte inteira do Vitest — pega spec de outra tela que confere a classe velha do `TOM`. Não pega contraste (fica no checador do DevTools).

Sem string nova de tela neste pacote: nenhuma chave em `ramon.json` (o `AvatarIniciais` recebe o nome pronto; a story pode ter texto fixo, o eslint desliga `no-bare-strings` em `*.story.vue`).

## Global Constraints

- **D2 (Eduardo, 06/12): nenhum valor de fundo, selecionado, campo ou borda muda.** Proibido alterar em `_ramon-brand.scss`: `--slate-*` (inclusive `--slate-10/11/12` = 118/102/17; escuro 136/170/237), `--background-color`, `--surface-*`, `--solid-*`, `--card-color`, `--border-*`, `--alpha-*`, `--ramon-rail`, `--ramon-column`, `--ramon-enviada`, `--ramon-nao-lida`. Nenhum componente troca a classe de fundo. Nunca editar `_next-colors.scss` nem as rampas do core.
- **Nenhuma tela muda de estrutura** (mesmos elementos, mesmas posições). Mudanças visíveis aceitas e só estas: peso real da Geist variável, traço 1,75 dos ícones Lucide, `SOBRESCRITO` 11 px/.06em, texto do `TOM` (teal/amber/ruby) e fundo do `TOM.blue` 10%, cor da `.ramon-stage-pill` e bolinha pura, número da não lida #006B57 no claro, `::selection` azul.
- **Fonte (D3):** `@import url('https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap');` no lugar da URL estática de hoje (`_ramon-brand.scss:10`). `tailwind.config.js` `fontFamily` fica como está.
- **Variáveis novas (canais RGB "r g b", par claro / escuro):** `--ramon-sunken` 239 239 239 / 40 40 40 (= valores de hoje: `--slate-4` / `--solid-3`) · `--ramon-recebida` 255 255 255 / 34 34 34 · `--ramon-recebida-borda` 232 232 232 / 44 44 44 · `--ramon-ia` 11 85 96 / 14 107 115 (D8 petróleo) · `--ramon-ia-robo` 94 234 212 (igual nos dois) · `--ramon-ia-check` 77 124 111 / 127 179 166 · `--ramon-whats` 37 211 102 (igual) · `--ramon-lido` 2 132 199 / 83 189 235 · `--ramon-digitando` 0 168 132 / 37 211 102 · `--ramon-switch-off` 143 143 143 / 107 107 107 · `--ramon-sucesso-texto` 15 118 110 / 45 212 191 · `--ramon-atencao-texto` 146 64 14 / 251 191 36 · `--ramon-perigo-texto` 180 35 47 / 255 138 143.
- **Variável que muda:** `--ramon-nao-lida-texto` claro `0 128 105` → **`0 107 87`** (#006B57, D12); escuro fica `37 211 102`.
- **Fora (referência futura, spec §11 / P18):** tokens de ligação (`--rh-call-*`, `--rh-callbar*`), `--rh-scrim`, `--rh-grad-titulo`, `--rh-fs-32`. Sem `--rh-accent-disabled` (primário desabilitado = `opacity-50`, como o Button de hoje). Etapas (5.5): cores vivem no banco; nada no código. **Fora por serem de uma tela só (nascem no pacote dela):** contador do sino `n-badge` #DC2626 (P02, decisão de 07/12 = vermelho cheio), cores dos nós `--rh-node-*` (P16). O `--rh-shadow-composer` **entra** aqui (`SOMBRA_COMPOSER`): a 6.1.7 usa na moldura da caixa de resposta (P07), não só no Assistente.
- **Constantes previstas no prompt §8 item 2:** o P01 cria só as da fundação (`TEXTO_*`, `LINHA_DADO`/`ICONE_DADO`/`ROTULO_DADO`/`VALOR_DADO`, `ANEL`, `RAIO_MEDIO`, `RAIO_BOLHA`, `SOMBRA_*`, `AVATAR_IA`). As de tela nascem no pacote que as usa, cada um conferindo o nome real com `grep` no 1º passo: `CHIP_ETAPA`, `SELO_NAO_LIDA`, `SEGMENTADO`, `SEGMENTADO_BOTAO`, `SEGMENTADO_ATIVO` (P04), `CONTADOR_MENU` (P02), `PILULA_STATUS` (P05), `SECAO_TITULO`, `CHIP_TAG` (P09), `PILULA_DIA`, `EVENTO_IA` (P06/P17), `CARTAO_FERRAMENTA`, `BOTAO_DIVIDIDO` (pacote que os desenhar). `AVATAR_LISTA`/`AVATAR_RESP` não existem: o tamanho é a prop do `AvatarIniciais`.
- **Apelidos em `theme/colors.js` dentro de `n:` (só estes 5):** `canvas: 'rgb(var(--background-color) / <alpha-value>)'`, `sunken: 'rgb(var(--ramon-sunken) / <alpha-value>)'`, `selected: 'rgba(var(--alpha-2))'`, `ia: 'rgb(var(--ramon-ia) / <alpha-value>)'`, `whats: 'rgb(var(--ramon-whats) / <alpha-value>)'`.
- **Regra de etiqueta / cor do banco (5.4):** fundo `color-mix(in srgb, var(--stage) 12%, transparent)` (escuro 20%); bolinha `var(--stage)` pura 6 px; texto `color-mix(in srgb, var(--stage) 50%, black)` (escuro `55%, white`). Geometria do mockup: raio 6, altura 20, padding 0 6, gap 5, texto 12/500.
- **Avatar de iniciais (D21 pastel, D7, D8):** 12 matizes nesta ordem: #EC4899, #F59E0B, #0EA5E9, #14B8A6, #6366F1, #F97316, #8B5CF6, #10B981, #06B6D4, #EA580C, #3B82F6, #D946EF. Fundo `color-mix(in srgb, var(--c) 18%, white)` (escuro `24%, #1C1C1C`); texto 600 `color-mix(in srgb, var(--c) 55%, black)` (escuro `55%, white`). Pessoa = círculo; IA e integração (ADVBOX, ZapSign) = quadrado com raio 25%. IA = fundo `n-ia`, robô `i-lucide-bot` a 62% em `--ramon-ia-robo`. Não editar os pares fixos do `Avatar.vue`.
- **Movimento (5.10):** em `:root`: `--ramon-dur-instant: 0ms; --ramon-dur-exit: 100ms; --ramon-dur-xs: 100ms; --ramon-dur-sm: 160ms; --ramon-dur-md: 220ms; --ramon-dur-flash: 360ms; --ramon-dur-layout: 340ms; --ramon-dur-float: 400ms; --ramon-stagger: 70ms; --ramon-spin: 650ms; --ramon-ease-out: cubic-bezier(0.2, 0.7, 0.3, 1); --ramon-ease-layout: cubic-bezier(0.55, 0.05, 0.35, 1); --ramon-ease-exit: cubic-bezier(0.4, 0, 1, 1)`. Nada quica; saída só opacidade; nunca `transition-all` em linha de lista.
- **Ícones:** Lucide com traço **1,75** (5.9). Como o hub usa máscara CSS (`i-lucide-*`), o traço é trocado na coleção, no `tailwind.config.js` (`stroke-width="2"` → `"1.75"`), não por CSS.
- Só classes Tailwind no template; hex/rgba só no SCSS e dentro das constantes de sombra/anel do kit. Constantes novas no `ui.js`, nunca classe solta repetida.
- Testes: `npx vitest run <arquivo>`; suíte: `TZ=UTC npx vitest --no-watch --no-cache --no-coverage`. Lint: `npx eslint <arquivos>`. Sem Ruby neste PR.
- Arquivo do Chatwoot tocado (`theme/colors.js`, `tailwind.config.js`) → linha em `docs/FORK-PONTOS-DE-REGISTRO.md`. Sem par em `enterprise/` (o Tailwind lê `enterprise/app/views/**/*.erb`, mas nenhuma classe some: só entram classes novas). Sem migração, sem Ruby, sem `schema.rb`.
- Nenhum texto que fala com cliente neste pacote (gate do Eduardo não se aplica); a story usa só dado fictício do catálogo.
- Um worktree para o PR a partir de `origin/ramon` (`../ramon-hub-wt-p01-tokens`, branch `feat/visual-p01-tokens`). Conventional Commits. Repo público: só dados fictícios (nome real só "Eduardo Schlata").

## Review Focus

1. **Contato sem nome, só com telefone ou com emoji no nome** (WhatsApp sem perfil, "🙂 João Pedro", "+55 47 99999-0000") — o avatar mostra lixo ("+9", meia letra de emoji) ou quebra. Esperado: `?` para quem não tem letra; emoji ignorado ("JP"). Testes na Task 4.
2. **O mesmo cliente escrito diferente em lugares diferentes** ("Rosângela Becker" no funil, "rosangela becker " no contato) — a cor muda e a pessoa deixa de reconhecer. Esperado: mesma cor (sem acento, sem caixa, sem espaço nas pontas). Teste na Task 1.
3. **Nome longo com partículas e título** ("Maria das Graças de Souza Pereira", "Dr. Ramon Antonio") — três letras, "MD" ou "DR". Esperado: primeira e última palavra que contam ("MP", "RA"). Teste na Task 4.
4. **Tema escuro** — etiqueta, `TOM` e iniciais pastel ilegíveis sobre #121212/#181818/#1C1C1C. Esperado: todo texto tocado ≥ 4,5:1 nos dois temas. Verificação na Task 5 (print escuro da story + checador de contraste do DevTools; não há como pegar em jsdom).
5. **Specs de outras telas que conferem a classe do `TOM`** (`text-n-amber-11`, `text-n-teal-11`, `text-n-ruby-11` vindos de `TOM.x`) — CI vermelho no PR. Esperado: só as asserções que vêm do `TOM` passam a conferir a classe nova; as classes literais (fora do `TOM`) não mudam neste pacote. Task 3, Step 3.

---

### Task 1: `corDoNome` — cor estável por nome

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/corDoNome.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/corDoNome.spec.js`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `export const MATIZES: string[]` — os 12 hex da 5.6, na ordem das Global Constraints.
  - `export const corDoNome = (nome: string | null | undefined) => string` — um item de `MATIZES`. Algoritmo do `mock.js` (`cor`), para a cor no hub ser a mesma dos prints: `s = String(nome || '').trim().normalize('NFD')` sem os diacríticos `\u0300-\u036f`, `toLowerCase()`; `h = 0`; para cada unidade UTF-16, `h = (h * 31 + s.charCodeAt(i)) % 4294967296`; devolve `MATIZES[h % 12]`. (O `% 4294967296` é o `>>> 0` do mockup sem operador bit a bit, que o eslint do hub barra; o `trim` é a única diferença do mockup e não muda nenhum nome dos prints.)
  - Usado pelo `AvatarIniciais` (Task 4) e livre para P04/P09/P12 quando precisarem só da cor.

- [ ] **Step 1: Criar o worktree e copiar o harness**

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin ramon
git worktree add ../ramon-hub-wt-p01-tokens -b feat/visual-p01-tokens origin/ramon
cd ../ramon-hub-wt-p01-tokens
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
mkdir -p tmp/design-harness && cp ../ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/harness/* tmp/design-harness/
```

Esperado: `node_modules/` real no worktree (não junção: junção quebra o vitest) e `tmp/design-harness/{index.html,main.js,vite.config.mjs}`.

- [ ] **Step 2: Escrever o teste** (`corDoNome.spec.js`, valores tirados do `mock.js`, não recalculados)

```js
import { corDoNome, MATIZES } from '../corDoNome';

describe('corDoNome', () => {
  it('tem os 12 matizes da seção 5.6, nesta ordem', () => {
    expect(MATIZES).toEqual([
      '#EC4899', '#F59E0B', '#0EA5E9', '#14B8A6', '#6366F1', '#F97316',
      '#8B5CF6', '#10B981', '#06B6D4', '#EA580C', '#3B82F6', '#D946EF',
    ]);
  });

  it('dá a mesma cor que o mockup para os nomes dos prints', () => {
    expect(corDoNome('Larissa Prado')).toBe('#10B981');
    expect(corDoNome('Bruno Teixeira')).toBe('#F59E0B');
    expect(corDoNome('Tereza Bittencourt')).toBe('#8B5CF6');
    expect(corDoNome('Eduardo Schlata')).toBe('#6366F1');
  });

  it('ignora acento, caixa e espaço nas pontas', () => {
    ['Rosângela Becker', 'rosangela becker', '  ROSANGELA BECKER '].forEach(n =>
      expect(corDoNome(n)).toBe('#0EA5E9')
    );
  });

  it('nome vazio ou ausente não quebra (primeiro matiz)', () => {
    expect(corDoNome('')).toBe('#EC4899');
    expect(corDoNome(null)).toBe('#EC4899');
    expect(corDoNome(undefined)).toBe('#EC4899');
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/corDoNome.spec.js`
Expected: FAIL (`Failed to resolve import "../corDoNome"`).

- [ ] **Step 4: Implementar `MATIZES` e `corDoNome` em `corDoNome.js`** pelo algoritmo do Interfaces (laço com `i += 1`, sem `++` nem `for…of`: regras do airbnb). Comentário de 1 linha apontando `mock.js` como fonte.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/corDoNome.spec.js && npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/corDoNome.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/corDoNome.spec.js`
Expected: 4 passed; eslint sem saída.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/corDoNome.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/corDoNome.spec.js
git commit -m "feat(design): corDoNome, cor estável de 12 matizes para o avatar de iniciais"
```

---

### Task 2: Tokens no `_ramon-brand.scss`, apelidos `n-*`, Geist variável e traço 1,75

**Files:**
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (linha 10 = `@import`; blocos `:root` (13–68) e `.dark` (72–135); `.ramon-stage-pill` com o comentário (156–167); comentário do topo). A `.ramon-stage-pill` também está em `R/pages/LinhaDaVida.vue:402` (sem bolinha): só muda a cor, o arquivo não é editado.
- Modify: `theme/colors.js` (dentro de `n:`, logo depois de `brand:` na linha 229)
- Modify: `tailwind.config.js` (`plugins` → `iconsPlugin`, linhas 277–290)
- Modify (bolinha pura: `bg-current` → `ramon-stage-dot`, nada mais): `R/components/kanban/KanbanColumn.vue:212`, `R/components/kanban/LeadListView.vue:151`, `R/components/kanban/SwimlaneBoard.vue:106`, `R/pages/Dossie.vue:251`, `R/pages/FunilConfig.vue:266` (`R/` = `app/javascript/dashboard/routes/dashboard/ramon/`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (tabela "Arquivos do core editados": `theme/colors.js` e `tailwind.config.js`)

**Interfaces:**
- Consumes: nada.
- Produces (o que P02–P17 usam):
  - Classes Tailwind novas: `bg-n-canvas`, `bg-n-sunken`, `bg-n-selected`, `bg-n-ia`, `bg-n-whats` (e `text-`/`border-`/`ring-` dos mesmos; `n-sunken`, `n-ia`, `n-whats` aceitam `/<alfa>`).
  - Cores sem apelido, no padrão do `TOM.verde`: `bg-[rgb(var(--ramon-recebida))]`, `border-[rgb(var(--ramon-recebida-borda))]`, `text-[rgb(var(--ramon-lido))]`, `bg-[rgb(var(--ramon-digitando))]`, `text-[rgb(var(--ramon-ia-check))]`, `text-[rgb(var(--ramon-ia-robo))]`, `bg-[rgb(var(--ramon-switch-off))]`, `text-[rgb(var(--ramon-sucesso-texto|atencao-texto|perigo-texto))]`.
  - `.ramon-stage-pill` com `--stage: <hex do banco>` = regra de etiqueta para **qualquer** cor do banco (etapa ou `labels.color`); filho `.ramon-stage-dot` = bolinha pura. A classe não fixa geometria: quem usa põe `inline-flex h-5 items-center gap-[5px] rounded-md px-1.5 text-xs font-medium` (geometria do mockup) ou a de hoje.
  - `.ramon-avatar-iniciais` (usa `--c`), `.ramon-drag-lift` (cartão arrastado, D19: `rotate(2deg)` + sombra drag; o P12 liga no `vuedraggable`), `.ramon-flash` (linha que acende quando o valor muda; o P09 liga), `::selection`.
  - Variáveis de movimento `--ramon-dur-*` / `--ramon-ease-*` / `--ramon-stagger` / `--ramon-spin`, usadas como `duration-[var(--ramon-dur-layout)] ease-[var(--ramon-ease-layout)]`.

- [ ] **Step 1: Trocar o `@import` da fonte** pela URL variável das Global Constraints e atualizar o comentário do topo ("Geist e Geist Mono variáveis, pesos 100–900: os utilitários 420/440/460/520/620 do Chatwoot renderizam o peso certo").

- [ ] **Step 2: Acrescentar as variáveis novas** — no fim do `:root` e do `.dark`, num bloco comentado `// LiderHub (07/12/2026, spec 2026-12-07-visual-liderhub, prompt §5)`, com os valores exatos das Global Constraints (variáveis iguais nos dois temas só no `:root`); trocar `--ramon-nao-lida-texto` do `:root` para `0 107 87` com comentário `// #006B57: 5,4:1 sobre o selo a 16% (#008069 dava 4,1)`. Movimento num `:root` próprio, logo abaixo.

- [ ] **Step 3: Regras de kit no `_ramon-brand.scss`** (depois de `.ramon-column`):
  - `.ramon-stage-pill`: `color: color-mix(in srgb, var(--stage) 50%, black)`, `background-color: color-mix(in srgb, var(--stage) 12%, transparent)`, `border-color` fica `28%` (quem usa `border` hoje continua igual); `.dark .ramon-stage-pill`: texto `55%, white`, fundo `20%`. `.ramon-stage-dot { background-color: var(--stage); }`. Atualizar o comentário ("regra 5.4: 12% / bolinha pura / 50% black; escuro 20% / 55% white").
  - `.ramon-avatar-iniciais` e `.dark .ramon-avatar-iniciais` com os `color-mix` das Global Constraints (`var(--c, #737373)`).
  - `.ramon-drag-lift { transform: rotate(2deg); box-shadow: 0 12px 28px -6px rgba(15, 23, 42, 0.18), 0 4px 10px -4px rgba(15, 23, 42, 0.1); }` e `.dark .ramon-drag-lift { box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.6); }`. O `.ramon-drag-ghost` de hoje fica (sai no P12).
  - `.ramon-flash { animation: ramon-flash var(--ramon-dur-flash) linear; }` com `@keyframes ramon-flash { 0%, 33% { background-color: var(--ramon-flash-cor); } 100% { background-color: transparent; } }` e `--ramon-flash-cor: rgba(37, 99, 235, 0.1)` no `:root` / `rgba(59, 130, 246, 0.18)` no `.dark` (valor inteiro, não canais: só o SCSS usa).
  - `::selection { background-color: rgba(37, 99, 235, 0.18); }` e `.dark ::selection { background-color: rgba(96, 165, 250, 0.3); }`.
  - Bloco único `@media (prefers-reduced-motion: reduce)`: `:root { --ramon-dur-sm: 0ms; --ramon-dur-md: 0ms; --ramon-dur-layout: 0ms; --ramon-dur-float: 0ms; --ramon-stagger: 0ms; --ramon-spin: 1500ms; }`, `html { scroll-behavior: auto !important; }`, `.ramon-drag-lift { transform: none; }`, `.animate-spin { animation-duration: 1500ms; }`. Flash e anel continuam (são cor). Comentário: "o digitando (P06) e o halo (P18) param pelos próprios `motion-reduce:`".

- [ ] **Step 4: Apelidos em `theme/colors.js`** — as 5 entradas das Global Constraints, depois de `brand:`, com o comentário `// LiderHub (prompt 5.1–5.6): apelidos, sem valor novo de fundo (D2)`.

- [ ] **Step 5: Traço 1,75 na coleção Lucide (`tailwind.config.js`)** — no `iconsPlugin`, a coleção `lucide` de `getIconCollections([...])` passa por um mapa que troca, em cada `icons[nome].body`, `stroke-width="2"` por `stroke-width="1.75"` (as outras coleções intactas). Comentário: `// ponytail: traço 1,75 do prompt 5.9 trocado na coleção (ícone é máscara CSS, não aceita stroke-width por CSS)`.

Pré-conferência (antes de editar): `node -e "const c=require('@iconify-json/lucide/icons.json');console.log(Object.values(c.icons).filter(i=>i.body.includes('stroke-width=\"2\"')).length)"` → `1706` (de 1707: a troca cobre praticamente toda a coleção; outro número = conferir a versão do pacote antes de seguir).

Verificação (rodar antes da edição para ver `'2'` e depois para ver `'1.75'`; o ícone é `matchComponents`, por isso a camada é `components`):

```bash
mkdir -p tmp/p01-check && echo '<span class="i-lucide-bot"></span>' > tmp/p01-check/icone.html && printf '@tailwind components;\n' > tmp/p01-check/in.css
npx tailwindcss -c tailwind.config.js -i tmp/p01-check/in.css --content "tmp/p01-check/*.html" -o tmp/p01-check/icone.css && grep -o "stroke-width='[0-9.]*'" tmp/p01-check/icone.css; rm -rf tmp/p01-check
```

Expected depois da edição: `stroke-width='1.75'` (antes: `stroke-width='2'`, conferido em 07/12 no checkout principal).

- [ ] **Step 6: Bolinha pura nos 5 chamadores** — em cada arquivo da lista, só `bg-current` → `ramon-stage-dot` no `<span>` da bolinha dentro da `.ramon-stage-pill`. Nada mais muda nesses arquivos.

- [ ] **Step 7: Linhas no `FORK-PONTOS-DE-REGISTRO.md`** — `theme/colors.js` (`n.canvas/sunken/selected/ia/whats`, apelidos dos tokens LiderHub) e `tailwind.config.js` (coleção `lucide` com traço 1,75), fase "Visual LiderHub P01".

- [ ] **Step 8: Conferir que nenhum valor de fundo mudou (D2)**

Run: `git diff origin/ramon -- app/javascript/dashboard/assets/scss/_ramon-brand.scss | grep -E '^-\s*--(slate|background|surface|solid|card|border|alpha|ramon-rail|ramon-column|ramon-enviada|ramon-nao-lida:)'`
Expected: nenhuma linha (só `--ramon-nao-lida-texto` aparece removida, e só no `:root`).

- [ ] **Step 9: Lint, suíte e harness carregando**

Run: `npx eslint theme/colors.js tailwind.config.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanColumn.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadListView.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/SwimlaneBoard.vue app/javascript/dashboard/routes/dashboard/ramon/pages/Dossie.vue app/javascript/dashboard/routes/dashboard/ramon/pages/FunilConfig.vue && TZ=UTC npx vitest --no-watch --no-cache --no-coverage`
Expected: eslint sem saída; suíte verde (CSS não entra no jsdom).

Run (em outro terminal, da raiz do worktree): `npx vite --config tmp/design-harness/vite.config.mjs` e fotografar `http://localhost:6180/?s=Funil&v=Colunas` com o comando da Task 6, Step 3.
Expected: sem overlay de erro do Vite/Sass; pílula da etapa com texto mais escuro e bolinha na cor pura; ícones com traço visivelmente mais fino.

- [ ] **Step 10: Commit**

```bash
git add app/javascript/dashboard/assets/scss/_ramon-brand.scss theme/colors.js tailwind.config.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/KanbanColumn.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/LeadListView.vue app/javascript/dashboard/routes/dashboard/ramon/components/kanban/SwimlaneBoard.vue app/javascript/dashboard/routes/dashboard/ramon/pages/Dossie.vue app/javascript/dashboard/routes/dashboard/ramon/pages/FunilConfig.vue docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(design): tokens LiderHub no _ramon-brand (Geist variável, cores, movimento, traço 1,75)"
```

---

### Task 3: Kit no `ui.js` — escala de texto, raios, anel, sombras, linha de dado, `TOM` com contraste

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`SOBRESCRITO` linhas 19–20; `TOM` linhas 53–63; constantes novas num bloco "LiderHub (07/12)" depois de `RODAPE_JANELA`, linha 100)
- Modify (só se falharem no Step 3): specs que conferem classe vinda do `TOM` — candidatos (grep de `text-n-teal-11|amber-11|ruby-11|bg-n-blue-9/[0.08]` nos specs): `components-next/captain/assistant/specs/ScenariosCard.spec.js`, `routes/dashboard/captain/pages/specs/VigiaBloco.spec.js`, `routes/dashboard/captain/pages/specs/UsoCusto.spec.js`, `routes/dashboard/captain/automacoes/specs/NoPasso.spec.js`, `R/components/command/specs/LossesByThesis.spec.js`, `R/components/conversation/specs/LeadHistory.spec.js`, `R/components/kanban/specs/KanbanColumn.spec.js`, `R/components/kanban/specs/LeadCard.spec.js`, `R/components/lead/specs/ArquivosRecebidos.spec.js`, `R/components/lead/specs/LeadZapsignCard.spec.js`, `R/pages/specs/PecaPainel.spec.js` (todos sob `app/javascript/dashboard/`)

**Interfaces:**
- Consumes: Task 2 (`--ramon-sucesso-texto`, `--ramon-atencao-texto`, `--ramon-perigo-texto`; `n-brand`, `n-blue-11`).
- Produces (strings exatas; P02–P17 importam daqui, nunca repetem a classe):
  - `SOBRESCRITO = 'text-[11px] leading-4 font-semibold uppercase tracking-[0.06em]'` (era `text-[10.5px] … tracking-widest`; `TITULO` continua `${SOBRESCRITO} text-n-slate-10`).
  - `TEXTO_META = 'text-xs leading-4'` (12/16) · `TEXTO_UI = 'text-[13px] leading-5'` (13/20) · `TEXTO_NOME = 'text-sm leading-5'` (14/20) · `TEXTO_CORPO = 'text-sm leading-[22px]'` (14/22, corpo da bolha) · `TEXTO_TITULO = 'text-base leading-6 font-semibold'` (16/24/600) · `TEXTO_DESTAQUE = 'text-2xl leading-8 font-semibold tracking-[-0.01em]'` (24/32/600). Peso 400/500/600 de META/UI/NOME/CORPO quem usa escolhe (`font-medium`, `font-semibold`); 700 não se usa nestas telas. Número = `font-mono tabular-nums` (D11, sem constante nova).
  - `RAIO_MEDIO = 'rounded-[10px]'` · `RAIO_BOLHA = 'rounded-[20px]'` (os outros raios são Tailwind direto: 6 `rounded-md`, 8 `rounded-lg`, 12 `rounded-xl`, 16 `rounded-2xl`, pílula `rounded-full`).
  - `ANEL = 'ring-[1.5px] ring-n-brand shadow-[0_0_0_4px_rgba(37,99,235,.18)] dark:ring-n-blue-11 dark:shadow-[0_0_0_4px_rgba(96,165,250,.25)]'`.
  - `SOMBRA_XS = 'shadow-[0_1px_2px_rgba(16,24,40,.05)] dark:shadow-none'` · `SOMBRA_POP = 'shadow-[0_8px_24px_rgba(16,24,40,.10),0_0_0_1px_rgba(0,0,0,.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,.50),0_0_0_1px_rgba(255,255,255,.06)]'` · `SOMBRA_FLOAT = 'shadow-[0_16px_40px_rgba(16,24,40,.14)] dark:shadow-[0_16px_40px_rgba(0,0,0,.60),0_0_0_1px_rgba(255,255,255,.08)]'` · `SOMBRA_COMPOSER = 'shadow-[0_2px_8px_rgba(16,24,40,.04)] dark:shadow-none'` (moldura da caixa de resposta, P07; composer do Assistente, P18). A sombra de arraste fica só na `.ramon-drag-lift` (o `vuedraggable` recebe nome de classe, não lista de utilitários): sem `SOMBRA_DRAG`.
  - Linha chave–valor (P6, D4): `LINHA_DADO = 'mx-1 grid h-8 w-[calc(100%-8px)] grid-cols-[16px_88px_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md px-2 text-[13px] leading-5'` · `ICONE_DADO = 'size-4 text-n-slate-10'` · `ROTULO_DADO = 'truncate text-n-slate-11'` · `VALOR_DADO = 'flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-n-slate-12'`. Valor vazio por extenso em `text-n-slate-10` (P7, sem "—"); hover de linha clicável `hover:bg-n-alpha-1` (P09 decide).
  - `TOM.blue = 'bg-n-blue-9/10 dark:bg-n-blue-9/[0.16] text-n-blue-11'` · `TOM.teal = 'bg-n-teal-9/15 text-[rgb(var(--ramon-sucesso-texto))]'` · `TOM.amber = 'bg-n-amber-9/15 text-[rgb(var(--ramon-atencao-texto))]'` · `TOM.ruby = 'bg-n-ruby-9/10 text-[rgb(var(--ramon-perigo-texto))]'`. `slate`, `iris`, `verde` iguais (o `verde` já lê `--ramon-nao-lida-texto`, que mudou na Task 2).
  - `AVATAR_IA = 'rounded-[25%] bg-n-ia text-[rgb(var(--ramon-ia-robo))]'` — forma e cor do quadrado da IA (D7, D8); tamanho e robô (`i-lucide-bot`) por quem usa. O `AvatarIniciais` `tipo="ia"` (Task 4) usa esta constante; P02 (sino/notificações) e P18 importam daqui.

- [ ] **Step 1: Editar `SOBRESCRITO` e `TOM`** para as strings do Interfaces, com comentário curto no `TOM`: "texto do status com 4,5:1 sobre a tinta (prompt 5.4: teal #0F766E, amber #92400E, ruby #B4232F; escuro #2DD4BF/#FBBF24/#FF8A8F)".

- [ ] **Step 2: Acrescentar as constantes novas** do Interfaces num bloco `// ===== LiderHub (07/12/2026, prompt 5.7–5.9) =====`, cada grupo com uma linha de comentário dizendo o uso (ex.: `LINHA_DADO`: "seções ATENDIMENTO/CASO do painel do lead e painel de cliente ADVBOX"). Atualizar o comentário do topo do arquivo: o kit vale para todas as telas da frente, não só o painel do lead.

- [ ] **Step 3: Rodar a suíte e ajustar só o que vem do `TOM`**

Run: `TZ=UTC npx vitest --no-watch --no-cache --no-coverage`
Expected: falhas só em asserções `toContain('text-n-teal-11' | 'text-n-amber-11' | 'text-n-ruby-11')` (ou `bg-n-blue-9/[0.08]`) cujo elemento recebe a classe via `TOM.x` (abrir o componente e confirmar que a classe vem do `TOM`). Em cada uma, trocar a string esperada pela do token: `text-n-teal-11` → `text-[rgb(var(--ramon-sucesso-texto))]`, `text-n-amber-11` → `text-[rgb(var(--ramon-atencao-texto))]`, `text-n-ruby-11` → `text-[rgb(var(--ramon-perigo-texto))]`. Asserção de classe literal (o componente escreve `text-n-ruby-11` à mão) **não** muda: se ela falhar, o defeito é outro, parar e investigar. Nenhum `data-testid` muda.

Run de novo: `TZ=UTC npx vitest --no-watch --no-cache --no-coverage`
Expected: suíte verde.

- [ ] **Step 4: Lint**

Run: `npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js <specs alterados>`
Expected: sem saída.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js <specs alterados>
git commit -m "feat(design): kit com escala de texto, raios, anel, sombras, linha de dado e TOM com contraste"
```

---

### Task 4: `AvatarIniciais.vue` — pessoa redonda pastel, IA petróleo, integração

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/specs/AvatarIniciais.spec.js`
- Read only (não editar): `app/javascript/dashboard/components-next/avatar/Avatar.vue` (os 6 pares fixos e o `% length` ficam; este componente é o substituto ramon, montado pelos pacotes que trocam avatar: P04 lista, P05 cabeçalho, P06 bolha, P09 painel, P12 funil, P17 rastro)

**Interfaces:**
- Consumes: `corDoNome` (Task 1); `.ramon-avatar-iniciais`, `n-sunken` (Task 2); `AVATAR_IA` (Task 3); `removeEmoji` de `shared/helpers/emoji` (já existe).
- Produces: `<AvatarIniciais :nome="string" :tamanho="16|20|24|28|32|36|40|56" :tipo="'pessoa'|'ia'|'integracao'" />`
  - `nome` (String, obrigatório): nome da pessoa, ou rótulo traduzido da IA/integração (quem usa passa `t(...)`; vira o `aria-label`).
  - `tamanho` (Number, padrão 40, validador nos 8 valores). Mapa 5.9: lista 40, cabeçalho 36, painel 40, bolha 28, cartão do funil 24, responsável 20, evento 16, ligação 56; mais o **32** do mockup (`.av-32`: perfil do trilho, item do painel do sino e cabeçalho do menu da IA, que o P02 monta). O `.av-22` do catálogo não entra (nenhuma tela usa).
  - `tipo` (String, padrão `'pessoa'`, validador nos 3 valores).
  - Raiz: `<span role="img" :aria-label="nome">`; sem foto (o WhatsApp Cloud não entrega; a equipe também aparece em iniciais no mockup). Selo do WhatsApp e halo **não** são deste componente (P04 / P18 põem por fora).
  - Classes: base `inline-grid shrink-0 select-none place-items-center font-semibold leading-none tracking-[-0.01em]`; caixa por tamanho → `16: 'size-4'`, `20: 'size-5'`, `24: 'size-6'`, `28: 'size-7'`, `32: 'size-8'`, `36: 'size-9'`, `40: 'size-10'`, `56: 'size-14'`; letra da **pessoa** (`.av-*` do `base.css`; 32 e 36 = 36% do lado, como o `.av`) → `16: 'text-[8px]'`, `20: 'text-[9px]'`, `24: 'text-[10px]'`, `28: 'text-[11px]'`, `32: 'text-[11.5px]'`, `36: 'text-[13px]'`, `40: 'text-sm'`, `56: 'text-xl'`; letra da **integração** (`.av-int` = 42% do lado, arredondado a 0,5) → `16: 'text-[6.5px]'`, `20: 'text-[8.5px]'`, `24: 'text-[10px]'`, `28: 'text-[12px]'`, `32: 'text-[13.5px]'`, `36: 'text-[15px]'`, `40: 'text-[17px]'`, `56: 'text-[23.5px]'`; tipo → `pessoa: 'ramon-avatar-iniciais rounded-full'` + `style="--c: corDoNome(nome)"`; `ia: AVATAR_IA` com filho `<span class="i-lucide-bot size-[62%]" aria-hidden="true" />` e sem letras (o robô sai com traço 1,75, não o 2 do `.av-ia svg` do mockup: diferença de 0,2 px a 28, aceita); `integracao: 'rounded-[25%] bg-n-sunken text-n-slate-12'` com a 1ª letra do nome em maiúscula ("ADVBOX" → "A").
  - Avatar decorativo (ao lado do nome escrito, como nas linhas Atendente/SDR do catálogo, que levam `aria-hidden="true"`): quem usa passa `aria-hidden="true"`, que cai na raiz por fallthrough de atributo; o componente não ganha prop para isso.
  - Iniciais (regra do `mock.js` `iniciais`, endurecida): tirar emoji (`removeEmoji`); palavras = `trim().split(/\s+/)` sem as que não têm letra (`/\p{L}/u`) e sem as partículas `/^(de|da|do|das|dos|e|dr|dra|sr|sra)\.?$/i`; nenhuma → `'?'`; uma → as duas primeiras letras dela; duas ou mais → 1ª letra da primeira + 1ª letra da última; sempre maiúsculas. "Letra" = caractere `\p{L}` (ignora "(" e números).

- [ ] **Step 1: Escrever o teste** (`AvatarIniciais.spec.js`)

```js
import { mount } from '@vue/test-utils';
import AvatarIniciais from '../AvatarIniciais.vue';

const montar = props => mount(AvatarIniciais, { props });

describe('AvatarIniciais', () => {
  it('pessoa: 1ª letra da primeira e da última palavra, sem partículas nem título', () => {
    expect(montar({ nome: 'Larissa Prado' }).text()).toBe('LP');
    expect(montar({ nome: 'Maria das Graças de Souza Pereira' }).text()).toBe('MP');
    expect(montar({ nome: 'Dr. Ramon Antonio' }).text()).toBe('RA');
  });

  it('nome de uma palavra: as duas primeiras letras', () => {
    expect(montar({ nome: 'Ana' }).text()).toBe('AN');
  });

  it('ignora emoji e mostra ? quando não há letra', () => {
    expect(montar({ nome: '🙂 João Pedro' }).text()).toBe('JP');
    ['', '   ', '+55 47 99999-0000'].forEach(nome =>
      expect(montar({ nome }).text()).toBe('?')
    );
  });

  it('pessoa é redonda e leva a cor do nome em --c', () => {
    const w = montar({ nome: 'Larissa Prado' });
    expect(w.classes()).toEqual(expect.arrayContaining(['rounded-full', 'ramon-avatar-iniciais']));
    expect(w.element.style.getPropertyValue('--c')).toBe('#10B981');
  });

  it('IA é quadrada 25%, petróleo, com o robô e sem letras', () => {
    const w = montar({ nome: 'IA', tipo: 'ia' });
    expect(w.classes()).toEqual(expect.arrayContaining(['rounded-[25%]', 'bg-n-ia']));
    expect(w.classes()).not.toContain('ramon-avatar-iniciais');
    expect(w.find('.i-lucide-bot').exists()).toBe(true);
    expect(w.text()).toBe('');
  });

  it('integração é quadrada 25%, rebaixada, com a 1ª letra a 42% do lado', () => {
    const w = montar({ nome: 'ADVBOX', tipo: 'integracao' });
    expect(w.text()).toBe('A');
    expect(w.classes()).toEqual(expect.arrayContaining(['rounded-[25%]', 'bg-n-sunken']));
    const z = montar({ nome: 'ZapSign', tipo: 'integracao', tamanho: 28 });
    expect(z.text()).toBe('Z');
    expect(z.classes()).toEqual(expect.arrayContaining(['size-7', 'text-[12px]']));
    expect(z.classes()).not.toContain('text-[11px]');
  });

  it('o tamanho define a caixa e a letra (padrão 40)', () => {
    expect(montar({ nome: 'Bruno Teixeira' }).classes()).toEqual(expect.arrayContaining(['size-10', 'text-sm']));
    expect(montar({ nome: 'Bruno Teixeira', tamanho: 20 }).classes()).toEqual(expect.arrayContaining(['size-5', 'text-[9px]']));
  });

  it('é uma imagem acessível com o nome', () => {
    const w = montar({ nome: 'Tereza Bittencourt' });
    expect(w.attributes('role')).toBe('img');
    expect(w.attributes('aria-label')).toBe('Tereza Bittencourt');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/AvatarIniciais.spec.js`
Expected: FAIL (`Failed to resolve import "../AvatarIniciais.vue"`).

- [ ] **Step 3: Implementar `AvatarIniciais.vue`** (`<script setup>`, props com validador, um `computed` para as iniciais e um para as classes; mapas de caixa, de letra da pessoa, de letra da integração e de tipo como constantes do arquivo, valores do Interfaces). Sem `emit`, sem i18n.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/AvatarIniciais.spec.js && npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue app/javascript/dashboard/routes/dashboard/ramon/components/specs/AvatarIniciais.spec.js`
Expected: 8 passed; eslint sem saída.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue app/javascript/dashboard/routes/dashboard/ramon/components/specs/AvatarIniciais.spec.js
git commit -m "feat(design): AvatarIniciais (pessoa redonda pastel, IA petróleo, integração quadrada)"
```

---

### Task 5: Story do kit + `regras-de-design.md`

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/KitLiderhub.story.vue`
- Modify: `docs/regras-de-design.md`

**Interfaces:**
- Consumes: Tasks 2, 3 e 4 (constantes do `ui.js`, classes do SCSS, `AvatarIniciais`).
- Produces: story `KitLiderhub`, Variant `componentes` (largura 720 = metade do catálogo), que os pacotes seguintes estendem quando criarem peças do catálogo; `docs/regras-de-design.md` com a escala e as decisões (a lei do checklist de cada tela).

- [ ] **Step 1: Escrever a story** — `<Story title="Ramon/Kit LiderHub">` com uma `<Variant title="componentes">`; raiz `w-[720px] bg-n-background px-6 pb-10 pt-2 font-sans text-n-slate-12` (a `histoire.scss` põe Inter no `body`: o `font-sans` garante a Geist). Cada bloco = título `text-sm font-semibold mt-7 mb-2.5` + vitrine `flex flex-wrap items-center gap-2.5 rounded-xl border border-n-weak bg-n-surface-2 p-4` (a `.vitrine` do `_componentes.html`). Blocos, nesta ordem e com estes dados fictícios do catálogo:
  1. **Tipografia:** `SOBRESCRITO` "Atendimento" em `text-n-slate-10`; `TEXTO_META` "14:02" em `font-mono tabular-nums` + "Auxílio-acidente · Joinville"; `TEXTO_UI` "Mandei a foto da CAT agora há pouco"; `TEXTO_NOME font-semibold` "Rosana Becker"; `TEXTO_CORPO` "Boa tarde! Tem novidade do meu processo?"; `TEXTO_TITULO` "Funil"; `TEXTO_DESTAQUE` "Aprender com feedback". Linha **Pesos**: a palavra "Atendimento" três vezes, em `font-normal`, `font-460` e `font-medium`, cada uma com `ref`; no `onMounted`, depois de `await document.fonts.ready`, mostrar ao lado a largura medida (`getBoundingClientRect().width`, 1 casa) de cada uma, em `font-mono text-xs text-n-slate-11` ("400 · 92,4 px").
  2. **Etiquetas e status** (mesma ordem da vitrine "Chips, etiquetas, status" do catálogo):
     - as 9 etapas (Novo #737373, Qualificação #0EA5E9, Proposta #F59E0B, Assinatura #8B5CF6, Última chance #F97316, Fechado #14B8A6, Documentos #D946EF, Jurídico #0F766E, Perdido #E5484D) como **chip neutro com bolinha** (D5 = bolinha, `.chip-etapa` do `base.css`: fundo `--rh-sunken`, texto `--rh-text-2`; **nunca** a pílula tingida): `inline-flex h-5 items-center gap-[5px] rounded-md bg-n-sunken px-1.5 text-xs font-medium text-n-slate-11` + `style="--stage: <hex>"` + bolinha `ramon-stage-dot size-1.5 shrink-0 rounded-full`. Classe escrita na story de propósito: a constante `CHIP_ETAPA` nasce no P04 (Global Constraints), que troca esta linha pela constante;
     - as 5 etiquetas do catálogo (BPC/LOAS #0EA5E9, cliente ativo #14B8A6, urgente #F59E0B, prescrição #E5484D, perícia #8B5CF6) como **etiqueta tingida** (`.tag`): `ramon-stage-pill inline-flex h-5 items-center gap-[5px] rounded-md px-1.5 text-xs font-medium` + `--stage` + a mesma bolinha;
     - selos de não lidas `CHIP` + `TOM.verde` com "2" e "9+" (`font-mono tabular-nums`);
     - `CHIP` + `TOM.slate|blue|teal|amber|ruby` com "Neutro", "Ação", "Ganho", "Atenção", "Atrasado" (não estão no catálogo: é a prova de contraste do `TOM` novo).
     A cor da etapa vem do banco; aqui é dado de exemplo da story.
  3. **Avatares:** `AvatarIniciais` 16 "Larissa Prado", 20 "Bruno Teixeira", 24 "Marcos Hoffmann", 28 "Tereza Bittencourt", 36 "Valdir Schmitz", 40 "Rosana Becker", 56 "Osmar Pereira", IA 20 e 28 (`nome="IA"`), integração 20 "ADVBOX" e 28 "ZapSign".
  4. **Linha de dado** (vitrine sem padding, `w-[340px]`, `py-3`): `SOBRESCRITO` "Atendimento" com `px-4 pb-1`; linhas `LINHA_DADO` com ícone `ICONE_DADO` (`i-lucide-ticket`, `i-lucide-users`, `i-lucide-signal`, `i-lucide-scale`, `i-lucide-calendar-x`), rótulo `ROTULO_DADO` e valor `VALOR_DADO`: Protocolo "#212" (mono), Time "Comercial", Prioridade "Sem prioridade" (`text-n-slate-10`, linha com `ramon-flash`), Tese "Auxílio-acidente", DCB "14/03/2025" (mono).
  5. **Raios, sombras, anel, arraste:** quadrados 56 com `RAIO_MEDIO` e `RAIO_BOLHA`; cartões `CARTAO` com `SOMBRA_XS`, `SOMBRA_POP`, `SOMBRA_FLOAT`, `SOMBRA_COMPOSER`; um botão com `ANEL`; um cartão com `ramon-drag-lift`.
  6. **Camadas (apelidos, sem valor novo):** amostras `size-10 rounded-[10px] border border-n-weak` em `bg-n-canvas`, `bg-n-sunken`, `bg-n-selected`, `bg-n-ia`, `bg-n-whats`, cada uma com o nome em `font-mono text-[11px] text-n-slate-11`.

- [ ] **Step 2: Lint da story**

Run: `npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/KitLiderhub.story.vue`
Expected: sem saída.

- [ ] **Step 3: Print da story e aceite contra o catálogo** — com o harness no ar (Task 6, Step 3, função `foto`): `foto 6180 depois KitLiderhub componentes light 720 2600`, `… dark …` e um terceiro com `--force-prefers-reduced-motion` (sufixo `reduzido`). Abrir os PNG com Read e conferir, lado a lado com a metade correspondente de `_componentes-claro-escuro.png` (claro x 0–720, escuro x 720–1440; vitrines "Chips, etiquetas, status" ≈ y 1255–1610, "Avatares" ≈ y 1660–1770, "Painel do lead" ≈ y 2500–3200, medir no PNG):
  - [ ] etapas: chip neutro (#EFEFEF / #282828, texto #666 / #AAA), altura 20, raio 6, bolinha 6 na cor pura da etapa: igual à 1ª linha da vitrine do catálogo;
  - [ ] etiquetas: altura 20, raio 6, bolinha 6 na cor pura, texto escuro do matiz; no escuro, fundo 20% e texto claro;
  - [ ] não lidas "2" e "9+": número #006B57 no claro, #25D366 no escuro;
  - [ ] avatares: mesmas cores e iniciais do catálogo para os mesmos nomes (LP verde-esmeralda, BT âmbar, MH céu, TB e VS violeta, RB e OP céu); IA quadrada petróleo com robô verde-água; ADVBOX/ZapSign quadrados cinza com a letra maior que a da pessoa do mesmo tamanho. Ausências aceitas (anotar no `comparar.html`): `.av-22` "Camila Rocha" (nenhuma tela usa), o 40 "Assistente" com `sparkles` (P18, referência futura), selo do WhatsApp e halo (P04 / P18 põem por fora);
  - [ ] linha de dado: 32 de altura, ícone 16, rótulo em cinza na coluna de 88, valor alinhado; "Sem prioridade" em cinza claro;
  - [ ] **peso:** as três larguras da linha Pesos são diferentes e crescem (400 < 460 < 500). Iguais 460 = 500 → a Geist não carregou variável: não seguir;
  - [ ] camadas: canvas branco/#121212, sunken #EFEFEF/#282828, selected ≈ #F2F2F2/≈ #232323, IA #0B5560/#0E6B73, whats #25D366;
  - [ ] reduzido: o cartão `ramon-drag-lift` sem inclinação, sombra mantida;
  - [ ] contraste ≥ 4,5:1 (checador do DevTools, abrindo a mesma URL no Chrome, nos dois temas) em: texto de cada etiqueta, cada `TOM`, iniciais de cada avatar, número "2" da não lida, rótulos e valores da linha de dado.

- [ ] **Step 4: Atualizar `docs/regras-de-design.md`**
  - Topo: "Tokens LiderHub (07/12/2026): `_ramon-brand.scss` (variáveis `--ramon-*`), `theme/colors.js` (`n-canvas`, `n-sunken`, `n-selected`, `n-ia`, `n-whats`) e constantes do `ui.js`; fonte da lei: spec `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md`".
  - **Cor:** "Status com texto escurecido do mesmo matiz (`TOM`: 4,5:1 sobre a tinta)"; "Etiqueta ou etapa com cor do banco: `.ramon-stage-pill` (fundo 12%, bolinha pura, texto 50% preto; escuro 20% e 55% branco)"; "Azul nunca como decoração (barra de progresso usa a cor da etapa; a IA é petróleo, `n-ia`, só na identidade dela)".
  - **Texto:** substituir a linha do `slate-10` por "**Hub:** `slate-10` (#767676 / #888) só sobre branco/surface/cartão/canvas; sobre `n-sunken`, `n-selected`, coluna do funil ou campo cinza, usar `slate-11`"; acrescentar "Tamanhos só da escala 11 · 12 · 13 · 14 · 16 · 24 (`SOBRESCRITO`, `TEXTO_META`, `TEXTO_UI`, `TEXTO_NOME`/`TEXTO_CORPO`, `TEXTO_TITULO`, `TEXTO_DESTAQUE`); hierarquia por peso 400/500/600 e cinza; nada de `text-[10.5px]`, `[12.5px]`, `[15px]`" e "Vazio escrito em cinza por extenso ('Sem valor', 'Sem atendente'), nunca '—'".
  - **Espaço:** trocar a 1ª linha por "Espaços da escala 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 (Tailwind 1 · 1.5 · 2 · 3 · 4 · 5 · 6 · 8). 6 só ícone→texto dentro de chip ou botão; 12 = padding de linha da lista, cartão do funil, cabeçalho e lateral do painel; 20 só em bolha de duas linhas e em janela."; acrescentar "Raios: 6 chip/aba, 8 botão/campo/item de menu, 10 avatar quadrado e bloco de ícone (`RAIO_MEDIO`), 12 cartão/coluna/popover, 16 cartão grande, 20 bolha (`RAIO_BOLHA`), pílula"; "Linha chave–valor = `LINHA_DADO` (ícone 16 + rótulo 13 cinza + valor 13, linha 32, sem divisor)".
  - Seção nova **Sombra e movimento:** "Sombra só no que flutua (`SOMBRA_XS` em repouso; `SOMBRA_POP`/`SOMBRA_FLOAT` e `.ramon-drag-lift` só em flutuante; no escuro, camada mais clara + borda)"; "Movimento pelos tokens `--ramon-dur-*`/`--ramon-ease-*`: número muda seco, entrada 100–220 ms com ease-out, reflow 340 ms, saída só opacidade, nada quica, nunca `transition-all` em linha de lista"; "`prefers-reduced-motion` respeitado (bloco do `_ramon-brand.scss`)"; "Estado vazio: ícone num círculo de 40 + título 14/600 + uma frase 12–13".
  - **Avatar:** "Pessoa = círculo; IA e integração = quadrado 25%. Iniciais pastel por nome: `AvatarIniciais` (nunca os pares fixos do `Avatar.vue`). Ícones Lucide com traço 1,75".
  - Seção nova **Decisões do visual LiderHub (D1–D24)**: copiar a tabela da seção 5.1 do spec (colunas #, Decisão, Valor que vale, Origem) **sem mudar o texto**, com a frase do spec: "as decisões não viram chave de configuração; rever uma ★ é decisão nova, com print".
  - A regra de números (Geist Mono, D11) **não muda**.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/KitLiderhub.story.vue docs/regras-de-design.md
git commit -m "docs(design): regras de design com escala, contraste e D1–D24 + story do kit LiderHub"
```

---

### Task 6: Página comparar do pacote A, revisão, PR, smoke e deploy

**Files:**
- Add (se `origin/ramon` ainda não tem): `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md`, `docs/superpowers/specs/2026-12-07-visual-liderhub/` (mockup, prompt-v7, harness), `docs/superpowers/plans/2026-12-07-visual-*.md` (este e os que já existirem), glossário em `CONTEXT.md` (diff do checkout principal)
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\A-fundacao\` (`comparar.html` + PNGs)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, próxima letra livre)

**Interfaces:**
- Consumes: tudo acima.
- Produces: PR `feat(design): tokens LiderHub` mergeado; pacote A aprovado e no ar; P02–P17 partem dele.

- [ ] **Step 1: Docs da frente no PR** — se `git -C ../ramon-hub ls-tree origin/ramon docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` vier vazio: copiar do checkout principal o spec, a pasta `2026-12-07-visual-liderhub/` e os planos `2026-12-07-visual-*.md`; `git -C ../ramon-hub diff CONTEXT.md | git apply`; conferir que o mockup só traz dados fictícios (etiqueta "Dados de exemplo"; nome real só "Eduardo Schlata").

```bash
git add docs/superpowers/specs/2026-12-07-visual-liderhub-design.md docs/superpowers/specs/2026-12-07-visual-liderhub docs/superpowers/plans/2026-12-07-visual-*.md CONTEXT.md
git commit -m "docs(design): spec, mockup, prompt v7 e planos do visual LiderHub"
```

- [ ] **Step 2: Worktree "antes"** (nunca `git checkout origin/ramon -- arquivos` com edição não commitada):

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git worktree add --detach ../ramon-hub-wt-antes origin/ramon
cd ../ramon-hub-wt-antes && npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
mkdir -p tmp/design-harness && cp ../ramon-hub-wt-p01-tokens/tmp/design-harness/* tmp/design-harness/
npx vite --config tmp/design-harness/vite.config.mjs --port 6181   # deixar no ar
```

(no worktree do PR, em outro terminal: `npx vite --config tmp/design-harness/vite.config.mjs`, porta 6180)

- [ ] **Step 3: Prints antes e depois** (Git Bash; mesmo Chrome headless do spec §8.2, `--virtual-time-budget=20000`, saída com caminho absoluto):

```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
OUT="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/A-fundacao"
mkdir -p "$OUT"
foto() { # porta prefixo story variant tema largura altura [flag extra]
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="C:/Users/dudsl/AppData/Local/Temp/chrome-p01" \
    --window-size=$6,$7 --virtual-time-budget=20000 $8 \
    --screenshot="$OUT/$2-$3-$5$9.png" "http://localhost:$1/?s=$3&v=$4&tema=$5"
}
for t in light dark; do
  for p in "6181 antes" "6180 depois"; do
    set -- $p
    foto $1 $2 LeadPanelBody Resumo $t 1440 900
    foto $1 $2 Funil Colunas $t 1440 900
    foto $1 $2 CentroComando Centro $t 1440 900
    foto $1 $2 ConversasContatos Conversas $t 1440 900
  done
  foto 6180 depois KitLiderhub componentes $t 720 2600
done
foto 6180 depois KitLiderhub componentes light 720 2600 --force-prefers-reduced-motion -reduzido
```

Abrir cada PNG com Read. Expected "antes × depois" nas 4 telas amplas: **nada mudou de lugar** (mesmas caixas, mesmas alturas, mesmos fundos); só as diferenças aceitas das Global Constraints (peso da fonte, traço dos ícones, sobrescritos 11 px, cores de texto de status, pílula de etapa com bolinha pura, não lida mais escura). Qualquer outra diferença = parar e achar a causa.

- [ ] **Step 4: Montar `comparar.html`** em `$OUT`: uma tabela por tema (primeiro claro, depois escuro), uma linha por estado, colunas **antes | depois | mockup**. Linhas: `kit (catálogo)` (antes = "não existia"; mockup = recortes das vitrines de `../_componentes-claro-escuro.png` por `div` com `overflow:hidden` e `img` com `margin` negativa, sem editar o PNG), `painel do lead · Resumo` (mockup = `../conversas-comercial-<claro|escuro>.png`), `funil · Colunas` (mockup = `../funil-<claro|escuro>.png`), `Centro de Comando` (mockup = "sem tela no mockup"), `conversas` (mockup = `../conversas-comercial-<claro|escuro>.png`; os prints do hub usam `light`/`dark` no nome, os do mockup `claro`/`escuro`), `reduced-motion (kit)`. Embaixo, a lista "Aceite contra os prints · Tokens (PR 1)" (Step 6) marcada e as diferenças aceitas.

- [ ] **Step 5: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub + `docs/regras-de-design.md` + este plano; Spec: spec §5.1/§7/§12 e prompt §5, §9 "PR 1"). Corrigir o que for confirmado (`fix(design): …`), rodar de novo a suíte e os prints afetados.

- [ ] **Step 6: Push e PR** — `git push -u origin feat/visual-p01-tokens` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(design): tokens LiderHub`; corpo com `mattpocock-skills:pr`, contendo: o que entra (três lugares, `corDoNome`, `AvatarIniciais`, traço 1,75), o mapa token do prompt → hub (variáveis, apelidos, constantes) e o que fica fora (ligação, scrim, degradê e `--rh-fs-32`: referência futura, P18; `n-badge` do sino: P02; cores dos nós: P16; `SOMBRA_COMPOSER` **entra** aqui), as diferenças visuais aceitas, o caminho do `comparar.html`, e o aceite marcado:
  - [ ] toda variável da seção 5 que o hub usa existe em `:root` **e** `.dark` com o valor da tabela (as de referência futura listadas como fora);
  - [ ] `--slate-10/11` sem mudança e camadas iguais às de hoje (saída vazia do Task 2, Step 8);
  - [ ] sem `--rh-accent-disabled` (primário desabilitado = `opacity-50`);
  - [ ] Geist variável: `font-weight: 460` renderiza 460 (larguras 400 < 460 < 500 na story; no DevTools, Rendered Fonts = Geist);
  - [ ] nenhum texto tocado abaixo de 4,5:1 nos dois temas;
  - [ ] `prefers-reduced-motion` desliga deslocamento, escala e inclinação (print `-reduzido`).
  CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 7: Aprovação do pacote A** — mandar ao Eduardo o caminho clicável `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\A-fundacao\comparar.html` e esperar o "aprovado". Com o OK e o CI verde: merge (squash).

- [ ] **Step 8: Smoke no consolidado** — seção `## <próxima letra livre>. Tokens LiderHub, fundação (P01, PR #<n> — pacote A, sem migração)`. Roteiro em bloco, primeiro claro, depois escuro (Perfil → Aparência):
  1. Abrir uma conversa do Comercial: o texto não está em Courier/Times; o corpo parece um pouco mais leve que antes; ícones do trilho e do menu com traço mais fino.
  2. Painel do lead: títulos de seção (ATENDIMENTO, CASO…) em caixa alta pequena, legíveis; nada mudou de lugar.
  3. Funil: pílula de cada etapa com bolinha na cor da etapa e texto escuro legível (Proposta âmbar incluída); colunas, cartões e botões nos mesmos lugares.
  4. Centro de Comando: chips verdes/âmbar/vermelhos com texto mais escuro e legível; layout igual.
  5. Lista de conversas: contador de não lidas verde com número mais escuro (claro); nada mudou de lugar.
  6. Selecionar um trecho de texto: o fundo da seleção é azul claro.
  7. (DevTools, opcional) inspecionar um texto com `font-460`: Computed → Rendered Fonts = "Geist"; trocar para 460 e para 500 muda a espessura.
  8. Windows com "Mostrar animações" desligado (Configurações → Acessibilidade → Efeitos visuais): o hub abre normal, spinners giram mais devagar.

- [ ] **Step 9: Deploy do pacote A (comando para o Eduardo rodar com `!`)** — sem migração, sem env nova:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Expected: a revisão impressa = o squash do PR. Depois de ~2 min: `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Então o Eduardo roda o smoke do Step 8. Registrar no consolidado o que subiu (squash, VPS web+worker, sem migração).

- [ ] **Step 10: Limpar** — depois do merge e do deploy: `git worktree remove ../ramon-hub-wt-antes` e `git worktree remove ../ramon-hub-wt-p01-tokens`.
