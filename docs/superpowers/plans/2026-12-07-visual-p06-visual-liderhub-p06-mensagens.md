# Visual LiderHub · P06 · Área de mensagens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O fio da conversa (caixas Comercial e Escritório) fica igual ao mockup aprovado: canvas de hoje com conteúdo de no máximo 760 centrado, bolha recebida branca com borda e enviada verde, raio 20 sem rabicho, hora fora da bolha em mono, bolhas seguidas do mesmo autor a 4 px com avatar 28 e hora só na última, separador de dia em toda caixa ("Hoje", "Ontem", "Seg", "30/11"), "digitando" com três pontos, nota privada com autor, mensagem que falhou com "Não enviada · Tentar de novo", o rastro do `RamonEvent` em pele neutra e o fio em esqueleto (`#carregando`) no lugar do spinner.

**Architecture:** Uma regra só de agrupamento e de dia para todas as caixas, num módulo puro `R/helpers/fio.js` (`blocosDoFio`, `tipoDoAutor`), que o `MessageList.vue` consome no lugar da lógica que hoje só vale para a Equipe. A pele da bolha muda só nos mapas do `Base.vue` (ponto de extensão do prompt §6.1.5); a hora sai da bolha e passa para a área `meta` da grade que o `Message.vue` já tem. Três componentes novos no namespace ramon (`AvatarDaMensagem`, `DigitandoNoFio`, `FioCarregando`) cobrem D7, o "digitando" e o esqueleto; o selo do WhatsApp é o `SeloWhats.vue` com o contrato do P05. A caixa Equipe continua com a cara dela (bolha cinza, hora dentro, 8 %), salvo a pílula do dia e os rótulos do dia, que passam a ser os mesmos de todas as caixas (prompt §6.1.5: "alinhar as duas").

**Tech Stack:** Vue 3 `<script setup>` + Tailwind (fork Chatwoot v4.15.1, branch `ramon`), vitest + @vue/test-utils, harness de prints `tmp/design-harness` (Vite, porta 6180) + Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§2, §5.1 D1/D7/D9/D10/D11, §6 linha "Mensagens", §8, §12). Especificação fina: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.1.5, §5.6, §5.8, §5.9, §5.10, §7 (linha "Digitando"), §6.5.1 ("Rastro", só a pele), §9 PR 4 e "Conversas: mensagens (PR 4)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html` (`#comercial`, `#nota`, `#erro`, o fio de `#carregando` nas linhas 806–814 e o separador "30/11" do fio de `#perdido` na linha 786; CSS em `base.css` linhas 338–433 (avatar, selo, conversa) e 565–566 (`.esq`), `conversas.html` linhas 48–53, 195–198 e 204–208). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\conversas-{comercial,nota,erro,carregando}-{claro,escuro}.png`. Os tipos novos de evento (leu, consultou o ADVBOX, guardou) e o `CartaoProcesso` no fio são do **P17**, não daqui.

**Pacote de aprovação:** D · Conversa (junto do P05 cabeçalho e do P07 caixa de resposta). **Depende de:** P01 (tokens e kit). **Backend:** nenhum.

**Regra de engenharia (Eduardo):** skills do Matt neste PR. `mattpocock-skills:tdd` (teste antes do código em cada task, vertical: um teste, o código mínimo, o próximo), `mattpocock-skills:codebase-design` (a costura é `R/helpers/fio.js`: o `MessageList` não decide agrupamento nem dia; `AvatarDaMensagem` é a única porta de D7 no fio), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

## Global Constraints

Valores do mockup (vence o prompt em detalhe visual; spec §0). `D/` = `app/javascript/dashboard/`, `R/` = `D/routes/dashboard/ramon/`.

