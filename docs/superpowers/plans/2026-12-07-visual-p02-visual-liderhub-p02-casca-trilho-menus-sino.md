# Visual LiderHub · P02 · Casca (trilho, menus, sino no trilho, painel de notificações, abas da Intranet) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A casca do hub (trilho WorldRail, menu de Conversas, menu e abas da Intranet) ganha a pele do mockup aprovado, e o sino sai da faixa de 40 do topo e vai para o trilho, acima do perfil, com o painel de notificações novo (360, à direita do trilho, preso embaixo).

**Architecture:** Só front, sem mudar estrutura nem fundos (D2). A regra do sino que tem lógica (tipo → visual, Hoje/Ontem, hora) fica num módulo puro `R/helpers/notificacoes.js` com duas funções; o `SinoNotificacoes.vue` só desenha e mantém os mesmos dados e ações de hoje. A pele do item de menu vira constantes do kit (`ui.js`) usadas pelos dois menus (Conversas e Intranet), para a mesma peça ter as mesmas medidas. Ícones de canal e monogramas de time ficam em `R/helpers/menuConversas.js` (o helper ramon que o `Sidebar.vue` já usa).

**Tech Stack:** Vue 3 `<script setup>`, Tailwind 3.4 (variante `group-[.active]:`), Vuex, vue-i18n, Vitest + @vue/test-utils, date-fns.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§2, §5 D2/D7/D8/D12/D15/D21, respostas 10 e 13, decisão menor a, §6 linha "Casca", §8). Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.0 itens 1–4 e 4b, §6.1.1, §5.1–5.3, §9 PR 2 (só a pele do menu e do trilho) e PR 7a, aceites "Aceite do sino" e "Casca da Intranet (PR 7a)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/` (`base.css` blocos "Trilho", "Menu de Conversas", "Menu da Intranet", "Abas da página", "Sino de notificações no trilho"; `conversas.html#notificacoes`; `funil.html`). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em toda task com lógica), `mattpocock-skills:codebase-design` (as costuras são `notificacoes.js`, `menuConversas.js` e as constantes do kit; nenhum componente decide o visual do sino), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR. Pacote de aprovação **B · Casca** (só este PR).

**Costuras de teste (combinadas aqui, `tdd`):**
- `agruparNotificacoes` / `visualDaNotificacao` / `trechosDoTitulo` (`notificacoes.js`): pega a regra tipo → visual, Hoje/Ontem/Anteriores, a hora e quais trechos do título são nomes (negrito); não pega cor nem medida.
- `SinoNotificacoes.vue` pelo DOM (test-utils): pega aria, abrir/fechar, Esc, contagem, ponto de não lida e as ações de hoje; não pega posição na tela (print).
- `iconeDoCanal` / `monogramasDosTimes` (`menuConversas.js`): pega a regra; o desenho é print.
- `WorldRail.vue`, `IntranetSidebar.vue`, `AbasIntranet.vue` pelo DOM: ordem sino → perfil, estado ativo sem iris, seções recolhíveis, faixa sem sino.
- Specs do Chatwoot (`SidebarGroupLeaf`, `SidebarSubGroup`, `ChannelLeaf`) atualizados: o contador continua com "99+"; o zero **passa a aparecer** (prompt §6.1.1 "Zeros aparecem") e só some quando o item não é contado (`badgeCount` nulo).
- Medida, cor e tipografia: **print** no design-harness contra o print do mockup (claro e escuro).

## Global Constraints

