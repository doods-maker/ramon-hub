# Visual LiderHub no hub — índice dos planos (P01–P18)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development, **um plano por vez**, na ordem da seção 3. Cada plano é um PR (P18 não tem PR agora). Steps dos planos usam checkbox (`- [ ]`).

**Goal:** Levar ao ramon-hub a linguagem visual e os padrões de interação da LiderHub, **exatamente** como o Eduardo aprovou tela por tela em 06 e 07/12: cada tela do hub, posta ao lado do print do mockup na mesma largura, no claro e no escuro, é a mesma tela (salvo a referência futura do P18).

**Architecture:** 18 planos, um por PR, agrupados em 11 pacotes de aprovação (A–J, mais H2). O P01 põe tokens e kit (`_ramon-brand.scss`, `theme/colors.js`, `ui.js`, `AvatarIniciais`); cada pacote seguinte aplica a pele numa tela e cria as peças que só ela usa, com o nome conferido por `git grep` antes de criar. Backend só onde o spec §10 manda: P03, P08, P10, P14, P15, P17.

**Tech Stack:** fork do Chatwoot v4.15.1 (branch `ramon`), Vue 3 `<script setup>` + Vuex + Tailwind, Rails (sem Ruby local: specs no CI), Vitest, harness de prints `tmp/design-harness` + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (documento-lei; seção "Planos" aponta para cá). Fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` (o arquivo `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-prompt-liderhub-no-hub.md` agora é o prompt de partida v8). Mockup: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\` (e a cópia `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/`). Prints (115, 1440×900): `…\2026-12-06-liderhub-no-hub\prints\`. Etapas: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`. Decisões: memória `liderhub-visual-no-hub.md`.

---

## 1. Os planos

| # | Plano | Backend | Pacote |
|---|---|---|---|
| P01 | [Tokens e kit (fundação)](2026-12-07-visual-p01-visual-liderhub-p01-tokens-e-kit.md) | não | A · Fundação |
| P02 | [Casca: trilho, menus, sino no trilho, abas da Intranet](2026-12-07-visual-p02-visual-liderhub-p02-casca-trilho-menus-sino.md) | não | B · Casca |
| P03 | [Contagem de conversas por status](2026-12-07-visual-p03-visual-liderhub-p03-contagem-por-status.md) | **sim** | C · Lista |
| P04 | [Lista de conversas](2026-12-07-visual-p04-visual-liderhub-p04-lista-de-conversas.md) | não | C · Lista |
| P05 | [Cabeçalho da conversa + `useTrocaEtapa`](2026-12-07-visual-p05-visual-liderhub-p05-cabecalho-da-conversa.md) | não | D · Conversa |
| P06 | [Mensagens](2026-12-07-visual-p06-visual-liderhub-p06-mensagens.md) | não | D · Conversa |
| P07 | [Caixa de resposta](2026-12-07-visual-p07-visual-liderhub-p07-caixa-de-resposta.md) | não | D · Conversa (fecha o pacote) |
| P08 | [Prioridade única — opção B: P08a backend + migração, P08b telas, P08c limpeza](2026-12-07-visual-p08-visual-liderhub-p08-prioridade-unica.md) | **sim** (migração) | E · Painel do lead (P08a, P08b) · P08c depois |
| P09 | [Painel do lead](2026-12-07-visual-p09-visual-liderhub-p09-painel-do-lead.md) | não | E · Painel do lead |
| P10 | [Cliente ADVBOX (backend)](2026-12-07-visual-p10-visual-liderhub-p10-cliente-advbox-backend.md) | **sim** | F · Escritório |
| P11 | [Painel de cliente ADVBOX + `CartaoProcesso`](2026-12-07-visual-p11-visual-liderhub-p11-painel-cliente-advbox.md) | não | F · Escritório |
| P12 | [Funil: quadro, coluna, cartão, estados](2026-12-07-visual-p12-visual-liderhub-p12-funil-quadro.md) | não | G · Funil |
| P13 | [Funil: hover do cartão e vista Lista](2026-12-07-visual-p13-visual-liderhub-p13-funil-hover-e-lista.md) | não | G · Funil |
| P14 | [Etapas E1 e E2 (Proposta, Assinatura)](2026-12-07-visual-p14-visual-liderhub-p14-etapas-proposta-e-assinatura.md) | **sim** | H · Etapas |
| P15 | [Etapas E3 (reunião como compromisso)](2026-12-07-visual-p15-visual-liderhub-p15-etapas-reuniao-compromisso.md) | **sim** | H2 · Etapas passo 3 |
| P16 | [Automações](2026-12-07-visual-p16-visual-liderhub-p16-automacoes.md) | não | I · Automações |
| P17 | [IA: rastro na conversa](2026-12-07-visual-p17-visual-liderhub-p17-ia-rastro-na-conversa.md) | **sim** | J · IA |
| P18 | [IA e ligação: referência futura](2026-12-07-visual-p18-visual-liderhub-p18-ia-e-ligacao-referencia-futura.md) | — | sem PR agora |