- **Fundo do fio:** a classe de hoje, `bg-n-surface-1` (#FFFFFF / #121212 = `--rh-canvas` nos dois temas, D2). Nenhum componente troca classe de fundo (`ConversationBox.vue`, `MessagesView.vue:560` e `MessageList.vue:205` ficam como estão).
- **Largura do fio:** conteúdo com no máximo **760** (padding 16 incluído, conteúdo útil 728), centrado: `md:px-[max(1rem,calc((100%-728px)/2))]` no `<ul>` fora da Equipe; `px-4` continua. Equipe mantém `md:px-[8%]`.
- **Bolha recebida (D9):** fundo `--ramon-recebida` (#FFFFFF / #222222) + borda 1 px `--ramon-recebida-borda` (#E8E8E8 / #2C2C2C). Classes: `bg-[rgb(var(--ramon-recebida))] border border-[rgb(var(--ramon-recebida-borda))] text-n-slate-12`. Só fora da Equipe; na Equipe a do colega segue `bg-n-slate-4`.
- **Bolha enviada (D1):** `bg-[rgb(var(--ramon-enviada))] text-n-slate-12` (#D9FDD3 / #005C4B, texto #111111 / #EDEDED), sem borda. Vale para AGENT, BOT e TEMPLATE (já é assim).
- **Forma (D10 = LiderHub):** `rounded-[20px]` nos 4 cantos (constante `RAIO_BOLHA` do P01), sem rabicho, sem `left-bubble`/`right-bubble` (a regra `.group-with-next + …` do `Message.vue` não alcança as caixas de cliente). Padding do texto **12 × 14** (`px-3.5 py-3`), corpo **14/22** (`text-sm leading-[22px]`, `TEXTO_CORPO` do P01), `[overflow-wrap:anywhere]`. Sem sombra.
- **Largura da bolha:** o menor de **65 %** da linha e **560 px**: trilha `fit-content(min(65%,560px))` na grade do `Message.vue`.
- **Avatar ao lado da bolha (D7, D21):** **28**, alinhado à base da bolha (o invólucro `[grid-area:avatar] flex items-end` de hoje), **8** entre avatar e bolha (`gap-x-2`). IA = quadrado `rounded-[25%]` `bg-n-ia` (#0B5560 / #0E6B73) com `i-lucide-bot` a 62 % em `--ramon-ia-robo` #5EEAD4 (`AvatarIniciais` tipo `ia` do P01); pessoa = redondo de iniciais pastel (D21, `AvatarIniciais` tipo `pessoa`) ou foto; contato = redondo, à esquerda, com selo do WhatsApp **12** só em caixa WhatsApp: `SeloWhats.vue` `:tamanho="12"` (contrato do P05: `data-testid="selo-whatsapp"`, `size-3 inline-grid place-items-center rounded-full bg-n-whats text-white ring-2` + anel `ring-n-surface-1`, `i-lucide-phone size-[56%]`), posto em `absolute -right-0.5 -bottom-0.5`.
- **Mensagem em envio ou com falha local (sem `sender`):** o `createPendingMessage` (`D/helper/commons.js:46-64`) não grava autor; essa bolha é do usuário atual. `tipoDoAutor` devolve `pessoa` e o avatar usa o `getCurrentUser` (nome + `avatar_url`), nunca o quadrado da IA (sem isso, cada mensagem enviada nasceria com o robô até o servidor responder, e a falha local do `#erro` sairia com IA no lugar de "ES").
- **Agrupamento:** bolhas seguidas do **mesmo autor** (mesmo tipo, mesmo `private`, mesmo dia), em qualquer minuto, ficam a **4 px** (`mb-1`); entre grupos **16** (`mb-4`). Só a última do grupo mostra avatar e hora; a coluna de 28 continua reservada. Atividade nunca agrupa; não agrupa com a próxima que falhou; dois templates seguidos não agrupam.
- **Hora (D11):** fora da bolha, **4** abaixo (`mt-1`), recuada **6** da borda (`px-1.5`), 12/16 `font-mono tabular-nums` `text-n-slate-10` (#767676 / #888888), formato `HH:mm` (igual à Equipe). Recebida à esquerda; enviada à direita (`justify-end`). Ícones 14.
- **Recibo:** ✓ e ✓✓ entregue em `text-n-slate-10`; ✓✓ **lido** em `--ramon-lido` **#0284C7 / #53BDEB** (`text-[rgb(var(--ramon-lido))]`), no lugar do `text-[#7EB6FF]`. Equipe sem mudança (`text-n-blue-11`).
- **Separador de dia (toda caixa, inclusive Equipe):** pílula = constante nova `PILULA_DIA = 'inline-flex items-center h-6 px-2.5 rounded-full bg-n-sunken text-xs font-medium'` em `R/helpers/ui.js` (nome reservado pelo P01 para este pacote; #EFEFEF / #282828, 12/500) + `text-n-slate-11`, centrada, **16** abaixo (`mb-4`; os 16 de cima vêm do `mb-4` da mensagem anterior, o `<ul>` do `MessagesView.vue:520` é `flex flex-col` e não colapsa margem). Rótulos (prompt §6.1.5 "Hoje", "Ontem", "Seg", e o mockup `#perdido` "30/11"; a mesma regra do `horaDaLista` do P04 para os dias): mesmo dia em SP `RAMON.EQUIPE.HOJE` "Hoje"; dia anterior `RAMON.EQUIPE.ONTEM` "Ontem"; 2 a 6 dias atrás o dia da semana `RAMON.LISTA.DIA.<0–6>` ("Dom"…"Sáb"); 7 dias ou mais no mesmo ano `dd/MM` ("30/11"); outro ano `dd/MM/aaaa` (o "28/11/2026" do prompt: o ano só aparece quando muda). Data em `font-mono tabular-nums` (D11); "Hoje", "Ontem" e o dia da semana em Geist. `data-testid="equipe-dia"` fica.
- **Pílula "não lidas"** (`MessagesView.vue:539-551`): `PILULA_DIA` + `text-n-blue-11` (`--rh-accent-text` #1D4ED8 / #60A5FA) + `mb-4`, sem `shadow-lg` nem `bg-n-brand`.
- **Nota privada:** fundo `bg-n-amber-9/15` (mantém, prompt §5.6), forma da bolha (raio 20), rótulo "Nota privada" (`RAMON.NOTA_PRIVADA_ROTULO`, já existe) **11/600** `text-[11px] font-semibold text-[rgb(var(--ramon-atencao-texto))]` (#92400E / #FBBF24; a mesma cor de texto do `TOM.amber` do P01, escrita por extenso como o P01 lista nas "cores sem apelido"), `mb-0.5`. Linha de fora: `i-lucide-lock` 14 + hora (mono) + ` · ` + **autor em Geist** (`font-sans`, `data-testid="nota-autor"`); avatar 28 do autor à direita.
- **Mensagem que falhou** (`status === 'failed'` ou `contentAttributes.externalError`): bolha `bg-n-ruby-9/[.12] dark:bg-n-ruby-9/[.18]` (`--rh-danger-bg`), texto `text-n-slate-12`; no lugar da hora, `role="alert"`: `i-lucide-circle-alert` 14 + "Não enviada" (`RAMON.FIO.NAO_ENVIADA`) + ` · ` + botão "Tentar de novo" (`RAMON.FIO.TENTAR_DE_NOVO`) em `text-n-blue-11 font-medium hover:underline`; ícone e "Não enviada" em `text-[rgb(var(--ramon-perigo-texto))]` (#B4232F / #FF8A8F, a cor de texto do `TOM.ruby` do P01); fonte sans 12/16 (D11: só número vai em mono); **4** abaixo da bolha, como a hora (sai o `gap-y-2` que a grade ganha hoje com `externalError`). O motivo (`externalError`) vai no tooltip do ícone. Sem "Tentar de novo" com mais de 24 h ou sem conteúdo nem anexo (regra de hoje, `canRetry`).
- **Digitando:** pílula **56 × 36** (`w-14 h-9 rounded-full`) no fundo da bolha de quem digita (equipe/IA: enviada, à direita; contato: recebida com borda, à esquerda), avatar 28 ao lado; 3 pontos **6** (`size-1.5 rounded-full`) em `--ramon-digitando` (#00A884 / #25D366), gap 4; onda `ramon-digitando` 990 ms `ease-in-out` infinita, pico em 15 % (opacidade .4 → 1, sobe 2 px), defasagem 110 ms; `prefers-reduced-motion`: parado em opacidade .7. `role="status"` com o texto de hoje (`TYPING.*`) no `aria-label`. Some quando a bolha nasce; a bolha entra com fade de 100 ms (`motion-safe:animate-[ramon-fade_100ms_ease-out]`). **Quem dispara:** o `conversation.typing_on` do Chatwoot (colega da equipe; contato só em canal que manda digitando, como o widget; o WhatsApp Cloud não manda). O servidor não devolve o digitando a quem digita (`action_cable_listener.rb:208-216` tira o token dele). **A IA do hub não emite `typing_on` hoje** (nenhum `typing_status_manager`/`toggle_typing` em `app/services/ramon`): a pílula da IA do mockup fica desenhada e testada, mas só acende quando um backend emitir o evento (fora deste pacote; pergunta para o Eduardo no PR, Task 10).
- **Rastro neutro (`RamonEvent`):** linha central, primeira linha = constante nova `EVENTO_IA = 'inline-flex min-h-5 max-w-full items-center justify-center gap-1.5 text-center text-xs leading-4 text-n-slate-11'` em `R/helpers/ui.js` (nome reservado pelo P01; o P17 reusa), sem fundo e sem borda, ícone **16** no começo (IA: `AvatarDaMensagem` tipo `ia` tamanho 16; coach: o mesmo quadrado em `TOM.amber`), `i-lucide-check` **12** no fim em `text-[rgb(var(--ramon-ia-check))]` (#4D7C6F / #7FB3A6) quando não há ação pendente. **12** abaixo = `mb-3` do contêiner da atividade no `Message.vue` (Task 4; o P17 depende dele); o `RamonEvent` não põe margem própria. Nada em iris: o "Usar" do coach vira `bg-n-brand text-white`. Atividade nativa (`Activity.vue`) perde o fundo `bg-n-alpha-1` e o padding, e fica 12 `text-n-slate-11` com `min-h-5`.
- **Fio carregando (`#carregando`, prompt §6.1.5 "Carregando"):** no lugar do `Spinner` da primeira carga (`currentChat.dataFetched === undefined`), fora da Equipe: pílula 56 × 24 e cinco linhas de esqueleto alternando esquerda/direita (larguras 52 / 44 / 38 / 56 / 46 %, alturas 66 / 44 / 44 / 66 / 66), cada uma com círculo 28 (`mb-5`, como a hora) + bolha `rounded-[20px]`, gap 8, 16 entre linhas; tudo `bg-n-sunken` com o pulso `animate-ramon-pulso` do P04 (parado com `motion-reduce:animate-none`); `aria-busy="true"`. O spinner de "carregar anteriores" (rolar para cima) continua. Cabeçalho em esqueleto (P05) e caixa "Carregando a conversa…" (P07) não são deste pacote.
- **Mídia:** áudio, imagem e arquivo mantêm os componentes; recebem o raio 20 do mapa e a hora fora; a imagem passa o cartão interno a 12 (`Image.vue`: `rounded-lg` → `rounded-xl`).
- **i18n:** chaves novas em `D/i18n/locale/en/ramon.json` (inglês) **e** `pt_BR/ramon.json` (português), como os PRs do hub fazem (#384): `RAMON.FIO.NAO_ENVIADA` ("Not sent" / "Não enviada"), `RAMON.FIO.TENTAR_DE_NOVO` ("Try again" / "Tentar de novo"), `RAMON.FIO.IA` ("AI" / "IA"), `RAMON.FIO.CARREGANDO` ("Loading conversation" / "Carregando a conversa", `aria-label` do esqueleto). Dias da semana: `RAMON.LISTA.DIA` do P04 (`{"0":"Sun"/"Dom", …, "6":"Sat"/"Sáb"}`); se o P04 ainda não estiver no `origin/ramon`, criar essa chave com esses valores (o P04 a encontra pronta). Nenhum texto deste pacote fala com cliente (tudo é interno ao hub): sem gate de texto. O `·` é permitido sem i18n (`.eslintrc.js` allowlist `\u00b7`).
- **Cores só por classe:** nada de hex no template; `--ramon-*` por `rgb(var(--ramon-…))` (padrão do `ENVIADA` de hoje); tons do kit por `TOM.*` de `R/helpers/ui.js` quando a peça leva fundo e texto; só a cor de texto de um tom = a classe `text-[rgb(var(--ramon-…-texto))]` por extenso (sem helper para recortar o `TOM`).
- **Enterprise:** sem par (o `enterprise/` não tem JavaScript). **Backend:** nenhum; sem migração, sem `schema.rb`.
- **Testes:** `npx vitest run <arquivo>` (o `pnpm test` roda tudo com `TZ=UTC`). Hoje: **121 testes em 10 arquivos verdes** em `components-next/message` + `helpers/specs/equipe.spec.js` (conferido em 07/12). Lint `npx eslint <arquivos>`. Sem Ruby neste PR.
- **Worktree:** um por PR, a partir de `origin/ramon`; `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest).
- Repo **público**: fixtures e stories só com os nomes fictícios do mockup (Valdir Rosa, Larissa Prado) e o do Eduardo Schlata.
- Conventional Commits `feat(conversas): …`; todo arquivo do Chatwoot tocado ganha linha em `docs/FORK-PONTOS-DE-REGISTRO.md`.

## Review Focus

1. **Coluna estreita (1366, conversa de 428 px) com URL ou palavra longa sem espaço** → quebra dentro da bolha, sem rolagem horizontal do fio. Pin: Variant `largura-1366` da story (Task 1) com a URL longa + print na Task 3; asserção `[overflow-wrap:anywhere]` no spec do Base (Task 3).
2. **Contato sem nome nem foto** (só telefone, ou nome vazio) → avatar 28 redondo com o que houver, sem erro e sem bolha deslocada. Pin: `AvatarDaMensagem.spec.js` "nome vazio não quebra" (Task 4).
3. **Caixa Instagram ou e-mail** → recebida branca com borda e avatar, **sem** selo do WhatsApp; e-mail mantém a hora dentro do cartão (`w-full`). Pin: `Message.equipe.spec.js` "Instagram: avatar do contato sem selo" e Base "e-mail mantém a hora dentro" (Tasks 3 e 4).
4. **Mensagem que falhou há mais de 24 h** (ou sem conteúdo nem anexo) → "Não enviada" sem o "Tentar de novo" (o reenvio seria recusado). Pin: `MessageError.spec.js` (Task 6).
5. **Alguém digita enquanto a pessoa lê o histórico lá em cima** → a pílula aparece no fim sem puxar a rolagem; se ela já está no fim, a pílula fica à vista. Pin: watcher `isAnyoneTyping` respeitando `hasUserScrolled` (Task 7) + roteiro de smoke (Task 10).
6. **Eduardo envia e a mensagem fica em envio ou falha antes de o servidor responder** (sem `sender`) → avatar "ES" redondo à direita, nunca o robô da IA. Pin: `fio.spec.js` (`tipoDoAutor` com `status: 'progress'`/`'failed'` e sem autor → `pessoa`) e `Message.equipe.spec.js` "em envio ou com falha local, sem autor: meu avatar, nunca o da IA" (Tasks 2 e 4).
7. **Separador numa conversa antiga** (mensagem de 5 dias, de 3 semanas e do ano passado) (hoje = segunda 07/12) → "Qua", "16/11", "20/12/2025", sem dois separadores iguais seguidos. Pin: `fio.spec.js` (Task 2).

---

### Task 0: Pré-voo (worktree, interfaces do P01, baseline)

Sem código de produto. Fecha o que esta task decide para as outras: os nomes exatos que o P01 entregou.

**Files:**
- (nenhum arquivo do repo)

**Interfaces:**
- Consumes (do P01 mergeado em `origin/ramon`; nomes do plano `2026-12-07-visual-p01-visual-liderhub-p01-tokens-e-kit.md`, Global Constraints e Tasks 2–4):
  - `_ramon-brand.scss` (canais RGB, `:root`/`.dark`): `--ramon-enviada` (já), `--ramon-recebida` 255 255 255 / 34 34 34, `--ramon-recebida-borda` 232 232 232 / 44 44 44, `--ramon-ia`, `--ramon-ia-robo` 94 234 212, `--ramon-ia-check` 77 124 111 / 127 179 166, `--ramon-whats`, `--ramon-lido` 2 132 199 / 83 189 235, `--ramon-digitando` 0 168 132 / 37 211 102, `--ramon-atencao-texto` 146 64 14 / 251 191 36, `--ramon-perigo-texto` 180 35 47 / 255 138 143.
  - `theme/colors.js` em `n:`: `n-canvas`, `n-sunken`, `n-selected`, `n-ia`, `n-whats`.
  - `R/helpers/ui.js`: `RAIO_BOLHA = 'rounded-[20px]'`, `TEXTO_CORPO = 'text-sm leading-[22px]'`, `TEXTO_META = 'text-xs leading-4'`, `TOM.amber = 'bg-n-amber-9/15 text-[rgb(var(--ramon-atencao-texto))]'`, `TOM.ruby = 'bg-n-ruby-9/10 text-[rgb(var(--ramon-perigo-texto))]'`.
  - `R/components/AvatarIniciais.vue`: `<AvatarIniciais :nome :tamanho="16|20|24|28|32|36|40|56" :tipo="'pessoa'|'ia'|'integracao'" />` (pessoa = redondo pastel por `corDoNome`; ia = `rounded-[25%] bg-n-ia` + `i-lucide-bot` a 62 % em `--ramon-ia-robo`, sem letras). Não recebe foto.
- Consumes (de P04/P05, se já mergeados; pacote C entra antes do D na ordem do spec §9, e o P05 é do mesmo pacote D): `RAMON.LISTA.DIA` e `animate-ramon-pulso` (P04), `export` do `dia` em `R/helpers/equipe.js` (P04), `R/components/SeloWhats.vue` `{ tamanho: 16 | 12 = 16, anel: String = 'ring-n-surface-1' }` (P05). Faltou → a task que usa cria com exatamente esse contrato (o P04/P05 encontra pronto e reusa).
- Produces: a tabela "nome esperado → nome real no `origin/ramon`" no corpo do PR. **Regra:** se o P01 mergeado mudou algum nome, usar o mergeado em todo o plano (testes inclusive) e anotar; peça que faltar → criar no mesmo lugar e no formato acima, na task que a usa.

- [ ] **Step 1: Worktree a partir do `origin/ramon`**

```bash
cd C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin
git worktree add ../ramon-hub-p06 -b feat/visual-p06-mensagens origin/ramon
cd ../ramon-hub-p06
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
```

Expected: install sem erro; `node_modules/.bin/vitest` e `node_modules/.bin/eslint` existem.

- [ ] **Step 2: Conferir as interfaces do P01, P04 e P05** (lista acima) com `git grep -n "ramon-recebida\|ramon-lido\|ramon-digitando\|ramon-ia-robo\|ramon-ia-check\|RAIO_BOLHA\|TEXTO_CORPO\|AvatarIniciais\|PILULA_DIA\|EVENTO_IA\|ramon-pulso\|export const dia\|SeloWhats" origin/ramon -- app/javascript theme tailwind.config.js` e `git grep -n '"DIA"' origin/ramon -- app/javascript/dashboard/i18n/locale/en/ramon.json`. Anotar a tabela (o que existe e o que este PR cria).

- [ ] **Step 3: Baseline verde**

Run: `npx vitest run app/javascript/dashboard/components-next/message app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipe.spec.js`
Expected: `Test Files 10 passed`, `Tests 121 passed` (ou o número que o P01 tiver deixado; anotar).

---

### Task 1: Story do fio + prints "antes"

Ferramenta de aceite de todas as tasks. As Variants têm o nome da sub-rota do mockup.

**Files:**
- Copy: `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` → `tmp/design-harness/` (pasta ignorada pelo git)
- Create: `app/javascript/dashboard/components-next/message/fixtures/fioComercial.js`
- Create: `app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue`

**Interfaces:**
- Produces:
  - `fioComercial(agoraMs: number, { comFalha?: boolean, urlLonga?: boolean } = {}) -> Array<MensagemSnakeCase>`: as mensagens do mockup `conversas.html#comercial` (linhas 735–783), `created_at` relativo a `agoraMs` no fuso local. Ontem 19:41 "Boa noite! Vi o anúncio sobre auxílio-acidente." e 19:42 "Machuquei a mão numa prensa em 2024, fiquei afastado e já voltei a trabalhar. Tenho direito a alguma coisa?" (Valdir Rosa, `message_type: 0`, `sender: { id: 50, type: 'contact', name: 'Valdir Rosa' }`, caixa WhatsApp); atividade `ramon_event: 'fluxo'` "IA leu a mensagem"; 19:42 IA (`sender: null`, `message_type: 1`, `status: 'read'`) "Boa noite, Valdir! Obrigado por escrever. Para eu entender o seu caso: na época do acidente, qual era exatamente a sua função na empresa?"; Hoje 13:55 e 13:55 (Valdir) "Operador de prensa numa metalúrgica aqui de Joinville, de carteira assinada." / "Fiquei uns 4 meses no auxílio-doença e o INSS cortou em março do ano passado."; atividade "IA anotou a DCB: 14/03/2025"; 13:56 IA lida "Entendi. E hoje ficou alguma limitação na mão? Por exemplo, dificuldade para fechar os dedos ou segurar peso."; 13:58 nota privada de Larissa Prado (`private: true`, `sender: { type: 'user', name: 'Larissa Prado' }`) "Perfil bom: CLT e acidente na função. Com o laudo, marco a reunião com o Bruno."; 14:04 Valdir "Fiquei sem firmeza em dois dedos da mão direita. Tenho o laudo do ortopedista, posso mandar foto?". `comFalha`: + mensagem de Eduardo Schlata `status: 'failed'`, `content_attributes.external_error: 'Janela de 24 h fechada'` "Pode mandar sim, Valdir! Uma foto nítida do laudo já serve.". `urlLonga`: + recebida com `https://exemplo.invalid/laudos/ortopedia/2026/valdir-rosa-laudo-ortopedista-completo-digitalizado.pdf`.
  - `FioConversa.story.vue`: no padrão de `R/pages/EquipeChat.story.vue` (pinia ativa, `provide(routeLocationKey, reactive({ query: {} }))` porque o `Message.vue` usa `useRoute`, store real). O `init-state` de cada `<Variant title="…">` (o harness casa a Variant pelo `title` e roda o `init-state` uma vez) semeia `inboxes/SET_INBOXES` (caixa 1 `channel_type: 'Channel::Whatsapp'`, caixa 7 `equipe: true`), `SET_ALL_CONVERSATION`, `SET_CURRENT_CHAT_WINDOW` e `SET_CURRENT_USER` (Eduardo Schlata, id 1, sem foto). Cada Variant monta `MessageList` (`current-user-id` = 1) dentro de um quadro `bg-n-surface-1 overflow-hidden flex flex-col justify-end` e, quando há digitando, o `DigitandoNoFio` no slot `#after` (como o `MessagesView` fará na Task 7; até a Task 7, a Variant fica sem ele).
  - Variants e quadros: `comercial` 502 × 712 (com digitando da IA, `{ type: 'agent_bot', name: 'IA' }`), `nota` 502 × 712 (sem digitando, como o mockup esconde em `#nota`), `erro` 502 × 712 (`comFalha`, sem digitando), `equipe` 502 × 712 (caixa 7, mensagens entre colegas: regressão), `largura-1366` 428 × 712 (`urlLonga`). A Variant `carregando` entra na Task 9.

- [ ] **Step 1: Copiar o harness e criar fixture + story** (contrato acima).

- [ ] **Step 2: Subir o harness e conferir uma Variant**

Run: `npx vite --config tmp/design-harness/vite.config.mjs` (em segundo plano) e abrir `http://localhost:6180/?s=FioConversa&v=comercial`.
Expected: o fio renderiza com o código de hoje (bolha cinza, hora dentro, sem avatar à esquerda).

- [ ] **Step 3: Prints "antes"** numa worktree destacada em `origin/ramon` (nunca `git checkout origin/ramon -- arquivos` com edição não commitada): `git worktree add --detach ../ramon-hub-p06-antes origin/ramon`, instalar como na Task 0, copiar para lá (sem commitar) o harness, a fixture e a story, subir o harness e fotografar cada Variant em claro e escuro:

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=C:/Users/dudsl/AppData/Local/Temp/chrome-p06 --window-size=502,712 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/D-conversa/p06/antes-comercial-claro.png "http://localhost:6180/?s=FioConversa&v=comercial"
```

`&tema=dark` → `-escuro`; `largura-1366` com `--window-size=428,712`. Expected: 10 PNGs `antes-<variant>-{claro,escuro}.png`, Geist renderizada (não Courier).

- [ ] **Step 4: Commit**

```bash
git add app/javascript/dashboard/components-next/message/fixtures/fioComercial.js app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue
git commit -m "test(conversas): story do fio da conversa para os prints do P06"
```

---

### Task 2: Uma regra de bloco e de dia para todas as caixas (`fio.js` + `MessageList`)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/fio.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/fio.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/equipe.js:87` (só `export` no `dia`; o P04 faz o mesmo: se já veio, nada a fazer)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`PILULA_DIA`, bloco "LiderHub (07/12)" do P01)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json` (`RAMON.LISTA.DIA`, só se o P04 ainda não criou)
- Modify: `app/javascript/dashboard/components-next/message/MessageList.vue:55-83` (lógica da Equipe sai para o helper), `:131-163` (`shouldGroupWithNext` e `agruparComProxima` saem), `:205-220` (classe do `<ul>` e pílula do dia)
- Test: `app/javascript/dashboard/components-next/message/specs/MessageList.equipe.spec.js`

**Interfaces:**
- Consumes: `dia(ms) -> 'YYYY-MM-DD'` (fuso de SP) de `R/helpers/equipe.js`. O `rotuloDia` e o `horaLista` ficam como estão (a lista de hoje depende deles).
- Produces:
  - `blocosDoFio(mensagens: Array<MensagemCamelCase>, agoraMs: number) -> Array<{ dia: string | null, agruparComProxima: boolean, primeiroDoAutor: boolean }>` — mesmo tamanho e ordem de `mensagens`. `dia` = token do dia só quando o `dia()` muda em relação à anterior (senão `null`): `'HOJE'` (mesmo dia ou futuro, relógio adiantado), `'ONTEM'` (1 dia), `'SEMANA_<0-6>'` (2 a 6 dias; 0 = domingo, de `getUTCDay` sobre a data de SP), `'dd/MM'` (7+ dias no mesmo ano de `agoraMs`), `'dd/MM/aaaa'` (outro ano). Diferença de dias = `(Date.UTC(alvo) - Date.UTC(hoje)) / 86400000` sobre as strings do `dia()`. Bloco = mesmo `messageType`, mesmo autor (`senderId ?? sender?.id`), mesmo `!!private`, mesmo `dia()`; atividade (`messageType === 2`) nunca agrupa; não agrupa com a próxima `status === 'failed'`; dois `messageType === 3` seguidos não agrupam. `primeiroDoAutor` = começo de bloco.
  - `tipoDoAutor({ messageType, sender, senderType, status, additionalAttributes, contentAttributes }) -> 'ia' | 'pessoa' | 'contato'` — `messageType === 0` → `contato`; `contentAttributes.externalEcho` → `pessoa`; `sender?.type` (ou `senderType`) em `agent_bot`/`captain_assistant` → `ia`; sem `sender` e `status` `progress`/`failed` → `pessoa` (mensagem local do usuário atual); sem `sender` e sem `additionalAttributes.senderName` → `ia`; senão `pessoa`. Usado pelas Tasks 4, 7 e 8 e pelo P17.
  - `PILULA_DIA` (Global Constraints). Usado também na Task 7 (não lidas).

- [ ] **Step 1: Escrever o spec do helper** (`fio.spec.js`)

```js
import { blocosDoFio, tipoDoAutor } from '../fio';

// 07/12/2026, 14:00 em São Paulo.
const AGORA = Date.UTC(2026, 11, 7, 17, 0, 0);
const s = iso => Date.parse(iso) / 1000;
const m = (id, autor, iso, extra = {}) => ({
  id, senderId: autor, messageType: 0, createdAt: s(iso),
  status: 'sent', private: false, ...extra,
});
const campo = (lista, chave) => blocosDoFio(lista, AGORA).map(b => b[chave]);

describe('blocosDoFio', () => {
  it('separador só quando o dia muda: Ontem e Hoje', () => {
    const lista = [
      m(1, 9, '2026-12-06T22:41:00Z'), m(2, 9, '2026-12-06T22:42:00Z'),
      m(3, 9, '2026-12-07T16:55:00Z'), m(4, 9, '2026-12-07T16:55:30Z'),
    ];
    expect(campo(lista, 'dia')).toEqual(['ONTEM', null, 'HOJE', null]);
  });
  it('2 a 6 dias atrás sai o dia da semana (05/12/2026 = sábado)', () => {
    expect(campo([m(1, 9, '2026-12-05T15:00:00Z')], 'dia')).toEqual(['SEMANA_6']);
    expect(campo([m(1, 9, '2026-12-01T15:00:00Z')], 'dia')).toEqual(['SEMANA_2']);
  });
  it('7 dias ou mais no mesmo ano: dd/MM, como o "30/11" do mockup', () => {
    expect(campo([m(1, 9, '2026-11-30T15:00:00Z')], 'dia')).toEqual(['30/11']);
  });
  it('outro ano: dd/MM/aaaa', () => {
    expect(campo([m(1, 9, '2025-12-20T15:00:00Z')], 'dia')).toEqual(['20/12/2025']);
  });
  it('23:30 de ontem em SP (02:30 UTC de hoje) é Ontem', () => {
    expect(campo([m(1, 9, '2026-12-07T02:30:00Z')], 'dia')).toEqual(['ONTEM']);
  });
  it('mesmo autor em minutos diferentes agrupa (19:41 e 19:42)', () => {
    const lista = [m(1, 9, '2026-12-06T22:41:00Z'), m(2, 9, '2026-12-06T22:42:00Z')];
    expect(campo(lista, 'agruparComProxima')).toEqual([true, false]);
    expect(campo(lista, 'primeiroDoAutor')).toEqual([true, false]);
  });
  it('virar o dia abre bloco novo', () => {
    const lista = [m(1, 9, '2026-12-06T22:42:00Z'), m(2, 9, '2026-12-07T16:55:00Z')];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
    expect(campo(lista, 'primeiroDoAutor')).toEqual([true, true]);
  });
  it('autor diferente separa', () => {
    const lista = [m(1, 9, '2026-12-07T16:55:00Z'), m(2, 8, '2026-12-07T16:55:10Z')];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
  });
  it('nota privada não agrupa com a enviada do mesmo autor', () => {
    const lista = [
      m(1, 5, '2026-12-07T16:58:00Z', { messageType: 1 }),
      m(2, 5, '2026-12-07T16:58:10Z', { messageType: 1, private: true }),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
  });
  it('atividade nunca agrupa e quebra o bloco', () => {
    const lista = [
      m(1, 9, '2026-12-07T16:55:00Z'),
      m(2, undefined, '2026-12-07T16:55:10Z', { messageType: 2 }),
      m(3, undefined, '2026-12-07T16:55:20Z', { messageType: 2 }),
      m(4, 9, '2026-12-07T16:55:30Z'),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false, false, false]);
    expect(campo(lista, 'primeiroDoAutor')[3]).toBe(true);
  });
  it('não agrupa com a próxima que falhou', () => {
    const lista = [
      m(1, 5, '2026-12-07T17:00:00Z', { messageType: 1 }),
      m(2, 5, '2026-12-07T17:00:10Z', { messageType: 1, status: 'failed' }),
    ];
    expect(campo(lista, 'agruparComProxima')[0]).toBe(false);
  });
  it('dois templates seguidos não agrupam', () => {
    const lista = [
      m(1, 5, '2026-12-07T17:00:00Z', { messageType: 3 }),
      m(2, 5, '2026-12-07T17:00:10Z', { messageType: 3 }),
    ];
    expect(campo(lista, 'agruparComProxima')[0]).toBe(false);
  });
  it('lista vazia devolve lista vazia', () => {
    expect(blocosDoFio([], AGORA)).toEqual([]);
  });
});

describe('tipoDoAutor', () => {
  it.each([
    ['contato', { messageType: 0, sender: { type: 'contact', name: 'Valdir Rosa' } }],
    ['pessoa', { messageType: 1, sender: { type: 'user', name: 'Larissa Prado' } }],
    ['ia', { messageType: 1, sender: null }],
    ['ia', { messageType: 1, sender: { type: 'agent_bot', name: 'IA' } }],
    ['ia', { messageType: 1, sender: { type: 'captain_assistant' } }],
    ['ia', { messageType: 1, sender: null, senderType: 'agent_bot' }],
    ['pessoa', { messageType: 1, sender: null, additionalAttributes: { senderName: 'Slack' } }],
    ['pessoa', { messageType: 1, sender: null, contentAttributes: { externalEcho: true } }],
    ['pessoa', { messageType: 1, sender: null, status: 'progress' }],
    ['pessoa', { messageType: 1, sender: null, status: 'failed' }],
  ])('%s', (esperado, mensagem) => {
    expect(tipoDoAutor(mensagem)).toBe(esperado);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/fio.spec.js`
Expected: FAIL `Failed to resolve import "../fio"`.

- [ ] **Step 3: Implementar `blocosDoFio` e `tipoDoAutor` em `R/helpers/fio.js`** (contrato no Interfaces; `export` no `dia` do `equipe.js`; um passo só sobre a lista, comparando `i` com `i + 1`; `dia()` uma vez por mensagem; comentário `// ponytail:` no dia da semana: "2 a 6 dias, regra do WhatsApp, a mesma do horaDaLista do P04").

- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Expected: PASS.

- [ ] **Step 5: Ajustar o spec do `MessageList` ao comportamento decidido** (`MessageList.equipe.spec.js`; `AGORA` do arquivo = segunda 02/11/2026). Os testes da Equipe ficam como estão, salvo **uma** asserção que o prompt §6.1.5 muda de propósito ("alinhar as duas"): em "põe um separador por dia, com Hoje, Ontem e data", a mensagem de `SEG - 3 * DIA` (sexta 30/10) passa a sair `'RAMON.LISTA.DIA.5'` no lugar de `'30/10/2026'`. O bloco `describe('fora da Equipe')` troca os dois testes que fixavam o comportamento antigo e ganha dois:

```js
it('separador de dia e bloco por autor, como na Equipe', () => {
  const w = montar([msg(1, 2, SEG - DIA), msg(2, 2, SEG)]);
  expect(dias(w)).toEqual(['RAMON.EQUIPE.ONTEM', 'RAMON.EQUIPE.HOJE']);
  expect(mensagens(w).map(m => m.props('primeiroDoAutor'))).toEqual([true, true]);
});

it('agrupa o mesmo autor em minutos diferentes', () => {
  const w = montar([msg(1, 2, SEG), msg(2, 2, SEG + 30), msg(3, 2, SEG + 300)]);
  expect(mensagens(w).map(m => m.props('groupWithNext'))).toEqual([true, true, false]);
});

it('conteúdo em 760 centrado só fora da Equipe', () => {
  const classes = montar([msg(1, 2, SEG)]).find('ul').classes();
  expect(classes).toContain('md:px-[max(1rem,calc((100%-728px)/2))]');
  expect(classes).toContain('px-4');
});

it('pílula do dia: data em mono, dia da semana e Hoje em sans', () => {
  const w = montar([msg(1, 2, SEG - 10 * DIA), msg(2, 2, SEG - 3 * DIA), msg(3, 2, SEG)]);
  expect(dias(w)).toEqual(['23/10', 'RAMON.LISTA.DIA.5', 'RAMON.EQUIPE.HOJE']);
  const [data, semana, hoje] = w.findAll('[data-testid="equipe-dia"] span');
  expect(data.classes()).toEqual(expect.arrayContaining(['font-mono', 'tabular-nums']));
  expect(semana.classes()).not.toContain('font-mono');
  expect(hoje.classes()).not.toContain('font-mono');
  expect(hoje.classes()).toEqual(
    expect.arrayContaining(['h-6', 'px-2.5', 'rounded-full', 'bg-n-sunken', 'text-xs', 'font-medium', 'text-n-slate-11'])
  );
});
```

(As classes da pílula vêm de `PILULA_DIA`; o teste confere as classes, não a constante, para pegar uma constante errada.)

E no `describe` da Equipe, uma linha a mais no teste de margem: `expect(classes()).not.toContain('md:px-[max(1rem,calc((100%-728px)/2))]')` com a caixa 7.

- [ ] **Step 6: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/specs/MessageList.equipe.spec.js`
Expected: FAIL nos 4 testes novos/trocados e na asserção do dia da semana da Equipe; os outros da Equipe verdes.

- [ ] **Step 7: Ligar o `MessageList.vue` ao helper**

- `const blocos = computed(() => blocosDoFio(allMessages.value, Date.now()))`; sai `rotulosDia`, `mesmoBlocoEquipe`, `shouldGroupWithNext` e o ramo do `agruparComProxima` (o comentário `FORK(ramon)` do topo passa a dizer "blocos por autor e dia em toda caixa"); sai o import do `rotuloDia`.
- `separadorDia(index)` lê `blocos.value[index].dia` e traduz: `HOJE`/`ONTEM` pelas chaves `RAMON.EQUIPE.*` de hoje, `SEMANA_<n>` por `RAMON.LISTA.DIA.<n>`, data como veio; `ehData(index)` = o token não é `HOJE`/`ONTEM`/`SEMANA_*`. `:group-with-next="blocos[index].agruparComProxima"`, `:primeiro-do-autor="blocos[index].primeiroDoAutor"`.
- `<li data-testid="equipe-dia">` → `flex justify-center mb-4 list-none`; `<span>` com `PILULA_DIA` + `text-n-slate-11` + `font-mono tabular-nums` quando `ehData`.
- `RAMON.LISTA.DIA` em en/pt_BR, se o Task 0 Step 2 mostrou que falta.
- `<ul>`: `px-4 bg-n-surface-1` + `isEquipe ? 'md:px-[8%]' : 'md:px-[max(1rem,calc((100%-728px)/2))]'`.

- [ ] **Step 8: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/specs/MessageList.equipe.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs`
Expected: PASS.

- [ ] **Step 9: Aceite contra os prints** — story `comercial` e `equipe` (claro e escuro), `--window-size=502,712`: "Ontem"/"Hoje" na pílula 24 de altura, 16 abaixo; 19:41 e 19:42 do Valdir juntas (o espaçamento final de 4/16 entra na Task 4). Equipe: só a pílula muda.

- [ ] **Step 10: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/fio.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/fio.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/equipe.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/components-next/message/MessageList.vue app/javascript/dashboard/components-next/message/specs/MessageList.equipe.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(conversas): separador de dia e bloco por autor em toda caixa"
```

---

### Task 3: Pele da bolha (`Base.vue` + texto + imagem)

**Files:**
- Modify: `app/javascript/dashboard/components-next/message/bubbles/Base.vue:38-75` (mapas), `:93-121` (`messageClass`, `shouldShowMeta`), `:146-155` (o `text-sm` fixo da raiz sai), `:186-192` (rótulo da nota)
- Modify: `app/javascript/dashboard/components-next/message/bubbles/Text/Index.vue:46-49` (padding fora da Equipe)
- Modify: `app/javascript/dashboard/components-next/message/bubbles/Activity.vue:17` (sem padding nem raio: `min-h-5 flex min-w-0 items-center gap-1.5`; a atividade não aparece na Equipe, `Message.vue:532`)
- Modify: `app/javascript/dashboard/components-next/message/bubbles/Image.vue:63` (`rounded-lg` → `rounded-xl` no cartão interno)
- Test: `app/javascript/dashboard/components-next/message/bubbles/specs/Base.equipe.spec.js`

**Interfaces:**
- Consumes: `RAIO_BOLHA`, `TEXTO_CORPO` de `R/helpers/ui.js` (Task 0).
- Produces: `Base.vue` deixa de renderizar o `MessageMeta` fora da Equipe e fora do e-mail (a Task 4 o põe na grade). Constantes locais do `Base.vue`: `RECEBIDA = 'bg-[rgb(var(--ramon-recebida))] border border-[rgb(var(--ramon-recebida-borda))] text-n-slate-12'`, `FALHOU = 'bg-n-ruby-9/[.12] dark:bg-n-ruby-9/[.18] text-n-slate-12'`.

- [ ] **Step 1: Escrever o spec** (novo `describe` em `Base.equipe.spec.js`; o `montar` ganha `variant`, `orientation` e `isEquipe` por parâmetro, mantendo o default de hoje para os testes antigos):

```js
const META = { name: 'MessageMeta' };
const bolha = w => w.find('div').classes();

describe('Base: pele LiderHub fora da Equipe', () => {
  it('recebida branca com borda, sem o cinza', () => {
    const w = montarPele({ variant: 'user', orientation: 'left' });
    expect(bolha(w)).toEqual(expect.arrayContaining([
      'bg-[rgb(var(--ramon-recebida))]', 'border', 'border-[rgb(var(--ramon-recebida-borda))]',
    ]));
    expect(bolha(w)).not.toContain('bg-n-slate-4');
  });
  it('raio 20 nos quatro cantos, sem rabicho', () => {
    for (const orientation of ['left', 'right']) {
      const classes = bolha(montarPele({ variant: 'agent', orientation }));
      expect(classes).toContain('rounded-[20px]');
      expect(classes.join(' ')).not.toMatch(/rounded-(bl|br)-sm|left-bubble|right-bubble/);
    }
  });
  it('quebra palavra longa dentro da bolha', () => {
    expect(bolha(montarPele({ variant: 'user', orientation: 'left' }))).toContain('[overflow-wrap:anywhere]');
  });
  it('falhou: tinta de perigo, texto do corpo', () => {
    const classes = bolha(montarPele({ variant: 'error', orientation: 'right' }));
    expect(classes).toEqual(expect.arrayContaining(['bg-n-ruby-9/[.12]', 'dark:bg-n-ruby-9/[.18]', 'text-n-slate-12']));
    expect(classes).not.toContain('bg-n-ruby-4');
  });
  it('nota: rótulo 11/600 no âmbar do kit', () => {
    const rotulo = montarPele({ variant: 'private', orientation: 'right' }).find('[data-testid="nota-privada-rotulo"]');
    expect(rotulo.classes()).toEqual(expect.arrayContaining([
      'text-[11px]', 'font-semibold', 'mb-0.5', 'text-[rgb(var(--ramon-atencao-texto))]',
    ]));
  });
  it('corpo 14/22 fora da Equipe', () => {
    expect(bolha(montarPele({ variant: 'user', orientation: 'left' }))).toEqual(expect.arrayContaining(['text-sm', 'leading-[22px]']));
  });
  it('hora sai da bolha (vai para a grade do Message)', () => {
    expect(montarPele({ variant: 'user', orientation: 'left' }).findComponent(META).exists()).toBe(false);
  });
  it('e-mail mantém a hora dentro', () => {
    expect(montarPele({ variant: 'email', orientation: 'left' }).findComponent(META).exists()).toBe(true);
  });
  it('atividade sem fundo, 12 no cinza secundário, sem o text-sm que venceria o text-xs', () => {
    const classes = bolha(montarPele({ variant: 'activity', orientation: 'center' }));
    expect(classes).not.toContain('bg-n-alpha-1');
    expect(classes).not.toContain('text-sm');
    expect(classes).toEqual(expect.arrayContaining(['text-xs', 'text-n-slate-11']));
  });
});

describe('Base: Equipe sem mudança', () => {
  it('colega no cinza, cantos de hoje, corpo 14, hora dentro', () => {
    const w = montarPele({ variant: 'user', orientation: 'left', isEquipe: true });
    expect(bolha(w)).toEqual(expect.arrayContaining(['bg-n-slate-4', 'rounded-xl', 'left-bubble', 'text-sm']));
    expect(w.findComponent(META).exists()).toBe(true);
  });
});
```

(`montarPele` = o `montar` do arquivo **sem** o `hide-meta` do template, com `variant`/`orientation`/`isEquipe` vindos do argumento, `inReplyTo: null`, e o `MessageMeta` stubado como `{ name: 'MessageMeta', render: () => null }` via `global.stubs` — o real chamaria `useEquipeStore` sem pinia na Equipe. Busca do stub por nome, `findComponent({ name: 'MessageMeta' })`.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/bubbles/specs/Base.equipe.spec.js`
Expected: FAIL nos testes de pele; os de citação verdes.

- [ ] **Step 3: Implementar no `Base.vue`** (só os mapas e as duas computeds, como pede o prompt §6.1.5; nada espalhado no template):
  - `varaintBaseMap`: `ERROR` → `FALHOU`; `ACTIVITY` → `'text-n-slate-11 text-xs'`; `USER` fica `bg-n-slate-4 …` (Equipe) e `messageClass` troca por `RECEBIDA` quando `!isEquipe`.
  - `orientationMap` só para a Equipe; fora dela, LEFT/RIGHT → `` `${RAIO_BOLHA} [overflow-wrap:anywhere]` `` (sem `left-bubble`/`right-bubble`).
  - Tamanho do texto: a raiz perde o `text-sm` fixo (`Base.vue:148`) e o `messageClass` põe `text-sm` na Equipe, `TEXTO_CORPO` (`text-sm leading-[22px]`) fora dela e nada na atividade, que traz o `text-xs` do mapa. Motivo: com os dois na mesma raiz, o `text-sm` vence o `text-xs` (o Tailwind gera `text-sm` depois de `text-xs`) e a atividade ficaria em 14.
  - `shouldShowMeta` ganha `&& (isEquipe.value || variant.value === MESSAGE_VARIANTS.EMAIL)`.
  - Rótulo da nota: `mb-1 text-n-amber-11` → `mb-0.5 text-[rgb(var(--ramon-atencao-texto))]`.
  - `Text/Index.vue`: fora da Equipe `'px-3.5 py-3'` (a entrelinha 22 vem do `TEXTO_CORPO` da raiz; se a `.prose` impuser outra, `[&_.prose]:leading-[22px]`: conferir no print do Step 5).
  - `Activity.vue:17`: `px-3 py-1 !rounded-xl flex min-w-0 items-center gap-2` → `min-h-5 flex min-w-0 items-center gap-1.5` (linha solta do mockup `.evento > span`: sem padding, mín. 20, gap 6).
  - `Image.vue:63`: `rounded-lg` → `rounded-xl`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/components-next/message`
Expected: PASS em `Base.equipe.spec.js`. No `Message.equipe.spec.js`, só o teste "fora da Equipe a hora segue abaixo do texto" pode falhar (a hora saiu da bolha): ele é reescrito na Task 4.

- [ ] **Step 5: Aceite contra os prints** — `comercial`, `erro`, `largura-1366` (claro e escuro) ao lado de `conversas-comercial-*.png` / `conversas-erro-*.png` recortados em `x=598 y=48 w=502 h=712`: recebida #FFFFFF com borda #E8E8E8 (escuro #222 / #2C2C2C), enviada #D9FDD3 / #005C4B, raio 20, padding 12 × 14, corpo 14/22; a URL longa quebra dentro da bolha a 428, sem rolagem horizontal.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components-next/message/bubbles/Base.vue app/javascript/dashboard/components-next/message/bubbles/Text/Index.vue app/javascript/dashboard/components-next/message/bubbles/Activity.vue app/javascript/dashboard/components-next/message/bubbles/Image.vue app/javascript/dashboard/components-next/message/bubbles/specs/Base.equipe.spec.js
git commit -m "feat(conversas): bolha recebida branca com borda, raio 20 e erro em tinta de perigo"
```

---

### Task 4: Avatar 28, hora fora e espaçamento (`AvatarDaMensagem` + `Message.vue`)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/AvatarDaMensagem.spec.js`
- Create (se o Task 0 Step 2 não o achou): `app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue` (contrato do P05)
- Modify: `app/javascript/dashboard/components-next/message/Message.vue:317-387` (`gridClass`, `gridTemplate`, `shouldShowAvatar`), `:587-625` (avatar da mensagem local sem autor), `:664-762` (container, avatar, área `meta`)
- Test: `app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js`

**Interfaces:**
- Consumes: `tipoDoAutor` (Task 2); `AvatarIniciais` do P01 (Task 0); `SeloWhats` (P05 ou criado aqui); `useInbox(props.inboxId)` (`D/composables/useInbox.js:42`, recebe o id por valor) para `isAWhatsAppChannel`; getter `getCurrentUser` (`store/modules/auth.js:78`).
- Produces:
  - `AvatarDaMensagem.vue` — props `{ tipo: 'ia' | 'pessoa' | 'contato' (obrigatório), nome: String = '', foto: String = '', iconName: String = '', tamanho: 16 | 28 = 28 (validator), selo: Boolean = false }`. Raiz `<span class="relative inline-flex shrink-0" role="img" :aria-label="tipo === 'ia' ? $t('RAMON.FIO.IA') : nome">`. `ia` → `<AvatarIniciais tipo="ia" :nome="$t('RAMON.FIO.IA')" :tamanho="tamanho" />` (quadrado petróleo com robô, do P01; nada reimplementado aqui); `pessoa`/`contato` sem `foto` nem `iconName` → `<AvatarIniciais tipo="pessoa" :nome :tamanho />`; com `foto` ou `iconName` (agente com foto, eco do app nativo) → `next/avatar/Avatar.vue` `:size="tamanho" rounded-full`; `selo` → `<SeloWhats :tamanho="12" class="absolute -right-0.5 -bottom-0.5" />`. Usado pelas Tasks 7 e 8 e pelo P17 (rastro, 16).
  - `SeloWhats.vue` (só se criado aqui) — props `{ tamanho: 16 | 12 = 16, anel: String = 'ring-n-surface-1' }`; `<span data-testid="selo-whatsapp" class="inline-grid place-items-center rounded-full bg-n-whats text-white ring-2" :class="[tamanho === 12 ? 'size-3' : 'size-4', anel]">` com `i-lucide-phone size-[56%]` (prompt §5.9: sem logo da marca).
  - `Message.vue` fora da Equipe e fora do e-mail: `tipoAutor` (computed) = `tipoDoAutor(props)`; `autorDoAvatar` (computed) = `avatarInfo` de hoje, salvo mensagem local sem `sender` (`tipoAutor === 'pessoa'` e `status` `progress`/`failed`) → `{ name: currentUser.name, src: currentUser.avatar_url }`; `horaFora` (computed) = não agrupada, não atividade, `contentType !== 'voice_call'`; `falhou` (computed) = `status === 'failed' || !!contentAttributes.externalError` (usada na Task 6).

- [ ] **Step 1: Escrever o spec do avatar** (`AvatarDaMensagem.spec.js`)

```js
import { mount } from '@vue/test-utils';
import AvatarDaMensagem from '../AvatarDaMensagem.vue';
import AvatarIniciais from '../../AvatarIniciais.vue';
import Avatar from 'next/avatar/Avatar.vue';

const montar = props => mount(AvatarDaMensagem, {
  props, global: { mocks: { $t: k => k } },
});
const iniciais = w => w.findComponent(AvatarIniciais);

describe('AvatarDaMensagem', () => {
  it('IA: o quadrado petróleo do kit, 28, anunciado como IA', () => {
    const w = montar({ tipo: 'ia' });
    expect(iniciais(w).props()).toMatchObject({ tipo: 'ia', tamanho: 28 });
    expect(w.attributes('aria-label')).toBe('RAMON.FIO.IA');
  });
  it('IA no rastro: 16', () => {
    expect(iniciais(montar({ tipo: 'ia', tamanho: 16 })).props('tamanho')).toBe(16);
  });
  it('pessoa sem foto: iniciais pastel redondas', () => {
    expect(iniciais(montar({ tipo: 'pessoa', nome: 'Larissa Prado' })).props()).toMatchObject({ tipo: 'pessoa', nome: 'Larissa Prado' });
  });
  it('contato é pessoa no avatar (redondo), nunca IA', () => {
    expect(iniciais(montar({ tipo: 'contato', nome: 'Valdir Rosa' })).props('tipo')).toBe('pessoa');
  });
  it('com foto usa a foto, redonda', () => {
    const w = montar({ tipo: 'pessoa', nome: 'Larissa Prado', foto: 'https://x.invalid/f.png' });
    expect(iniciais(w).exists()).toBe(false);
    expect(w.findComponent(Avatar).props()).toMatchObject({ size: 28, roundedFull: true });
  });
  it('contato com selo do WhatsApp de 12 e anel do fio, no canto', () => {
    const selo = montar({ tipo: 'contato', nome: 'Valdir Rosa', selo: true }).find('[data-testid="selo-whatsapp"]');
    expect(selo.classes()).toEqual(expect.arrayContaining([
      'size-3', 'rounded-full', 'bg-n-whats', 'ring-2', 'ring-n-surface-1', 'absolute', '-right-0.5', '-bottom-0.5',
    ]));
  });
  it('sem selo quando a caixa não é WhatsApp', () => {
    expect(montar({ tipo: 'contato', nome: 'Valdir Rosa' }).find('[data-testid="selo-whatsapp"]').exists()).toBe(false);
  });
  it('nome vazio não quebra', () => {
    expect(() => montar({ tipo: 'contato', nome: '' })).not.toThrow();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/AvatarDaMensagem.spec.js`
Expected: FAIL `Failed to resolve import "../AvatarDaMensagem.vue"`.

- [ ] **Step 3: Implementar `AvatarDaMensagem.vue`** (contrato no Interfaces).

- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Expected: PASS.

- [ ] **Step 5: Ajustar o spec do `Message`** (`Message.equipe.spec.js`). O mock de `useInbox` passa a devolver `canalWhats` (`ref(false)`, como o `canalApi` do `MessageMeta.equipe.spec.js`) para `isAWhatsAppChannel`; o mock de `useMapGetter` ganha `getCurrentUser: ref({ id: EU, name: 'Eduardo Schlata', avatar_url: '' })`; importar `AvatarDaMensagem` (o `MessageMeta` já é importado). Os testes da Equipe ficam. Trocas (o comportamento antigo era o que este pacote muda; são **quatro**: o `AvatarFalso` do mock só aparece com foto, e fora da Equipe a foto vazia vira iniciais):

```js
// era 'fora da Equipe a foto segue quadrada, de 24 px'
it('fora da Equipe a minha foto é de pessoa, 28', () => {
  const avatar = montar({ inboxId: CAIXA_CLIENTE, ...minha }).findComponent(AvatarDaMensagem);
  expect(avatar.props()).toMatchObject({ tipo: 'pessoa', tamanho: 28, nome: 'Eduardo' });
});
// era 'fora da Equipe a foto segue a regra nativa' (contava o AvatarFalso)
it('fora da Equipe o avatar some só quando agrupada', () => {
  const cliente = { ...minha, inboxId: CAIXA_CLIENTE };
  const avatar = w => w.findComponent(AvatarDaMensagem).exists();
  expect(avatar(montar({ ...cliente, groupWithNext: false }))).toBe(true);
  expect(avatar(montar({ ...cliente, groupWithNext: true }))).toBe(false);
});
// era 'fora da Equipe a hora segue abaixo do texto'
it('fora da Equipe a hora fica fora da bolha, 4 abaixo e recuada 6', () => {
  const w = montar({ inboxId: CAIXA_CLIENTE });
  const meta = w.findComponent(MessageMeta);
  expect(w.find('[data-bubble-name="text"]').findComponent(MessageMeta).exists()).toBe(false);
  expect(meta.classes()).toEqual(expect.arrayContaining(['mt-1', 'px-1.5']));
});
// era 'fora da Equipe a hora segue no formato nativo'
it('fora da Equipe a hora também sai em HH:mm', () => {
  expect(montar({ inboxId: CAIXA_CLIENTE }).find('time').text()).toMatch(/^\d{2}:\d{2}$/);
});
```

E novos, num `describe('fora da Equipe: fio LiderHub')` com `const cliente = { inboxId: CAIXA_CLIENTE }` e `const contato = { ...cliente, messageType: 0, senderType: 'Contact', sender: { id: 50, name: 'Valdir Rosa', thumbnail: '', type: 'contact' } }`:

```js
it('contato à esquerda com avatar 28 e selo na caixa WhatsApp', () => {
  canalWhats.value = true;
  const w = montar(contato);
  expect(container(w)).toContain('justify-start');
  expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({ tipo: 'contato', tamanho: 28, selo: true });
});
it('Instagram: avatar do contato sem selo', () => {
  canalWhats.value = false;
  expect(montar(contato).findComponent(AvatarDaMensagem).props('selo')).toBe(false);
});
it('IA: avatar quadrado', () => {
  expect(montar({ ...cliente, ...semAutor }).findComponent(AvatarDaMensagem).props('tipo')).toBe('ia');
});
it('em envio ou com falha local, sem autor: meu avatar, nunca o da IA', () => {
  for (const status of ['progress', 'failed']) {
    const avatar = montar({ ...cliente, ...semAutor, status }).findComponent(AvatarDaMensagem);
    expect(avatar.props()).toMatchObject({ tipo: 'pessoa', nome: 'Eduardo Schlata' });
  }
});
it('agrupada: sem avatar e sem hora, 4 px até a próxima; última a 16', () => {
  const agrupada = montar({ ...contato, groupWithNext: true });
  expect(agrupada.findComponent(AvatarDaMensagem).exists()).toBe(false);
  expect(agrupada.findComponent(MessageMeta).exists()).toBe(false);
  expect(container(agrupada)).toContain('mb-1');
  expect(container(montar(contato))).toContain('mb-4');
});
it('bolha limitada ao menor de 65 % e 560 px, coluna de 28 reservada', () => {
  expect(montar(contato).find('.grid').classes()).toContain('grid-cols-[28px_fit-content(min(65%,560px))]');
  expect(montar({ ...cliente, ...minha }).find('.grid').classes()).toContain('grid-cols-[fit-content(min(65%,560px))_28px]');
});
it('enviada: hora alinhada à direita', () => {
  expect(montar({ ...cliente, ...minha }).findComponent(MessageMeta).classes()).toContain('justify-end');
});
it('bolha nova entra com fade de 100 ms', () => {
  expect(container(montar(contato))).toContain('motion-safe:animate-[ramon-fade_100ms_ease-out]');
});
it('atividade: 12 abaixo (o P17 conta com este mb-3)', () => {
  const w = montar({ ...cliente, messageType: 2, content: 'Reaberta' });
  expect(container(w)).toContain('mb-3');
  expect(container(w)).not.toContain('mb-4');
});
```

(`beforeEach` do arquivo volta `canalWhats.value = false`.)

- [ ] **Step 6: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js`
Expected: FAIL nos trocados e novos; os da Equipe verdes.

- [ ] **Step 7: Implementar no `Message.vue`** (ramos `FORK(ramon)` novos, a Equipe intacta):
  - `gridClass` fora da Equipe e fora do e-mail: LEFT `'grid w-full justify-start grid-cols-[28px_fit-content(min(65%,560px))]'`, RIGHT `'grid w-full justify-end grid-cols-[fit-content(min(65%,560px))_28px]'`; `gridTemplate` LEFT `"avatar bubble" "spacer meta"`, RIGHT `"bubble avatar" "meta spacer"`. E-mail fica no mapa de hoje.
  - Área `bubble`: `ltr:ml-8`/`ltr:mr-8` só para a Equipe e o e-mail (a trilha de 65 % substitui a folga).
  - `shouldShowAvatar` fora da Equipe: LEFT também mostra (contato); continua escondido quando agrupada (a coluna de 28 segura o alinhamento). O `<Avatar>` vira `<AvatarDaMensagem :tipo="tipoAutor" :nome="autorDoAvatar.name" :foto="autorDoAvatar.src" :icon-name="autorDoAvatar.iconName" :tamanho="28" :selo="tipoAutor === 'contato' && isAWhatsAppChannel" />` (`const { isAWhatsAppChannel } = useInbox(props.inboxId)`); na Equipe continua o `Avatar` de hoje (28, redondo). O tooltip do avatar (`avatarTooltip`) fica.
  - Container: fora da Equipe, `shouldGroupWithNext ? 'mb-1' : 'mb-4'`, atividade `mb-3`, + `motion-safe:animate-[ramon-fade_100ms_ease-out]`; Equipe segue `mb-0.5`/`mb-2`.
  - Área `meta`: `v-if` passa a incluir `horaFora || falhou`; primeiro filho `<MessageMeta v-if="horaFora && !falhou" class="mt-1 px-1.5" :class="{ 'justify-end': orientation === ORIENTATION.RIGHT }" />`.
  - `_ramon-brand.scss`: `@keyframes ramon-fade { from { opacity: 0; } }` e, no bloco `prefers-reduced-motion` do P01, nada a mais (o `motion-safe:` já desliga).

- [ ] **Step 8: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/components-next/message app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/AvatarDaMensagem.spec.js`
Expected: PASS (os testes da Equipe com `AvatarFalso` seguem verdes: na Equipe o `Avatar` de hoje não muda).

- [ ] **Step 9: Aceite contra os prints** — `comercial` claro e escuro ao lado de `conversas-comercial-*.png` (`x=598 y=48 w=502 h=712`): VR 28 pastel com selo de 12 à esquerda, só na última do grupo; IA quadrado petróleo à direita; 4 px entre 13:55 e 13:55, 16 entre grupos; hora "13:55" fora, 6 para dentro, em Geist Mono #767676 / #888888; bolha da IA com ~305 px de largura máxima a 502 (65 % de 470).

- [ ] **Step 10: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/AvatarDaMensagem.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue app/javascript/dashboard/components-next/message/Message.vue app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js app/javascript/dashboard/assets/scss/_ramon-brand.scss
git commit -m "feat(conversas): avatar 28, hora fora da bolha e bolhas seguidas a 4 px"
```

---

### Task 5: Hora em mono, autor da nota e recibo lido (`MessageMeta` + `MessageStatus`)

**Files:**
- Modify: `app/javascript/dashboard/components-next/message/MessageMeta.vue:47-53` (`readableTime`), `:188-205` (template)
- Modify: `app/javascript/dashboard/components-next/message/MessageStatus.vue:72-79` (cor do lido fora da Equipe)
- Test: `app/javascript/dashboard/components-next/message/specs/MessageMeta.equipe.spec.js`

**Interfaces:**
- Consumes: `sender` do contexto da mensagem (`toRefs(props)` do `Message.vue` já repassa).
- Produces: nada novo para outras tasks.

- [ ] **Step 1: Ajustar e estender o spec** (`MessageMeta.equipe.spec.js`; o `montar` ganha `sender: ref(null)` no contexto padrão). O teste "fora da Equipe nada muda: status do canal e azul nativo" vira:

```js
it('fora da Equipe: status do canal e lido em #0284C7', () => {
  canalApi.value = true;
  com([eu, pessoa(2, 'Ana', 0)]);
  const w = montar({ isEquipe: ref(false), status: ref('read'), participaEquipe: ref(null) });
  expect(iconeDuplo(w).classes()).toContain('text-[rgb(var(--ramon-lido))]');
  expect(iconeDuplo(w).classes()).not.toContain('text-[#7EB6FF]');
  expect(titulo(w)).not.toContain('Visto');
});
```

Novos:

```js
describe('MessageMeta fora da Equipe', () => {
  const fora = { isEquipe: ref(false), participaEquipe: ref(null) };
  it('hora HH:mm em mono tabular 12', () => {
    const w = montar(fora);
    expect(w.find('time').text()).toMatch(/^\d{2}:\d{2}$/);
    expect(w.classes()).toEqual(expect.arrayContaining(['text-xs', 'font-mono', 'tabular-nums', 'text-n-slate-10']));
  });
  it('nota privada: cadeado, hora e autor em sans', () => {
    const w = montar({ ...fora, isPrivate: ref(true), sender: ref({ name: 'Larissa Prado' }) });
    const filhos = w.element.children;
    expect(filhos[0].className).toContain('i-lucide-lock');
    expect(w.find('[data-testid="nota-autor"]').text()).toBe('Larissa Prado');
    expect(w.find('[data-testid="nota-autor"]').classes()).toContain('font-sans');
    expect(w.text()).toContain('·');
  });
  it('nota sem autor gravado: só cadeado e hora', () => {
    const w = montar({ ...fora, isPrivate: ref(true), sender: ref(null) });
    expect(w.find('[data-testid="nota-autor"]').exists()).toBe(false);
    expect(w.text()).not.toContain('·');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/specs/MessageMeta.equipe.spec.js`
Expected: FAIL nos 4 de fora da Equipe; os da Equipe verdes.

- [ ] **Step 3: Implementar**
  - `readableTime` = `format(fromUnixTime(createdAt.value), 'HH:mm')` para toda caixa (sai o `messageTimestamp`).
  - Raiz: Equipe `text-[10px] font-mono` (como hoje); fora: `text-xs font-mono tabular-nums text-n-slate-10` com `gap-1`.
  - Nota (`isPrivate && !isEquipe`): ordem `i-lucide-lock` (`size-3.5`) → `<time>` → `<template v-if="sender?.name"> · <span data-testid="nota-autor" class="font-sans">{{ sender.name }}</span></template>`; o `i-lucide-lock-keyhole` depois da hora sai fora da Equipe.
  - `MessageStatus.vue`: `[MESSAGE_STATUS.READ]: 'text-[rgb(var(--ramon-lido))]'` (sent/delivered ficam `text-n-slate-10`; ramo da Equipe intacto).

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/components-next/message`
Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** — `comercial` claro e escuro: "13:56 ✓✓" à direita com ✓✓ em #0284C7 (escuro #53BDEB); nota "🔒 13:58 · Larissa Prado" com a hora em mono e o nome em Geist, rótulo "Nota privada" #92400E / #FBBF24, avatar LP à direita (conferir com `conversas-comercial-*` e `conversas-nota-*`; no `conversas-nota-claro.png` o menu "MENCIONAR" do P07 cobre parte do fio: conferir a nota no print `comercial`).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components-next/message/MessageMeta.vue app/javascript/dashboard/components-next/message/MessageStatus.vue app/javascript/dashboard/components-next/message/specs/MessageMeta.equipe.spec.js
git commit -m "feat(conversas): hora em mono, autor da nota privada e recibo lido #0284C7"
```

---

### Task 6: Mensagem que falhou (`MessageError`)

**Files:**
- Modify: `app/javascript/dashboard/components-next/message/MessageError.vue` (template e prop `error` opcional)
- Modify: `app/javascript/dashboard/components-next/message/Message.vue:686-689` (sai o `'gap-y-2': contentAttributes.externalError` da grade), `:740-744` (`MessageError` com `falhou`)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` (bloco `RAMON.FIO`)
- Test: `app/javascript/dashboard/components-next/message/specs/MessageError.spec.js` (novo), `specs/Message.equipe.spec.js`

**Interfaces:**
- Consumes: `falhou` (Task 4); `--ramon-perigo-texto` (Task 0).
- Produces: chaves `RAMON.FIO.NAO_ENVIADA`, `RAMON.FIO.TENTAR_DE_NOVO`, `RAMON.FIO.IA` (a última usada pela Task 4; criar as três aqui se a Task 4 ainda não criou a `IA`). `MessageError` props `{ error: String = '' }`, emite `retry` (como hoje).

- [ ] **Step 1: Escrever o spec** (`MessageError.spec.js`; contexto por `provideMessageContext` como no `MessageMeta.equipe.spec.js`; `vue-i18n` mockado `t: k => k`; diretiva `tooltip` grava `data-titulo`)

```js
const AGORA = Date.UTC(2026, 11, 7, 17, 0, 0) / 1000;
// montar({ status, createdAt, content, attachments }, error)

describe('MessageError', () => {
  beforeEach(() => vi.useFakeTimers({ now: AGORA * 1000 }));
  afterEach(() => vi.useRealTimers());

  it('"Não enviada · Tentar de novo" como alerta', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'Pode mandar sim' });
    expect(w.attributes('role')).toBe('alert');
    expect(w.text()).toContain('RAMON.FIO.NAO_ENVIADA');
    expect(w.text()).toContain('·');
    expect(w.find('button').text()).toBe('RAMON.FIO.TENTAR_DE_NOVO');
    expect(w.find('.i-lucide-circle-alert').exists()).toBe(true);
  });
  it('fonte sans, cor de perigo do kit; botão em azul de ação', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' });
    expect(w.classes()).toEqual(expect.arrayContaining(['font-sans', 'text-xs', 'mt-1', 'text-[rgb(var(--ramon-perigo-texto))]']));
    expect(w.find('button').classes()).toEqual(expect.arrayContaining(['text-n-blue-11', 'font-medium']));
  });
  it('clicar em Tentar de novo emite retry', async () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' });
    await w.find('button').trigger('click');
    expect(w.emitted('retry')).toHaveLength(1);
  });
  it('mais de 24 h: sem Tentar de novo e sem o ponto', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 2 * 86400, content: 'x' });
    expect(w.find('button').exists()).toBe(false);
    expect(w.text()).not.toContain('·');
  });
  it('sem conteúdo nem anexo: sem Tentar de novo', () => {
    expect(montar({ status: 'failed', createdAt: AGORA - 60, content: null, attachments: [] }).find('button').exists()).toBe(false);
  });
  it('o motivo do erro vai no tooltip do ícone', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' }, 'Janela de 24 h fechada');
    expect(w.find('[data-titulo]').attributes('data-titulo')).toBe('Janela de 24 h fechada');
  });
});
```

No `Message.equipe.spec.js`, um teste novo no `describe('fora da Equipe: fio LiderHub')`:

```js
it('falhou sem motivo do canal: a linha de falha fica no lugar da hora', () => {
  const w = montar({ ...cliente, ...minha, status: 'failed' });
  expect(w.findComponent(MessageError).exists()).toBe(true);
  expect(w.findComponent(MessageMeta).exists()).toBe(false);
});
it('falhou com motivo do canal: 4 abaixo, sem o gap-y-2 de hoje', () => {
  const w = montar({ ...cliente, ...minha, contentAttributes: { externalError: 'Janela de 24 h fechada' } });
  expect(w.findComponent(MessageError).props('error')).toBe('Janela de 24 h fechada');
  expect(w.find('.grid').classes()).not.toContain('gap-y-2');
});
```

(importar `MessageError` de `../MessageError.vue`.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/specs/MessageError.spec.js app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js`
Expected: FAIL nos novos.

- [ ] **Step 3: Implementar**
  - `MessageError.vue`: raiz `<div role="alert" class="flex items-center gap-1 px-1.5 mt-1 font-sans text-xs text-[rgb(var(--ramon-perigo-texto))]">` com `<Icon v-tooltip.top="error || null" icon="i-lucide-circle-alert" class="size-3.5" />`, `{{ t('RAMON.FIO.NAO_ENVIADA') }}`, e `<template v-if="canRetry"> · <button type="button" class="text-n-blue-11 font-medium hover:underline" :disabled="status !== MESSAGE_STATUS.FAILED" @click="emit('retry')">{{ t('RAMON.FIO.TENTAR_DE_NOVO') }}</button></template>`. Sai o popover `bg-n-alpha-3` e o `i-lucide-refresh-ccw`. Alinhamento à direita vem do `items-end` da área `meta` (já existe).
  - `Message.vue`: `<MessageError v-if="falhou" :error="contentAttributes.externalError || ''" @retry="emit('retry')" />`; sai o `'gap-y-2': contentAttributes.externalError` da grade. Na Equipe a falha passa a mostrar a mesma linha (hoje ela só aparece com `externalError`, que a Equipe não tem): melhoria aceita, conferida no print `equipe`.
  - i18n (en / pt_BR), dentro de `RAMON`: `"FIO": { "NAO_ENVIADA": "Not sent" | "Não enviada", "TENTAR_DE_NOVO": "Try again" | "Tentar de novo", "IA": "AI" | "IA", "CARREGANDO": "Loading conversation" | "Carregando a conversa" }` (a `CARREGANDO` é da Task 9; criar as quatro aqui evita mexer duas vezes no bloco).

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/components-next/message app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/equipeI18n.spec.js`
Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** — `erro` claro e escuro ao lado de `conversas-erro-*.png` (`x=598 y=48 w=502 h=712`): bolha de Eduardo Schlata em rgba(229,72,77,.12) / .18 com texto #111 / #EDEDED, avatar ES 28 à direita; embaixo, à direita, "ⓘ Não enviada · Tentar de novo" em sans 12, ícone e "Não enviada" #B4232F / #FF8A8F, link #1D4ED8 / #60A5FA; sem digitando.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components-next/message/MessageError.vue app/javascript/dashboard/components-next/message/Message.vue app/javascript/dashboard/components-next/message/specs/MessageError.spec.js app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(conversas): mensagem não enviada com tentar de novo no lugar da hora"
```

---

### Task 7: Digitando no fio + pílula "não lidas" (`DigitandoNoFio` + `MessagesView`)

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/DigitandoNoFio.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/DigitandoNoFio.spec.js`
- Modify: `app/javascript/dashboard/components/widgets/conversation/MessagesView.vue:539-551` (pílula não lidas), `:552-558` (slot `#after`), `:561-575` (sai a pílula absoluta com `typing.gif`), `watch` (rolagem)
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (`.ramon-digitando-ponto` + keyframes + reduced-motion; o P01 deixou o digitando para este pacote)
- Modify: `app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue` (Variant `comercial` passa a ter o `DigitandoNoFio`)

**Interfaces:**
- Consumes: `tipoDoAutor` (Task 2), `AvatarDaMensagem` (Task 4), `getTypingUsersText` (`D/helper/commons.js`, já usado no `MessagesView`).
- Produces: `DigitandoNoFio.vue` — props `{ pessoa: Object (obrigatório; `{ id, name, type, thumbnail?, avatar_url? }` da store `conversationTypingStatus`), rotulo: String (obrigatório), selo: Boolean = false }`. Lado = `tipoDoAutor({ messageType: pessoa.type === 'contact' ? 0 : 1, sender: pessoa })`: `contato` à esquerda na recebida com borda, `ia`/`pessoa` à direita na enviada.

- [ ] **Step 1: Escrever o spec** (`DigitandoNoFio.spec.js`)

```js
import { mount } from '@vue/test-utils';
import DigitandoNoFio from '../DigitandoNoFio.vue';
import AvatarDaMensagem from '../AvatarDaMensagem.vue';

const montar = (pessoa, extra = {}) => mount(DigitandoNoFio, {
  props: { pessoa, rotulo: 'IA está digitando', ...extra },
  global: { mocks: { $t: k => k } },
});
const pilula = w => w.find('[data-testid="digitando"]');

describe('DigitandoNoFio', () => {
  it('três pontos de 6 na pílula 56 × 36', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(pilula(w).classes()).toEqual(expect.arrayContaining(['w-14', 'h-9', 'rounded-full', 'gap-1']));
    const pontos = w.findAll('[data-testid="digitando-ponto"]');
    expect(pontos).toHaveLength(3);
    expect(pontos[0].classes()).toEqual(expect.arrayContaining(['size-1.5', 'rounded-full', 'ramon-digitando-ponto']));
  });
  it('IA: à direita, no verde, avatar quadrado', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(w.classes()).toContain('justify-end');
    expect(pilula(w).classes()).toContain('bg-[rgb(var(--ramon-enviada))]');
    expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({ tipo: 'ia', tamanho: 28 });
  });
  it('colega da equipe: à direita, avatar de pessoa', () => {
    const w = montar({ id: 5, type: 'user', name: 'Larissa Prado' });
    expect(w.classes()).toContain('justify-end');
    expect(w.findComponent(AvatarDaMensagem).props('tipo')).toBe('pessoa');
  });
  it('contato: à esquerda, na recebida com borda', () => {
    const w = montar({ id: 50, type: 'contact', name: 'Valdir Rosa' }, { selo: true });
    expect(w.classes()).toContain('justify-start');
    expect(pilula(w).classes()).toEqual(expect.arrayContaining(['bg-[rgb(var(--ramon-recebida))]', 'border']));
    expect(w.findComponent(AvatarDaMensagem).props('selo')).toBe(true);
  });
  it('anuncia quem digita', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(pilula(w).attributes('role')).toBe('status');
    expect(pilula(w).attributes('aria-label')).toBe('IA está digitando');
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/DigitandoNoFio.spec.js`
Expected: FAIL `Failed to resolve import "../DigitandoNoFio.vue"`.

- [ ] **Step 3: Implementar**
  - `DigitandoNoFio.vue`: `<li class="flex items-end gap-2 mb-4 list-none" :class="lado === 'contato' ? 'justify-start' : 'justify-end'">`, `AvatarDaMensagem` 28 com `:class="{ 'order-last': lado !== 'contato' }"` (avatar do lado de fora, como na bolha; sem `flex-row-reverse`, que inverteria o `justify-end`), `<div data-testid="digitando" role="status" :aria-label="rotulo" class="inline-flex items-center justify-center gap-1 w-14 h-9 rounded-full">` + fundo enviada ou recebida+borda, três `<i data-testid="digitando-ponto" class="size-1.5 rounded-full bg-[rgb(var(--ramon-digitando))] ramon-digitando-ponto" />`.
  - `_ramon-brand.scss`:

```scss
// Digitando no fio (prompt 6.1.5 / mockup base.css .digitando): onda de 150 ms, defasagem 110 ms.
.ramon-digitando-ponto { animation: ramon-digitando 990ms ease-in-out infinite; }
.ramon-digitando-ponto:nth-child(2) { animation-delay: 110ms; }
.ramon-digitando-ponto:nth-child(3) { animation-delay: 220ms; }
@keyframes ramon-digitando {
  0%, 30%, 100% { opacity: .4; transform: none; }
  15% { opacity: 1; transform: translateY(-2px); }
}
@media (prefers-reduced-motion: reduce) {
  .ramon-digitando-ponto { animation: none; opacity: .7; }
}
```

  - `MessagesView.vue`: no `#after`, antes do `ConversationLabelSuggestion`, `<DigitandoNoFio v-if="isAnyoneTyping && !equipe" :pessoa="typingUsersList[0]" :rotulo="typingUserNames" :selo="isAWhatsAppChannel" />`; sai o bloco `absolute … -top-7` com `typing.gif`. No `watch:` de hoje (`MessagesView.vue:265`), uma entrada nova `isAnyoneTyping(digitando) { if (digitando && !this.hasUserScrolled) this.$nextTick(() => this.scrollToBottom()); }`.
  - Pílula "não lidas" (`#unreadBadge`): `<span>` → `PILULA_DIA` + `text-n-blue-11 mb-4` (sai `shadow-lg rounded-full bg-n-brand text-white … my-2.5 mx-auto py-1.5`); o `MessagesView` é Options API: devolver `PILULA_DIA` do `setup()` que o arquivo já tem (junto do `equipeStore`).
  - Story: Variant `comercial` com `<DigitandoNoFio :pessoa="{ id: 1, type: 'agent_bot', name: 'IA' }" rotulo="IA" />` no `#after`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs app/javascript/dashboard/components-next/message`
Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** — `comercial` claro e escuro: pílula verde 56 × 36 à direita com três pontos #00A884 (escuro #25D366, sobre #005C4B) e avatar petróleo 28 colado, 16 abaixo da bolha das 14:04, sem texto visível; `nota` e `erro` sem a pílula. Num print com `prefers-reduced-motion` (Chrome `--force-prefers-reduced-motion`), pontos parados.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/DigitandoNoFio.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/DigitandoNoFio.spec.js app/javascript/dashboard/components/widgets/conversation/MessagesView.vue app/javascript/dashboard/assets/scss/_ramon-brand.scss app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue
git commit -m "feat(conversas): digitando com três pontos no fio e pílula de não lidas neutra"
```

---

### Task 8: Rastro em pele neutra (`RamonEvent`)

**Files:**
- Modify: `app/javascript/dashboard/components-next/message/bubbles/RamonEvent.vue:59-111` (só o template e classes; a lógica de doc/coach fica)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (`EVENTO_IA`)
- Test: `app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js`

**Interfaces:**
- Consumes: `AvatarDaMensagem` (Task 4), `TOM.amber` (Task 0), `mb-3` do contêiner da atividade (Task 4).
- Produces: `EVENTO_IA` (Global Constraints) em `R/helpers/ui.js`, que o P17 reusa.
- Produces: a linha neutra que o P17 estende com os tipos `tool_lida`, `tool_advbox`, `dado_guardado` (sem mexer na pele). `data-testid` novos: `evento-ok` (check do fim), `evento-coach-icone`. Os de hoje ficam: `ramon-event-confirm`, `ramon-event-dismiss`, `coach-usar`.

- [ ] **Step 1: Estender o spec** (`RamonEvent.spec.js`; os 3 testes de hoje ficam; importar `AvatarDaMensagem`)

```js
const raiz = w => w.find('[data-bubble-name="ramon-event"]');

it('pele neutra: texto 12 cinza, sem iris, sem fundo, sem borda e sem margem própria', () => {
  const w = mountRamonEvent({ ramonEvent: 'fluxo' });
  const classes = raiz(w).classes();
  expect(classes).toEqual(expect.arrayContaining(['text-xs', 'text-n-slate-11']));
  expect(classes.join(' ')).not.toMatch(/iris|border|bg-|\bm[bty]?-/);
  expect(w.find('[data-testid="evento-linha"]').classes()).toEqual(expect.arrayContaining(['min-h-5', 'gap-1.5', 'text-xs']));
});
it('ícone da IA de 16 no começo e check no fim', () => {
  const w = mountRamonEvent({ ramonEvent: 'fluxo' });
  expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({ tipo: 'ia', tamanho: 16 });
  expect(w.find('[data-testid="evento-ok"]').classes()).toEqual(expect.arrayContaining(['i-lucide-check', 'size-3']));
});
it('coach: quadrado em âmbar no lugar do petróleo, sem check enquanto há opções', () => {
  const w = mountRamonEvent({ ramonEvent: 'coach', opcoes: [{ titulo: 'Empatia', texto: 'Entendo' }] });
  expect(w.findComponent(AvatarDaMensagem).exists()).toBe(false);
  expect(w.find('[data-testid="evento-coach-icone"]').classes()).toEqual(expect.arrayContaining(['size-4', 'rounded-[25%]']));
  expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
});
it('"Usar" do coach no azul do hub, sem iris', () => {
  const w = mountRamonEvent({ ramonEvent: 'coach', opcoes: [{ titulo: 'Empatia', texto: 'Entendo' }] });
  expect(w.find('[data-testid="coach-usar"]').html()).toContain('bg-n-brand');
  expect(w.find('[data-testid="coach-usar"]').html()).not.toContain('iris');
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js`
Expected: FAIL nos 4 novos; os 3 de hoje verdes.

- [ ] **Step 3: Implementar** — `EVENTO_IA` no `ui.js`; raiz `mx-auto max-w-[78%] flex flex-col items-center text-center text-xs text-n-slate-11` (sem margem vertical: os 12 de baixo são o `mb-3` do `Message.vue`); primeira linha `<span data-testid="evento-linha" :class="EVENTO_IA">`: ícone (coach → `<span data-testid="evento-coach-icone" class="size-4 rounded-[25%] grid place-items-center" :class="TOM.amber"><Icon icon="i-lucide-bot" class="size-[62%]" /></span>`; senão `<AvatarDaMensagem tipo="ia" :tamanho="16" />`) + `<span v-dompurify-html="content" />` + `<Icon v-if="!sugestaoAtiva && !opcoes.length" data-testid="evento-ok" icon="i-lucide-check" class="size-3 text-[rgb(var(--ramon-ia-check))]" />` . Confirmar/Dispensar: `text-n-blue-11 font-medium hover:underline` (sem `underline` fixo). Opções do coach: o cartão `border-n-amber-9/30 bg-n-solid-1/60` fica; "Usar" `bg-n-brand text-white`.

- [ ] **Step 4: Rodar e ver passar** (mesmo comando + `npx vitest run app/javascript/dashboard/components-next/message`). Expected: PASS.

- [ ] **Step 5: Aceite contra os prints** — `comercial` claro e escuro: "▣ IA leu a mensagem ✓" e "▣ IA anotou a DCB: 14/03/2025 ✓" centrados, 12 #666 / #AAA, sem fundo, quadrado petróleo 16 com robô, check 12 #4D7C6F / #7FB3A6; nada em iris. (Os textos "leu"/"anotou" são da fixture; os tipos reais entram no P17.)

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components-next/message/bubbles/RamonEvent.vue app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js
git commit -m "feat(conversas): rastro da IA em pele neutra com avatar quadrado"
```

---

### Task 9: Fio em esqueleto na primeira carga (`FioCarregando` + `MessagesView`)

O prompt §6.1.5 ("Carregando", mockup `#carregando`) põe o esqueleto do fio na área de mensagens, e o P04 deixa explícito que "cabeçalho/mensagens/painel em esqueleto" são de P05/P06/P09. Aqui entra só o fio; cabeçalho de 48 (P05) e caixa "Carregando a conversa…" (P07) ficam com os donos desses arquivos.

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/FioCarregando.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FioCarregando.spec.js`
- Modify: `app/javascript/dashboard/components/widgets/conversation/MessagesView.vue:168-173` (`carregandoFio`), `:518-536` (`:messages` e `#beforeAll`)
- Modify (só se o Task 0 Step 2 não achou): `tailwind.config.js:229-270` (`ramon-pulso` em `keyframes` e `animation`, contrato do P04)
- Modify: `app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue` (Variant `carregando`)

**Interfaces:**
- Consumes: `RAIO_BOLHA` (P01), `animate-ramon-pulso` (P04: opacidade 1 → .55, 1,4 s, `cubic-bezier(0.2, 0.7, 0.3, 1)`, infinito), `RAMON.FIO.CARREGANDO` (Task 6).
- Produces: `FioCarregando.vue` — sem props; raiz `<li class="list-none" aria-busy="true" :aria-label="t('RAMON.FIO.CARREGANDO')" data-testid="fio-carregando">`; constante do arquivo `LINHAS = [{ lado: 'esq', largura: 'w-[52%]', altura: 'h-[66px]' }, { lado: 'dir', largura: 'w-[44%]', altura: 'h-11' }, { lado: 'esq', largura: 'w-[38%]', altura: 'h-11' }, { lado: 'dir', largura: 'w-[56%]', altura: 'h-[66px]' }, { lado: 'esq', largura: 'w-[46%]', altura: 'h-[66px]' }]` (mockup `conversas.html:808-813`).

- [ ] **Step 1: Escrever o spec** (`FioCarregando.spec.js`; `vue-i18n` mockado `t: k => k`)

```js
const montar = () => mount(FioCarregando);
const linhas = w => w.findAll('[data-testid="esq-linha"]');

describe('FioCarregando', () => {
  it('anuncia a carga', () => {
    const raiz = montar().find('[data-testid="fio-carregando"]');
    expect(raiz.attributes()).toMatchObject({ 'aria-busy': 'true', 'aria-label': 'RAMON.FIO.CARREGANDO' });
  });
  it('pílula do dia de 56 × 24', () => {
    expect(montar().find('[data-testid="esq-dia"]').classes()).toEqual(expect.arrayContaining(['w-14', 'h-6', 'rounded-full', 'bg-n-sunken']));
  });
  it('cinco bolhas alternando os lados, alturas 66 e 44 do mockup', () => {
    const w = montar();
    expect(linhas(w)).toHaveLength(5);
    expect(linhas(w).map(l => l.classes().includes('flex-row-reverse'))).toEqual([false, true, false, true, false]);
    expect(w.findAll('[data-testid="esq-bolha"]').map(b => b.classes().find(c => c.startsWith('h-')))).toEqual(['h-[66px]', 'h-11', 'h-11', 'h-[66px]', 'h-[66px]']);
  });
  it('bolha raio 20 e avatar 28 no cinza afundado, com pulso que para no reduced-motion', () => {
    const w = montar();
    const [avatar] = w.findAll('[data-testid="esq-avatar"]');
    const [bolha] = w.findAll('[data-testid="esq-bolha"]');
    expect(avatar.classes()).toEqual(expect.arrayContaining(['size-7', 'rounded-full', 'mb-5', 'bg-n-sunken']));
    expect(bolha.classes()).toEqual(expect.arrayContaining(['rounded-[20px]', 'bg-n-sunken', 'animate-ramon-pulso', 'motion-reduce:animate-none']));
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FioCarregando.spec.js`
Expected: FAIL `Failed to resolve import "../FioCarregando.vue"`.

- [ ] **Step 3: Implementar `FioCarregando.vue`** (contrato no Interfaces): pílula `<div class="flex justify-center mb-4"><span data-testid="esq-dia" class="block w-14 h-6 rounded-full bg-n-sunken animate-ramon-pulso motion-reduce:animate-none" /></div>`; cada linha `<div data-testid="esq-linha" class="flex items-end gap-2 mb-4" :class="{ 'flex-row-reverse': lado === 'dir' }">` com avatar `<span data-testid="esq-avatar" class="size-7 shrink-0 rounded-full mb-5 bg-n-sunken animate-ramon-pulso motion-reduce:animate-none" />` e bolha `<span data-testid="esq-bolha" :class="[RAIO_BOLHA, largura, altura, 'block bg-n-sunken animate-ramon-pulso motion-reduce:animate-none']" />`. `ramon-pulso` no `tailwind.config.js` se faltou.

- [ ] **Step 4: Rodar e ver passar** (mesmo comando). Expected: PASS.

- [ ] **Step 5: Ligar no `MessagesView.vue`** — computed `carregandoFio() { return !this.equipe && this.currentChat?.dataFetched === undefined; }`; `<MessageList :messages="carregandoFio ? [] : getMessages">` (a mensagem que a lista já trouxe não aparece por cima do esqueleto); no `#beforeAll`, `<FioCarregando v-if="carregandoFio" />` e o `Spinner` passa a `v-else-if="shouldShowSpinner"` (o de "carregar anteriores" continua). Story: Variant `carregando` 502 × 712 = só o `FioCarregando` num `<ul class="px-4">` dentro do quadro.

- [ ] **Step 6: Rodar a pasta e o lint**

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs app/javascript/dashboard/components-next/message && npx eslint app/javascript/dashboard/routes/dashboard/ramon/components/conversation/FioCarregando.vue app/javascript/dashboard/components/widgets/conversation/MessagesView.vue`
Expected: PASS, sem erro de lint.

- [ ] **Step 7: Aceite contra os prints** — Variant `carregando` claro e escuro ao lado de `conversas-carregando-*.png` recortado em `x=598 y=48 w=502 h=712`: pílula 56 × 24 no topo, cinco bolhas #EFEFEF / #282828 alternando, avatar 28 alinhado 20 acima da base da bolha, pulso parado com `--force-prefers-reduced-motion`. Na tela real (Task 10, smoke): abrir uma conversa pela primeira vez mostra o esqueleto, não o spinner.

- [ ] **Step 8: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/FioCarregando.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/FioCarregando.spec.js app/javascript/dashboard/components/widgets/conversation/MessagesView.vue app/javascript/dashboard/components-next/message/stories/FioConversa.story.vue tailwind.config.js
git commit -m "feat(conversas): fio em esqueleto na primeira carga da conversa"
```

---

### Task 9b: Abrir conversa sobre o vazio — fade de 100, sem deslizar

Prompt §7, tabela de movimento: "Abrir conversa · crossfade conversa + painel sobre o vazio, sem deslizar · 100 ms". O hub abre seco hoje. O `MessagesView` só monta quando há conversa (`v-if="currentChat.id"` no `ConversationBox`) e **não** remonta ao trocar de conversa, então o fade na raiz dele acontece só ao sair do vazio (e ao voltar de outra rota), como o prompt pede. O lado do painel é do P09 (Task 2, raiz do `ConversationSidebar`). Achado da revisão de cobertura de 07/12.

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/MessagesView.vue:498-501` (classe da raiz)
- Test: `app/javascript/dashboard/components/widgets/conversation/specs/MessagesView.equipe.spec.js` (o padrão do arquivo: computed chamado com `ctx`, sem montar)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (a linha do `MessagesView.vue` desta frente ganha "fade 100 ao abrir")

**Interfaces:**
- Consumes: `@keyframes ramon-fade` (Task 4: `from { opacity: 0; }`).
- Produces: nada novo.

- [ ] **Step 1: Escrever o teste**

```js
const { classeAbrir } = MessagesView.computed;
it('fora da Equipe, a raiz entra com fade de 100 (motion-safe)', () => {
  expect(classeAbrir.call({ equipe: false })).toBe('motion-safe:animate-[ramon-fade_100ms_ease-out]');
});
it('na Equipe, sem fade (fica como hoje)', () => {
  expect(classeAbrir.call({ equipe: true })).toBe('');
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/MessagesView.equipe.spec.js`. Expected: FAIL (`classeAbrir` não existe).

- [ ] **Step 3: Implementar** — computed `classeAbrir() { return this.equipe ? '' : 'motion-safe:animate-[ramon-fade_100ms_ease-out]'; }` e `:class="classeAbrir"` na raiz do `MessagesView`, ao lado da `class` de hoje. Nada de `translate` (prompt: "sem deslizar"). O `motion-safe:` já desliga com `prefers-reduced-motion`.

- [ ] **Step 4: Rodar e ver passar + lint** — mesmo comando → PASS; `npx eslint app/javascript/dashboard/components/widgets/conversation/MessagesView.vue app/javascript/dashboard/components/widgets/conversation/specs/MessagesView.equipe.spec.js`.

- [ ] **Step 5: Conferir na tela** (harness não pega animação) — no smoke da Task 10, item novo: "abrir uma conversa a partir de 'Selecione uma conversa': fio e caixa aparecem com um fade curto, sem deslizar; trocar de conversa na lista não pisca".

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components/widgets/conversation/MessagesView.vue app/javascript/dashboard/components/widgets/conversation/specs/MessagesView.equipe.spec.js docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): fade de 100 ao abrir a conversa sobre o vazio"
```

---

### Task 10: Registro do fork, revisão, PR, página comparar, smoke e deploy

**Files:**
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (tabela "Arquivos do core editados")
- Create ou Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\D-conversa\comparar.html` (o P05 cria a página do pacote D; o P06 acrescenta a seção dele; se o P06 chegar primeiro, cria no mesmo formato)

**Interfaces:**
- Consumes: tudo acima.
- Produces: PR `feat(conversas): mensagens no padrão LiderHub (P06)`; linhas do P06 no `comparar.html` do pacote D; roteiro de smoke; comando de deploy.

- [ ] **Step 1: Registro do fork** — uma linha por arquivo do Chatwoot tocado, motivo "pele LiderHub do fio (P06)", fase `visual-liderhub P06`: `components-next/message/Message.vue` (avatar 28 nos dois lados, hora na grade, trilha 65 %/560, espaçamento 4/16, fade, `falhou`), `MessageList.vue` (blocos e dia de `R/helpers/fio.js` em toda caixa, fio 760), `MessageMeta.vue` + `MessageStatus.vue` (HH:mm mono, autor da nota, lido `--ramon-lido`), `MessageError.vue` (Não enviada · Tentar de novo), `bubbles/Base.vue` + `bubbles/Text/Index.vue` + `bubbles/Activity.vue` + `bubbles/Image.vue` (recebida, raio 20, erro, atividade neutra sem padding, corpo 14/22 e padding 12 × 14, cartão 12), `components/widgets/conversation/MessagesView.vue` (digitando no fio, pílula não lidas, fio em esqueleto), `tailwind.config.js` (`ramon-pulso`, só se este PR o criou). Atualizar as linhas de hoje do `MessageList.vue`, `Base.vue` e `MessagesView.vue` (fase equipe-whatsapp) em vez de duplicar. `RamonEvent.vue`, `fio.js`, `equipe.js`, `ui.js` e os componentes `R/` são do fork (não entram).

- [ ] **Step 2: Lint e suíte**

Run: `npx eslint app/javascript/dashboard/components-next/message app/javascript/dashboard/routes/dashboard/ramon/helpers/fio.js app/javascript/dashboard/routes/dashboard/ramon/helpers/equipe.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation app/javascript/dashboard/routes/dashboard/ramon/components/SeloWhats.vue app/javascript/dashboard/components/widgets/conversation/MessagesView.vue`
Expected: sem erro.
Run: `npx -y pnpm@10.2.0 test`
Expected: tudo verde (`TZ=UTC`).

- [ ] **Step 3: Revisão** — `mattpocock-skills:code-review` desde `origin/ramon` (Standards: `CLAUDE.md` do hub, `regras-de-design.md`; Spec: este plano + prompt §6.1.5 e §9 PR 4). Corrigir o que vier antes de abrir o PR.

- [ ] **Step 4: Prints "depois" e página comparar** — as 6 Variants em claro e escuro (como na Task 1, saída `depois-<variant>-{claro,escuro}.png` em `prints\D-conversa\p06\`; a `carregando` não tem "antes" de story: o "antes" é um print da tela de hoje ao abrir uma conversa, ou "era o spinner"). No `comparar.html`, seção "P06 · Mensagens", uma linha por estado (`comercial`, `nota`, `erro`, `carregando`, `largura-1366`, `equipe`), primeiro claro e depois escuro, três colunas **antes | depois | mockup**. Mockup recortado por CSS, sem ferramenta: `<div style="width:502px;height:712px;overflow:hidden"><img src="../conversas-comercial-claro.png" style="margin:-48px 0 0 -598px"></div>` (`nota` → `conversas-nota-*`, `erro` → `conversas-erro-*`, `carregando` → `conversas-carregando-*`; `largura-1366` e `equipe` sem coluna de mockup: "sem alvo, só regressão"; no `conversas-nota-*` a lista de menção do P07 cobre parte do fio). Acima da seção, a lista "Aceite contra os prints" marcada (prompt §9 "Conversas: mensagens (PR 4)"):
  - [ ] Recebida branca com borda sobre o canvas; enviada verde; raio 20; hora fora.
  - [ ] Separador "Hoje" em conversa de cliente (não só na Equipe); "Ontem", dia da semana e "30/11" em mono nas datas.
  - [ ] Fio em esqueleto (pílula 56 × 24, bolhas 44/66 alternadas, avatar 28) na primeira carga, no lugar do spinner.
  - [ ] Nota privada âmbar translúcida com rótulo, hora em mono e autor em Geist; specs da Equipe verdes.
  - [ ] Bolhas seguidas a 4 px, só a última com avatar 28 e hora; 16 entre grupos.
  - [ ] Recibo lido #0284C7 / #53BDEB.
  - [ ] Digitando: pílula 56 × 36, três pontos `--ramon-digitando`, avatar ao lado.
  - [ ] Falhou: tinta de perigo + "Não enviada · Tentar de novo" com `role="alert"`.
  - [ ] Rastro neutro: 12 cinza, quadrado petróleo 16, check; nada em iris.
  - [ ] Contraste ≥ 4,5:1 em todo texto tocado (checador do DevTools, nos dois temas): hora #767676 sobre branco, "Hoje" #666 sobre #EFEFEF, "Não enviada" sobre o canvas.

- [ ] **Step 5: PR** — `git push -u origin feat/visual-p06-mensagens` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`); `gh pr create --base ramon --title "feat(conversas): mensagens no padrão LiderHub (P06)"`; corpo com `mattpocock-skills:pr`, incluindo: a tabela de nomes do P01/P04/P05 (Task 0); a lista de aceite marcada; o link do `comparar.html`; e **decisões para o Eduardo confirmar no print** (o mockup ou o prompt mostra, o plano seguiu): (a) bolhas do mesmo autor agrupam em qualquer minuto do mesmo dia (só a última mostra a hora, como na Equipe e no mockup 19:41/19:42); (b) rótulo do dia "Hoje" / "Ontem" / "Seg" (2 a 6 dias) / "30/11" (7+ dias) / "20/12/2025" (outro ano), igual em toda caixa, **inclusive a Equipe**, que hoje mostra "30/10/2026" onde passa a mostrar "Sex" (prompt §6.1.5: "alinhar as duas"; uma asserção do spec da Equipe muda de propósito); (c) contato digitando aparece à esquerda, na recebida (o mockup só mostra a IA, à direita); (d) atividade nativa do Chatwoot ("conversa atribuída…") também perde o fundo e vira linha de 12; (e) na Equipe, mensagem que falhou passa a mostrar "Não enviada · Tentar de novo" (hoje não mostra nada). **Pergunta para o Eduardo:** (f) a pílula "digitando" da IA está pronta, mas a IA do hub não dispara o evento de digitando hoje; ligar exige backend (emitir `typing_on`/`typing_off` em volta da resposta da IA): entra num pacote futuro (sugestão: junto do backend do P17) ou fica sem? Fora: tipos novos do rastro e `CartaoProcesso` (P17), caixa de resposta e "Carregando a conversa…" (P07), cabeçalho e cabeçalho em esqueleto (P05), carimbo "Rascunho da IA" (6.5.1, P17), o "⚙" que os textos de `fluxo` trazem do backend (texto do servidor, P17).

- [ ] **Step 6: Merge com CI verde** (regime de merge autônomo do hub; `gh pr merge --squash`). Não pedir deploy agora: o deploy é do pacote D inteiro, e quem o fecha é o P07 (último PR do pacote).

- [ ] **Step 7: Roteiro de smoke (para o Eduardo, em bloco, depois do deploy do pacote D)** — numa conversa real do Comercial e numa do Escritório, claro e escuro, a 1366 e a 1440:
  1. Bolha do cliente branca com borda, à esquerda, com avatar e o selo verde; a da IA verde, à direita, com o quadrado petróleo.
  2. Três mensagens seguidas do cliente: juntas, só a última com avatar e hora.
  3. "Hoje" e "Ontem" no meio do fio, também na caixa do Escritório; numa conversa de semanas atrás, o dia da semana e a data "dd/MM" em mono.
  4. Nota privada: âmbar, "Nota privada" em cima, "🔒 hora · seu nome" embaixo.
  5. ✓✓ azul quando o cliente lê.
  6. Pedir a um colega que abra a mesma conversa e comece a escrever (o próprio usuário não recebe o próprio digitando, nem em outra aba): aparecem os três pontos à direita com o avatar do colega; com o fio rolado para cima, a rolagem não pula.
  7. Mensagem que não sai (ex.: conversa com a janela de 24 h fechada): bolha avermelhada com o seu avatar e "Não enviada · Tentar de novo"; o link reenvia. Ao enviar uma mensagem comum, a bolha nasce com o seu avatar (nunca o robô) até o ✓.
  8. Linha da IA ("Fluxo …", sugestão de documento, coach) centrada, cinza, sem caixa roxa; Confirmar/Dispensar do documento continuam funcionando.
  9. Abrir uma conversa que ainda não foi aberta nesta sessão: bolhas cinza em esqueleto por um instante, sem spinner.
  10. Caixa Equipe: tudo como antes, salvo a pílula do dia nova e o dia da semana no lugar da data para 2 a 6 dias.

- [ ] **Step 8: Deploy do pacote D** — quem entrega o comando é o P07 (último PR do pacote). Só se o P06 for o último a mergear: depois do "aprovado" do Eduardo no `comparar.html` do D, com P05, P06 e P07 mergeados e o job de imagem do último merge verde, o mesmo comando dos outros planos, para ele rodar:

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Expected: a revisão impressa = o SHA do último merge do pacote; o web responde 200 em ~2 min; então rodar o smoke do Step 7 e registrar o que subiu no doc de entregas do hub.

- [ ] **Step 9: Limpar** — `git worktree remove ../ramon-hub-p06-antes` (a worktree do PR sai depois do merge).