- Branch `ramon`; worktree próprio a partir de `origin/ramon` (`git worktree add ../ramon-hub-wt-p02-casca origin/ramon -b feat/visual-p02-casca`); no worktree: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install` (junção de `node_modules` quebra o vitest; o checkout principal tem `node_modules`, o worktree novo não). **Depende do P01 mergeado** (`git log origin/ramon --oneline --grep "tokens LiderHub"` não vazio antes da Task 1).
- Testes (Git Bash, raiz do worktree): `TZ=UTC npx vitest run <arquivo>`; tudo: `pnpm test` (já roda com `TZ=UTC`; testes de data usam `new Date(ano, mês, dia, h, min)` local, nunca string ISO). Lint: `npx eslint <arquivos>`. Sem Ruby, sem migração e sem `schema.rb` neste PR (backend: false; `rubocop-vps` não se aplica). Nenhum arquivo de `enterprise/` tem par com os tocados aqui (conferido: `git ls-tree -r origin/ramon enterprise/` só tem o mailer de notificação, que não muda).
- **D2 (Eduardo, 06/12):** nenhum componente troca a classe de fundo. Ficam: trilho `.ramon-rail` (#FAFAFA / #121212), menu de Conversas `bg-n-background` (branco / #121212), menu e abas da Intranet `bg-n-solid-1` (branco / #1C1C1C), `<main>` `bg-n-surface-1`. Texto `slate-10/11/12` sem troca.
- Larguras: trilho **78** (`w-[78px]`, já); menu de Conversas **200** (`Sidebar.vue`, já; redimensionável como hoje); menu da Intranet **200** (hoje 220 → `w-[200px]`).
- Mapa de tokens usados aqui (prompt §5): `--rh-text-1` = `text-n-slate-12`; `--rh-text-2` = `text-n-slate-11`; `--rh-text-3` = `text-n-slate-10`; `--rh-icon` = `text-n-slate-10`; `--rh-icon-strong` = `text-n-slate-12`; `--rh-selected` = `bg-n-alpha-2`; `--rh-hover` = `bg-n-alpha-1`, e **sobre camada #121212** (trilho, menu de Conversas) `bg-n-alpha-1 dark:bg-n-alpha-3` (≈ #1E1E1E; o `alpha-1` escuro sobre #121212 dá #272727, mais claro que o selecionado #232323); `--rh-border` = `border-n-weak`; `--rh-pop` = `bg-n-solid-2`; `--rh-sunken` = `bg-n-sunken` (P01); `--rh-ia` = `bg-n-ia` (P01); `--rh-accent-text` = `text-n-blue-11`; `--rh-unread-fg` = `rgb(var(--ramon-nao-lida-texto))` (#006B57 / #25D366 depois do P01); `--rh-badge-bg` = **#DC2626 nos dois temas** → `n-badge` (este PR); `--rh-badge-fg` = `text-white`.
- Tipografia (Geist; número em Geist Mono `font-mono tabular-nums`, D11): item de menu **13/20 500**; contador do menu **12/16 500 mono** (D15 = número simples, ativo em **600** e `text-n-slate-12`; **zeros aparecem** nos itens contados, prompt §6.1.1; o número é o de não lidas que o hub já conta, não o total do mockup); título de grupo **12/16 500** `text-n-slate-10`, caixa normal; título "Intranet" **16/24 600**; aba da página **13/20 500** (`text-n-slate-11`), ativa **600** `text-n-slate-12`; rótulo do trilho **10/16 600 caps, tracking .06em, `text-n-slate-11`** (resposta 13); notificação: título do painel 14/600, "N não lidas" 12, grupo 11/16 600 caps .06em, título do item 13/18, meta 12/16, hora 11/16 mono.
- Ícones Lucide (`i-lucide-*`), traço 1,75 (P01). Tamanhos: trilho mundos **22**, externos **18**, "+" **16**, sino **18**; menu **16**; chevron do grupo **12**; painel do sino: visual **32**, ícone dentro **16**; rodapé seta **14**.
- Raios: item de menu e de notificação 8 (`rounded-lg`); botão do trilho 12 (`rounded-xl`); sino **10** (`RAIO_MEDIO` do P01 = `rounded-[10px]`); popover 12 (`rounded-xl`); título de grupo 6 (`rounded-md`).
- **Sino (pergunta 10, 07/12; decisão menor a, 07/12 = vermelho cheio):** botão 40×40, `mt-auto`, 8 até o perfil (gap 4 + `mt-1`); contador pílula h 16, min-w 16, padding 0 4, a 4 do topo e 23 da esquerda, `bg-n-badge` + branco 10/16 600 mono, anel 2 px na cor do trilho, "99+" acima de 99, escondido no zero. `aria-label` "Notificações: N não lidas", `aria-haspopup="dialog"`, `aria-expanded`. **Não implementar** a faixa no topo (`#sino-faixa`, `p10-*`).
- **Painel do sino (4b):** `fixed`, `left` 86 (78 + 8), `bottom` 12, largura **360**, altura máx. `100vh − 24`; cabeçalho **48**; rodapé **44**; item padding 10 12, gap 12, margem lateral 4; grupos "Hoje" / "Ontem" (e "Anteriores" para o resto, decisão deste plano); ponto de não lida **8** em `--rh-unread-fg` (D12, não mais `bg-n-blue-9`); título 13/18 em 2 linhas, peso 400, com os **nomes em negrito** (não lida `text-n-slate-12` + nomes 600; lida `text-n-slate-11` + nomes 500; prompt 4b); mesmos dados e ações de hoje (título, corpo, quando, destino, PATCH por id, `readAll`, "Ver todas" → `inbox_view`); toast de 6 s mantido, agora `bottom-3` ao lado do trilho.
- Foco de teclado (`--rh-ring`, P01 `ANEL`) em todo item clicável da casca: constante `FOCO_ANEL` (Task 2) = o `ANEL` do P01 com prefixo `focus-visible:` em cada classe + `focus-visible:outline-none`. Nunca o `ring-n-brand` sozinho (sem o halo de 4 px e sem a variante escura).
- Constantes de pele da casca em `ui.js` com o sufixo **`_LATERAL`** (`ITEM_LATERAL`, `ITEM_LATERAL_INATIVO`, `ITEM_LATERAL_ATIVO`, `ICONE_LATERAL`, `TITULO_GRUPO_LATERAL`): o P05 cria `ITEM_POP` para o item de **menu flutuante** (outra peça, outras medidas), e o nome não pode colidir.
- i18n: nada de string solta; front em `app/javascript/dashboard/i18n/locale/en/ramon.json` **e** `pt_BR/ramon.json` (`RAMON.*`; a tela roda em pt_BR; o `ramon.json` do fork tem o pt_BR mantido à mão, como nos PRs #379–#389). Rótulos do menu não mudam de nome (itens reais, "Canais" = `SIDEBAR.CHANNELS`).
- Arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (Task 7 junta as linhas). Preservar `data-testid` (`sino`, `sino-contagem`, `sino-painel`, `sino-marcar-todas`, `sino-item`, `sino-ver-todas`, `sino-toast`) e `data-test-id="sidebar-unread-badge"`.
- Eventos custom camelCase; Conventional Commits (`feat(casca): …`); repo público: story e testes só com nomes fictícios do mockup (o único nome real é "Eduardo Schlata").
- D-decisões não viram chave de configuração: implementar só o valor escolhido.

## Review Focus

1. **Celular (< 768 px, o trilho é `hidden md:flex`)** → hoje o sino aparece no celular (faixa de 40); com ele no trilho, sumiria (e o toast de 6 s junto, porque mora dentro do trilho). "Modo celular" está fora da frente (spec §11), então só se evita a regressão: o drawer do menu (Conversas e Intranet) traz o atalho "Notificações", que abre `inbox_view`. O toast no celular fica de fora (listado no PR). Teste na Task 6 (`IntranetSidebar`) e conferência no print a 390 na Task 5 (`Sidebar.vue`).
2. **Tema escuro sobre #121212** → o hover do item não pode ficar mais claro que o item ativo. Esperado: item inativo do trilho e do menu de Conversas com `dark:hover:bg-n-alpha-3`; na Intranet (#1C1C1C) só `hover:bg-n-alpha-1`. Testes nas Tasks 3 e 4.
3. **Notificação incompleta** (sem `last_activity_at` nem `created_at`; menção sem `secondary_actor.sender`; `notification_type` que o hub criar depois; título sem nenhum nome conhecido ou com caractere de regex no nome) → o painel abre igual: item em "Anteriores" sem hora, visual cai no ícone neutro, título inteiro sem negrito. Testes na Task 1.
4. **Contagens nos extremos** → sino: 120 mostra "99+" e "Notificações: 120 não lidas" no `aria-label`; 0 esconde o contador e o "N não lidas" e desabilita "Marcar todas como lidas" (Task 2). Menu: 0 aparece como "0" (prompt §6.1.1), mas item sem contagem (Menções, Participantes, Não atendidas, Pastas) ou conta com o recurso `conversation_unread_counts` desligado **não** mostra um "0" falso (`badgeCount` nulo). Testes nas Tasks 4 e 5.
5. **Seção da Intranet recolhida com a página dentro** → navegar para uma rota dessa seção (pelo atalho, pelo sino) reabre a seção, para o item ativo não ficar escondido. Teste na Task 6.

---

## Antes da Task 1 (preparo do worktree e do harness)

- [ ] No worktree (Global Constraints), confirme o P01 em `origin/ramon` e leia o **Interfaces** do plano P01 (`docs/superpowers/plans/2026-12-07-visual-p01-visual-liderhub-p01-tokens-e-kit.md`). Este plano consome do P01, **pelos nomes do P01**: `SOBRESCRITO` (11/16 600 caps .06em), `RAIO_MEDIO` (`rounded-[10px]`), `SOMBRA_POP` (`--rh-shadow-pop`), `ANEL` (`--rh-ring`), `TOM` com o contraste corrigido (`amber`, `teal`, `ruby` lendo `--ramon-*-texto`), as cores `n-sunken` e `n-ia`, `AvatarIniciais.vue` (`:nome`, `:tamanho="32"`, `tipo="pessoa"|"ia"`) e `--ramon-nao-lida-texto` claro = #006B57. **`CONTADOR_MENU` não é do P01** (P01, Global Constraints: "nasce no P02"): a Task 4 cria. Se o P01 mergeado não tiver uma das peças acima, pare e confira com o autor do P01 antes de recriar (nada de duplicar com outro nome).
- [ ] Harness: copie `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/` (se a pasta do spec não estiver no worktree, copie do checkout principal). Em `tmp/design-harness/main.js` **e** na cópia do spec, troque o `RouterLink` falso para desenhar um `<a>` quando não for `custom` — hoje ele devolve só o slot e as classes do `<router-link>` (trilho, menus, abas) somem do print:
  ```js
  const Link = defineComponent({ props: ['to', 'custom'], setup: (p, { slots }) => () =>
    p.custom ? slots.default?.({ navigate() {}, href: '#', isActive: false }) : h('a', { href: '#' }, slots.default?.()) });
  ```
  A troca na cópia do spec (`docs/superpowers/specs/2026-12-07-visual-liderhub/harness/main.js`) entra no commit da Task 3.
- [ ] "Antes": `git worktree add --detach ../ramon-hub-wt-p02-antes origin/ramon` e, nele, `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + a mesma cópia do harness com o `Link` corrigido (nunca `git checkout origin/ramon -- arquivos` com edição não commitada).

---

### Task 1: Regras do painel do sino (`notificacoes.js`)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/notificacoes.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/notificacoes.spec.js`

**Interfaces:**
- Consumes: formato da notificação de `notifications/getNotifications` (`notification_type`, `primary_actor_type`, `secondary_actor`, `last_activity_at`/`created_at` em **segundos**, `read_at`).
- Produces:
  - `visualDaNotificacao(n) -> { tipo: 'pessoa', nome: string } | { tipo: 'ia' } | { tipo: 'icone', icone: string, tom: 'neutro' | 'alerta' | 'perigo' | 'ok' }`
  - `agruparNotificacoes(lista, agora = new Date()) -> Array<{ chave: 'hoje' | 'ontem' | 'anteriores', itens: Array<{ notificacao, visual, hora: string, trechos }> }>` — ordem por `last_activity_at || created_at` decrescente; grupo vazio não aparece; `hora` = `HH:mm` em Hoje e Ontem, `dd/MM` em Anteriores, `''` sem data; `trechos` = `trechosDoTitulo(notificacao)`.
  - `trechosDoTitulo(n) -> Array<{ texto: string, nome: boolean }>` — o título de hoje (`push_message_title || meta.label || ''`, a mesma regra do `titulo(n)` do `SinoNotificacoes.vue`, que passa a morar aqui como `tituloDaNotificacao(n)`) cortado nos nomes conhecidos: `secondary_actor.sender.name` (quem mencionou), `primary_actor.meta.sender.name` (contato da conversa) e `primary_actor.name` (lead). Nomes vazios saem; nome com caractere de regex é escapado; sem nome achado → um trecho só com `nome: false`. É o que dá o negrito dos nomes do mockup (`.notif-t b`).

Mapa tipo → visual (prompt 4b; ícones do mockup `conversas.html#notificacoes`; o PR lista este mapa para o Eduardo conferir no print):

| `notification_type` | visual |
|---|---|
| `conversation_mention` | `pessoa` com `nome = secondary_actor.sender.name`; sem nome → `icone` `i-lucide-at-sign` `neutro` |
| `ramon_ia_gasto` | `ia` |
| `conversation_assignment`, `ramon_lead_created` | `i-lucide-user-round-plus` `neutro` |
| `conversation_creation`, `assigned_conversation_new_message`, `participating_conversation_new_message` | `i-lucide-message-circle` `neutro` |
| `ramon_meeting_scheduled` | `i-lucide-calendar` `neutro` |
| `ramon_meeting_cancelled` | `i-lucide-calendar-x` `neutro` |
| `ramon_sla_breach`, `sla_missed_first_response`, `sla_missed_next_response`, `sla_missed_resolution`, `ramon_fluxo_aviso` | `i-lucide-hourglass` `alerta` |
| `ramon_meeting_reminder` | `i-lucide-calendar-clock` `perigo` |
| `ramon_fluxo_falhou` | `i-lucide-circle-alert` `perigo` |
| `ramon_contract_status` | `i-lucide-file-signature` `ok` |
| `ramon_pasta_pronta` | `i-lucide-file-check` `ok` |
| qualquer outro | `i-lucide-bell` `neutro` |

- [ ] **Step 1: Escrever os testes**

```js
import { visualDaNotificacao, agruparNotificacoes, trechosDoTitulo } from '../notificacoes';

const seg = (...d) => Math.floor(new Date(...d).getTime() / 1000);
const AGORA = new Date(2026, 11, 7, 15, 0);
const n = (id, tipo, ts, extra = {}) => ({ id, notification_type: tipo, last_activity_at: ts, read_at: null, ...extra });

describe('visualDaNotificacao', () => {
  it('menção com remetente vira avatar da pessoa', () => {
    expect(visualDaNotificacao(n(1, 'conversation_mention', 0, { secondary_actor: { sender: { name: 'Larissa Prado' } } })))
      .toEqual({ tipo: 'pessoa', nome: 'Larissa Prado' });
  });
  it('menção sem remetente cai no ícone neutro de @', () => {
    expect(visualDaNotificacao(n(1, 'conversation_mention', 0))).toEqual({ tipo: 'icone', icone: 'i-lucide-at-sign', tom: 'neutro' });
  });
  it('gasto da IA vira o quadrado da IA', () => {
    expect(visualDaNotificacao(n(1, 'ramon_ia_gasto', 0))).toEqual({ tipo: 'ia' });
  });
  it.each([
    ['conversation_assignment', 'i-lucide-user-round-plus', 'neutro'],
    ['ramon_fluxo_aviso', 'i-lucide-hourglass', 'alerta'],
    ['ramon_sla_breach', 'i-lucide-hourglass', 'alerta'],
    ['ramon_meeting_reminder', 'i-lucide-calendar-clock', 'perigo'],
    ['ramon_fluxo_falhou', 'i-lucide-circle-alert', 'perigo'],
    ['ramon_contract_status', 'i-lucide-file-signature', 'ok'],
    ['ramon_pasta_pronta', 'i-lucide-file-check', 'ok'],
    ['tipo_que_ainda_nao_existe', 'i-lucide-bell', 'neutro'],
  ])('%s → %s %s', (tipo, icone, tom) => {
    expect(visualDaNotificacao(n(1, tipo, 0))).toEqual({ tipo: 'icone', icone, tom });
  });
});

describe('agruparNotificacoes', () => {
  it('separa Hoje, Ontem e Anteriores, do mais novo para o mais velho', () => {
    const grupos = agruparNotificacoes([
      n(1, 'ramon_pasta_pronta', seg(2026, 11, 6, 16, 12)),
      n(2, 'conversation_assignment', seg(2026, 11, 7, 13, 48)),
      n(3, 'ramon_fluxo_aviso', seg(2026, 11, 7, 14, 6)),
      n(4, 'ramon_contract_status', seg(2026, 10, 28, 9, 0)),
    ], AGORA);
    expect(grupos.map(g => g.chave)).toEqual(['hoje', 'ontem', 'anteriores']);
    expect(grupos[0].itens.map(i => i.notificacao.id)).toEqual([3, 2]);
    expect(grupos[0].itens[0].hora).toBe('14:06');
    expect(grupos[1].itens[0].hora).toBe('16:12');
    expect(grupos[2].itens[0].hora).toBe('28/11');
  });
  it('a virada da meia-noite conta pelo dia local', () => {
    const [ontem, hoje] = [seg(2026, 11, 6, 23, 59), seg(2026, 11, 7, 0, 0, 30)];
    const grupos = agruparNotificacoes([n(1, 'x', ontem), n(2, 'x', hoje)], AGORA);
    expect(grupos.map(g => [g.chave, g.itens.length])).toEqual([['hoje', 1], ['ontem', 1]]);
  });
  it('usa created_at quando não há last_activity_at', () => {
    const [g] = agruparNotificacoes([{ id: 9, notification_type: 'x', created_at: seg(2026, 11, 7, 9, 0) }], AGORA);
    expect([g.chave, g.itens[0].hora]).toEqual(['hoje', '09:00']);
  });
  it('sem data nenhuma vai para Anteriores sem hora, sem quebrar', () => {
    const [g] = agruparNotificacoes([{ id: 9, notification_type: 'x' }], AGORA);
    expect([g.chave, g.itens[0].hora, g.itens[0].visual.icone]).toEqual(['anteriores', '', 'i-lucide-bell']);
  });
  it('lista vazia devolve nenhum grupo', () => {
    expect(agruparNotificacoes([], AGORA)).toEqual([]);
  });
});

describe('trechosDoTitulo', () => {
  it('menção: quem mencionou e o contato em negrito', () => {
    expect(trechosDoTitulo({
      push_message_title: 'Larissa Prado mencionou você em Valdir Rosa',
      secondary_actor: { sender: { name: 'Larissa Prado' } },
      primary_actor: { meta: { sender: { name: 'Valdir Rosa' } } },
    })).toEqual([
      { texto: 'Larissa Prado', nome: true },
      { texto: ' mencionou você em ', nome: false },
      { texto: 'Valdir Rosa', nome: true },
    ]);
  });
  it('aviso do hub: o nome do lead e o label do meta quando não há título', () => {
    expect(trechosDoTitulo({ push_message_title: '', meta: { label: 'Paulo H. Lenz está parado há 72 h' }, primary_actor: { name: 'Paulo H. Lenz' } }))
      .toEqual([{ texto: 'Paulo H. Lenz', nome: true }, { texto: ' está parado há 72 h', nome: false }]);
  });
  it('sem nome conhecido: um trecho só, sem negrito', () => {
    expect(trechosDoTitulo({ push_message_title: 'Gasto da IA passou do limite' }))
      .toEqual([{ texto: 'Gasto da IA passou do limite', nome: false }]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/notificacoes.spec.js`
Expected: FAIL (`Failed to resolve import "../notificacoes"`).

- [ ] **Step 3: Implementar `visualDaNotificacao(n)`, `tituloDaNotificacao(n)`, `trechosDoTitulo(n)` e `agruparNotificacoes(lista, agora)`**

Mapa da tabela acima como objeto constante (tipo → `{ icone, tom }`), com os casos `conversation_mention` e `ramon_ia_gasto` antes dele. Dia por `isSameDay` / `subDays` de `date-fns` (data local); hora por `format(data, 'HH:mm' | 'dd/MM')`. Timestamp `0`/ausente = sem data. Trechos: `split` do título por uma `RegExp` com os nomes escapados unidos por `|`, entre parênteses (o `split` devolve os nomes), sem os trechos vazios.

- [ ] **Step 4: Rodar e ver passar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/notificacoes.spec.js`
Expected: PASS (todos).

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/notificacoes.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/notificacoes.spec.js
git commit -m "feat(casca): regras do painel do sino (visual por tipo, Hoje/Ontem, nomes do título)"
```

---

### Task 2: Botão e painel do sino (`SinoNotificacoes.vue`)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/SinoNotificacoes.vue` (template inteiro; script ganha `agrupados`, `ariaSino`, Esc)
- Modify: `theme/colors.js` (entrada `badge: '#dc2626'` dentro de `n:`, ao lado de `brand`)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`FOCO_ANEL`, logo depois do `ANEL` do P01)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` (bloco `RAMON.SINO`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/specs/SinoNotificacoes.spec.js` (os 9 testes atuais ficam; entram os novos)