## 2. Dependências (sem ciclo)

Seta = "consome o que o outro produz". Entre parênteses, a peça. "Se faltar, cria com o mesmo contrato" vale onde o plano diz isso; nas outras, faltou = parar.

```
P01 ──► todos os de front (tokens, ui.js, AvatarIniciais, corDoNome)
P02 ──► P12, P16 (casca/trilho)
P03 ──► P04 (getStats.statusCounts)
P04 ──► P05 (SeloWhats) · P06 (RAMON.LISTA.DIA, animate-ramon-pulso) · P09 (pulso, ListaConversas.story, h1 do ChatListHeader)
        P11 (EstadoVazio) · P12 (SEGMENTADO/_BOTAO/_ATIVO, EstadoVazio, pulso) · P16 (CHIP_ETAPA)
P05 ──► P09 (MENU_FLUTUANTE, ITEM_POP, TITULO_MENU, DIVISOR_MENU, useTrocaEtapa) · P12 (BOTAO_CABECALHO) · P18 (menu da IA)
P06 ──► P09 (@keyframes ramon-fade) · P17 (AvatarDaMensagem 16, EVENTO_IA, evento-ok, mb-3 da atividade)
P07 ──► P18 (CAIXA_ICONE, CAIXA_BOTAO)
P08 ──► P09 Task 9 (linha Prioridade) · P12 (sinal de prioridade): `lead.priority` + `ramon/helpers/prioridade.js` (PRIORIDADES, chavePrioridade)
P09 ──► P11 (LinhaDado, SecaoRecolhivel, LINHA_DADO_ALTA, SECAO_TITULO, NAV_ICONE*, ESQUELETO, dataCurta) · P18 (useMenuConversas)
P10 ──► P11 (RamonAndamentoAPI.cliente + JSON)
P11 ──► P17 (CartaoProcesso variante="fio")
P12 ──► P13 (cartaoLead.js, lote, useRelogio, FILETE_RISCO, FunilSemResultado, totalSemFiltro) · P15 (Funil.story, linha 3 do cartão)
P14 ──► P15 (Ramon::EtapaAssinatura::LABEL, Variants etapas-antes/etapas-e2)
P17 ──► P18 (Ramon::RastroIa, RastroIa.vue)
```

## 3. Ordem de execução, aprovação e deploy

> **Modo corrido (decisão do Eduardo, 07/12):** uma sessão só executa A → J sem esperar aprovação entre
> pacotes (prompt de partida v9). Cada pacote ainda gera o seu `comparar.html`, mas o Eduardo aprova **tudo
> no fim**, numa página `prints\comparar-tudo.html`; ajuste vira PR de correção. Os deploys da tabela abaixo
> viram **um bloco só no fim**, na ordem dos pacotes (migração antes do `up`, depois os rakes). A leitura do
> banco do P08/P14 e a scratch DB do P08a são adiantadas para a abertura. P08c e P18 ficam fora da rodada.

**A → B → C → D → E → F → H → G → H2 → I → J**; P18 só quando o recurso existir; o P08c (limpeza da prioridade antiga) entra quando cumprir as condições do P08 (Parte C), em qualquer ponto depois do E. Mudança contra o spec §9 (que tinha H2 "quando a pergunta 17 for respondida"): a pergunta 17 foi respondida em 07/12, mas a Variant `etapas-e3` do P15 usa o cartão do P12, então **H2 vem depois de G**. I (P16) só depende de A e B: pode andar em paralelo, se houver gente.

| Pacote | PRs (ordem de merge) | `comparar.html` em `…\prints\<pasta>\` | Migração | Deploy |
|---|---|---|---|---|
| A · Fundação | P01 | `A-fundacao` | não | web + worker |
| B · Casca | P02 | `B-casca` | não | web + worker |
| C · Lista | P03 → P04 | `C-lista` (P03 = smoke da API) | não | web + worker |
| D · Conversa | P05 → P06 → P07 | `D-conversa` (uma seção por PR; o P07 fecha) | não | web + worker, depois do P07 |
| E · Painel do lead | P08a → P08b (merge colado, sem deploy no meio) → P09 | `E` | **sim**: `leads.priority` (decisão j = opção B, 07/12) | o comando do P08 Task 12: `db:migrate` **antes** do `up` + backup + rake de alinhamento (ensaio, aplicar, ensaio de novo em zeros) |
| E · limpeza | P08c (≥ 7 dias depois do E no ar, rake em zeros, smoke feito, backup guardado) | — (sem tela) | **sim**: sai `lead_priority_id` e a tabela `lead_priorities` | P08 Task 14: `up` **antes** da migração; independe dos outros pacotes |
| F · Escritório | P10 → P11 | `F` | não | tag `sha-` (P10 e P11 publicam na mesma tag flutuante) |
| H · Etapas | P14 (E1 pela tela/comando antes) | `H-etapas` | não (rake) | web + worker + rake da Assinatura + comando de cores |
| G · Funil | P12 → P13 | `G-funil` | não | tag `sha-`, um deploy só |
| H2 · Etapas passo 3 | P15 | `H2-etapas-passo-3` | não | aprovação → deploy → operação na VPS (remover as etapas pela tela) → smoke |
| I · Automações | P16 | `I-automacoes` | não | web + worker |
| J · IA | P17 | `J-ia` | não | web + worker |

Regra de cada pacote (spec §8.2–8.3): merge contínuo com CI 100% verde; prints `antes | depois | mockup` (antes = worktree destacada no `origin/ramon` anterior ao pacote; mockup recortado na mesma região e largura), primeiro claro, depois escuro, contraste ≥ 4,5:1; **o Eduardo aprova o `comparar.html` do pacote** → **um deploy por pacote**, comando pronto para ele rodar com `!` (ssh de escrita é barrado ao Claude); smoke em bloco no `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md`, letra = a próxima livre na hora do PR.

## 4. Como executar (vale para todo plano)

- `superpowers:subagent-driven-development`, **um plano por vez**; um worktree por PR a partir de `origin/ramon` (`superpowers:using-git-worktrees`). No worktree novo: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest; `node_modules` existe no checkout principal). Se o vitest acusar `postcss-import`, é a junção: instalar de verdade.
- **Testes:** `TZ=UTC npx vitest run <arquivo>` (o `pnpm test` roda tudo com `TZ=UTC`). **Lint JS/Vue:** `npx eslint <arquivos>`. **Ruby:** sem ambiente local; specs no CI do PR (o CI só roda em `pull_request`: abrir o PR em rascunho cedo para ver o vermelho), lint `rubocop-vps <arquivos>` (linha ≤ 150).
- **Skills do Matt em todo PR:** `mattpocock-skills:tdd` (teste antes), `mattpocock-skills:codebase-design` (módulo profundo, costura certa), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo.
- **Hooks:** nunca pular (`--no-verify`, `core.hooksPath=/dev/null`). Hook que falhar se investiga e se corrige (quase sempre é `node_modules` do worktree). Os planos foram alinhados a esta regra em 07/12.
- **Nomes:** antes de criar constante, classe ou componente, `git grep` no `origin/ramon`; se outro pacote já criou, usar o de lá. Nomes canônicos conferidos entre planos em 07/12: `ITEM_LATERAL*` (P02, menu lateral) × `ITEM_POP`/`ITEM_POP_ALTO` (P05, item de popover; o P09 e o P11 consomem); `SEGMENTADO`/`SEGMENTADO_BOTAO`/`SEGMENTADO_ATIVO` (P04; o P12 consome); `CartaoProcesso` padrão `'painel'`, o P17 passa `variante="fio"` e põe a margem (`RASTRO_CARTAO`); variante do clone do arraste `[.ramon-drag-lift_&]:!hidden` (P12 e P13); `--rh-danger-fg` = `text-[rgb(var(--ramon-perigo-texto))]` em todos; pasta do pacote G = `G-funil`.
- **i18n:** chaves em `en/ramon.json` **e** `pt_BR/ramon.json` (decisão do Eduardo em 07/12, pendência 9; o CLAUDE.md do hub já diz isso). Backend: `en.yml`; textos do rastro da IA como constante PT no Ruby (P17, precedente coach/doc_match/fluxo).
- Arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (tabela "Arquivos do core editados", fase "visual-liderhub Pnn"). Núcleo → conferir o par em `enterprise/`. Migração → `schema.rb` via scratch DB na VPS, comando para o Eduardo. Conventional Commits. Repo público: só dado fictício do mockup (único nome real: Eduardo Schlata). Texto que fala com cliente é gate do Eduardo (nenhum plano desta frente liga texto novo ao cliente).
- Ao concluir a frente: D1–D24 em `docs/regras-de-design.md` (o P01 já registra).

---

## 5. Matriz de cobertura

`T` = task do plano. Onde há mais de um dono, cada um faz a sua parte da tela.

### 5.1 Decisões D1–D24 (valor final)

| # | Valor que vale | Onde |
|---|---|---|
| D1 | bolha enviada verde (#D9FDD3 / #005C4B) | P06 T3 |
| D2 | fundos de hoje, claro e escuro | P01 T2 (Step 8, `git diff` sem troca de fundo) + Global Constraints de todos |
| D3 | Geist + Geist Mono variáveis `wght@100..900` | P01 T2 |
| D4 | painel híbrido: ETAPA/VALOR 40 + linhas de 32 | P01 T3 (`LINHA_DADO*`) · P09 T1, T3, T4, T5 |
| D5 | bolinha na cor da etapa, chip neutro | P01 T2 (`.ramon-stage-dot`) · P04 T3 (`CHIP_ETAPA`) · P05 T4 · P12 T5–T6 · P13 T2, T5 · P16 T4 |
| D6 | barra do cartão na cor da etapa | P12 T3 (`MiniEsteira` por `is_won`) |
| D7 | pessoa redonda; IA e integração quadradas 25% | P01 T4 (`AvatarIniciais`) + todos os consumidores |
| D8 | IA petróleo #0B5560/#0E6B73, robô #5EEAD4 | P01 T2–T3 (`n-ia`, `AVATAR_IA`) · P05 T5 · P17 T3 |
| D9 | recebida branca com borda | P01 T2 (`--ramon-recebida*`) · P06 T3 |
| D10 | bolha LiderHub: raio 20, sem rabicho, hora fora, 4 px | P01 T3 (`RAIO_BOLHA`) · P06 T3–T4 · P16 T8 (prévia) |
| D11 | Geist Mono só no número | P01 T3 + todos |
| D12 | selo de não lidas verde translúcido (#006B57 / #25D366) | P01 T2 · P04 T3 (`SELO_NAO_LIDA`) · P02 T2 (ponto do sino) |
| D13 | selecionada = fundo `bg-n-alpha-2`, sem filete | P01 T2 (apelido) · P04 T3 |
| D14 | chips de status com número | P03 T1–T3 · P04 T4 |
| D15 | contador do menu = número simples, ativo 600 | P02 T4 (`CONTADOR_MENU`) |
| D16 | painel 340 fixo | P09 T2 · P11 T4 |
| D17 | linha Atendente (sai a faixa) | P09 T4 |
| D18 | etapa no cabeçalho com seletor + "›" com gates | P05 T1, T4 |
| D19 | arrastar = levantar | P01 T2 (`.ramon-drag-lift`) · P12 T7 |
| D20 | % da coluna = conversão; ponderado no rodapé | P12 T6 |
| D21 | iniciais pastel por hash (12 matizes) | P01 T1 (`corDoNome`) |
| D22 | identidade compacta | P09 T3 · P11 T4 |
| D23 | abas fora da fase desabilitadas no lugar | P09 T2 |
| D24 | botão ghost 28 `panel-left` que recolhe o menu | P09 T8 (`BotaoRecolherMenu`, `useMenuConversas`) · P18 (telas de conversa da IA herdam) |

### 5.2 Respostas do Eduardo (06–07/12) e decisões menores

| Resposta / decisão | Onde |
|---|---|
| 1 · IA sem nome próprio | P05 T5 · P06 T4 (`RAMON.FIO.IA`) · P17 T3 |
| 2 · Desenho 2 (etapas, reunião = compromisso, Closer de apoio) | P12 T2, T5 · P14 · P15 |
| 3 · prioridade única | P08a T2–T6 (coluna, cópia, API, fluxos, rake) · P08b T8–T10 (telas) · P08c T13 · P09 T9 · P12 T2/T5 |
| 4 · Minhas/Não atribuídas/Todas no topo da lista | P04 T4 (alternativa `#filtros-menu`, `p4-*`: não implementar) |
| 5 · ligação gravada, aviso falado | P18 T2 |
| 6 · 👍/👎 todos avaliam, só o Eduardo publica | P18 T3 |
| 7 · "Manter a IA" na caixa de resposta | P07 T3, T6 |
| 8 · limite por dia no QUANDO | P16 T9 (`#limite-cabecalho`, `p8-cabecalho`: não implementar) |
| 9 · selo de prazo 5 min / ≤ 2 min âmbar / vencido vermelho | P04 T1, T3 (`SeloPrazo`) |
| 10 · sino no trilho | P02 T2–T3 (`#sino-faixa*`, `p10-*`: não implementar) |
| 11 · chip da IA também no Escritório | P05 T5 |
| 12 · contagem nos chips | P03 · P04 T4 |
| 13 · rótulo do trilho em `--rh-text-2` | P02 T3 |
| 14 · Pendentes ativo neutro | P04 T4 |
| 15 · nome do contato inteiro (degraus) | P05 T8 |
| 16 · D23 apagadas no lugar | P09 T2 |
| 17 · Closer só recebe com reunião (07/12) | P15 Global Constraints + T8 (guarda: diff vazio em `extrato_variavel.rb`, `lead_comissao.rb`, `papeis.rb`) · P12/P13 não mexem em comissão |
| 07/12 (1) Reunião realizada índigo #6366F1 junto do E2 | P14 T0 (comando de cores) e T1 (seed) |
| 07/12 (2) Closer de apoio = `user-round-check` | P12 T2, T5 (a fonte do sinal é a decisão 1a do P12) |
| 07/12 (3) contador do sino vermelho cheio | P02 T2–T3 (`n-badge`) |
| a · contador do sino | P02 T2 |
| b · histórico do Assistente em 260 | P18 T5 |
| c · "Perfil da IA" e "Ver o que a IA anotou" no menu do chip | P05 T5 (Perfil da IA, só admin) · P18 T4 ("Ver o que a IA anotou", com o cartão da A5) |
| d · ações no hover do cartão | P13 T2–T4 |
| e · Lista: Responsável único, sem telefone | P13 T5 |
| f · automação desligada sem data | P16 T7 |
| g · aviso "o motor não desfaz" | P16 T11 |
| h · prévia "Como chega na conversa" | P16 T8 |
| i · "IA do Comercial" / "IA de andamento" | P05 T5 · P17 |
| j · fonte da prioridade única | **decidida 07/12: opção B** (`leads.priority` na escala da conversa, com migração; conflito: vale a do lead, lead sem prioridade herda a da conversa) — P08 inteiro |
| §7 movimento | flash/chip: P09 T7 · digitando: P06 T7 · arraste: P12 T7 · esqueleto: P04 T5, P05 T8, P06 T9, P09 T2, P12 T9 · spinner: P17 T3 · popover: P05/P09 · nó novo: P16 T4 · abrir conversa (fade 100): **P06 T9b + P09 T2** (acrescentados em 07/12) · FLIP da conversa nova: não implementado (P04, pergunta no PR) · entrada de página: o prompt dá só o teto ("no máximo 8 px"), sem animação = cumpre |