**Interfaces:**
- Consumes: `agruparNotificacoes`, `tituloDaNotificacao` (Task 1); do P01: `SOBRESCRITO`, `RAIO_MEDIO`, `SOMBRA_POP`, `ANEL`, `TOM`, `n-sunken`, `AvatarIniciais.vue`.
- Produces: `<SinoNotificacoes />` sem props (o WorldRail monta na Task 3); cor Tailwind `n-badge` (#DC2626, igual nos dois temas); `FOCO_ANEL` em `ui.js` = `'focus-visible:outline-none focus-visible:ring-[1.5px] focus-visible:ring-n-brand focus-visible:shadow-[0_0_0_4px_rgba(37,99,235,.18)] dark:focus-visible:ring-n-blue-11 dark:focus-visible:shadow-[0_0_0_4px_rgba(96,165,250,.25)]'` (o `ANEL` do P01 com `focus-visible:`; se o P01 mudar o `ANEL`, mudar os dois juntos), usado nas Tasks 3, 4 e 6.

i18n (`RAMON.SINO`; `TITULO`, `MARCAR_TODAS`, `VAZIO` ficam):

| Chave | pt_BR | en |
|---|---|---|
| `ARIA` | `Notificações: {n} não lida \| Notificações: {n} não lidas` | `Notifications: {n} unread` |
| `NAO_LIDAS` | `não lida \| não lidas` | `unread` |
| `HOJE` / `ONTEM` / `ANTERIORES` | `Hoje` / `Ontem` / `Anteriores` | `Today` / `Yesterday` / `Earlier` |
| `NAO_LIDA` (aria do ponto) | `Não lida` | `Unread` |
| `IA` (nome do avatar da IA, vira `aria-label`) | `IA` | `AI` |
| `VER_TODAS` (troca o valor: a seta vira ícone) | `Ver todas` | `See all` |

Classes (valores do mockup, `base.css` 771–814):
- Raiz: `relative` (mantém `v-on-click-outside`).
- Botão `data-testid="sino"`: `relative grid size-10 place-content-center ${RAIO_MEDIO} ${FOCO_ANEL} text-n-slate-10 transition-colors duration-100` + fechado `hover:bg-n-alpha-1 dark:hover:bg-n-alpha-3 hover:text-n-slate-12` / aberto `bg-n-alpha-2 text-n-slate-12`; ícone `i-lucide-bell size-[18px]`; `:aria-label="ariaSino"`, `aria-haspopup="dialog"`, `:aria-expanded="String(aberto)"`, `:title="t('RAMON.SINO.TITULO')"`.
- Contador `data-testid="sino-contagem"` (`aria-hidden="true"`): `absolute top-1 ltr:left-[23px] rtl:right-[23px] h-4 min-w-4 rounded-full bg-n-badge px-1 text-center font-mono text-[10px] font-semibold leading-4 tabular-nums text-white ring-2 ring-[rgb(var(--ramon-rail))]`.
- Painel `data-testid="sino-painel"`, `role="dialog"`, `:aria-label="t('RAMON.SINO.TITULO')"`: `fixed bottom-3 ltr:left-[86px] rtl:right-[86px] z-50 flex w-[360px] max-h-[calc(100vh-24px)] flex-col overflow-hidden rounded-xl bg-n-solid-2 ${SOMBRA_POP}`.
- Cabeçalho: `flex h-12 shrink-0 items-center gap-2 border-b border-n-weak ps-4 pe-2`; `<h2 class="text-sm font-semibold text-n-slate-12">` Notificações; se `unread > 0`: `<span class="text-xs text-n-slate-10"><span class="font-mono tabular-nums">{{ unread }}</span> {{ t('RAMON.SINO.NAO_LIDAS', unread) }}</span>`; espaçador `flex-1`; "Marcar todas como lidas" `data-testid="sino-marcar-todas"` `px-2 text-xs font-medium text-n-blue-11 hover:underline disabled:opacity-50 disabled:no-underline`, `:disabled="!unread"`.
- Corpo: `min-h-0 flex-1 overflow-y-auto py-1`. Vazio: o `<p>` de hoje (`RAMON.SINO.VAZIO`). Grupo: `<p :class="[SOBRESCRITO, 'px-4 pt-3 pb-1 text-n-slate-10']">` com `HOJE`/`ONTEM`/`ANTERIORES`.
- Item `data-testid="sino-item"` (botão, `@click="abrir(item.notificacao)"`): `mx-1 flex w-[calc(100%-8px)] items-start gap-3 rounded-lg px-3 py-2.5 text-start hover:bg-n-alpha-1`.
  - Visual 32 (a mesma peça do P01, nada desenhado à mão): `pessoa` → `<AvatarIniciais :nome="visual.nome" :tamanho="32" aria-hidden="true" />` (redondo pastel, D7/D21; decorativo porque o nome está no título); `ia` → `<AvatarIniciais :nome="t('RAMON.SINO.IA')" :tamanho="32" tipo="ia" aria-hidden="true" />` (quadrado 25% petróleo + robô, D8); `icone` → `<span class="grid size-8 shrink-0 place-content-center rounded-lg">` + tom: `neutro` `bg-n-sunken text-n-slate-12`, `alerta` `TOM.amber`, `perigo` `TOM.ruby`, `ok` `TOM.teal`; ícone `size-4`.
  - Texto: título `line-clamp-2 text-[13px] font-normal leading-[18px]` (não lida `text-n-slate-12`, lida `text-n-slate-11`), feito dos `item.trechos`: trecho com `nome: true` vai num `<b>` (`font-semibold` na não lida, `font-medium` na lida), o resto em texto corrido; corpo `mt-0.5 block truncate text-xs text-n-slate-10` (o `corpo(n)` de hoje). O toast continua mostrando o título corrido (`tituloDaNotificacao`).
  - Lado: `flex shrink-0 flex-col items-end gap-1.5 pt-px`; hora `font-mono text-[11px] leading-4 tabular-nums text-n-slate-10`; ponto `data-testid="sino-ponto"` `size-2 rounded-full bg-[rgb(var(--ramon-nao-lida-texto))]`, `invisible` quando lida, `:aria-label` `NAO_LIDA` só na não lida.
- Rodapé: `flex h-11 shrink-0 items-center justify-end border-t border-n-weak px-4`; `router-link` `data-testid="sino-ver-todas"` `inline-flex items-center gap-1 text-xs font-medium text-n-blue-11 hover:underline` com `VER_TODAS` + `i-lucide-arrow-right size-3.5`.
- Toast `data-testid="sino-toast"`: mesmo conteúdo de hoje; posição `fixed bottom-3 ltr:left-[86px] rtl:right-[86px] z-[60]` (sai o `top-12 right-3`).

- [ ] **Step 1: Escrever os testes novos** (o `montar()` atual fica; acrescente `attachTo: document.body` só no teste do Esc)

```js
it('aria do botão diz quantas não lidas e o estado do painel', async () => {
  metaRef.value = { unreadCount: 120 };
  const wrapper = montar();
  const sino = wrapper.find('[data-testid="sino"]');
  expect(sino.attributes('aria-haspopup')).toBe('dialog');
  expect(sino.attributes('aria-expanded')).toBe('false');
  expect(sino.attributes('aria-label')).toBe('RAMON.SINO.ARIA'); // t mockado; o n vai no 2º argumento
  expect(wrapper.find('[data-testid="sino-contagem"]').text()).toBe('99+');
  await sino.trigger('click');
  expect(sino.attributes('aria-expanded')).toBe('true');
  expect(wrapper.find('[data-testid="sino-painel"]').attributes('role')).toBe('dialog');
});

it('sem não lidas: sem contador, sem "N não lidas" e Marcar todas desabilitado', async () => {
  const wrapper = montar();
  await wrapper.find('[data-testid="sino"]').trigger('click');
  expect(wrapper.find('[data-testid="sino-contagem"]').exists()).toBe(false);
  expect(wrapper.text()).not.toContain('RAMON.SINO.NAO_LIDAS');
  expect(wrapper.find('[data-testid="sino-marcar-todas"]').attributes('disabled')).toBeDefined();
});

it('agrupa em Hoje e Ontem, marca só as não lidas com o ponto e põe o nome em negrito', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); // só o relógio: o nextTick do test-utils continua real
  vi.setSystemTime(new Date(2026, 11, 7, 15, 0));
  const s = (...d) => Math.floor(new Date(...d).getTime() / 1000);
  listaRef.value = [
    { ...avisoDoHub, id: 3, primary_actor_id: 41, last_activity_at: s(2026, 11, 7, 9, 0) },
    { ...avisoDoHub, id: 4, primary_actor_id: 42, last_activity_at: s(2026, 11, 6, 18, 20), read_at: 1 },
  ];
  const wrapper = montar();
  await wrapper.find('[data-testid="sino"]').trigger('click');
  const texto = wrapper.find('[data-testid="sino-painel"]').text();
  expect(texto.indexOf('RAMON.SINO.HOJE')).toBeLessThan(texto.indexOf('RAMON.SINO.ONTEM'));
  const pontos = wrapper.findAll('[data-testid="sino-ponto"]');
  expect(pontos[0].classes()).not.toContain('invisible');
  expect(pontos[1].classes()).toContain('invisible');
  vi.useRealTimers();
});

it('título da não lida com o nome do lead em 600', async () => {
  listaRef.value = [{ ...avisoDoHub, primary_actor: { id: 40, name: 'Maria', conversation_id: null } }];
  const wrapper = montar();
  await wrapper.find('[data-testid="sino"]').trigger('click');
  const nome = wrapper.find('[data-testid="sino-item"] b');
  expect([nome.text(), nome.classes()]).toEqual(['Maria', expect.arrayContaining(['font-semibold'])]);
});

it('Esc fecha o painel e devolve o foco ao sino', async () => {
  const wrapper = mount(SinoNotificacoes, {
    attachTo: document.body,
    global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
  });
  await wrapper.find('[data-testid="sino"]').trigger('click');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  await flushPromises();
  expect(wrapper.find('[data-testid="sino-painel"]').exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.find('[data-testid="sino"]').element);
  wrapper.unmount();
});
```

Ajuste no mock de i18n do arquivo: `useI18n: () => ({ t: k => k })` continua (o plural e o `{ n }` não mudam a chave devolvida). Stub do `AvatarIniciais` em `global.stubs` se ele buscar algo na store.

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/SinoNotificacoes.spec.js`
Expected: FAIL nos 5 novos (sem `aria-haspopup`, sem grupos, sem `sino-ponto`, sem `<b>` no título, Esc não fecha); os 9 antigos PASS.

- [ ] **Step 3: Implementar**

Script: `unread = computed(() => meta.value?.unreadCount || 0)`; `contagem` passa a derivar de `unread` (mesma regra 99+); `ariaSino = computed(() => t('RAMON.SINO.ARIA', { n: unread.value }, unread.value))`; `agrupados = computed(() => agruparNotificacoes(notificacoes.value))`; Esc com `useEventListener(document, 'keydown', e => { if (e.key === 'Escape' && aberto.value) { fechar(); botao.value?.focus(); } })` (`botao` = ref do botão). `titulo(n)` passa a ser o `tituloDaNotificacao` da Task 1 (mesma regra); `corpo`, `destino`, `abrir`, `marcarTodas`, toast e `onMounted` não mudam. `FOCO_ANEL` em `ui.js`. Template e i18n pela tabela acima; `n-badge` no `theme/colors.js`.

- [ ] **Step 4: Rodar e ver passar + lint**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/SinoNotificacoes.spec.js && npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/SinoNotificacoes.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js theme/colors.js`
Expected: 14 PASS; eslint sem erros.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/SinoNotificacoes.vue app/javascript/dashboard/routes/dashboard/ramon/components/specs/SinoNotificacoes.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js theme/colors.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(casca): painel do sino no padrão LiderHub (Hoje/Ontem, visual por tipo)"
```

---

### Task 3: Sino no trilho e pele do trilho (`WorldRail.vue`, `Dashboard.vue`)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/WorldRail.vue:44-100`
- Modify: `app/javascript/dashboard/routes/dashboard/Dashboard.vue:10,50,178-210` (sai import, registro e a faixa de 40)
- Modify: `app/javascript/dashboard/components-next/sidebar/Sidebar.vue:296-297` (comentário "sino do canto superior direito" → "sino do trilho")
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/specs/WorldRail.spec.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/CascaConversas.story.vue`

**Interfaces:**
- Consumes: `<SinoNotificacoes />` e `FOCO_ANEL` (Task 2); `RAIO_MEDIO` não é usado aqui (o sino já traz o raio).
- Produces: story `CascaConversas` com Variants `comercial` e `notificacoes` (a Task 5 acrescenta o menu de Conversas nelas); `Dashboard.vue` sem `SinoNotificacoes` (o `<main>` encosta direto na página).

Valores (`base.css` 99–120 e 771–776; conferidos no print: logo 12–48, "INTERNOS" em 71, mundos 48 de altura, externos 40, sino 808–848, perfil 856–888):
- `<aside>`: soma `gap-1` às classes de hoje (`py-3`, `w-[78px]`, `.ramon-rail`, borda ficam).
- Logo PNG (fica, prompt 6.0 item 1): `mb-3 rounded-lg size-9` (era `mb-4`; com o gap dá os 16).
- Rótulo INTERNOS/EXTERNOS: `mt-2 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em] text-n-slate-11` (sai `text-[9px] tracking-widest text-n-slate-9` e o `mb-1`; o do EXTERNOS perde o `mt-4`).
- Mundo (`router-link`): `flex h-12 w-14 items-center justify-center rounded-xl transition-colors duration-100`; inativo `text-n-slate-10 hover:bg-n-alpha-1 dark:hover:bg-n-alpha-3 hover:text-n-slate-12`; ativo `bg-n-alpha-2 text-n-slate-12` (sai `text-n-iris-11`); ícone `size-[22px]`; `:aria-label="w.label"` e `:aria-current="w.active ? 'page' : undefined"`.
- Externo (`<a>`): `flex h-10 w-14 items-center justify-center rounded-xl text-n-slate-10 hover:bg-n-alpha-1 dark:hover:bg-n-alpha-3 hover:text-n-slate-12`; ícone `size-[18px]`; `:aria-label="s.label"`.
- "+" Gerenciar atalhos: mesma pele do externo, sem `mt-2`, ícone `i-lucide-plus size-4`, `:aria-label="t('RAMON.RAIL.MANAGE')"` (o `title` fica).
- Foco de teclado em mundo, externo e "+": `FOCO_ANEL` (Task 2; o `--rh-ring` do P01).
- Perfil: o `SidebarProfileMenu` do Chatwoot fica (foto, status de disponibilidade e o menu de conta). O mockup desenha "ES" em iniciais pastel 32 (`AvatarIniciais`); trocar o avatar do perfil mexeria no `Avatar.vue`/status do Chatwoot, fora deste pacote: **diferença listada no PR** para o Eduardo decidir no print.
- `<SinoNotificacoes class="mt-auto" />` logo antes do perfil; perfil em `<div class="mt-1">` (era `mt-auto`).

- [ ] **Step 1: Escrever `WorldRail.spec.js`**

Mocks: `vue-i18n` (`t: k => k`), `vue-router` (`useRoute` → `{ meta: { world: 'intranet' } }` mutável), `dashboard/composables/useAccount` (`accountScopedRoute: n => ({ name: n })`), `dashboard/composables/useUISettings` (`uiSettings: ref({})`), `../../helpers/worldChrome` (`applyWorldChrome: vi.fn()`); stubs `SidebarProfileMenu: { template: '<div data-testid="perfil" />' }`, `SinoNotificacoes: { template: '<button data-testid="sino" />' }`, `'router-link': { props: ['to'], template: '<a><slot /></a>' }`.

```js
it('o sino fica logo acima do perfil, no pé do trilho', () => {
  const html = montar().html();
  expect(html.indexOf('data-testid="sino"')).toBeGreaterThan(html.indexOf('RAMON.RAIL.MANAGE'));
  expect(html.indexOf('data-testid="sino"')).toBeLessThan(html.indexOf('data-testid="perfil"'));
});
it('mundo ativo: fundo selecionado e ícone forte, sem iris, com aria-current', () => {
  const intranet = montar().find('a[aria-label="RAMON.RAIL.INTRANET"]');
  expect(intranet.classes()).toEqual(expect.arrayContaining(['bg-n-alpha-2', 'text-n-slate-12']));
  expect(intranet.classes()).not.toContain('text-n-iris-11');
  expect(intranet.attributes('aria-current')).toBe('page');
});
it('mundo inativo: hover escuro mais fraco que o ativo (sobre #121212)', () => {
  const conversas = montar().find('a[aria-label="RAMON.RAIL.CONVERSAS"]');
  expect(conversas.classes()).toEqual(expect.arrayContaining(['text-n-slate-10', 'hover:bg-n-alpha-1', 'dark:hover:bg-n-alpha-3']));
  expect(conversas.attributes('aria-current')).toBeUndefined();
});
it('rótulos INTERNOS/EXTERNOS em 10/600 caps com slate-11', () => {
  const rotulo = montar().findAll('p').find(p => p.text() === 'RAMON.RAIL.INTERNOS');
  expect(rotulo.classes()).toEqual(expect.arrayContaining(['text-[10px]', 'font-semibold', 'uppercase', 'text-n-slate-11']));
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/WorldRail.spec.js`
Expected: FAIL (sem sino no trilho; ativo com `text-n-iris-11`; rótulo `text-[9px]`).

- [ ] **Step 3: Implementar o trilho e tirar a faixa do `Dashboard.vue`**

`WorldRail.vue` pelos valores acima (import `SinoNotificacoes from './SinoNotificacoes.vue'`). `Dashboard.vue`: apagar o import (linha 10), o registro (linha 50) e o bloco das linhas 178–185; a coluna `flex flex-col` que envolvia faixa + página some e fica `<div v-if="!showUpgradePage" class="flex flex-1 min-w-0 min-h-0">` com o conteúdo de hoje (Intranet com `AbasIntranet` + `router-view`, `CommandBar`, `CopilotLauncher`, …). Comentário `<!-- FORK(ramon): sino no WorldRail (pergunta 10, 07/12); a faixa de 40 saiu. -->`.

- [ ] **Step 4: Rodar e ver passar; conferir que a faixa saiu**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/WorldRail.spec.js && git grep -n "SinoNotificacoes\|h-10 px-3 border-b" app/javascript/dashboard/routes/dashboard/Dashboard.vue`
Expected: 4 PASS; o `git grep` não devolve nada.

- [ ] **Step 5: Story `CascaConversas.story.vue`**

Repete a casca do `Dashboard.vue` no mundo Conversas: `<div class="flex h-screen overflow-hidden text-n-slate-12"><WorldRail /><!-- menu de Conversas entra na Task 5 --><main class="flex flex-1 h-full min-h-0 overflow-hidden bg-n-surface-1" /></div>`. Mesmo preparo do `IntranetMenu.story.vue` (`window.axios` falso, módulo `route`, `provide(routeLocationKey/routerKey)` com `name: 'home'`, `meta: {}`), usuário "Eduardo Schlata" admin. O `axios.get` falso responde por URL (o resto segue `{ data: { payload: [] } }`): termina em `/notifications/unread_count` → `{ data: 4 }` (a action `unReadCount` faz `commit(SET_NOTIFICATIONS_UNREAD_COUNT, data)`); termina em `/notifications` → `{ data: { data: { payload: [...6 itens], meta: { unread_count: 4, count: 6 } } } }` (a action `get` lê `data.data.payload`/`meta`), os 6 itens do mockup `conversas.html#notificacoes` (4 não lidas hoje: menção de "Larissa Prado", `ramon_ia_gasto`, `conversation_assignment`, `ramon_fluxo_aviso`; 2 lidas ontem: `ramon_meeting_reminder`, `ramon_contract_status`; `primary_actor_id` distintos, títulos do mockup). Variants: `comercial` (sino fechado) e `notificacoes`. A `Variant` do harness é função (sem ciclo de vida): o clique vai no `onMounted` **da story**, `if (new URLSearchParams(location.search).get('v') === 'notificacoes') nextTick(() => document.querySelector('[data-testid="sino"]')?.click())`. A menção leva `secondary_actor.sender.name` e `primary_actor.meta.sender.name`, os avisos de lead levam `primary_actor.name`, para o negrito dos nomes sair no print.

- [ ] **Step 6: Print e aceite parcial**

Rodar `npx vite --config tmp/design-harness/vite.config.mjs` e fotografar (Chrome headless, `--window-size=1440,900 --virtual-time-budget=20000`, saída absoluta) `http://localhost:6180/?s=CascaConversas&v=notificacoes` e `&tema=dark` em `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\B-casca\depois\notificacoes-{claro,escuro}.png`. Abrir com Read ao lado de `prints\notificacoes-claro.png` / `-escuro.png` (região x 0–446) e conferir:
- [ ] Sino 40, raio 10, 8 acima do perfil; contador vermelho cheio "4" com anel na cor do trilho, mono 10/600.
- [ ] Painel de 360 à direita do trilho (left 86), preso embaixo (bottom 12); cabeçalho 48 "Notificações · 4 não lidas · Marcar todas como lidas"; Hoje/Ontem; 6 tipos com o visual certo (avatar da pessoa, IA quadrada petróleo, ícones neutro/âmbar/vermelho/verde translúcidos); não lidas com ponto verde e título `text-n-slate-12` com os nomes em 600 (lidas: nomes 500); rodapé 44 "Ver todas →".
- [ ] Trilho: rótulos 10/600 em `--rh-text-2`; mundo ativo em `--rh-selected` com ícone forte (sem azul/iris); logo PNG.

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/WorldRail.vue app/javascript/dashboard/routes/dashboard/ramon/components/specs/WorldRail.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/CascaConversas.story.vue app/javascript/dashboard/routes/dashboard/Dashboard.vue app/javascript/dashboard/components-next/sidebar/Sidebar.vue docs/superpowers/specs/2026-12-07-visual-liderhub/harness/main.js
git commit -m "feat(casca): sino no trilho, acima do perfil; sai a faixa de 40 do topo"
```

---

### Task 4: Pele do item e dos títulos do menu de Conversas (6.1.1)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (constantes novas, depois de `ABA_INATIVA`)
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarGroupLeaf.vue` (tira `TREE_CONNECTOR` e as props `hideTreeLine`/`thinTreeLine`; usa as constantes)
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarUnreadBadge.vue` (pele do contador; "99+" fica; o zero **aparece**, e só `null`/`undefined`/`''` escondem: prompt §6.1.1 "Zeros aparecem")
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarGroupSeparator.vue` (título de grupo 12/500, chevron 12 logo após o texto; **sem o ícone do grupo** — o `.mg` do mockup não tem; tira as linhas de árvore, o `ms-5` da raiz e o botão de chevron solto; a prop `icon` sai; `SidebarSortMenu` fica)
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarSubGroup.vue` (tira `CHILDREN_TRUNK`, `ms-5`, `my-1`, as props `showTreeLine`/`endTreeLine`, o repasse das props de árvore e o `:icon` para o separador; a prop `icon` continua chegando do `SidebarGroup` → `// eslint-disable-next-line vue/no-unused-properties`, como o `ChannelLeaf` já faz)
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarGroup.vue:309-323` (para de passar `show-tree-line`/`end-tree-line`; sai `isLastVisibleChild`)
- Modify: `app/javascript/dashboard/components-next/sidebar/SidebarGroupHeader.vue:27-72` (pele do item; contador com `CONTADOR_MENU`)
- Modify: `app/javascript/dashboard/components-next/sidebar/Sidebar.vue` (tira as **6** chaves `showTreeLine: true` do `menuItems`: Pastas, Times, Canais, Etiquetas e as 2 do menu de Contatos, que usa a mesma peça e perde a linha também)
- Test: `app/javascript/dashboard/components-next/sidebar/specs/SidebarGroupLeaf.spec.js`, `.../specs/SidebarSubGroup.spec.js`, `.../specs/ChannelLeaf.spec.js` (o teste do zero muda de sentido)

**Interfaces:**
- Consumes: `FOCO_ANEL` (Task 2).
- Produces (em `ui.js`, usadas também nas Tasks 5 e 6; nomes `_LATERAL` para não colidir com o `ITEM_POP` do menu flutuante do P05):
  - `CONTADOR_MENU = 'font-mono text-xs font-medium leading-4 tabular-nums text-n-slate-10'` (nasce aqui: P01, Global Constraints)
  - `ITEM_LATERAL` = `'group flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-[13px] font-medium leading-5'` + `FOCO_ANEL` (template string)
  - `ITEM_LATERAL_INATIVO = 'text-n-slate-11 hover:bg-n-alpha-1 dark:hover:bg-n-alpha-3'` (camada #121212)
  - `ITEM_LATERAL_ATIVO = 'active bg-n-alpha-2 text-n-slate-12'` (a classe `active` aciona os `group-[.active]:`)
  - `ICONE_LATERAL = 'grid size-4 shrink-0 place-content-center text-n-slate-10 group-[.active]:text-n-slate-12'`
  - `TITULO_GRUPO_LATERAL = 'mt-4 mb-1 flex h-6 w-full min-w-0 items-center gap-1 rounded-md px-2 text-xs font-medium leading-4 text-n-slate-10'`
  - Contador: `${CONTADOR_MENU} shrink-0 group-[.active]:font-semibold group-[.active]:text-n-slate-12` dentro do `SidebarUnreadBadge`.
  - Contrato do `SidebarUnreadBadge`/`SidebarGroupLeaf`/`ChannelLeaf`: `badgeCount` número (inclusive 0) → mostra; `null` (padrão novo da prop no `SidebarGroupLeaf`) → não mostra. A Task 5 decide quem passa `null`.

Medidas (`base.css` 122–152; print `notificacoes-claro.png`: itens a cada 32, "Pastas" 16 abaixo do último item e 4 acima do primeiro filho): `<li>` do item sem `py-0.5 ps-2 ms-3` (o `px-2` do `<nav>` dá o recuo de 8 dos dois lados); rótulo `flex-1 truncate min-w-0` (sai `text-sm`); contador à direita, `shrink-0`. **Zero aparece** (prompt §6.1.1, aprovado: "Zeros aparecem"); o número é o de não lidas que o hub já conta (o mockup mostra total): diferença de dado, não de desenho, listada no PR. Chevron do título: `i-lucide-chevron-down size-3`, `-rotate-90` quando recolhido, `transition-transform duration-100`; o botão é o próprio título (`aria-expanded` nele).

- [ ] **Step 1: Atualizar os specs (vermelho)**

`SidebarGroupLeaf.spec.js` — "renders unread badge…", "caps large unread counts" e "passes unread count…" ficam; "does not render unread badge when count is zero" vira os dois primeiros abaixo (o mesmo em `ChannelLeaf.spec.js`); entram:

```js
it('mostra o zero quando o item é contado (prompt 6.1.1)', () => {
  expect(mountLeaf({ badgeCount: 0 }).find('[data-test-id="sidebar-unread-badge"]').text()).toBe('0');
});
it('item sem contagem não mostra número', () => {
  expect(mountLeaf({}).find('[data-test-id="sidebar-unread-badge"]').exists()).toBe(false);
  expect(mountLeaf({ badgeCount: null }).find('[data-test-id="sidebar-unread-badge"]').exists()).toBe(false);
});
it('item ativo usa a pele do menu: selecionado e contador 600', () => {
  const wrapper = mountLeaf({ badgeCount: 7, active: true });
  expect(wrapper.find('a').classes()).toEqual(expect.arrayContaining(['active', 'bg-n-alpha-2', 'text-n-slate-12', 'h-8', 'rounded-lg']));
  expect(wrapper.find('[data-test-id="sidebar-unread-badge"]').classes())
    .toEqual(expect.arrayContaining(['font-mono', 'tabular-nums', 'text-n-slate-10', 'group-[.active]:font-semibold']));
});
it('item inativo: hover escuro mais fraco que o ativo, sem linha de árvore', () => {
  const wrapper = mountLeaf({});
  expect(wrapper.find('a').classes()).toEqual(expect.arrayContaining(['text-n-slate-11', 'hover:bg-n-alpha-1', 'dark:hover:bg-n-alpha-3']));
  expect(wrapper.find('li').classes()).not.toContain('child-item');
  expect(wrapper.find('li').classes()).not.toContain('ms-3');
});
it('nome longo trunca e o contador continua visível', () => {
  const wrapper = mountLeaf({ label: 'sem-documentacao-urgente-do-escritorio', badgeCount: 120 });
  expect(wrapper.find('a > div').classes()).toEqual(expect.arrayContaining(['truncate', 'min-w-0']));
  expect(wrapper.find('[data-test-id="sidebar-unread-badge"]').classes()).toContain('shrink-0');
});
```

`SidebarSubGroup.spec.js` — apagar os 4 testes de linha de árvore ("renders the tree line…", "renders the end curve…", "draws nested item tree lines…", "marks nested item connectors as thin") e tirar `hideTreeLine`/`thinTreeLine` do stub; entra:

```js
it('título de grupo na pele LiderHub, sem ícone, sem linha de árvore nem recuo', () => {
  const wrapper = mountSubGroup({});
  const titulo = wrapper.find('button');
  expect(titulo.classes()).toEqual(expect.arrayContaining(['text-xs', 'font-medium', 'text-n-slate-10', 'mt-4']));
  expect(titulo.classes()).not.toContain('before:bg-n-slate-4');
  expect(titulo.html()).not.toContain('i-lucide-users'); // o ícone do grupo sai; fica só o chevron
  expect(titulo.find('.i-lucide-chevron-down').exists()).toBe(true);
  expect(wrapper.findAll('button[aria-expanded]')).toHaveLength(1); // o chevron solto saiu
  expect(wrapper.html()).not.toContain('ms-5');
});
```

Os testes de recolher/guardar no localStorage ficam iguais (o `button` encontrado continua sendo o título, com `aria-expanded`).

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/components-next/sidebar/specs/`
Expected: FAIL nos 6 novos e no zero do `ChannelLeaf`; os demais PASS.

- [ ] **Step 3: Implementar**

Constantes em `ui.js`; `SidebarGroupLeaf.vue` monta o link com `[ITEM_LATERAL, active ? ITEM_LATERAL_ATIVO : ITEM_LATERAL_INATIVO]`, o ícone com `ICONE_LATERAL` e `badgeCount` com padrão `null`; `SidebarUnreadBadge.vue` troca a classe e o `v-if` (mostra quando `count` não é `null`/`undefined`/`''`; negativo vira 0); `SidebarGroupSeparator.vue` usa `TITULO_GRUPO_LATERAL` (o `w-full` fica, conteúdo à esquerda, sem `Icon`); `SidebarGroupHeader.vue` usa `ITEM_LATERAL` + inativo/ativo (`isActive && !hasActiveChild` → `ITEM_LATERAL_ATIVO`; `hasActiveChild` → `text-n-slate-12`) e o contador com `CONTADOR_MENU`; `SidebarSubGroup.vue`, `SidebarGroup.vue` e `Sidebar.vue` perdem o que era da linha de árvore. Import do kit nos arquivos do Chatwoot: `import { ITEM_LATERAL, … } from 'dashboard/routes/dashboard/ramon/helpers/ui';` com `// FORK(ramon)` na linha.

- [ ] **Step 4: Rodar, ver passar e lint**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/components-next/sidebar/specs/ && npx eslint app/javascript/dashboard/components-next/sidebar/ app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`
Expected: PASS em todos; eslint sem erros (nenhuma prop sobrando, `vue/no-unused-properties`).

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/components-next/sidebar/
git commit -m "feat(casca): pele LiderHub do item e dos títulos do menu de Conversas"
```

---

### Task 5: Conteúdo do menu de Conversas (ícones, monogramas, canais, etiquetas, atalho no celular)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/menuConversas.js` (duas funções novas)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js`
- Modify: `app/javascript/dashboard/components-next/sidebar/Sidebar.vue:294-405,750-762` (ícones dos itens, pastas, times, canais, etiquetas; `badgeCount` nulo quando a conta não conta; atalho "Notificações" no bloco `md:hidden`)
- Modify: `app/javascript/dashboard/components-next/sidebar/ChannelLeaf.vue:33-35` (`ChannelIcon` → `Icon` com `iconeDoCanal`)
- Test: `app/javascript/dashboard/components-next/sidebar/specs/ChannelLeaf.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/CascaConversas.story.vue` (entra o `NextSidebar`)

**Interfaces:**
- Consumes: `ICONE_LATERAL` e o contrato `badgeCount` número/`null` (Task 4).
- Produces:
  - `iconeDoCanal(inbox) -> 'i-lucide-users' | 'i-lucide-instagram' | 'i-lucide-message-circle'` — `inbox.equipe` → users; `channel_type === 'Channel::Instagram'` → instagram; resto → message-circle.
  - `monogramasDosTimes(nomes: string[]) -> Record<string, string>` — 1 letra maiúscula; times com a mesma inicial ganham 2 letras diferentes.

Itens (mockup `conversas.html` 346–379; nomes não mudam):

| Item | Ícone hoje | Ícone novo |
|---|---|---|
| Todas as conversas | `i-lucide-inbox` | fica |
| Menções | `i-lucide-at-sign` | fica |
| Participantes | `i-lucide-user-round-check` | `i-lucide-users-round` |
| Não atendidas | `i-lucide-clock-alert` | `i-lucide-message-circle-dashed` |
| Pastas (filhos) | sem ícone | `i-lucide-folder` |
| Times (filhos) | sem ícone | monograma: `h('span', { class: 'w-4 text-center text-[10px] font-semibold leading-4 text-n-slate-10' }, mono)` |
| Canais (filhos) | `ChannelIcon` | `iconeDoCanal(inbox)` (no `icon` do item e no `ChannelLeaf`) |
| Etiquetas (filhos) | quadradinho 8 `rounded-sm` | bolinha **6** `size-1.5 rounded-full` com `backgroundColor: label.color` |

Contagem (zeros aparecem, Task 4): "Todas as conversas" (`allUnreadCount`), caixas, times e etiquetas recebem `badgeCount: hasConversationUnreadCounts.value ? <contagem de hoje> : null`; a caixa Equipe segue com `equipe.naoLidas` (número sempre, ADR 0011); Menções, Participantes, Não atendidas e Pastas continuam sem `badgeCount` (o hub não conta essas listas; o mockup mostra 1/5/3/4/6: diferença listada no PR).

Atalho no celular (Review Focus 1), dentro do bloco `md:hidden` que já leva à Intranet: `router-link` para `accountScopedRoute('inbox_view')`, mesma pele do atalho vizinho, ícone `i-lucide-bell size-4`, texto `t('RAMON.SINO.TITULO')`, `@click="emit('closeMobileSidebar')"`.

- [ ] **Step 1: Escrever os testes**

`menuConversas.spec.js` (os testes de `enxugarMenuConversas` ficam):

```js
import { enxugarMenuConversas, iconeDoCanal, monogramasDosTimes } from '../menuConversas';

describe('iconeDoCanal', () => {
  it.each([
    [{ equipe: true, channel_type: 'Channel::Api' }, 'i-lucide-users'],
    [{ channel_type: 'Channel::Instagram' }, 'i-lucide-instagram'],
    [{ channel_type: 'Channel::Whatsapp' }, 'i-lucide-message-circle'],
    [{ channel_type: 'Channel::Email' }, 'i-lucide-message-circle'],
  ])('%o → %s', (inbox, icone) => expect(iconeDoCanal(inbox)).toBe(icone));
});

describe('monogramasDosTimes', () => {
  it('os times do escritório: R, Co, A, Cm (os dois com C ficam diferentes)', () => {
    expect(monogramasDosTimes(['Recepção', 'Controladoria', 'Advogados', 'Comercial']))
      .toEqual({ Recepção: 'R', Controladoria: 'Co', Advogados: 'A', Comercial: 'Cm' });
  });
  it('a ordem de entrada não muda o resultado', () => {
    expect(monogramasDosTimes(['Comercial', 'Controladoria'])).toEqual({ Controladoria: 'Co', Comercial: 'Cm' });
  });
  it('sem colisão fica uma letra', () => {
    expect(monogramasDosTimes(['comercial'])).toEqual({ comercial: 'C' });
  });
});
```

`ChannelLeaf.spec.js` — entra:

```js
it('mostra 0 na caixa contada e nada na caixa sem contagem', () => {
  expect(mountChannelLeaf({ badgeCount: 0 }).find('[data-test-id="sidebar-unread-badge"]').text()).toBe('0');
  expect(mountChannelLeaf({ badgeCount: null }).find('[data-test-id="sidebar-unread-badge"]').exists()).toBe(false);
});
it('ícone do canal pela regra do hub (Instagram)', () => {
  const wrapper = mountChannelLeaf({ inbox: { reauthorization_required: false, channel_type: 'Channel::Instagram' } });
  expect(wrapper.find('icon-stub').attributes('icon')).toBe('i-lucide-instagram');
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js app/javascript/dashboard/components-next/sidebar/specs/ChannelLeaf.spec.js`
Expected: FAIL (funções não exportadas; `ChannelLeaf` ainda usa `ChannelIcon`).

- [ ] **Step 3: Implementar**

`iconeDoCanal` pela regra do Interfaces. `monogramasDosTimes` (o teste não fixa a regra de desempate; esta é a regra, ordem-independente):

```js
export const monogramasDosTimes = nomes => {
  const inicial = nome => nome.charAt(0).toUpperCase();
  const colide = nome => nomes.some(o => o !== nome && inicial(o) === inicial(nome));
  const usados = new Set();
  // maior nome primeiro (empate: alfabética): Controladoria fica "Co", Comercial vira "Cm"
  const ordem = [...nomes].sort((a, b) => b.length - a.length || a.localeCompare(b));
  return Object.fromEntries(ordem.map(nome => {
    if (!colide(nome)) return [nome, inicial(nome)];
    const letra = [...nome.slice(1)].find(l => /\p{L}/u.test(l) && !usados.has(inicial(nome) + l.toLowerCase()));
    const mono = inicial(nome) + (letra || '').toLowerCase();
    usados.add(mono);
    return [nome, mono];
  }));
};
```

`Sidebar.vue` pela tabela (monogramas calculados uma vez: `const monos = computed(() => monogramasDosTimes(sortedTeams.value.map(t => t.name)))`); `ChannelLeaf.vue`: `<span :class="ICONE_LATERAL"><Icon :icon="iconeDoCanal(inbox)" class="size-4" /></span>` (o import de `ChannelIcon` sai se ficar sem uso).

- [ ] **Step 4: Rodar, ver passar e lint**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js app/javascript/dashboard/components-next/sidebar/specs/ && npx eslint app/javascript/dashboard/components-next/sidebar/ app/javascript/dashboard/routes/dashboard/ramon/helpers/menuConversas.js`
Expected: PASS; eslint sem erros.

- [ ] **Step 5: Menu de Conversas na story**

Em `CascaConversas.story.vue`, entre o `WorldRail` e o `<main>`: `<NextSidebar />` (`next/sidebar/Sidebar.vue`). Semear a store no `init-state` (dados fictícios do mockup): `SET_INBOXES` (Comercial e Escritório `Channel::Whatsapp`, Instagram `Channel::Instagram`, Equipe com `equipe: true`), `SET_LABELS` (acompanhar #F59E0B, follow-up-1 #0EA5E9, follow-up-2 #6366F1, sem-documentacao #E5484D), teams `SET_TEAMS` (Recepção, Controladoria, Advogados, Comercial), conta 1 com `features: { conversation_unread_counts: true }` (senão o `Sidebar` limpa as contagens e passa `null`), `SET_CUSTOM_VIEW` (pastas "Aguardando laudo", "Reuniões da semana", `filter_type` conversa), `SET_CONVERSATION_UNREAD_COUNTS` (`all_count: 40`, caixas 24/13/3/2, etiquetas 8/5/3/4, times 7/3/12/18). O `axios.get` falso devolve o mesmo payload para a busca de contagens que o `Sidebar` dispara ao montar (senão ele zera). Rota ativa `name: 'home'` (Todas as conversas).

- [ ] **Step 6: Prints e aceite do menu**

Fotografar `?s=CascaConversas&v=comercial` claro e escuro (1440×900) em `prints\B-casca\depois\conversas-comercial-{claro,escuro}.png` e a 390×844 (celular, drawer aberto pelo lançador) em `…\depois\celular-claro.png`. Comparar com `prints\conversas-comercial-claro.png` / `-escuro.png` na região x 0–278:
- [ ] Item 32 com raio 8 e recuo 8 dos dois lados; ícone 16 `--rh-icon`, rótulo 13/500 `--rh-text-2`; ativo em `--rh-selected` com rótulo, ícone e contador `--rh-text-1` (contador 600).
- [ ] Contador como número simples 12/500 mono `--rh-text-3`, sem pílula (D15).
- [ ] Títulos "Pastas", "Times", "Canais", "Etiquetas" 12/500 `--rh-text-3`, caixa normal, chevron 12 logo após o texto, 16 acima e 4 abaixo; sem linha de árvore.
- [ ] Times com monograma R · Co · A · Cm; canais com `message-circle`/`instagram`/`users`; etiquetas com bolinha 6.
- [ ] Borda direita 1 px `border-n-weak`; fundo igual ao de hoje (branco / #121212).
- [ ] Celular: drawer com "Intranet" e "Notificações" no topo.
- Diferenças aceitas (vão no corpo do PR): cabeçalho do `Sidebar` (conta, busca, Nova conversa) fica até o P04 tirar a busca para o topo da lista; linha de grupo "Conversas" e rodapé com perfil do Chatwoot ficam (estrutura igual, spec §2); Menções/Participantes/Não atendidas/Pastas sem contador (o hub não conta essas listas); o número do menu é o de não lidas (o mockup mostra total), com o zero aparecendo; Variant `comercial` com as contagens do mockup para o print bater.

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/menuConversas.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/menuConversas.spec.js app/javascript/dashboard/components-next/sidebar/Sidebar.vue app/javascript/dashboard/components-next/sidebar/ChannelLeaf.vue app/javascript/dashboard/components-next/sidebar/specs/ChannelLeaf.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/CascaConversas.story.vue
git commit -m "feat(casca): ícones, monogramas e etiquetas do menu de Conversas no padrão do mockup"
```

---

### Task 6: Menu e abas da Intranet (6.0 itens 3 e 4, PR 7a)

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/IntranetSidebar.vue:57-101`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/AbasIntranet.vue:10,38-56`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (abas da página)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/IntranetMenu.story.vue` (trilho na casca + Variants novas)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/specs/IntranetSidebar.spec.js`
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/specs/AbasIntranet.spec.js`

**Interfaces:**
- Consumes: `ITEM_LATERAL`, `ITEM_LATERAL_ATIVO`, `ICONE_LATERAL`, `TITULO_GRUPO_LATERAL` (Task 4); `FOCO_ANEL` (Task 2); `secoesIntranet`, `grupoDaRota`, `abaBate`, `linkDaAba` (`navIntranet.js`, sem mudança).
- Produces (em `ui.js`; `ABA`/`ABA_ATIVA`/`ABA_INATIVA` **não mudam**: são as abas internas de 12 telas):
  - `ABA_PAGINA = '-mb-px flex items-center gap-1.5 self-stretch whitespace-nowrap border-b-2 border-solid px-2.5 text-[13px] leading-5'`
  - `ABA_PAGINA_ATIVA = 'border-n-slate-12 font-semibold text-n-slate-12'`
  - `ABA_PAGINA_INATIVA = 'border-transparent font-medium text-n-slate-11 hover:text-n-slate-12'`
- Produces (story): Variants `funil` (`ramon_funil`), `automacoes` (`captain_automacoes_index`), `ia` (`captain_assistants_create_index`), `agenda` (`ramon_agenda`, página real), `resultados` (`ramon_painel_time`); as Variants antigas ficam.

Valores (`base.css` 617–634; prints `funil-escuro.png` e `ia-aprendizado-claro.png`: "Intranet" no topo, "Operação" em 70, itens a cada 32, faixa de abas 44 com "Funil" sublinhado):
- `<aside>`: `w-[200px]` (era 220), `py-2` (era `py-3`); fundo `bg-n-solid-1` e `border-r border-n-weak` ficam.
- Título: `px-4 pt-1.5 pb-1 text-base font-semibold leading-6 text-n-slate-12` (sai `mb-4 text-xl`).
- Atalhos `md:hidden`: o de Conversas fica; entra o de "Notificações" (`inbox_view`, `i-lucide-bell`, `RAMON.SINO.TITULO`), mesma pele.
- Seção (Operação · Gestão · Inteligência): um `<div class="px-2">` por seção (o recuo de 8 dos dois lados, como no menu de Conversas) com o título `<button type="button" :class="[TITULO_GRUPO_LATERAL, FOCO_ANEL]" :aria-expanded="String(aberta(secao))" @click="alternar(secao)">` = `t(secao.label)` + `<span class="i-lucide-chevron-down size-3 transition-transform duration-100" :class="{ '-rotate-90': !aberta(secao) }" />` e, abaixo, a `<nav>`. Sai o `<p>` 10 px caps `slate-9`.
- Itens: `<nav class="flex flex-col" v-show="aberta(secao)">` (sai `gap-0.5` e o `px-2`, que foi para o `<div>`); link `[ITEM_LATERAL, isActive(grupo) ? ITEM_LATERAL_ATIVO : 'text-n-slate-11 hover:bg-n-alpha-1']` (na Intranet o fundo escuro é #1C1C1C: o `alpha-1` escuro fica abaixo do selecionado, sem `dark:` extra); ícone `<span :class="[grupo.icon, ICONE_LATERAL]" />`; rótulo `truncate`; `:aria-current="isActive(grupo) ? 'page' : undefined"`. Sai `text-n-iris-11`.
- Recolher: `recolhidas = ref(new Set())` (chave = `secao.label`); `aberta = s => !recolhidas.value.has(s.label)`; `watch` do grupo ativo: ao entrar numa rota de seção recolhida, ela sai de `recolhidas` (Review Focus 5). `// ponytail: não guarda entre recargas (o menu fica montado enquanto se navega na Intranet); localStorage se ele pedir.`
- `AbasIntranet`: `<nav class="flex h-11 shrink-0 items-stretch gap-1 overflow-x-auto border-b border-n-weak bg-n-solid-1 px-4">` (era `px-4 sm:px-8`, sem altura); aba `[ABA_PAGINA, abaBate(...) ? ABA_PAGINA_ATIVA : ABA_PAGINA_INATIVA]`, `:aria-current="abaBate(...) ? 'page' : undefined"`. Regra de hoje fica: só com 2+ abas. Sem sino.

- [ ] **Step 1: Escrever os testes**

Mocks comuns: `vue-i18n` (`t: k => k`), `vue-router` (`useRoute` → `reactive({ name: 'ramon_funil', query: {} })` exportado para o teste mudar), `dashboard/composables/useAccount` (`accountScopedRoute: (name) => ({ name })`), `dashboard/composables/useAdmin` (`{ useAdmin: () => ({ isAdmin: ref(true) }) }`), `../../composables/usePainelAgentes` (`{ usePainelAgentes: () => ({ url: ref('') }) }`), `../../composables/useJuridico` (`{ useJuridico: () => ref(false) }`); stub `'router-link': { props: ['to'], template: '<a :data-to="to.name"><slot /></a>' }`; `beforeEach(() => { rota.name = 'ramon_funil'; })` (a rota é compartilhada entre os testes).

`IntranetSidebar.spec.js`:

```js
it('título Intranet 16/600 e as três seções do navIntranet', () => {
  const wrapper = montar();
  expect(wrapper.find('h2').classes()).toEqual(expect.arrayContaining(['text-base', 'font-semibold']));
  expect(wrapper.findAll('button[aria-expanded]').map(b => b.text()))
    .toEqual(['RAMON.NAV.OPERACAO', 'RAMON.NAV.GESTAO', 'RAMON.NAV.INTELIGENCIA']);
});
it('item ativo na pele do menu, sem iris', () => {
  const funil = montar().findAll('a').find(a => a.text() === 'RAMON.NAV.FUNIL');
  expect(funil.classes()).toEqual(expect.arrayContaining(['active', 'bg-n-alpha-2', 'text-n-slate-12', 'h-8']));
  expect(funil.classes()).not.toContain('text-n-iris-11');
});
it('recolhe e reabre a seção pelo título', async () => {
  const wrapper = montar();
  const gestao = wrapper.findAll('button[aria-expanded]')[1];
  await gestao.trigger('click');
  expect(gestao.attributes('aria-expanded')).toBe('false');
  expect(wrapper.findAll('a').find(a => a.text() === 'RAMON.NAV.RESULTADOS').isVisible()).toBe(false);
  await gestao.trigger('click');
  expect(gestao.attributes('aria-expanded')).toBe('true');
});
it('navegar para uma página de seção recolhida reabre a seção', async () => {
  const wrapper = montar();
  await wrapper.findAll('button[aria-expanded]')[1].trigger('click'); // recolhe Gestão
  rota.name = 'ramon_painel_time';
  await flushPromises();
  expect(wrapper.findAll('button[aria-expanded]')[1].attributes('aria-expanded')).toBe('true');
});
it('celular: atalho de Notificações abre a Caixa', () => {
  const atalho = montar().find('a[data-to="inbox_view"]');
  expect(atalho.text()).toContain('RAMON.SINO.TITULO');
});
```

`AbasIntranet.spec.js`:

```js
it('faixa de 44 com a aba ativa sublinhada em slate-12 (não azul)', () => {
  const wrapper = montar(); // rota ramon_funil
  expect(wrapper.find('nav').classes()).toEqual(expect.arrayContaining(['h-11', 'bg-n-solid-1', 'border-b']));
  const ativa = wrapper.find('a[aria-current="page"]');
  expect(ativa.text()).toBe('RAMON.NAV.FUNIL');
  expect(ativa.classes()).toEqual(expect.arrayContaining(['border-n-slate-12', 'font-semibold', 'text-n-slate-12']));
  expect(ativa.classes()).not.toContain('border-n-blue-9');
});
it('some com uma aba só', async () => {
  rota.name = 'captain_automacoes_index';
  expect(montar().find('nav').exists()).toBe(false);
});
it('não tem sino', () => {
  expect(montar().find('[data-testid="sino"]').exists()).toBe(false);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/IntranetSidebar.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/specs/AbasIntranet.spec.js`
Expected: FAIL (título `text-xl`, seção em `<p>`, ativo iris, sem atalho de Notificações, aba `border-n-blue-9`, sem `h-11`; "não tem sino" já PASS).

- [ ] **Step 3: Implementar** pelos valores acima.

- [ ] **Step 4: Rodar, ver passar e lint**

Run: `TZ=UTC npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/specs/IntranetSidebar.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/specs/AbasIntranet.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/navIntranet.spec.js && npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/IntranetSidebar.vue app/javascript/dashboard/routes/dashboard/ramon/components/AbasIntranet.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`
Expected: PASS (o `navIntranet.spec.js` segue verde, sem mudança); eslint sem erros.

- [ ] **Step 5: Story e prints da Intranet**

`IntranetMenu.story.vue`: a casca passa a ser `<WorldRail /><IntranetSidebar /><main …>` (como o `Dashboard.vue` depois da Task 3; `rota.meta.world = 'intranet'` acende o mundo Intranet no trilho); Variants novas pela lista do Interfaces (página de exemplo no lugar da tela real, salvo `agenda`; `resultados` pode montar a página de exemplo). O `responder` da story passa a responder `/notifications/unread_count` com `{ data: 4 }` (o sino aparece com "4" em todos os prints do mockup; o `{ data: { payload: [] } }` de hoje viraria "[object Object]" no contador). Fotografar 1440×900, claro e escuro, `?s=IntranetMenu&v=<funil|automacoes|ia|agenda|resultados>` em `prints\B-casca\depois\<variant>-{claro,escuro}.png` e comparar com `funil-claro/escuro.png`, `automacoes-lista-claro/escuro.png` e, para `ia`, `ia-aprendizado-claro/escuro.png` (Assistentes ativo + faixa de abas de Assistentes; o `ia-assistente-inicio-*` é a página do Assistente, referência futura, sem faixa) — região x 0–720 × y 0–900: trilho, menu, faixa de abas:
- [ ] Menu 200 com borda direita 1 px, fundo `bg-n-solid-1` (branco / #1C1C1C); título "Intranet" 16/600 (padding 6 16 4); seções Operação (Hoje, Funil, Agenda, Clientes) · Gestão (Marketing, Resultados, Atendimento, Painel dos agentes, Configurações) · Inteligência (Visão geral, Como atende, Teses, Assistentes, Automações, Testar, Histórico), recolhíveis, com a pele do 6.1.1.
- [ ] `AbasIntranet` de 44, fundo `bg-n-solid-1`, borda inferior; aba 13/500 `--rh-text-2`, padding 0 10; ativa 13/600 `--rh-text-1` com sublinhado 2 px `--rh-text-1`; Funil: "Funil · Radar de prescrição · Pós-venda"; Assistentes: "Assistentes · Regras gerais · Skills · Ações da IA · Caixas".
- [ ] Sem faixa de 40 e sem sino na `AbasIntranet`; sino no trilho em todas.
- Diferenças aceitas: sem "Avaliações" nas abas de Assistentes e sem o item "Assistente · novo" no fim de Inteligência (os dois são referência futura, P18); sem o contador "12" de Automações no menu (o hub não conta fluxos no menu); "Dados de exemplo" do mockup não vai ao hub.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/IntranetSidebar.vue app/javascript/dashboard/routes/dashboard/ramon/components/AbasIntranet.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/routes/dashboard/ramon/components/IntranetMenu.story.vue app/javascript/dashboard/routes/dashboard/ramon/components/specs/IntranetSidebar.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/specs/AbasIntranet.spec.js
git commit -m "feat(intranet): casca no padrão LiderHub (menu 200, seções recolhíveis, abas de 44)"
```

---

### Task 7: Pacote B · Casca — comparar, PR, revisão, smoke e deploy

**Files:**
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md`
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\B-casca\comparar.html` + `antes\` e `depois\`

**Interfaces:**
- Consumes: as stories `CascaConversas` (Variants `comercial`, `notificacoes`) e `IntranetMenu` (Variants `funil`, `automacoes`, `ia`, `agenda`, `resultados`).
- Produces: para o P04, o cabeçalho do `Sidebar.vue` (conta, busca, Nova conversa) fica intocado aqui; o P04 tira a busca e o "+" do menu quando os puser no topo da lista. Para o P09, o botão `panel-left` (D24) não entra aqui. Para P12/P16: o menu e as abas da Intranet já com a pele; as abas internas das telas continuam em `ABA`/`ABA_ATIVA`.

- [ ] **Step 1: `docs/FORK-PONTOS-DE-REGISTRO.md`** — na tabela "Arquivos do core editados" (colunas Arquivo | Linhas/trecho | Motivo | Fase), uma linha por arquivo do Chatwoot tocado, Fase "Visual LiderHub P02 (07/12)": `Dashboard.vue` (faixa de 40 do sino removida; sino no `WorldRail`); `Sidebar.vue` (ícones de Participantes/Não atendidas, pastas com `folder`, times com monograma, canais por `iconeDoCanal`, etiqueta bolinha 6, sem `showTreeLine`, atalho "Notificações" no bloco `md:hidden`, comentário do sino); `SidebarGroupLeaf.vue`, `SidebarGroupHeader.vue`, `SidebarGroupSeparator.vue`, `SidebarSubGroup.vue`, `SidebarGroup.vue`, `SidebarUnreadBadge.vue`, `ChannelLeaf.vue` (pele 6.1.1 pelas constantes `_LATERAL` de `ramon/helpers/ui.js`; sem linha de árvore, também no menu de Contatos; título de grupo sem ícone; zero aparece e `badgeCount` nulo esconde — conflito provável com o upstream nesses arquivos); os specs do upstream `SidebarGroupLeaf.spec.js`, `SidebarSubGroup.spec.js`, `ChannelLeaf.spec.js` (testes de árvore apagados, teste do zero invertido); `theme/colors.js` (`n.badge`).

- [ ] **Step 2: Suíte e lint completos**

Run: `pnpm test && npx eslint app/javascript/dashboard/components-next/sidebar/ app/javascript/dashboard/routes/dashboard/ramon/components/ app/javascript/dashboard/routes/dashboard/ramon/helpers/ app/javascript/dashboard/routes/dashboard/Dashboard.vue theme/colors.js`
Expected: tudo verde; nenhuma asserção de classe do ramon quebrada fora dos specs tocados.

- [ ] **Step 3: Prints "antes"** — no worktree `../ramon-hub-wt-p02-antes`, copiar (sem commitar) `CascaConversas.story.vue` e o `IntranetMenu.story.vue` novo; na `CascaConversas` e na `IntranetMenu` do "antes", pôr no topo do `<main>` a faixa de hoje (`<div class="flex h-10 items-center justify-end border-b border-n-weak px-3"><SinoNotificacoes /></div>`), para o "antes" ser a casca real (a faixa existe nos dois mundos hoje). Fotografar as mesmas Variants, claro e escuro, em `prints\B-casca\antes\`; também 1366×768 de `comercial` e `funil` no "depois" (`…\depois\*-1366.png`: sino e perfil visíveis no pé do trilho).

- [ ] **Step 4: `comparar.html`** — uma linha por estado (`comercial`, `notificacoes`, `funil`, `automacoes`, `ia`, `agenda`, `resultados`, `celular`), três colunas **antes | depois | mockup** (o mockup recortado na mesma região por CSS: `<div style="width:446px;overflow:hidden"><img …></div>` para Conversas, 720 para a Intranet; mockup por estado: `comercial` ↔ `conversas-comercial-*`, `notificacoes` ↔ `notificacoes-*`, `funil` ↔ `funil-*`, `automacoes` ↔ `automacoes-lista-*`, `ia` ↔ `ia-aprendizado-*`; Agenda, Resultados e celular sem mockup: célula "sem mockup, conferir só a casca"), primeiro todos os claros, depois os escuros. Abaixo, as listas "Aceite do sino" e "Casca da Intranet (PR 7a)" do prompt, marcadas, e as diferenças aceitas das Tasks 5 e 6.

- [ ] **Step 5: Revisão** — `mattpocock-skills:code-review` desde `origin/ramon` (eixo Standards: CLAUDE.md do hub, `docs/regras-de-design.md`; eixo Spec: este plano + prompt §6.0/§6.1.1). Corrigir os achados confirmados e repetir a Step 2.

- [ ] **Step 6: Push e PR** — `git push -u origin feat/visual-p02-casca` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Corpo com `mattpocock-skills:pr`, título `feat(casca): trilho, menus e sino no padrão LiderHub (visual P02)`, contendo: link do `comparar.html` (caminho da pasta); listas de aceite marcadas; **decisões para o Eduardo confirmar no print** — (a) mapa tipo → visual do sino (tabela da Task 1; a IA do mockup "preparou uma resposta" não tem tipo no hub: o quadrado da IA sai no `ramon_ia_gasto`); (b) grupo "Anteriores" para o que é mais velho que ontem (o mockup só desenha Hoje/Ontem); (c) atalho "Notificações" no drawer do celular (o toast de 6 s não aparece no celular); (d) perfil do trilho continua o do Chatwoot (foto/status), não as iniciais pastel "ES" do mockup; decisão menor a aplicada (contador vermelho cheio, 07/12); zeros aparecendo no menu (prompt §6.1.1), com o número de não lidas de hoje; diferenças aceitas (cabeçalho do `Sidebar` até o P04, grupo "Conversas" e perfil no rodapé do Chatwoot, sem contador em Menções/Participantes/Não atendidas/Pastas e em Automações, menu de Contatos também sem linha de árvore, logo PNG, sem "Avaliações" nem "Assistente · novo").

- [ ] **Step 7: CI e merge** — CI 100% verde (vermelho não mergeia); merge `gh pr merge --squash` no regime do hub (pacote B = só este PR; o Eduardo aprova o `comparar.html` antes do deploy).

- [ ] **Step 8: Roteiro de smoke (seção "Pacote B · Casca", em bloco, para o Eduardo)**
  1. Conversas: o sino está no pé do trilho, acima da sua foto; sem a faixa fina no topo da tela. Com notificação não lida, o número vermelho aparece no sino; sem nenhuma, some.
  2. Clique no sino: o painel abre à direita do trilho, preso embaixo; Hoje e Ontem separados; a não lida tem o ponto verde e os nomes em negrito. Clique numa: abre a conversa (ou a ficha do lead) e o número cai. "Marcar todas como lidas" zera; "Ver todas" abre a Caixa de entrada; Esc fecha.
  3. Peça a alguém para marcar você numa conversa: o aviso de 6 s aparece embaixo, ao lado do trilho.
  4. Menu de Conversas: itens mais compactos, contador como número simples (caixa sem não lida mostra 0), item aberto em negrito; títulos Pastas/Times/Canais/Etiquetas sem ícone, com a setinha logo depois do nome; canais com ícone de balão/Instagram/pessoas; etiquetas com bolinha colorida; Times com R · Co · A · Cm (admin).
  5. Intranet (Funil, Agenda, Resultados, Automações, Assistentes): menu mais estreito com Operação/Gestão/Inteligência recolhíveis; abas no topo com sublinhado preto (no escuro, branco), não azul.
  6. Tema escuro: passar o mouse num item não deixa ele mais claro que o item aberto.
  7. Celular: o menu lateral tem o atalho "Notificações".

- [ ] **Step 9: Deploy (depois do "aprovado" do Eduardo no pacote B e da imagem publicada pelo workflow "Publica imagem do fork")** — comando para ele rodar com `!` (sem migração):

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && sleep 120 && docker inspect --format="{{index .Config.Labels \"org.opencontainers.image.revision\"}}" $(docker compose ps -q chatwoot-web)' && curl -s -o /dev/null -w '%{http_code}\n' https://chat.ramonantonio.adv.br/app/login
```

Expected: a revisão impressa = SHA do merge; `200` no login. Registrar o que subiu + o roteiro da Step 8 no consolidado de smokes do hub.