### 5.3 Etapas

| Passo | O quê | Onde |
|---|---|---|
| E1 | Negociação → Proposta (label fica) + cores da 5.5 | P14 T0 (roteiro para o Eduardo; cores por comando, porque a paleta da tela não tem 6 delas) |
| E2 | etapa Assinatura #8B5CF6 por rake; ZapSign → Assinatura; Última chance aceita Assinatura; Assinatura parada → Última chance | P14 T1–T4 (T3 entra: pendência 5.5-6 = "sim", 07/12) |
| E3 | tira Reunião agendada/realizada; registrar reunião → Proposta | P15 T1–T9 (T6 com o `LABEL_EVENTO` decidido em 07/12: Proposta = `QualifiedLead`, Assinatura = `InitiateCheckout`) |
| "›" com etapas por label/`is_won` | o "›" de Assinatura vai ao ganho sem olhar o label | P05 T1 (`proximaEtapa`) |

### 5.4 Rotas e estados do index do mockup

| Rota (`index.html#…`) | Onde |
|---|---|
| `#conversas-comercial` (Principal) | P02 T4–T5 (menu) · P04 T3–T4 (lista) · P05 T8 (cabeçalho) · P06 T2–T5 (fio) · P07 T6 (caixa) · P09 T2–T6 (painel) |
| `?lateral=fechado&vista=abertas` | P04 T4 · P05 T8 (842/682) · P07 (842) · P09 T8 (D24: menu volta) |
| `?menu=botao&recolhido=1` / `=0` | P09 T8 (`?menu=auto`, `?menu=fixo`: só registro) |
| `#conversas-notificacoes` (Sino aberto) | P02 T1–T3 |
| `#filtros-menu`, `#filtros-menu-recolhido`, `#sino-faixa`, `#sino-faixa-aberto` | reprovadas: **não implementar** |
| `#menu-etapa` | P05 T4 (+ P14/P15 conferem a lista de etapas no smoke) |
| `#menu-ia` | P05 T5 |
| `#menu-macros` | P05 T6 |
| `#menu-resolver` | P05 T7 |
| `#menu-mais` | P05 T7 |
| `#manter-ia` | P07 T3, T6 |
| `#nota` | P06 T5 (bolha com autor) · P07 T2, T7 (caixa, menção) |
| `#perdido` (D23) | P05 T8 · P06 T2 (separador "30/11") · P09 T2–T3 · P07 (divergência 5); `?abas=somem` só comparação |
| `#vazio` | P04 T5 (lista vazia + "Selecione uma conversa") |
| `#carregando` | P04 T5 (lista) · P05 T8 (`CabecalhoEsqueleto`) · P06 T9 (fio) · **P07 T7b (caixa desabilitada, acrescentada em 07/12)** · P09 T2 (painel) |
| `#erro` | P04 T2, T5 (falha da lista) · P06 T6 (bolha que falhou) |
| `#conversas-escritorio` | P04 · P05 T8 · P06 · P07 T4 (Andamento) · P10 · P11 T4–T6 |
| `?menucliente=aberto#escritorio` | P11 T5 |
| `#funil` (arraste) · `#funil-solto` | P12 T5–T8 |
| `#funil-hover` | P13 T2–T4, T6 |
| `#funil-recolhida` | P12 T6 |
| `#funil-lista` | P13 T5–T6 |
| `#funil-vazio` | P12 T6 (+ P14 smoke: Assinatura vazia em produção) |
| `#funil-vazio-filtro` | P12 T9 |
| `#funil-carregando` | P12 T9 |
| `#automacoes` (Editor) | P16 T1–T6, T8 |
| `#automacoes-lista` | P16 T10 |
| `#automacoes-erro` | P16 T4, T6, T8 |
| `#automacoes-desligada` | P16 T7 |
| `#automacoes-executada` | P16 T11 |
| `#automacoes-limite-quando` | P16 T9 |
| `#automacoes-limite-cabecalho` | reprovada: **não implementar** |
| `#ligacao` · `-tocando` · `-chamada` · `-encerrada` | P18 T2 (referência) |
| `#ia-conversa` | P17 T1–T4 (rastro, cartão) · P18 T3 (👍/👎) |
| `#ia-aprendizado` | P18 T3 (casca do menu da Intranet: P02 T6) |
| `#ia-dados` | P18 T4 |
| `#ia-assistente` · `-inicio` · `-pensando` · `-rascunho` | P18 T5 (menu da Intranet no `-inicio`: P02 T6) |
| `#componentes` | P01 T5 |
| `#conversas-comercial!d` (gaveta Decisões) | sem tela: D1–D24 em `regras-de-design.md` (P01 T5) |

### 5.5 Prints (os 115 do mapa)

| Print(s) | Onde |
|---|---|
| `_componentes-claro-escuro.png` | P01 T5–T6 |
| `_componentes-alternativas.png` | só comparação |
| `notificacoes-claro/escuro` | P02 T2–T3, T7 |
| `conversas-comercial-claro/escuro` | P02 T7 · P04 T7 · P05 T9 · P06 T10 · P07 T8 · P09 T10 (cada um recorta a sua região) |
| `conversas-comercial-painel-fechado` | P04 · P05 · P07 · P09 T8 |
| `conversas-alternativas-claro/escuro`, `conversas-status-sem-numero`, `conversas-menu-auto`, `d24-fixo` | só comparação / registro |
| `conversas-menu-botao` | P05 T8 (~702) · P09 T8 |
| `d24-botao-aberto`, `d24-botao-recolhido`, `d24-comparacao` | P09 T8, T10 |
| `conversas-menu-etapa-claro/escuro` | P05 T4 · P15 T9 (lista de 9 etapas) |
| `conversas-menu-ia-claro/escuro` | P05 T5 |
| `conversas-menu-macros-claro/escuro` | P05 T6 |
| `conversas-menu-resolver-claro/escuro` | P05 T7 |
| `conversas-menu-mais-claro/escuro` | P05 T7 |
| `conversas-manter-ia-claro/escuro` | P07 T6, T8 |
| `conversas-nota-claro/escuro` | P06 T5 · P07 T7 |
| `conversas-perdido-claro/escuro` (= `-desabilitadas-*`) | P05 · P06 · P09 T2–T3 |
| `conversas-vazio-claro/escuro` | P04 T5 |
| `conversas-carregando-claro/escuro` | P04 T5 · P05 T8 · P06 T9 · P07 T7b · P09 T2 |
| `conversas-erro-claro/escuro` | P04 T5 · P06 T6 |
| `conversas-escritorio-claro/escuro` | P04 · P05 · P06 · P07 · P11 T4–T7 |
| `conversas-escritorio-painel-fechado-escuro` | P04 · P05 · P11 |
| `conversas-escritorio-menu-cliente` | P11 T5 |
| `p4-topo-claro` (= `#comercial`) | P04 T4 |
| `p4-menu-claro`, `p4-menu-recolhido-claro`, `p4-comparacao` | registro (reprovada) |
| `p10-trilho-claro`, `p10-trilho-aberto-claro` (= `#notificacoes`) | P02 T3 |
| `p10-faixa-claro`, `p10-faixa-aberto-claro`, `p10-comparacao` | registro (reprovada) |
| `funil-claro/escuro`, `funil-solto`, `index-funil` | P12 T5–T10 · P14 T4 (colunas Proposta/Assinatura) · P15 T9 |
| `funil-alternativas`, `funil-escuro-alternativas` | só comparação |
| `funil-recolhida-claro/escuro` | P12 T6 |
| `funil-vazio-claro/escuro` | P12 T6 |
| `funil-vazio-filtro-claro/escuro` | P12 T9 |
| `funil-carregando-claro/escuro` | P12 T9 |
| `funil-hover-claro/escuro` | P13 T6 |
| `funil-lista-claro/escuro` | P13 T6 |
| `automacoes-claro/escuro` | P16 T5, T12 |
| `automacoes-alternativas`, `-alternativas-escuro` | só comparação |
| `automacoes-lista-claro/escuro` | P16 T10 |
| `automacoes-erro-claro/escuro` | P16 T6, T8 |
| `automacoes-desligada-claro/escuro` | P16 T7 |
| `automacoes-executada-claro/escuro` | P16 T11 |
| `p8-quando-claro` | P16 T9 |
| `p8-cabecalho-claro`, `p8-comparacao` | registro (reprovada) |
| `ia-conversa-claro/escuro` | P17 T4–T5 (cartão também na P11 T2) |
| `ia-conversa-alternativas` | só comparação |
| `ia-aprendizado-claro/escuro` | P18 T3 · P02 T6 (casca da Intranet) |
| `ia-dados-claro/escuro`, `index-ia-dados` | P18 T4 |
| `ia-assistente-claro/escuro` | P18 T5 |
| `ia-assistente-inicio/pensando/rascunho-claro/escuro` | P18 T5 (`-inicio`: menu da Intranet no P02 T6) |
| `ia-*-alternativas` (aprendizado, dados, assistente, assistente-inicio, assistente-rascunho) | só comparação |
| `ligacao-claro/escuro`, `-claro-inteira`, `-escuro-inteira`, `ligacao-index` | P18 T2 · P05 T8 (só o degrau ~792 do cabeçalho) |
| `ligacao-alternativas-inteira` | só comparação |
| `index-decisoes`, `index-decisoes-inteira` | sem tela (P01 T5 registra as decisões) |

Nada do mapa ficou sem dono. Referência LiderHub (`2026-12-06-liderhub-referencia\`): só consulta, nunca alvo.

---

## 6. Decisões pendentes do Eduardo

**Decididas em 07/12 (já aplicadas nos planos):**

| # | Pendência | Decisão | Plano |
|---|---|---|---|
| 1 | Cor da Reunião realizada entre E2 e E3 | #6366F1 junto do E2 (as duas de reunião ficam índigo até o E3 tirá-las) | P14 T0/T1 |
| 2 | Ícone do Closer de apoio | `user-round-check`, como no mockup | P12 T5 |
| 3 | Pergunta 17 (negócio) | o Closer **só** recebe com reunião; nenhum plano mexe em extrato/comissão (proposta de entrada no `decision-log.md` no P15, aguardando o "aprovado") | P15 T8 |
| 4 | Contador do sino | vermelho cheio | P02 T2–T3 |
| 5 | Decisão menor j: fonte da prioridade única | **opção B: migrar para um campo só** (ele escolheu sabendo que exige migração, comando na VPS e mais PRs). Campo = `leads.priority` com o enum da conversa; a conversa mantém a coluna dela (Chatwoot e Escritório sem lead) e o `Ramon::PrioridadeUnica` copia nos dois sentidos. Conflito ao ligar conversa a lead e no alinhamento: **vale a do lead**; lead sem prioridade herda a da conversa. **Desempate** (conversa com 2+ leads de prioridades diferentes): vale o lead atualizado por último. **Quadros salvos do funil** com filtro de prioridade: **convertidos automaticamente** pelo rake (P08 Task 6b; id inexistente descarta só esse filtro, com log). Na tela, uma prioridade só (Urgente, Alta, Média, Baixa, Sem prioridade), lista fixa de 4 | P08 reescrito: P08a (backend + migração), P08b (telas), P08c (limpeza, ≥ 7 dias depois); P09 T9 e P12 T2/T5 no contrato novo (`lead.priority`) |
| 6 | E2: Assinatura parada no `Ramon::FunilTempoJob` → Última chance | **sim**, entra | P14 T3 |
| 7 | E3: `Ramon::MetaConversoes::LABEL_EVENTO` | **aprovado** (vale quando a Meta for religada): entrar em Proposta = `QualifiedLead`, em Assinatura = `InitiateCheckout`; contrato assinado continua como a conversão (`Purchase`) | P15 T6 |
| 9 | i18n do front | `en.json` **e** `pt_BR.json` (inclusive os `ramon.json`); o CLAUDE.md do hub já foi corrigido | todos os planos de front |

**Abertas:**

| # | Pendência | Recomendação | Trava |
|---|---|---|---|
| 8 | Decisões menores a–i | valem como no mockup; cada PR lista a sua para confirmar no print: b histórico do Assistente em 260 · c "Ver o que a IA anotou" e "Perfil da IA" no menu do chip · d hover do cartão (Mover/Atribuir para 1 lead) · e Lista com Responsável único e sem telefone · f desligada sem data · g aviso de falha só se o motor não desfaz · h prévia "Como chega na conversa" · i descritores da caixa | nada trava |
| 10 | Opcionais fora do escopo, só se ele pedir | filtro "Com reunião" no funil; Closer primeiro no handoff do gov.br (`Ramon::Documentos::Responsavel`); previsão de fechamento (migração própria); nome para o cliente de cada etapa no portal (gate dele); frase "ultima_chance só depois da reunião" do `SYSTEM_PROMPT` do `FunilObservador` (P15 deixou fora; precisa de PR próprio depois do E3) | — |

**Perguntas que vão no corpo do PR e no `comparar.html` (não travam; vale o mockup até ele dizer outra coisa):**
- P02: avatar "ES" do perfil (mantém o `SidebarProfileMenu`); contadores de Menções/Participantes/Não atendidas/Pastas (sem backend); grupo "Anteriores" do sino; notificação "IA preparou uma resposta" (sem `notification_type`).
- P04: "Seg" = 2 a 6 dias; selo de prazo só em Aberta/Pendente da caixa que cria lead; cartão expandido desligado; sem FLIP; vazio e 8 esqueletos do mockup (o prompt diz outra frase e 6).
- P05: menu da IA sem "Atendendo desde…"; Macros numa lista só; colunas de reunião até o E3.
- P06: rótulo do dia também na Equipe; linha de falha na Equipe; "digitando" da IA sem backend que emita (sugestão: junto do P17).
- P07: as 5 divergências (chave ligada por padrão; chave no Escritório; e-mail no lugar da função na menção; Modelos no ⋯ abaixo de 380; chave no Perdido).
- P09: Origem "Meta Ads · …"; "Sem valor" em slate-11; linhas que o mockup omite no Perdido; motivo da perda sem quem moveu; `RETRY` global "Tentar de novo".
- P10/P11: "pela IA" na atribuição; CPF inteiro no clique; expediente seg–sex 7h–20h; URLs do ADVBOX; "Fase:" da IA × do mockup; local da perícia; formato do telefone.
- P12: 1a–1g (fonte do Closer de apoio, chip "Últimos 30 dias", temperatura/Aguardando, cidade no subtítulo, conversão das etapas de ganho, total do funil, gestão dos quadros).
- P13: Atribuir = SDR (desabilitado para não-admin); lead movido no topo; Lista a 1280 rola.
- P16: dados fictícios e as diferenças aceitas listadas na T12.
- P17: quem emite "Guardou…"; textos de "nenhum processo"/"não respondeu"; cartão único; "IA leu" a cada mensagem.
- P18: as 10 decisões D-LIG/D-APR/D-DADOS/D-ASSIST, 1ª task de cada plano futuro.

---

## 7. Revisão de cobertura de 07/12 (o que mudou nos planos)

- **Sem dono, acrescentado:** P07 **Task 7b** (caixa desabilitada "Carregando a conversa…" do `#carregando`); P06 **Task 9b** + P09 Task 2 (fade de 100 ao abrir a conversa sobre o vazio, prompt §7).
- **Nomes alinhados:** `ITEM_POP` no P09/P11 (era `ITEM_MENU`, que o P05 não cria); P02 e P05 citam os nomes certos um do outro; `SEGMENTADO_BOTAO`/`SEGMENTADO_ATIVO` do P04 no P12 e no P01 (o P12 criava `SEGMENTO`/`SEGMENTO_ATIVO`); popover do P09 citado no P11 com a posição nova (`right-1`) e `MENU_FLUTUANTE`.
- **Contratos alinhados:** `CartaoProcesso` (P11 padrão `'painel'`, fio sem margem vertical; P17 passa `variante="fio"` e `RASTRO_CARTAO`); P13 com a variante do clone do P12 (`[.ramon-drag-lift_&]:!hidden`), `--rh-danger-fg` do P01 e `totalSemFiltro` no `FunilSemResultado` da Lista; P14 não diz mais que o P05 consome `ASSINATURA` (o `proximaEtapa` já leva a Assinatura ao ganho); pasta do pacote G = `G-funil` no P12; D24 nas telas de conversa da IA registrado no P18.
- **Hooks:** os 13 planos que pulavam o hook (`core.hooksPath=/dev/null`) agora mandam investigar e corrigir.
- **07/12 (2), decisões 5, 6, 7 e 9 do Eduardo aplicadas:**
  - P08 reescrito na opção B: P08a, P08b e P08c, com migração, rake e o comando de deploy do pacote E;
  - P09 T9 e P12 T2/T5 no contrato `lead.priority` + `helpers/prioridade.js`; P09 Step 9 aponta para o deploy do P08;
  - P14 T3 confirmada;
  - P15 T6 com o `LABEL_EVENTO` aprovado (o formulário da T1 fica com 3 perguntas); P15 T2 sem "3 prioridades" no nome do spec do seed;
  - P05/P18: i18n citando a decisão;
  - spec §5.3 j, §5.5, §9, §10.2 e §12.
- **07/12 (3), mais duas decisões do Eduardo no P08:**
  - desempate da conversa com 2+ leads = o lead atualizado por último;
  - quadros salvos do funil convertidos automaticamente: Task 6b nova no rake do P08a, mais R3, a leitura da Task 1 e o smoke/ensaio do dia seguinte na Task 12;
  - P09 e P12 não citam o filtro antigo: sem mudança.
- **Spec:** pergunta 17 e pendências 1–4 marcadas como decididas; ordem dos pacotes com H2 depois de G; dependências da tabela §9 completadas (P04 em P09/P11/P12); §10.5 cita o `Ramon::RastroIa` do P17; nome dos arquivos de plano corrigido; seção "Planos".
