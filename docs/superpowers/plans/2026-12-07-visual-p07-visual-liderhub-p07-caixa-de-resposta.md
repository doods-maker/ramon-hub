# Visual LiderHub · P07 — Caixa de resposta (Manter a IA, modo Nota com menção) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A caixa de resposta das conversas (fora da Equipe) passa a ser a `.cmp` do mockup: moldura de hoje com padding 6 8 8, segmentado 28 "Responder | 🔒 Nota privada", campo de 44, linha de ícones ghost 28 + "Enviar" primário 28; a chave "Manter a IA" vira ghost 28 colado ao Enviar (rótulo só com a conversa ≥ 640, tooltip invertida); no modo Nota, moldura âmbar, "@" + lista "Mencionar" de 272, "Só a equipe vê" e "Salvar nota".

**Architecture:** Só pele e lugar; nenhum comportamento de envio muda. Um módulo puro `helpers/caixaDeResposta.js` guarda as duas regras com lógica (degraus de largura e o nome do placeholder); o `ReplyBox` mede a própria moldura (`useElementSize`) e repassa os degraus. A chave continua sendo o `ChaveManterIa.vue` (mesma regra de visibilidade e de padrão), agora montada num slot `chave` do `ReplyBottomPanel`, ao lado do Enviar. O segmentado é um componente ramon novo (`ModoDaResposta.vue`) no lugar do `EditorModeToggle` do Chatwoot, que fica intacto. A caixa da **Equipe** (`reply-box--equipe`) não muda em nada.

**Tech Stack:** Vue 3 (Options API nos arquivos do Chatwoot, `<script setup>` nos ramon), Tailwind 3.4 (sem plugin de container query: degraus por medida), Vuex, `@vueuse/core`, Vitest + `@vue/test-utils`, harness de prints (`tmp/design-harness`, Chrome headless).

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§5.1 D7/D21, §5.2 resposta 7, §6 linha "Caixa de resposta", §8, §12). Detalhe: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.1.7 (inteira), §6.1.4 item 5 (a chave não vai para o menu do chip), §5.4 "Primário desabilitado", §5.8, §9 PR 9, e o bloco "Aceite dos estados da 6.1" (`#manter-ia`, `#nota`). Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html` (CSS das linhas 141–171 e `.cmp` em `base.css:702-718`; marcação nas linhas 851–885; tooltip e lista de menção nas linhas 1210–1224). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\conversas-manter-ia-{claro,escuro}.png`, `conversas-nota-{claro,escuro}.png`, e para a chave desligada `conversas-comercial-*.png` / `conversas-escritorio-*.png`. Pacote de aprovação **D · Conversa** (com P05 e P06; o P07 é o último PR da frente Conversas e fecha o `comparar.html` e o deploy do pacote).

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (teste antes do código em cada task), `mattpocock-skills:codebase-design` (as regras com lógica moram em `caixaDeResposta.js`; os componentes só leem), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano, nenhum teste fora delas):**
1. `degrausDaCaixa(largura)` e `nomeNoPlaceholder(nome)` — pegam degrau errado (1440/1366/1280) e placeholder com telefone. Não pegam a tela.
2. `ChaveManterIa.vue` montado com store — pega visibilidade, padrão, alternar, rótulo e a 2ª linha da dica. Não pega o lugar na caixa.
3. `ModoDaResposta.vue`, `ReplyTopPanel.vue`, `ReplyBottomPanel.vue`, `BotaoSugerirHorarios.vue`, `BotaoAndamento.vue`, `TagAgents.vue` montados — pegam o que aparece/some em Responder × Nota × Equipe × janela fechada, rótulos e eventos. Não pegam medida nem cor (isso é o print).
4. `ReplyBox.computed.messagePlaceHolder.call(ctx)` (padrão do `equipeCaixaETopo.spec.js`) — pega o texto do campo por modo.
5. Story `CaixaDeResposta.story.vue` no harness — medida, cor e tema contra o print do mockup (aceite visual).

## Global Constraints

**Pele (valores do mockup; mockup vence o prompt em detalhe visual):**

| Peça | Valor | No hub |
|---|---|---|
| Moldura (Responder) | fundo de hoje `bg-n-solid-1` (branco / #1C1C1C, D2), borda `border-n-weak`, **raio 12** (`rounded-xl`, o de hoje), sombra `--rh-shadow-composer` (0 2px 8px rgba(16,24,40,.04) / none), padding **6 8 8**, margem **4 auto 12**, largura **min(100% − 32, 728)** (728 = `--rh-fio-max` 760 − 32), centrada | `pt-1.5 px-2 pb-2 mt-1 mb-3 mx-auto w-[min(calc(100%-32px),728px)]` + `SOMBRA_COMPOSER` |
| Raio | o escopo do arquiteto dizia 16; o mockup (`.cmp` → `--rh-radius-lg`) e o prompt §6.1.7 dizem **12**: vale 12 | `rounded-xl` (sem mudança) |
| Moldura (Nota) | fundo `--rh-bubble-note` rgba(245,158,11,.15) / .18; borda âmbar = `--rh-warning-fg` a 32% (#92400E claro / #FBBF24 escuro) = `--ramon-atencao-texto` do P01 | `<style scoped>` da Task 6 |
| Linha de cima | altura 28, gap 4: segmentado à esquerda · aviso de caracteres (o de hoje) · Copiloto · Ampliar à direita | `h-7 gap-1` |
| Segmentado | trilho 28 (`--rh-sunken` #EFEFEF / #282828, padding 2, gap 2, raio 8); botão 24, **padding 0 12** (o `base.css` declara 0 10 em `.cmp-seg .seg-b`, mas `.seg.auto .seg-b` tem mais especificidade e o print mostra 12: medido em `conversas-nota-claro.png`, trilho em x 624, "Responder" em x 638), gap 4, 12/500 `text-n-slate-11` (hover slate-12); ativo 12/600 `text-n-slate-12`, fundo branco + `SOMBRA_XS` no claro e `bg-n-alpha-2` no escuro, raio 6; cadeado 12 antes de "Nota privada". Na Nota: trilho `--rh-warning-fg` a 10% e os dois rótulos em `text-n-slate-12` | `ModoDaResposta.vue` (Task 2) |
| Ghost 28 | 28×28, raio 8, ícone Lucide 16 `text-n-slate-10` (`--rh-icon`); hover `bg-n-alpha-1` + ícone `text-n-slate-12`; aberto (Copiloto, ⋯, @) `bg-n-alpha-2` + `text-n-slate-12` | `CAIXA_ICONE` |
| Campo | **44** de altura vazio (margem 4 0 2, padding 6), texto 14/20 `text-n-slate-12`, placeholder `text-n-slate-10`; cresce até o máximo de hoje (7,5rem) | `:deep(.ProseMirror-woot-style)` no `<style scoped>` do `ReplyBox` |
| Linha de baixo (Responder) | gap 2: `smile` · `paperclip` · `mic` (gravando: `mic-off` + o play/stop de hoje) · `file-text` Modelos do WhatsApp · divisor 1×16 `bg-n-weak` (margem 0 4) · ação da caixa · `ellipsis` (⋯: assinatura, citar) · espaço · chave · **Enviar** | `ReplyBottomPanel.vue` (Task 5) |
| Ação da caixa | ghost 28, padding 0 10, gap 6, 12/500 `text-n-slate-11`, ícone 16 `text-n-slate-10`: "Sugerir horários" `calendar-clock` (comercial, com lead) · "Andamento" `file-search` (escritório); **só ícone (28×28) com a conversa < 560** | `BotaoSugerirHorarios` / `BotaoAndamento` (Task 4) |
| Enviar | primário 28 (`n-brand` #2563EB, branco), padding 0 10, gap 6, 12/500, ícone `send-horizontal` 16, raio 8; **desabilitado com o campo vazio = `opacity-50`** (o `disabled:opacity-50` do Button, prompt §5.4), não some | `NextButton` blue + `CAIXA_BOTAO` |
| Linha de baixo (Nota) | `smile` · `paperclip` · **`at-sign`** · espaço · "🔒 Só a equipe vê" 12 `--rh-warning-fg` (cadeado 12, gap 4, 8 antes do botão) · **"Salvar nota"** primário 28 azul com `lock`. Saem: áudio, Modelos, divisor, ação, ⋯, Copiloto (de cima) e a chave | Task 5 |
| Chave "Manter a IA" | ghost 28 entre o espaço e o Enviar, **8** até o Enviar (gap 2 + margem 6, como no mockup); ícone `bot` 16 + selo `pin` 12 no canto inferior direito (right −6, bottom −5, padding 1,5, redondo, fundo `--rh-card`); rótulo "Manter a IA" 12/500 **só com a conversa ≥ 640** (padding 0 9 0 8, gap 6), senão 28×28 só ícone (a rota padrão, 502, mostra só ícone) | `ChaveManterIa.vue` (Task 3) |
| Chave desligada / ligada | desligada: ghost, ícone `text-n-slate-10`. Ligada (`aria-pressed="true"`): `bg-n-alpha-2`, ícone e texto `text-n-slate-12`, selo cheio (`bg-n-slate-12` com o pin em `text-n-solid-1`). **A cor da IA (petróleo) não entra** | |
| Tooltip da chave | invertida, no hover **e** no foco: fundo `text-1` (`bg-n-slate-12`), texto `--rh-canvas` (`text-n-background`), raio 8, padding 6 10, 12/500, máx. 248, `SOMBRA_POP`, seta 8 embaixo, centrada acima da chave. Linha 1 "A mensagem que você envia agora sai sem tirar a IA"; linha 2 (só ligada) "Ligado · vale só para esta mensagem" 12/400 opacidade .72 | `role="tooltip"` + `aria-describedby` |
| Lista "Mencionar" (Nota, fora da Equipe) | popover `--rh-pop` (`bg-n-solid-2`) + `SOMBRA_POP`, raio 12, padding 4, **272** de largura, **6 acima da moldura** (o `posicionar()` do mockup usa gap 6 para popover), **8** da borda externa esquerda dela; título "MENCIONAR" (`TITULO`, padding 8 8 4); itens de 32, padding 0 8, gap 10, raio 6, hover `bg-n-alpha-1`, avatar 24 redondo `AvatarIniciais` (D7/D21, sem foto, como o P01 manda) + nome 13 `text-n-slate-12` + dica 12 `text-n-slate-10` à direita (nowrap, truncada); o ativo em `bg-n-alpha-2` com a dica em `text-n-slate-11`; rodapé com borda de cima, padding 8 12, "↑↓ escolhe · Enter menciona" 12 `text-n-slate-10` | `TagAgents.vue` (Task 7) |
| Menção digitada na Nota | `--rh-accent-text` 500 (`text-n-blue-11 font-medium`), sem fundo | `Editor.vue` `.is-private .prosemirror-mention-node` (Task 7) |
| Ícones | Lucide (`i-lucide-*`), traço 1,75 (P01, na coleção). O selo `pin` do mockup tem traço 2,25 (`.manter-pin`): ícone é máscara CSS e não aceita `stroke-width`, fica o 1,75 (diferença aceita, anotar no PR) | |

**Degraus (medidos na moldura, `largura da caixa = largura da conversa − 32` abaixo de 760):**

| Regra | Conversa | Caixa (constante) |
|---|---|---|
| Rótulo "Manter a IA" | ≥ 640 | `CAIXA_LARGURA_ROTULO_MANTER_IA = 608` |
| Rótulo da ação da caixa | ≥ 560 | `CAIXA_LARGURA_ROTULO_ACAO = 528` |
| Modelos do WhatsApp vai para o ⋯ (não desenhado; evita estourar a linha a 1280 com painel e menu abertos, conversa 342 → caixa 310, ~302 de conteúdo em 292 úteis) | < 380 | `CAIXA_LARGURA_MODELOS_NO_MAIS = 348`, e só com largura medida (> 0) |

Larguras de conferência: 1440 painel aberto = conversa 502 (caixa 470) · painel fechado = 842 (caixa 728 pelo teto) · 1366 painel aberto = 428 (caixa 396) · 1280 painel + menu = 342 (caixa 310).

**Microcopy (i18n):** chaves novas em `RAMON.CAIXA` nos **dois** arquivos `app/javascript/dashboard/i18n/locale/en/ramon.json` (inglês) e `pt_BR/ramon.json` (o texto da tela), como fez o #376. Nada no `conversation.json` do core.

| Chave | pt_BR (exato) | en |
|---|---|---|
| `TIPO` | Tipo de resposta | Reply type |
| `RESPONDER` | Responder | Reply |
| (reusa `RAMON.NOTA_PRIVADA_ROTULO`) | Nota privada | Private note |
| `PLACEHOLDER` | `Escreva para {nome}…  Digite / para respostas prontas` (reticências `…`, **dois** espaços) | `Write to {nome}…  Type / for canned replies` |
| `PLACEHOLDER_SEM_NOME` | `Escreva uma mensagem…  Digite / para respostas prontas` | `Write a message…  Type / for canned replies` |
| `PLACEHOLDER_NOTA` | `Nota só para a equipe — use @ para mencionar` | `Note for the team only — use @ to mention` |
| `COPILOTO` / `COPILOTO_DICA` | Copiloto: sugerir resposta / Sugerir resposta | Copilot: suggest a reply / Suggest a reply |
| `AMPLIAR` / `AMPLIAR_DICA` | Ampliar a caixa de resposta / Ampliar | Expand the reply box / Expand |
| `MODELOS` | Modelos do WhatsApp | WhatsApp templates |
| `MAIS` | Mais opções: assinatura, citar | More options: signature, quote |
| `ANDAMENTO` | Andamento | Progress |
| `MENCIONAR` / `MENCIONAR_ARIA` | Mencionar / Mencionar alguém da equipe | Mention / Mention someone on the team |
| `MENCAO_RODAPE` | ↑↓ escolhe · Enter menciona | ↑↓ choose · Enter mentions |
| `SO_EQUIPE` | Só a equipe vê | Only the team sees it |
| `ENVIAR` | Enviar | Send |
| `SALVAR_NOTA` | Salvar nota | Save note |
| `MANTER_IA_ROTULO` | Manter a IA | Keep the AI |
| `MANTER_IA_ARIA` | Manter a IA atendendo: a mensagem que você envia agora sai sem tirar a IA | Keep the AI handling: the message you send now goes out without removing the AI |
| `MANTER_IA_DICA` | A mensagem que você envia agora sai sem tirar a IA | The message you send now goes out without removing the AI |
| `MANTER_IA_LIGADO` | Ligado · vale só para esta mensagem | On · applies to this message only |

Reusa do core (pt_BR já certo): `CONVERSATION.REPLYBOX.TIP_EMOJI_ICON`, `TIP_ATTACH_ICON`, `TIP_AUDIORECORDER_ICON`, `CONVERSATION.FOOTER.ENABLE_SIGN_TOOLTIP`/`DISABLE_SIGN_TOOLTIP` (itens do ⋯), `REPLYBOX.QUOTED_REPLY.*`, `RAMON.AGENDA.SUGERIR_HORARIOS`, `RAMON.ANDAMENTO.BOTAO` (tooltip do Andamento), `RAMON.NOTA_PRIVADA_ROTULO`. `RAMON.IA_CONVERSA.MANTER_IA` sai dos dois `ramon.json` (único uso era o `ChaveManterIa`).

**Comportamento que NÃO muda (o PR é só pele e lugar):**
- `ChaveManterIa`: aparece só com `estado` `ia` ou `rascunho` e fora da caixa com `portaria_enabled`; padrão **ligada** com a IA atendendo sozinha, **desligada** no Só rascunho; volta ao padrão a cada conversa/estado; some com pessoa atendendo, na nota e na Equipe. O envio continua mandando `content_attributes.ramon_manter_ia: true` (`ReplyBox.vue:1197-1201`).
- Atalhos `Alt+P` (nota) e `Alt+L` (responder), Enter/Cmd+Enter, `/`, `{{`, `:` e `@` do editor; janela fechada como hoje: **WhatsApp e API** → `isEditorDisabled` (modo Responder com o campo desabilitado e o placeholder `MESSAGING_RESTRICTED_WHATSAPP`, só os Modelos do WhatsApp na linha, Nota clicável); **outros canais (Instagram)** → `isReplyRestricted` (força Nota, "Responder" desabilitado).
- Única mudança visível fora da pele: com `isEditorDisabled` a chave deixa de aparecer. Não muda envio nenhum: o único envio possível com a janela fechada é o modelo (`onSendWhatsAppReply`), que nunca leu `manterIa` (só o `getMessagePayload` lê, `ReplyBox.vue:1197-1201`).
- Lista de menção: mesmos dados de hoje (agentes verificados + times); a Equipe segue com participantes e `@todos`, sem título nem rodapé.
- Caixa **Equipe** (`.reply-box--equipe`, `equipe=true` no `ReplyBottomPanel`): marcação, ícones Phosphor e pílula de enviar **iguais**.

**Divergências do mockup que mudam comportamento (não implementar; vão como pergunta no corpo do PR e numa linha do `comparar.html`):**
1. **Padrão da chave:** o mockup mostra a chave **desligada** em `#comercial` com a IA atendendo; o hub (decisão de 20/10, `ChaveManterIa.vue`) liga por padrão quando a IA atende sozinha. Mantém o de hoje; o print `comercial` do hub sai com a chave ligada.
2. **Chave no Escritório:** o mockup mostra a chave em `#escritorio` ("escritório com a IA de andamento", prompt §6.1.7); o backend ignora `ramon_manter_ia` na caixa da portaria (`ChaveManterIa.spec.js` "caixa do escritório…", `Ramon::MenuEscritorio`). Mostrar seria um botão que não faz nada: mantém escondida.
3. **Dica à direita na lista de menção:** o mockup mostra a **função** (SDR, Closer, Recepção…); o hub não guarda função de agente (o `_agent.json.jbuilder` só tem nome, e-mail, papel). Vai o `displayInfo` de hoje (e-mail do agente, descrição do time). Os **times** continuam na lista, sob o título "TIMES", depois das pessoas.
4. **Degrau "Modelos no ⋯" abaixo de 380** não está desenhado (o mockup só tem 1440): pedir o OK no print `1280`.
5. **Chave no lead Perdido:** o mockup esconde a chave em `#perdido` (`data-nao="… perdido …"`); o hub mostra, porque o `ChaveManterIa` chama `useQuemAtende()` sem o `pausaServidor` (lead em Perdido cala a IA no servidor, mas a conversa pendente sem `ia_pausa` dá `estado = 'ia'`). Esconder pede ler a pausa do servidor na chave: pergunta, não implementar.

- Lint JS/Vue: `npx eslint <arquivos>`. Testes: `npx vitest run <arquivo>` (o `pnpm test` roda tudo com `TZ=UTC`). Um worktree para o PR, a partir de `origin/ramon`: `git worktree add ../ramon-hub-wt-p07-caixa -b feat/caixa-de-resposta origin/ramon`, depois `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install` (junção de `node_modules` quebra o vitest).
- Só classes Tailwind; sombra e cor repetida em constante do kit (`routes/dashboard/ramon/helpers/ui.js`); nenhum hex solto em template. Eventos custom em camelCase (`mencionar`, `escolher`). Componentes ramon em `routes/dashboard/ramon/components/conversation/`.
- Arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (todos de front; não há par em `enterprise/`, que só tem Ruby). Sem backend, sem migração.
- `data-testid` existentes ficam: `chave-manter-ia`, `chave-manter-ia-input`, `sugerir-horarios`, `botao-andamento`, `andamento-*`. Novos: `caixa-modo`, `caixa-copiloto`, `caixa-ampliar`, `caixa-mencionar`, `caixa-mais`, `caixa-mais-menu`, `caixa-so-equipe`, `caixa-enviar`, `caixa-divisor`, `chave-manter-ia-dica`.
- Conventional Commits (`feat(conversas): …`); repo público: dados da story fictícios do mockup (o único nome real é "Eduardo Schlata").

## Review Focus

1. **Equipe (chat interno) mudar junto** — a pele nova vaza para `.reply-box--equipe` (largura 728, sombra, ícones Lucide, rótulo "Enviar"). Esperado: idêntica à de hoje. Teste na Task 5 (`Equipe: mantém a caixa de hoje`), regra de CSS só em `.reply-box:not(.reply-box--equipe)` na Task 6 e a variante `equipe` da story com print antes = depois (Task 6 Step 6).
2. **Contato sem nome (só o telefone)** — placeholder "Escreva para +55…". Esperado: "Escreva uma mensagem…  Digite / para respostas prontas". Teste na Task 1 (`nomeNoPlaceholder`) e na Task 6 (`messagePlaceHolder`).
3. **PC da equipe a 1366 / 1280 com o painel aberto** — a linha de baixo quebra ou empurra o Enviar para fora. Esperado: tudo numa linha, só ícones; a 342 os Modelos vão para o ⋯. Teste na Task 1 (degraus 396/310) e prints `1366` e `1280` na Task 8.
4. **Janela de 24 h fechada** — no WhatsApp (`isEditorDisabled`, o caso do hub) a chave aparece num campo que não envia texto, ou os Modelos do WhatsApp somem junto com os outros ícones e a pessoa fica sem como falar com o cliente; no Instagram (`isReplyRestricted`) "Responder" fica clicável. Esperado: WhatsApp = campo desabilitado com o aviso de hoje, só o ícone dos Modelos na linha, sem chave, "Nota privada" clicável; Instagram = "Nota privada" pressionada e "Responder" desabilitado. Teste na Task 2 (`janela fechada (isReplyRestricted)`) e na Task 5 (`editor desabilitado (janela de 24 h): só Modelos, sem chave`).
5. **Tema escuro** — tooltip invertida, "Só a equipe vê" sobre o âmbar e o Enviar desabilitado ilegíveis. Esperado: tooltip clara com texto #121212, aviso em #FBBF24, contraste ≥ 4,5:1 em todo texto. Conferência no print escuro de cada variante (Task 8), com o checador de contraste do DevTools.

---

## Interfaces com outros pacotes

- **Consome do P01 (mergeado antes; nomes do plano `2026-12-07-visual-p01-visual-liderhub-p01-tokens-e-kit.md`):** `SOMBRA_POP`, `SOMBRA_XS`, `SOMBRA_COMPOSER` em `ui.js` (= `--rh-shadow-pop/xs/composer`); cor `n-sunken` em `theme/colors.js`; variável `--ramon-atencao-texto` (146 64 14 / 251 191 36 = `--rh-warning-fg`) no `_ramon-brand.scss`; `TITULO` com o `SOBRESCRITO` de 11/600 caps; `R/components/AvatarIniciais.vue` (`<AvatarIniciais :nome :tamanho="24" />`, pessoa redonda pastel D21, sem foto); traço 1,75 do Lucide. **Primeiro passo da Task 1:** `grep` dos nomes reais no `origin/ramon`; se algum nome diferir, vale o código mergeado (usar o real em todo este plano e anotar no PR); se algum **não existir**, o P01 não entrou: parar, o P07 depende dele.
- **Convive com P05/P06 (mesmo pacote D):** o P05 mexe no cabeçalho (`ConversationHeader`), o P06 nas bolhas (`components-next/message/`); nenhum dos dois toca `ReplyBox`/`WootWriter`. O estado "carregando" da caixa ("Carregando a conversa…") é **deste** plano (Task 7b), com a mesma regra de primeira carga do fio do P06 (`currentChat.dataFetched === undefined`). Ordem de merge recomendada: P05 → P06 → P07.
- **Produz:** `degrausDaCaixa`, `nomeNoPlaceholder` e as constantes `CAIXA_*` (ninguém mais consome agora; o composer do Assistente, P18, pode reusar `CAIXA_ICONE`/`CAIXA_BOTAO`).

---

### Task 0: Worktree, harness, story e print "antes"

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CaixaDeResposta.story.vue`
- Copy (não versionado): `C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` → `<worktree>/tmp/design-harness/` (caminho absoluto do checkout principal: a pasta da spec não está no `origin/ramon`, então não existe no worktree novo)

**Interfaces:**
- Produces: story `CaixaDeResposta` com as Variants `comercial`, `manter-ia`, `nota`, `escritorio`, `1366`, `1280`, `sem-nome`, `equipe`, usadas em todas as tasks para conferir.

- [ ] **Step 1: Worktree** — comandos da Global Constraints. Expected: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ChaveManterIa.spec.js` → 5 passed.

- [ ] **Step 2: Story** no padrão do `pages/EquipeChat.story.vue` (semeia a store real com `types.*`, `locale.value = 'pt_BR'`, sem rede). O harness (`tmp/design-harness/main.js`) **não** instala Pinia, `WootUiKit` nem router, e o `ReplyBox` precisa dos três (`useEquipeStore()` no `setup`, `<woot-confirm-modal>` no template): no topo da story, como o `pages/ConversasContatos.story.vue` e o `pages/Planner.story.vue` fazem, `const { app } = getCurrentInstance().appContext;` + `if (!app.config.globalProperties.$pinia) app.use(createPinia());` + `if (!app.component('woot-confirm-modal')) app.use(WootUiKit);` + `app.use(createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] }))`. Dados (fictícios, do mockup):
  - caixas: `{ id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' }`, `{ id: 6, name: 'Escritório', channel_type: 'Channel::Whatsapp', portaria_enabled: true }` e `{ id: 9, name: 'Equipe', channel_type: 'Channel::Api', equipe: true }`;
  - conversas `pending`, sem responsável, `custom_attributes: {}`, `can_reply: true`: `212` (caixa 1, contato `Valdir Rosa`), `318` (caixa 6, `Rosângela Becker`), `213` (caixa 1, contato `+55 47 99999-0000`); e `400` (caixa 9, `open`, `equipe_tipo: 'grupo'`) para a Equipe;
  - um lead para a 212 (o `BotaoSugerirHorarios` só aparece com `leads/getLeadByConversationId`);
  - agentes (`SET_AGENTS`, `confirmed: true`, e-mail `@exemplo.com`): Larissa Prado, Bruno Teixeira, Helena Duarte, Dra. Camila Rocha, Patrícia Lemos, Eduardo Schlata; nenhum time;
  - usuário atual e a conta com a feature do gravador de voz ligada (o `mic` depende de `accounts/isFeatureEnabledonAccount`).
  - Componente local `CaixaNoEstado` (`defineComponent` + `h`) que monta o `ReplyBox` real com `ref` e, no `onMounted`, roda a ação da variante: `manter-ia` → `addIntoEditor('Pode mandar sim, Valdir! Uma foto nítida do laudo já serve.')` + `focus()` em `[data-testid="chave-manter-ia-input"]`; `nota` → `setReplyMode('note')` + `addIntoEditor('O laudo chegou e a foto está boa. Pode marcar a reunião, @')` (abre a lista).
  - Cada Variant: `<div class="flex h-[420px] flex-col justify-end bg-n-background" :style="{ width }">`, com `init-state` que faz `SET_CURRENT_CHAT_WINDOW` da conversa certa. Larguras: `comercial` 502 (212) · `manter-ia` 842 (212) · `nota` 502 (212) · `escritorio` 502 (318) · `1366` 428 (212) · `1280` 342 (212) · `sem-nome` 502 (213) · `equipe` 502 (400; o `EquipeChat.story.vue` só monta o `MessageList`, não a caixa, por isso a Equipe entra aqui).

- [ ] **Step 3: Rodar o harness e conferir que monta** — `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180); abrir `http://localhost:6180/?s=CaixaDeResposta&v=comercial`. Expected: a caixa de hoje (toggle em pílula, ícones Phosphor, chave em checkbox acima da linha de baixo), sem erro no console.

- [ ] **Step 4: Commit da story** (antes de qualquer mudança de componente: o print desta revisão = `origin/ramon` + story)

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CaixaDeResposta.story.vue
git commit -m "test(conversas): story da caixa de resposta para os prints do P07"
```

- [ ] **Step 5: Print "antes"** — para cada variante e tema, com o harness no ar:

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<pasta-temp-propria> --window-size=1440,900 --virtual-time-budget=20000 --screenshot=C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/D-conversa/p07-<variante>-<claro|escuro>-antes.png "http://localhost:6180/?s=CaixaDeResposta&v=<variante>[&tema=dark]"
```

Expected: 16 PNGs (8 variantes × 2 temas); abrir dois com Read (fonte Geist, não Courier: senão subir o `--virtual-time-budget`).

---

### Task 1: Regras com lógica, constantes do kit e textos

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/caixaDeResposta.js`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/caixaDeResposta.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (bloco novo "Caixa de resposta (6.1.7)" no fim)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json` (bloco `RAMON.CAIXA` da Global Constraints; sai `RAMON.IA_CONVERSA.MANTER_IA` na Task 3)

**Interfaces:**
- Produces:
  - `CAIXA_LARGURA_ROTULO_MANTER_IA = 608`, `CAIXA_LARGURA_ROTULO_ACAO = 528`, `CAIXA_LARGURA_MODELOS_NO_MAIS = 348` (exportadas de `caixaDeResposta.js`).
  - `degrausDaCaixa(larguraDaCaixa: number) -> { rotuloManterIa: boolean, rotuloAcao: boolean, modelosNoMais: boolean }`
  - `nomeNoPlaceholder(nome?: string | null) -> string | null` — primeira palavra, só se tiver letra (`/\p{L}/u`); senão `null`.
  - Em `ui.js`: `CAIXA_ICONE`, `CAIXA_BOTAO`, `CAIXA_ACAO`, `CAIXA_NOTA_TRILHO`, `AVISO_TEXTO`, `DICA_INVERTIDA`, `POP_MENCAO` (valores no Step 5).

- [ ] **Step 1: Conferir os nomes do P01** — `git grep -n -E "SOMBRA_(POP|XS|COMPOSER)|SOBRESCRITO|TITULO =|sunken|ramon-atencao-texto" origin/ramon -- app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js theme/colors.js app/javascript/dashboard/assets/scss/_ramon-brand.scss` e `git ls-tree origin/ramon app/javascript/dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue`. Expected: os 3 `SOMBRA_*`, `TITULO`, `sunken` em `colors.js`, `--ramon-atencao-texto` em `:root` e `.dark`, e o `AvatarIniciais.vue`. Nome diferente → usar o real no plano todo; faltando → parar (P01 não mergeado).

- [ ] **Step 2: Escrever o teste**

```js
import {
  degrausDaCaixa,
  nomeNoPlaceholder,
} from '../caixaDeResposta';

describe('degrausDaCaixa', () => {
  it('1440 com painel aberto (conversa 502, caixa 470): ação e chave só com ícone', () => {
    expect(degrausDaCaixa(470)).toEqual({ rotuloManterIa: false, rotuloAcao: false, modelosNoMais: false });
  });
  it('painel fechado (conversa 842, caixa 728): "Manter a IA" e "Sugerir horários" com rótulo', () => {
    expect(degrausDaCaixa(728)).toEqual({ rotuloManterIa: true, rotuloAcao: true, modelosNoMais: false });
  });
  it('rótulo da ação a partir da conversa 560 (caixa 528)', () => {
    expect(degrausDaCaixa(528).rotuloAcao).toBe(true);
    expect(degrausDaCaixa(527).rotuloAcao).toBe(false);
  });
  it('rótulo "Manter a IA" a partir da conversa 640 (caixa 608)', () => {
    expect(degrausDaCaixa(608).rotuloManterIa).toBe(true);
    expect(degrausDaCaixa(607).rotuloManterIa).toBe(false);
  });
  it('1366 com painel aberto (conversa 428, caixa 396): Modelos fica na linha', () => {
    expect(degrausDaCaixa(396)).toEqual({ rotuloManterIa: false, rotuloAcao: false, modelosNoMais: false });
  });
  it('1280 com painel e menu (conversa 342, caixa 310): Modelos do WhatsApp vai para o ⋯', () => {
    expect(degrausDaCaixa(310).modelosNoMais).toBe(true);
    expect(degrausDaCaixa(347).modelosNoMais).toBe(true);
    expect(degrausDaCaixa(348).modelosNoMais).toBe(false);
  });
  it('antes de medir (0): nada vai para o ⋯', () => {
    expect(degrausDaCaixa(0).modelosNoMais).toBe(false);
  });
});

describe('nomeNoPlaceholder', () => {
  it('usa o primeiro nome', () => {
    expect(nomeNoPlaceholder('Valdir Rosa')).toBe('Valdir');
    expect(nomeNoPlaceholder('  Rosângela   Becker ')).toBe('Rosângela');
  });
  it('sem nome ou só telefone: null', () => {
    [null, undefined, '', '   ', '+55 47 99999-0000', '5547999990000'].forEach(nome =>
      expect(nomeNoPlaceholder(nome)).toBeNull()
    );
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/caixaDeResposta.spec.js`. Expected: FAIL (`Failed to resolve import "../caixaDeResposta"`).

- [ ] **Step 4: Implementar `caixaDeResposta.js`** — as três constantes e as duas funções da Interfaces; `modelosNoMais = largura > 0 && largura < CAIXA_LARGURA_MODELOS_NO_MAIS`. Comentário de topo: "larguras da moldura (= conversa − 32 abaixo de 760); prompt §6.1.7".

- [ ] **Step 5: Constantes em `ui.js`** (valores exatos; `SOMBRA_*` do P01):
  - `CAIXA_ICONE = '!size-7 !p-0 !text-n-slate-10 hover:enabled:!bg-n-alpha-1 hover:enabled:!text-n-slate-12'` — ghost 28 (com `NextButton ghost slate sm`).
  - `CAIXA_BOTAO = '!h-7 !gap-1.5 !px-2.5 !text-xs !font-medium'` — Enviar / Salvar nota (com `NextButton` blue `sm`).
  - `CAIXA_ACAO = \`${CAIXA_BOTAO} !text-n-slate-11 hover:enabled:!bg-n-alpha-1 hover:enabled:!text-n-slate-12\`` — ação da caixa com rótulo (ícone pelo slot `#icon` em `text-n-slate-10`).
  - `CAIXA_NOTA_TRILHO = 'bg-[rgb(var(--ramon-atencao-texto)/0.10)]'`
  - `AVISO_TEXTO = 'text-[rgb(var(--ramon-atencao-texto))]'` (mesma cor do texto do `TOM.amber` do P01; constante própria porque aqui não há o fundo)
  - `DICA_INVERTIDA = \`rounded-lg bg-n-slate-12 px-2.5 py-1.5 text-xs font-medium text-n-background ${SOMBRA_POP}\``
  - `POP_MENCAO = \`w-[272px] rounded-xl bg-n-solid-2 p-1 ${SOMBRA_POP}\``

- [ ] **Step 6: Textos** — bloco `RAMON.CAIXA` (tabela da Global Constraints) em `en/ramon.json` e `pt_BR/ramon.json`, mesmas chaves nos dois.

- [ ] **Step 7: Rodar e passar + lint** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/caixaDeResposta.spec.js` → 9 passed; `npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/caixaDeResposta.js app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/caixaDeResposta.spec.js` → sem erro.

- [ ] **Step 8: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/ app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(conversas): degraus e textos da caixa de resposta (P07)"
```

---

### Task 2: Segmentado "Responder | Nota privada" e linha de cima

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ModoDaResposta.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ModoDaResposta.spec.js`
- Modify: `app/javascript/dashboard/components/widgets/WootWriter/ReplyTopPanel.vue` (template e o import; `EditorModeToggle.vue` fica intacto e sem uso)
- Test: `app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyTopPanel.caixa.spec.js`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha do `ReplyTopPanel.vue`)

**Interfaces:**
- Consumes: `REPLY_EDITOR_MODES` (`WootWriter/constants`), `CAIXA_NOTA_TRILHO`, `CAIXA_ICONE` (Task 1), `SOMBRA_XS`.
- Produces: `<ModoDaResposta :mode :disabled :is-reply-restricted @escolher="mode => …" />` — emite `escolher` com `REPLY_EDITOR_MODES.REPLY | NOTE`. Raiz `role="group"`, `aria-label` `RAMON.CAIXA.TIPO`, `data-testid="caixa-modo"`; cada botão `type="button"` com `aria-pressed`.

- [ ] **Step 1: Escrever os testes**

```js
// ModoDaResposta.spec.js (vue-i18n mockado: t: k => k)
it('Responder pressionado por padrão; clicar em Nota privada emite escolher("note")', async () => {
  const w = mount(ModoDaResposta, { props: { mode: 'reply' } });
  const [responder, nota] = w.findAll('button');
  expect(responder.attributes('aria-pressed')).toBe('true');
  expect(nota.attributes('aria-pressed')).toBe('false');
  expect(nota.text()).toBe('RAMON.NOTA_PRIVADA_ROTULO');
  await nota.trigger('click');
  expect(w.emitted('escolher')[0]).toEqual([REPLY_EDITOR_MODES.NOTE]);
});
it('na Nota: trilho âmbar e os dois rótulos em slate-12', () => {
  const w = mount(ModoDaResposta, { props: { mode: 'note' } });
  expect(w.find('[data-testid="caixa-modo"]').classes()).toContain('bg-[rgb(var(--ramon-atencao-texto)/0.10)]');
  w.findAll('button').forEach(b => expect(b.classes()).toContain('text-n-slate-12'));
});
it('janela fechada (isReplyRestricted): Nota pressionada e Responder desabilitado', () => {
  const w = mount(ModoDaResposta, { props: { mode: 'reply', isReplyRestricted: true } });
  const [responder, nota] = w.findAll('button');
  expect(responder.attributes('disabled')).toBeDefined();
  expect(nota.attributes('aria-pressed')).toBe('true');
});
it('disabled (copiloto ou gravação): os dois desabilitados', () => {
  const w = mount(ModoDaResposta, { props: { mode: 'reply', disabled: true } });
  w.findAll('button').forEach(b => expect(b.attributes('disabled')).toBeDefined());
});

// ReplyTopPanel.caixa.spec.js — vi.mock de 'dashboard/composables/useCaptain' → { useCaptain: () => ({ captainTasksEnabled: ref(captain) }) }
// (variável `let captain = true` do arquivo), useKeyboardEvents e useTrack vazios; stubs: CopilotMenuBar,
// ModoDaResposta e NextButton (o mesmo stub da Task 5: <button :data-icon="icon" v-bind="$attrs">); $t: k => k; diretiva tooltip vazia.
// montar = (props = {}) => mount(ReplyTopPanel, { props: { mode: 'reply', ...props }, global: {...} })
it('Responder: Copiloto sparkles neutro e Ampliar', () => {
  captain = true;
  const w = montar();
  const copiloto = w.find('[data-testid="caixa-copiloto"]');
  expect(copiloto.attributes('data-icon')).toBe('i-lucide-sparkles');
  expect(copiloto.classes()).not.toContain('text-n-violet-9');
  expect(w.find('[data-testid="caixa-ampliar"]').attributes('data-icon')).toBe('i-lucide-maximize-2');
});
it('Nota: Copiloto some, Ampliar fica', () => {
  captain = true;
  const w = montar({ mode: 'note' });
  expect(w.find('[data-testid="caixa-copiloto"]').exists()).toBe(false);
  expect(w.find('[data-testid="caixa-ampliar"]').exists()).toBe(true);
});
it('sem Captain: Ampliar continua e emite toggleEditorSize', async () => {
  captain = false;
  const w = montar();
  expect(w.find('[data-testid="caixa-copiloto"]').exists()).toBe(false);
  await w.find('[data-testid="caixa-ampliar"]').trigger('click');
  expect(w.emitted('toggleEditorSize')).toHaveLength(1);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ModoDaResposta.spec.js app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyTopPanel.caixa.spec.js`. Expected: FAIL (componente inexistente; `caixa-copiloto` ausente).

- [ ] **Step 3: Implementar `ModoDaResposta.vue`** — `isPrivate = isReplyRestricted || mode === NOTE` (a regra do `EditorModeToggle`). Trilho: `flex h-7 gap-0.5 rounded-lg p-0.5` + (`isPrivate ? CAIXA_NOTA_TRILHO : 'bg-n-sunken'`). Botão: `inline-flex items-center gap-1 rounded-md px-3 text-xs font-medium` (padding 12, o do print; ver Global Constraints) + inativo `text-n-slate-11 hover:text-n-slate-12` (na Nota: `text-n-slate-12`) + ativo `font-semibold text-n-slate-12 bg-n-solid-1 dark:bg-n-alpha-2 ${SOMBRA_XS}`. "Nota privada" com `<span class="i-lucide-lock size-3" />` antes. Responder `:disabled="disabled || isReplyRestricted"`; Nota `:disabled="disabled"`.

- [ ] **Step 4: Ligar no `ReplyTopPanel.vue`** — raiz `flex h-7 items-center gap-1` (sai `h-[3.25rem] pl-3 pr-2`); `<ModoDaResposta … @escolher="setReplyMode" />` no lugar do `EditorModeToggle` (o `handleModeToggle` sai; `handleReplyClick`/`handleNoteClick` dos atalhos ficam). Meio: o aviso de caracteres de hoje, com `flex-1`. Copiloto: `v-if="captainTasksEnabled && mode !== REPLY_EDITOR_MODES.NOTE"`, `NextButton ghost slate sm icon="i-lucide-sparkles"`, `CAIXA_ICONE`, aberto → `!bg-n-alpha-2 !text-n-slate-12` (sai o violeta), `data-testid="caixa-copiloto"`, `aria-label` `RAMON.CAIXA.COPILOTO`, `v-tooltip.top` `RAMON.CAIXA.COPILOTO_DICA`. Ampliar **fora** do `v-if` do Captain: `icon="i-lucide-maximize-2"`, `CAIXA_ICONE`, `data-testid="caixa-ampliar"`, `aria-label` `RAMON.CAIXA.AMPLIAR`, tooltip `RAMON.CAIXA.AMPLIAR_DICA`. Linha no FORK: "`ReplyTopPanel.vue` | `ModoDaResposta` no lugar do `EditorModeToggle`; Copiloto neutro e fora da nota; Ampliar sempre; linha de 28 | pele da caixa (6.1.7) | visual P07".

- [ ] **Step 5: Rodar e passar + lint** — mesmo comando do Step 2 → 7 passed; `npx eslint` nos 4 arquivos → sem erro.

- [ ] **Step 6: Aceite contra os prints (linha de cima)** — harness, variantes `comercial` e `nota`, claro e escuro, ao lado do recorte do mockup (`conversas-comercial-*`, `conversas-nota-*`, região x 598, y 480, 502×420): segmentado de 28 com "Responder" em branco com sombra (escuro: `bg-n-alpha-2`), cadeado 12 em "Nota privada"; na nota o trilho âmbar e "Nota privada" pressionada; Copiloto (`sparkles`, cinza, não violeta) e Ampliar a 28 alinhados à direita; Copiloto some na nota.

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ModoDaResposta.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ModoDaResposta.spec.js app/javascript/dashboard/components/widgets/WootWriter/ReplyTopPanel.vue app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyTopPanel.caixa.spec.js docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): segmentado Responder | Nota privada na caixa de resposta"
```

---

### Task 3: Chave "Manter a IA" como ghost 28 com selo e tooltip

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ChaveManterIa.vue` (só template + prop; `visivel` e o `watch` do padrão ficam como estão)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ChaveManterIa.spec.js`
- Modify: `en/ramon.json`, `pt_BR/ramon.json` (sai `RAMON.IA_CONVERSA.MANTER_IA`)

**Interfaces:**
- Consumes: `RAMON.CAIXA.MANTER_IA_*` (Task 1), `DICA_INVERTIDA`.
- Produces: `<ChaveManterIa v-model="manterIa" :com-rotulo="boolean" />` — prop nova `comRotulo: Boolean` (default `false`). Raiz `div.group.relative.me-1.5` com `data-testid="chave-manter-ia"`; botão `data-testid="chave-manter-ia-input"`, `type="button"`, `aria-pressed`, `aria-label` `MANTER_IA_ARIA`, `aria-describedby` → dica `data-testid="chave-manter-ia-dica"` `role="tooltip"`.

- [ ] **Step 1: Ajustar e escrever os testes** — os 5 de hoje ficam; no "Só rascunho" a asserção `.element.checked` vira `expect(wrapper.find('[data-testid="chave-manter-ia-input"]').attributes('aria-pressed')).toBe('false')` (era checkbox, agora é botão com o mesmo `data-testid`). Novos:

```js
it('sem rótulo (conversa < 640): só o ícone, 28×28', () => {
  const w = montar({ id: 1, status: 'pending', custom_attributes: {} });
  const botao = w.find('[data-testid="chave-manter-ia-input"]');
  expect(botao.text()).not.toContain('RAMON.CAIXA.MANTER_IA_ROTULO');
  expect(botao.classes()).toContain('w-7');
});
it('com rótulo (conversa ≥ 640): "Manter a IA" ao lado do ícone', () => {
  const w = montar({ id: 1, status: 'pending', custom_attributes: {} }, {}, { comRotulo: true });
  expect(w.find('[data-testid="chave-manter-ia-input"]').text()).toContain('RAMON.CAIXA.MANTER_IA_ROTULO');
});
it('ligada: aria-pressed, fundo selecionado e a 2ª linha da dica', async () => {
  const w = montar({ id: 1, status: 'pending', custom_attributes: {} });
  await w.setProps({ modelValue: true });
  const botao = w.find('[data-testid="chave-manter-ia-input"]');
  expect(botao.attributes('aria-pressed')).toBe('true');
  expect(botao.classes()).toContain('bg-n-alpha-2');
  expect(w.find('[data-testid="chave-manter-ia-dica"]').text()).toContain('RAMON.CAIXA.MANTER_IA_LIGADO');
});
it('desligada: a dica só tem a 1ª linha', async () => {
  const w = montar({ id: 1, status: 'pending', custom_attributes: { ia_pausa: 'rascunho' } });
  const dica = w.find('[data-testid="chave-manter-ia-dica"]');
  expect(dica.text()).toContain('RAMON.CAIXA.MANTER_IA_DICA');
  expect(dica.text()).not.toContain('RAMON.CAIXA.MANTER_IA_LIGADO');
});
it('clicar alterna o valor', async () => {
  const w = montar({ id: 1, status: 'pending', custom_attributes: { ia_pausa: 'rascunho' } });
  await w.find('[data-testid="chave-manter-ia-input"]').trigger('click');
  expect(w.emitted('update:modelValue').at(-1)).toEqual([true]);
});
```

(`montar` ganha o 3º argumento `props` extra, espalhado em `props: { modelValue: false, ...props }`.)

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ChaveManterIa.spec.js`. Expected: FAIL nos novos e no "Só rascunho".

- [ ] **Step 3: Implementar o template** (valores da Global Constraints):
  - botão: `relative inline-flex h-7 items-center rounded-lg text-xs font-medium` + `comRotulo ? 'gap-1.5 ps-2 pe-[9px]' : 'w-7 justify-center'` + desligada `text-n-slate-11 hover:bg-n-alpha-1 hover:text-n-slate-12` / ligada `bg-n-alpha-2 text-n-slate-12`; `@click="manter = !manter"`;
  - ícone: `span.relative.grid.size-4.place-items-center` com `i-lucide-bot size-4` (`text-n-slate-10` desligada, `text-n-slate-12` ligada) e o selo `span.absolute.-bottom-[5px].-right-1.5.grid.size-3.place-items-center.rounded-full.p-[1.5px]` com `i-lucide-pin size-[9px]`: desligada `bg-n-solid-1 text-n-slate-10`, ligada `bg-n-slate-12 text-n-solid-1`;
  - rótulo `v-if="comRotulo"` `MANTER_IA_ROTULO`;
  - dica: `span` `pointer-events-none absolute bottom-full start-1/2 mb-2 hidden w-max max-w-[248px] -translate-x-1/2 group-focus-within:block group-hover:block` + `DICA_INVERTIDA`; linha 1 `MANTER_IA_DICA`; `small.mt-0.5.block.text-xs.font-normal.opacity-[.72]` `v-if="manter"` com `MANTER_IA_LIGADO`; seta `span.absolute.start-1/2.top-full.-mt-1.size-2.-translate-x-1/2.rotate-45.bg-n-slate-12`.
  - Sai `RAMON.IA_CONVERSA.MANTER_IA` dos dois `ramon.json`.

- [ ] **Step 4: Rodar e passar + lint** — mesmo comando → 10 passed; `npx eslint` no componente e no spec.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/ChaveManterIa.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/ChaveManterIa.spec.js app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(conversas): chave Manter a IA como ícone com selo e dica invertida"
```

(O aceite visual da chave fica na Task 6, quando ela entra no lugar.)

---

### Task 4: Ação da caixa ("Sugerir horários" / "Andamento") com divisor e rótulo por degrau

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoSugerirHorarios.vue`
- Test (novo): `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoSugerirHorarios.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue`
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js`

**Interfaces:**
- Consumes: `CAIXA_ACAO`, `CAIXA_ICONE`, `RAMON.CAIXA.ANDAMENTO` (Task 1).
- Produces: os dois ganham `comRotulo: Boolean` (default `false`) e passam a renderizar, quando visíveis, `<span data-testid="caixa-divisor" aria-hidden="true" class="mx-1 h-4 w-px bg-n-weak" />` + o botão. Visibilidade de cada um **não muda** (`lead` / `escritorio`).

- [ ] **Step 1: Escrever os testes**

```js
// BotaoSugerirHorarios.spec.js — store com getSelectedChat e leads/getLeadByConversationId; LeadsAPI mockado
it('conversa sem lead: nem botão nem divisor', () => {
  const w = montar({ lead: undefined });
  expect(w.find('[data-testid="sugerir-horarios"]').exists()).toBe(false);
  expect(w.find('[data-testid="caixa-divisor"]').exists()).toBe(false);
});
it('com lead e comRotulo: divisor e "Sugerir horários" com calendar-clock', () => {
  const w = montar({ lead: { id: 9 } }, { comRotulo: true });
  expect(w.find('[data-testid="caixa-divisor"]').exists()).toBe(true);
  expect(w.find('[data-testid="sugerir-horarios"]').text()).toContain('RAMON.AGENDA.SUGERIR_HORARIOS');
  expect(w.find('[data-testid="sugerir-horarios"] .i-lucide-calendar-clock').exists()).toBe(true);
});
it('sem comRotulo: só o ícone (28×28)', () => {
  const w = montar({ lead: { id: 9 } });
  expect(w.find('[data-testid="sugerir-horarios"]').text()).toBe('');
});

// BotaoAndamento.spec.js — acrescentar ao describe de hoje (portaria.value = true);
// o helper ganha props: const mountBotao = (props = {}) => mount(BotaoAndamento, { props, global: {...igual} })
it('comRotulo: "Andamento" com file-search, depois do divisor', () => {
  const w = mountBotao({ comRotulo: true });
  const botao = w.find('[data-testid="botao-andamento"]');
  expect(botao.text()).toContain('RAMON.CAIXA.ANDAMENTO');
  expect(botao.find('.i-lucide-file-search').exists()).toBe(true);
  expect(w.html().indexOf('caixa-divisor')).toBeLessThan(w.html().indexOf('botao-andamento'));
});
it('sem comRotulo: só o ícone', () => {
  expect(mountBotao().find('[data-testid="botao-andamento"]').text()).toBe('');
});
it('fora da caixa do escritório: nem divisor', () => {
  portaria.value = false;
  expect(mountBotao().find('[data-testid="caixa-divisor"]').exists()).toBe(false);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoSugerirHorarios.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js`. Expected: FAIL nos novos; os de hoje do Andamento passam.

- [ ] **Step 3: Implementar** — raiz `div.contents` com o `v-if` de hoje (no `BotaoSugerirHorarios`, acima do `<template>` o mesmo `<!-- eslint-disable-next-line vue/no-root-v-if -->` do `BotaoAndamento`); divisor; `NextButton ghost slate sm` com `:class="comRotulo ? CAIXA_ACAO : CAIXA_ICONE"`, `:label="comRotulo ? t(…) : undefined"`, `aria-label` com o texto, `v-tooltip.top-end` de hoje, ícone pelo slot `#icon` (`<span class="i-lucide-calendar-clock size-4 text-n-slate-10" />`; Andamento `i-lucide-file-search`, sai o `i-lucide-scale`). Rótulos: `RAMON.AGENDA.SUGERIR_HORARIOS` ("Sugerir horários") e `RAMON.CAIXA.ANDAMENTO` ("Andamento"; o tooltip segue `RAMON.ANDAMENTO.BOTAO` "Andamento do processo"). `is-loading`, `Dialog` e rascunho sem mudança.

- [ ] **Step 4: Rodar e passar + lint** — mesmo comando → todos passam; `npx eslint` nos 4 arquivos.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoSugerirHorarios.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoSugerirHorarios.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js
git commit -m "feat(conversas): ação da caixa com divisor e rótulo por largura"
```

---

### Task 5: Linha de baixo (`ReplyBottomPanel`): ícones Lucide, ⋯, "@", "Só a equipe vê", Enviar e slot da chave

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/WootWriter/ReplyBottomPanel.vue` (template do ramo `!equipe`, props, emits, o `<style scoped>`)
- Test (novo): `app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyBottomPanel.caixa.spec.js`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (a linha 470 do `ReplyBottomPanel.vue` ganha o texto do P07)

**Interfaces:**
- Consumes: `CAIXA_ICONE`, `CAIXA_BOTAO`, `AVISO_TEXTO`, `MENU`, `LINHA` (`ui.js`), `comRotulo` dos botões da Task 4.
- Produces (para a Task 6):
  - prop `degraus: { type: Object, default: () => ({}) }` — lê `degraus.rotuloAcao` e `degraus.modelosNoMais`;
  - emit novo `mencionar` (clique no "@");
  - slot `chave` (renderizado entre o espaço e o Enviar, só com `!isNote && !isEditorDisabled && !equipe`);
  - Enviar: rótulo visível `RAMON.CAIXA.ENVIAR` / `RAMON.CAIXA.SALVAR_NOTA`; o `sendButtonText` de hoje (com o atalho) vira `v-tooltip.top-end` e `aria-label`.

- [ ] **Step 1: Escrever os testes** — `mount` com store Vuex (`getCurrentAccountId`, `accounts/isFeatureEnabledonAccount: () => () => true`, `integrations/getUIFlags`), `inbox: { channel_type: 'Channel::Whatsapp' }`, `conversationId: 1`, `portalSlug: ''`; mocks de `useUISettings` (`setSignatureFlagForInbox` espiã, `fetchSignatureFlagFromUISettings: () => false`), `useKeyboardEvents`, `activestorage`; stubs: `FileUpload` (renderiza o slot), `VideoCallButton`, `BotaoSugerirHorarios`, `BotaoAndamento`, `NextButton` (`<button :data-icon="icon" :disabled="disabled" v-bind="$attrs">{{ label }}<slot name="icon" /><slot /></button>`); diretiva `tooltip` vazia; `$t: k => k`. Helper `icones(w) = w.findAll('button[data-icon]').map(b => b.attributes('data-icon'))`. Props base de Responder = o que o `ReplyBox` manda: `showFileUpload: true`, `showAudioRecorder: true`, `enableWhatsAppTemplates: true`, `isSendDisabled: true`.

```js
it('Responder: emoji, anexo, áudio, Modelos e ⋯ em Lucide; Enviar com send-horizontal', () => {
  const w = montar();
  expect(icones(w)).toEqual(['i-lucide-smile', 'i-lucide-paperclip', 'i-lucide-mic', 'i-lucide-file-text', 'i-lucide-ellipsis', 'i-lucide-send-horizontal']);
  expect(w.find('[data-testid="caixa-enviar"]').text()).toBe('RAMON.CAIXA.ENVIAR');
});
it('Enviar desabilitado com o campo vazio: fica na linha, desabilitado', () => {
  expect(montar().find('[data-testid="caixa-enviar"]').attributes('disabled')).toBeDefined();
});
it('a chave entra pelo slot, antes do Enviar', () => {
  const w = montar({}, { chave: '<i data-testid="chave" />' });
  const html = w.html();
  expect(html.indexOf('data-testid="chave"')).toBeLessThan(html.indexOf('data-testid="caixa-enviar"'));
});
it('Nota: sai áudio, Modelos, ação e ⋯; entra @; "Só a equipe vê" e "Salvar nota" com cadeado', () => {
  const w = montar({ isNote: true, isOnPrivateNote: true, showAudioRecorder: false, enableWhatsAppTemplates: false, isSendDisabled: false }, { chave: '<i data-testid="chave" />' });
  expect(icones(w)).toEqual(['i-lucide-smile', 'i-lucide-paperclip', 'i-lucide-at-sign', 'i-lucide-lock']);
  expect(w.find('[data-testid="caixa-so-equipe"]').text()).toBe('RAMON.CAIXA.SO_EQUIPE');
  expect(w.find('[data-testid="caixa-enviar"]').text()).toBe('RAMON.CAIXA.SALVAR_NOTA');
  expect(w.findComponent({ name: 'BotaoSugerirHorarios' }).exists()).toBe(false);
  expect(w.find('[data-testid="chave"]').exists()).toBe(false);
});
it('clicar no @ emite mencionar', async () => {
  const w = montar({ isNote: true, isOnPrivateNote: true });
  await w.find('[data-testid="caixa-mencionar"]').trigger('click');
  expect(w.emitted('mencionar')).toHaveLength(1);
});
it('editor desabilitado (janela de 24 h): só Modelos, sem chave', () => {
  const w = montar({ isEditorDisabled: true }, { chave: '<i data-testid="chave" />' });
  expect(icones(w)).toEqual(['i-lucide-file-text', 'i-lucide-send-horizontal']);
  expect(w.find('[data-testid="chave"]').exists()).toBe(false);
  expect(w.find('[data-testid="caixa-mais"]').exists()).toBe(false);
});
it('⋯ abre o menu com Assinatura e alterna a assinatura', async () => {
  const w = montar();
  await w.find('[data-testid="caixa-mais"]').trigger('click');
  const menu = w.find('[data-testid="caixa-mais-menu"]');
  expect(menu.text()).toContain('CONVERSATION.FOOTER.ENABLE_SIGN_TOOLTIP');
  await menu.find('button').trigger('click');
  expect(setSignatureFlagForInbox).toHaveBeenCalledWith('Channel::Whatsapp', true);
});
it('caixa estreita (modelosNoMais): Modelos do WhatsApp sai da linha e entra no ⋯', async () => {
  const w = montar({ degraus: { modelosNoMais: true } });
  expect(icones(w)).not.toContain('i-lucide-file-text');
  await w.find('[data-testid="caixa-mais"]').trigger('click');
  const modelos = w.findAll('[data-testid="caixa-mais-menu"] button').find(b => b.text() === 'RAMON.CAIXA.MODELOS');
  await modelos.trigger('click');
  expect(w.emitted('selectWhatsappTemplate')).toHaveLength(1);
});
it('rotuloAcao chega aos botões da caixa como comRotulo', () => {
  const w = montar({ degraus: { rotuloAcao: true } });
  expect(w.findComponent({ name: 'BotaoSugerirHorarios' }).attributes('com-rotulo')).toBe('true');
});
it('Equipe: mantém a caixa de hoje', () => {
  const w = montar({ equipe: true, isSendDisabled: false });
  expect(icones(w)).toContain('i-ph-smiley-sticker');
  expect(icones(w)).toContain('i-ph-paper-plane-right-fill');
  ['caixa-mais', 'caixa-mencionar', 'caixa-so-equipe'].forEach(id =>
    expect(w.find(`[data-testid="${id}"]`).exists()).toBe(false)
  );
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyBottomPanel.caixa.spec.js`. Expected: FAIL (ícones Phosphor, sem `caixa-*`); "Equipe" já passa.

(Os ids de teste `caixa-mais`/`caixa-mencionar`/`caixa-so-equipe`/`caixa-enviar` vão no `NextButton`/`span` como atributo: o stub repassa `$attrs`.)

- [ ] **Step 3: Implementar** — hoje o template é **um só**, com `equipe ?` espalhado (o emoji, o anexo e o áudio são os mesmos botões nas duas caixas). Manter um template só: em cada botão que muda, ternário `equipe ? <valor de hoje> : <valor P07>` no `icon` e na classe (o da Equipe idêntico ao de hoje: `iconButtonVariant`, `faded`, ícones `i-ph-*`); peças novas (`@`, ⋯, "Só a equipe vê", slot `chave`) com `v-if="!equipe && …"`; a pílula de enviar da Equipe (`v-if="equipe"`) intacta. Fora da Equipe:
  - raiz `flex items-center gap-0.5` (sai `justify-between p-3`); `left-wrap` `flex min-w-0 items-center gap-0.5`; `right-wrap` `ms-auto flex items-center gap-0.5`;
  - ícones: `smile`, `paperclip` (no `FileUpload`), `mic` / `mic-off`, play/stop de hoje (ícones `i-lucide-pause`/`play`/`square`), `file-text` para WhatsApp **e** Content Templates (`aria-label` `RAMON.CAIXA.MODELOS`; some da linha com `degraus.modelosNoMais`), `VideoCallButton` como hoje; todos `NextButton ghost slate sm` + `CAIXA_ICONE`, tooltips de hoje. Sem `faded`;
  - "@" `v-if="isNote && !isEditorDisabled"`: `icon="i-lucide-at-sign"`, `data-testid="caixa-mencionar"`, `aria-label` `RAMON.CAIXA.MENCIONAR_ARIA`, `@click="$emit('mencionar')"`;
  - ação: `<BotaoSugerirHorarios :com-rotulo="!!degraus.rotuloAcao" />` e `<BotaoAndamento :com-rotulo="!!degraus.rotuloAcao" />` (condições de hoje);
  - ⋯ `v-if="itensDoMais.length"`: `icon="i-lucide-ellipsis"`, `data-testid="caixa-mais"`, `aria-label` `RAMON.CAIXA.MAIS`, `aria-expanded`, aberto `!bg-n-alpha-2 !text-n-slate-12`; menu `data-testid="caixa-mais-menu"` `absolute bottom-full mb-1.5 z-20 min-w-[200px]` + `MENU` (6 acima, o gap de popover do mockup), itens `LINHA`, fecha no clique fora e ao escolher. Clique fora com `vOnClickOutside` de `@vueuse/components` registrado no componente (`directives: { OnClickOutside: vOnClickOutside }`, como o `ReplyTopPanel` já faz, com `ignore` no botão ⋯): não depende de diretiva global, e o spec não precisa de stub. Na nota sem portal ligado `itensDoMais` fica vazio, e o ⋯ some como no mockup. `itensDoMais` (computed, nesta ordem, só os que valem): assinatura (`showMessageSignatureButton`, texto `signatureToggleTooltip`, ação `toggleMessageSignature`) · citar e-mail (`showQuotedReplyToggle`, `quotedReplyToggleTooltip`, emite `toggleQuotedReply`) · artigo da central (`enableInsertArticleInReply`) · Modelos (`degraus.modelosNoMais && (enableWhatsAppTemplates || enableContentTemplates)`, `RAMON.CAIXA.MODELOS`). Saem da linha os botões soltos de assinatura, citar e artigo;
  - direita: `<span v-if="isNote" data-testid="caixa-so-equipe" class="me-2 inline-flex items-center gap-1 text-xs">` + `AVISO_TEXTO`, `i-lucide-lock size-3`, `RAMON.CAIXA.SO_EQUIPE` · `<slot v-if="!isNote && !isEditorDisabled" name="chave" />` · Enviar `NextButton` **blue** `sm` (`color` fixo azul: sai o âmbar da nota) + `CAIXA_BOTAO`, `data-testid="caixa-enviar"`, `icon` `i-lucide-send-horizontal` / `i-lucide-lock`, `:label` `ENVIAR` / `SALVAR_NOTA`, `v-tooltip.top-end="sendButtonText"`, `:aria-label="sendButtonText"`, `:disabled="isSendDisabled"`.
  - Linha do FORK (470) passa a: "monta `BotaoAndamento`/`BotaoSugerirHorarios` (com rótulo por degrau); pele 6.1.7 fora da Equipe: ícones Lucide, ⋯ (assinatura, citar, artigo, Modelos no degrau), @ na nota, Só a equipe vê, Enviar/Salvar nota azul, slot `chave` | caixa de resposta | andamento PR 3 + visual P07".

- [ ] **Step 4: Rodar e passar + lint** — mesmo comando → 10 passed; `npx vitest run app/javascript/dashboard/components/widgets/WootWriter/specs/` (o `Editor.equipe.spec.js` segue verde); `npx eslint` no componente e no spec.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/components/widgets/WootWriter/ReplyBottomPanel.vue app/javascript/dashboard/components/widgets/WootWriter/specs/ReplyBottomPanel.caixa.spec.js docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): linha de ícones, ⋯ e Salvar nota na caixa de resposta"
```

---

### Task 6: `ReplyBox`: moldura, campo de 44, placeholder, degraus, chave no lugar e "@"

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue` (`setup`, os computed `messagePlaceHolder` e `replyBoxClass`, o template do `ReplyBottomPanel`, a linha 1449 da chave, o `<style scoped>` 1529-1545)
- Test (novo): `app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js`
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha nova do `ReplyBox.vue`)

**Interfaces:**
- Consumes: `degrausDaCaixa`, `nomeNoPlaceholder` (Task 1); `ChaveManterIa` `comRotulo` (Task 3); `ReplyBottomPanel` `degraus` / `@mencionar` / slot `chave` (Task 5); `SOMBRA_COMPOSER`.
- Produces: computed `degraus` (`degrausDaCaixa(larguraCaixa)`); `larguraCaixa` vem de `useElementSize(replyEditor, undefined, { box: 'border-box' }).width`.

- [ ] **Step 1: Escrever o teste** (padrão `ReplyBox.computed.X.call(ctx)`; se o import pedir, copiar os `vi.mock` de `vuex`/`vue-router`/`vue-i18n` do `equipeCaixaETopo.spec.js`)

```js
const { messagePlaceHolder, replyBoxClass } = ReplyBox.computed;
const t = (k, p) => (p ? `${k}:${p.nome}` : k);
const ctx = extra => ({ isEditorDisabled: false, equipe: false, isPrivate: false, currentContact: { name: 'Valdir Rosa' }, $t: t, ...extra });

it('Responder: "Escreva para Valdir…" com o primeiro nome do contato', () => {
  expect(messagePlaceHolder.call(ctx())).toBe('RAMON.CAIXA.PLACEHOLDER:Valdir');
});
it('contato sem nome ou só telefone: placeholder sem nome', () => {
  expect(messagePlaceHolder.call(ctx({ currentContact: { name: '+55 47 99999-0000' } }))).toBe('RAMON.CAIXA.PLACEHOLDER_SEM_NOME');
  expect(messagePlaceHolder.call(ctx({ currentContact: undefined }))).toBe('RAMON.CAIXA.PLACEHOLDER_SEM_NOME');
});
it('Nota: "Nota só para a equipe — use @ para mencionar"', () => {
  expect(messagePlaceHolder.call(ctx({ isPrivate: true }))).toBe('RAMON.CAIXA.PLACEHOLDER_NOTA');
});
it('Equipe e janela fechada seguem como hoje', () => {
  expect(messagePlaceHolder.call(ctx({ equipe: true }))).toBe('RAMON.EQUIPE.MENSAGEM');
  expect(messagePlaceHolder.call(ctx({ isEditorDisabled: true, isAWhatsAppChannel: true }))).toBe('CONVERSATION.FOOTER.MESSAGING_RESTRICTED_WHATSAPP');
});
it('sombra da moldura só fora da Equipe', () => {
  const base = { isPrivate: false, isFocused: false, hasAttachments: 0 };
  expect(replyBoxClass.call({ ...base, equipe: false })[SOMBRA_COMPOSER]).toBe(true);
  expect(replyBoxClass.call({ ...base, equipe: true })[SOMBRA_COMPOSER]).toBeFalsy();
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js`. Expected: FAIL (placeholders do core).

- [ ] **Step 3: Implementar**
  - `messagePlaceHolder`: ramo `isEditorDisabled` e `equipe` iguais; `isPrivate` → `RAMON.CAIXA.PLACEHOLDER_NOTA`; senão `nome = nomeNoPlaceholder(this.currentContact?.name)` → `nome ? $t('RAMON.CAIXA.PLACEHOLDER', { nome }) : $t('RAMON.CAIXA.PLACEHOLDER_SEM_NOME')`.
  - `replyBoxClass`: acrescenta `[SOMBRA_COMPOSER]: !this.equipe`.
  - `setup`: `const { width: larguraCaixa } = useElementSize(replyEditor, undefined, { box: 'border-box' })`, devolvido; computed `degraus() { return degrausDaCaixa(this.larguraCaixa); }`.
  - Template: some a linha `<ChaveManterIa v-if="!isPrivate && !equipe" v-model="manterIa" />` entre os `Transition`; no `ReplyBottomPanel`: `:degraus="degraus"`, `@mencionar="addIntoEditor('@')"` (o caminho do emoji: o `Editor.vue` troca a seleção por "@" e chama `updateState`, que atualiza a view do `suggestionsPlugin`, e ele abre a lista; depois de espaço ou no começo abre, colado numa letra não abre, igual a digitar "@" hoje: aceito) e `<template #chave><ChaveManterIa v-if="!isPrivate && !equipe" v-model="manterIa" :com-rotulo="degraus.rotuloManterIa" /></template>`.
  - `<style scoped>`: `.reply-box` fica só `relative`; regras novas em `.reply-box:not(.reply-box--equipe)`: `@apply mt-1 mb-3 mx-auto w-[min(calc(100%-32px),728px)] border border-n-weak rounded-xl bg-n-solid-1 pt-1.5 px-2 pb-2;` e `&.is-private { @apply bg-n-amber-9/15 dark:bg-n-amber-9/[0.18] border-[rgb(var(--ramon-atencao-texto)/0.32)]; }`; e, **aninhados dentro** desse mesmo bloco `.reply-box:not(.reply-box--equipe)` (a especificidade é o que vence o `min-h-[5rem] max-h-[7.5rem]` de `.ProseMirror-woot-style:not(…)` do `Editor.vue:1008-1012`, sem tocar o `Editor.vue` nem a Equipe): `.reply-box__top { @apply relative p-0 mt-1 mb-0.5; }`, `:deep(.ProseMirror-woot-style) { @apply min-h-[44px] max-h-[7.5rem] px-1.5 py-1.5 text-sm leading-5 text-n-slate-12; }` e `:deep(.empty-node::before), :deep(.empty-node:hover::before) { @apply text-n-slate-10; }` (o placeholder é o `::before` com `attr(data-placeholder)` do `@chatwoot/prosemirror-schema/src/styles/base.scss`, hoje #aaa e #777 no hover). Se o campo vazio medir mais de 44 no Step 5, zerar a margem do parágrafo como a Equipe faz (`:deep(.ProseMirror p:first-child) { margin-top: 0 !important; }` e `:last-child` com `margin-bottom`). O bloco `.reply-box--equipe` **não muda**; acrescentar nele `@apply w-auto mt-0 shadow-none p-0;` só se o print `equipe` mostrar diferença (Step 6).
  - Linha no FORK: "`ReplyBox.vue` | chave Manter a IA no slot `chave` do `ReplyBottomPanel` (com rótulo por degrau); `useElementSize` da moldura → `degrausDaCaixa`; placeholder `RAMON.CAIXA.*` com o primeiro nome; `@mencionar` → `addIntoEditor('@')`; moldura 6.1.7 no `<style scoped>` só fora da Equipe | caixa de resposta | visual P07".

- [ ] **Step 4: Rodar e passar + lint** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/` (o `equipeCaixaETopo.spec.js` segue verde) → todos passam; `npx eslint` no `ReplyBox.vue` e no spec.

- [ ] **Step 5: Aceite contra os prints (a caixa inteira, Responder)** — harness, variantes `comercial`, `manter-ia`, `escritorio`, claro e escuro, lado a lado com o recorte do mockup (x 598, y 480, largura da variante × 420; `manter-ia` = `conversas-manter-ia-*`):
  - [ ] moldura com 12 de raio, borda fraca, padding 6 8 8, 16 de cada lado, 12 embaixo; campo vazio de 44 (medir no DevTools: `.reply-box__top` = 44 + 4 + 2);
  - [ ] placeholder "Escreva para Valdir…  Digite / para respostas prontas" (Escritório: "Escreva para Rosângela…");
  - [ ] linha de baixo: emoji · anexo · áudio · Modelos · divisor · ação · ⋯ · espaço · chave · Enviar; a 502 a ação e a chave só ícone, a chave colada ao Enviar (8 px); Escritório com "Andamento" (`file-search`) só ícone e **sem** chave (divergência 2);
  - [ ] `manter-ia` (842): chave ligada com "Manter a IA" e selo cheio, `bg-n-alpha-2`; tooltip invertida centrada acima da chave, com as duas linhas; "Sugerir horários" com rótulo; Enviar aceso com o texto digitado;
  - [ ] `comercial`: Enviar a 50% com o campo vazio; chave **ligada** (divergência 1, esperado);
  - [ ] escuro: moldura #1C1C1C sem sombra, tooltip clara (#EDEDED) com texto escuro.

- [ ] **Step 6: Equipe intacta** — `http://localhost:6180/?s=CaixaDeResposta&v=equipe`, claro e escuro, print com o comando da Task 0 Step 5 e sufixo `-depois.png`; abrir lado a lado com `p07-equipe-*-antes.png`. Expected: idêntico (pílula, ícones Phosphor, enviar redondo, sem moldura, sem sombra).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): moldura, campo e chave Manter a IA no lugar da caixa de resposta"
```

---

### Task 7: Nota privada: lista "Mencionar" e menção digitada

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/TagAgents.vue` (só o ramo sem `itens`)
- Test: `app/javascript/dashboard/components/widgets/conversation/specs/TagAgents.spec.js`
- Modify: `app/javascript/dashboard/components/widgets/WootWriter/Editor.vue` (`.is-private .prosemirror-mention-node`, linha ~1060)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha 359 do `TagAgents.vue` e linha nova do `Editor.vue`)

**Interfaces:**
- Consumes: `POP_MENCAO`, `TITULO` (`ui.js`), `RAMON.CAIXA.MENCIONAR`, `RAMON.CAIXA.MENCAO_RODAPE`, `AvatarIniciais` (P01).
- Produces: nada novo; `selectAgent`, os ids `mention-item-N` e a navegação por teclado iguais.

- [ ] **Step 1: Ajustar e escrever os testes** — os 4 testes com `itens` (Equipe) **não mudam**. O "sem itens mantém a altura e o cinza de quem não está selecionado" muda de propósito (a pele da nota é nova): fica `expect(w.find('ul').classes()).toContain('max-h-[12.5rem]')` e `not.toContain('max-h-[18rem]')`, e a última asserção vira a do nome em `text-n-slate-12` (mockup: nome 13 `--rh-text-1` em todos). "sem itens mantém agentes e times" não muda. Novos:

```js
it('sem itens (nota): título "Mencionar", lista de 272 acima da moldura e rodapé', () => {
  const w = montar({});
  expect(w.text()).toContain('RAMON.CAIXA.MENCIONAR');
  expect(w.text()).toContain('RAMON.CAIXA.MENCAO_RODAPE');
  const pop = w.find('[data-testid="mencao-pop"]').classes();
  expect(pop).toEqual(expect.arrayContaining(['w-[272px]', 'bottom-full', 'mb-[45px]', '-start-px']));
});
it('sem itens: avatar de iniciais de 24', () => {
  // montar com stubs { Avatar: true, AvatarIniciais: true }
  expect(montar({}).findAllComponents({ name: 'AvatarIniciais' })[0].props('tamanho')).toBe(24);
});
it('sem itens e busca sem resultado: nada aparece (nem título nem rodapé)', () => {
  expect(montar({ searchKey: 'zzz' }).find('[data-testid="mencao-pop"]').exists()).toBe(false);
});
it('sem itens: o título "Mencionar" entra no lugar do cabeçalho "Agentes"; "Times" fica', () => {
  const w = montar({});
  expect(w.text()).not.toContain('CONVERSATION.MENTION.AGENTS');
  expect(w.text()).toContain('CONVERSATION.MENTION.TEAMS');
});
it('sem itens: o selecionado em bg-n-alpha-2', () => {
  expect(montar({}).findAll('[role="option"]')[0].classes()).toContain('bg-n-alpha-2');
});
it('com itens (Equipe): sem título nem rodapé', () => {
  const w = montar({ itens: ITENS });
  expect(w.text()).not.toContain('RAMON.CAIXA.MENCIONAR');
  expect(w.text()).not.toContain('RAMON.CAIXA.MENCAO_RODAPE');
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/TagAgents.spec.js`. Expected: FAIL nos novos e no ajustado.

- [ ] **Step 3: Implementar**
  - Ramo **sem** `itens`: a raiz vira o popover `v-if="items.length"` `data-testid="mencao-pop"` `absolute bottom-full -start-px mb-[45px] z-20` + `POP_MENCAO`. O `TagAgents` é montado dentro da raiz `relative` do `Editor.vue` (linha 888), não da moldura: `bottom-full mb-2` (o de hoje é `bottom-full` sem margem) poria a lista **em cima do segmentado**, dentro da caixa. As duas medidas trazem a âncora para a moldura, como no print: `mb-[45px]` = 6 (folga do mockup) + 1 (borda) + 6 (padding de cima) + 28 (linha de cima) + 4 (margem do `.reply-box__top`, Task 6); `-start-px` = 8 da borda externa, porque o editor começa a 9 (borda 1 + padding 8). Comentário `<!-- ponytail: medida fixa até a moldura; com a citação (ReplyToMessage) aberta na nota a lista cobre a citação, aceito -->` no template. Dentro: `p` título `RAMON.CAIXA.MENCIONAR` com `TITULO` + `px-2 pt-2 pb-1`; o `ul` (sem `absolute`, sem borda, `max-h-[12.5rem] overflow-auto`); rodapé `-mx-1 -mb-1 mt-1 border-t border-n-weak px-3 py-2 text-xs text-n-slate-10` com `RAMON.CAIXA.MENCAO_RODAPE`. O cabeçalho da 1ª categoria (Agentes) não é renderizado; o de Times usa `TITULO` + `px-2 pt-2 pb-1`. Item: `flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] hover:bg-n-alpha-1`, ativo `bg-n-alpha-2`; `<AvatarIniciais :nome="item.displayName" :tamanho="24" />` (pessoa redonda pastel D7/D21; sem a foto `thumbnail`, como manda o P01 e como o mockup mostra a equipe) no lugar do `Avatar` do Chatwoot; nome `h5` `flex-1 truncate text-[13px] text-n-slate-12`; dica (`displayInfo`) `ms-auto max-w-[45%] truncate whitespace-nowrap text-xs` `text-n-slate-10` (ativo `text-n-slate-11`).
  - Ramo **com** `itens`: marcação e classes de hoje.
  - `Editor.vue`: `.is-private .prosemirror-mention-node { @apply font-medium text-n-blue-11 bg-transparent p-0; }` (era `bg-n-amber-2/80 text-n-slate-12 px-1`). O ramo da Equipe (`font-semibold text-n-blue-11`) não muda.

- [ ] **Step 4: Rodar e passar + lint** — mesmo comando → todos passam; `npx vitest run app/javascript/dashboard/components/widgets/WootWriter/specs/Editor.equipe.spec.js` verde; `npx eslint` nos 3 arquivos.

- [ ] **Step 5: Aceite contra os prints (`nota`)** — harness, variante `nota`, claro e escuro, ao lado de `conversas-nota-*` (recorte x 598, y 480, 502×420):
  - [ ] moldura âmbar translúcida com borda âmbar; segmentado em "Nota privada" com trilho âmbar;
  - [ ] linha de baixo: emoji · anexo · "@" pressionado (`bg-n-alpha-2`) · espaço · "🔒 Só a equipe vê" âmbar · "Salvar nota" azul com cadeado; sem áudio, Modelos, ação, ⋯, Copiloto e chave;
  - [ ] lista de 272 com a borda de baixo 6 acima da moldura (no print do mockup: lista termina em y 760, moldura começa em y 766) e 8 da borda esquerda dela, sem cobrir o segmentado; "MENCIONAR"; itens de 32 com avatar 24 pastel, nome 13, e-mail à direita (divergência 3); o 1º em `bg-n-alpha-2`; rodapé "↑↓ escolhe · Enter menciona";
  - [ ] o "@" digitado em azul 500;
  - [ ] escuro: lista #222 com sombra, "Só a equipe vê" #FBBF24 legível sobre o âmbar.

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/components/widgets/conversation/TagAgents.vue app/javascript/dashboard/components/widgets/conversation/specs/TagAgents.spec.js app/javascript/dashboard/components/widgets/WootWriter/Editor.vue docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): lista Mencionar e menção azul na nota privada"
```

---

### Task 7b: Caixa desabilitada na primeira carga ("Carregando a conversa…")

O mockup `#carregando` (`conversas.html:863`, prompt §6.1.5 "Carregando") mostra a caixa **desabilitada** com o placeholder "Carregando a conversa…", sem a chave e com o Enviar a 50%; a linha de ícones fica como no `#comercial`. O fio em esqueleto é do P06 (Task 9) e o cabeçalho do P05 (`CabecalhoEsqueleto`); a caixa é deste plano (achado da revisão de cobertura de 07/12: nenhum plano a tinha).

**Files:**
- Modify: `app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue` (computed novo `carregandoConversa`, `messagePlaceHolder`, `:disabled` do editor, `v-if` da chave no slot `chave`)
- Test: `app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js` (o da Task 6)
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CaixaDeResposta.story.vue` (Variant `carregando`)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json`, `pt_BR/ramon.json` (`RAMON.CAIXA.CARREGANDO`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (acrescentar à linha do `ReplyBox.vue` da Task 6: "caixa desabilitada na primeira carga")

**Interfaces:**
- Consumes: a regra de primeira carga do P06 (`currentChat.dataFetched === undefined`, a mesma do `MessagesView.carregandoFio`, Task 9 do P06); `messagePlaceHolder` (Task 6).
- Produces: computed `carregandoConversa() -> boolean` = `!this.equipe && this.currentChat?.dataFetched === undefined`. Não mexe no `isEditorDisabled` (é o ramo da janela de 24 h, que deixa só os Modelos na linha).

- [ ] **Step 1: Escrever os testes** (no `ReplyBox.caixa.spec.js`, com o `ctx` e o `t` da Task 6)

```js
const { carregandoConversa } = ReplyBox.computed;
it('primeira carga fora da Equipe: carregando; com as mensagens ou na Equipe, não', () => {
  expect(carregandoConversa.call({ equipe: false, currentChat: { id: 212 } })).toBe(true);
  expect(carregandoConversa.call({ equipe: false, currentChat: { id: 212, dataFetched: true } })).toBe(false);
  expect(carregandoConversa.call({ equipe: true, currentChat: { id: 400 } })).toBe(false);
});
it('carregando: "Carregando a conversa…" antes de qualquer outro ramo', () => {
  expect(messagePlaceHolder.call(ctx({ carregandoConversa: true }))).toBe('RAMON.CAIXA.CARREGANDO');
  expect(messagePlaceHolder.call(ctx({ carregandoConversa: true, isPrivate: true }))).toBe('RAMON.CAIXA.CARREGANDO');
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js`. Expected: FAIL (`carregandoConversa` não existe; placeholder de Responder).

- [ ] **Step 3: Implementar** — computed `carregandoConversa` (Interfaces); `messagePlaceHolder` ganha como **primeiro** ramo `if (this.carregandoConversa) return this.$t('RAMON.CAIXA.CARREGANDO');`; no `<Editor>`, `:disabled="isEditorDisabled || carregandoConversa"`; no slot `chave`, `v-if="!isPrivate && !equipe && !carregandoConversa"`. i18n `RAMON.CAIXA.CARREGANDO`: en "Loading conversation…" · pt_BR "Carregando a conversa…" (reticências `…`). O Enviar já fica a 50% com o campo vazio (Task 5): nada a fazer nele.

- [ ] **Step 4: Rodar e ver passar + lint** — mesmo comando → PASS; `npx vitest run app/javascript/dashboard/components/widgets/conversation/specs/` verde; `npx eslint app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js`.

- [ ] **Step 5: Variant `carregando` na story** — conversa `214` (cópia da 212, contato `Valdir Rosa`) **sem** `dataFetched`, largura 502. As conversas das outras Variants passam a ser semeadas com `dataFetched: true` (sem isso todas cairiam no carregando). A story fica com 9 Variants.

- [ ] **Step 6: Aceite contra os prints** — `?s=CaixaDeResposta&v=carregando`, claro e escuro, ao lado de `conversas-carregando-*` (recorte x 598, y 480, 502×420):
  - [ ] campo desabilitado com "Carregando a conversa…" em `text-n-slate-10`, altura 44;
  - [ ] sem a chave "Manter a IA"; Enviar a 50%; o resto da linha igual ao `comercial`;
  - [ ] escuro legível (placeholder ≥ 4,5:1 pelo checador do DevTools).

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/components/widgets/conversation/ReplyBox.vue app/javascript/dashboard/components/widgets/conversation/specs/ReplyBox.caixa.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CaixaDeResposta.story.vue app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(conversas): caixa de resposta desabilitada enquanto a conversa carrega"
```

---

### Task 8: Aceite completo, revisão, PR; `comparar.html` do pacote D, smoke e deploy

**Files:**
- Create/Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\D-conversa\comparar.html` (o P05/P06 podem já ter criado: acrescentar as linhas do P07)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, próxima letra livre)

- [ ] **Step 1: Print "depois"** — o comando da Task 0 Step 5 com o sufixo `-depois.png`, as 9 variantes × claro/escuro (18 PNGs; a `carregando` nasce na Task 7b, então não tem "antes").

- [ ] **Step 2: `comparar.html` do pacote D** — seção "P07 · Caixa de resposta"; uma linha por variante, primeiro todas no claro, depois no escuro; três colunas **antes | depois | mockup**, cada uma num `div` de `largura × 420` com `overflow:hidden` e a imagem deslocada: antes/depois em (0, 0); mockup em (−598, −480) do print do mockup (`comercial` → `conversas-comercial-*`, `manter-ia` → `conversas-manter-ia-*`, `nota` → `conversas-nota-*`, `escritorio` → `conversas-escritorio-*`, `carregando` → `conversas-carregando-*`, com "antes" = "não existia: hoje a caixa fica normal durante a carga"). `1366`, `1280` e `sem-nome` sem mockup (coluna com "não desenhado — conferir que nada quebra"); `equipe` sem mockup (coluna com "fora do escopo — antes = depois"). Acima da seção, as 5 divergências da Global Constraints, uma linha cada, e o aceite do prompt para marcar:
  - [ ] `#manter-ia`: chave ligada com rótulo "Manter a IA" e selo de pin cheio, tooltip invertida com as duas linhas; na rota padrão, a chave só com o ícone, colada ao Enviar (ligada por padrão: divergência 1).
  - [ ] `#nota`: moldura âmbar, segmentado em "Nota privada", ghost "@", "Só a equipe vê" + "Salvar nota", lista de menção de 272 acima da caixa.
  - [ ] Caixa como a 6.1.7: segmentado em cima, campo 44, ícones embaixo, Enviar a 50% com o campo vazio.
  - [ ] `1366` (428) e `1280` (342): uma linha só, nada cortado; a 342 Modelos dentro do ⋯ (divergência 4).
  - [ ] Nos dois temas, nenhum texto abaixo de 4,5:1 (checador do DevTools na tooltip, no "Só a equipe vê", no placeholder e na lista).
  - [ ] `equipe`: antes = depois.

- [ ] **Step 3: Suíte e lint completos** — `npx vitest run app/javascript/dashboard/components/widgets app/javascript/dashboard/routes/dashboard/ramon/components/conversation app/javascript/dashboard/routes/dashboard/ramon/helpers` → tudo verde; `npx eslint` em todos os arquivos tocados.

- [ ] **Step 4: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards: CLAUDE.md do hub + Global Constraints deste plano; Spec: prompt §6.1.7 e o aceite `#manter-ia`/`#nota`). Corrigir o que for confirmado (`fix(conversas): …`).

- [ ] **Step 5: Push e PR** — `git push -u origin feat/caixa-de-resposta` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(conversas): caixa de resposta no padrão LiderHub (Manter a IA e nota com menção)`; corpo com `mattpocock-skills:pr`: o que muda (pele 6.1.7, chave no lugar, nota com menção), o que não muda (comportamento da chave e do envio, Equipe), as **5 divergências como perguntas ao Eduardo**, as diferenças aceitas (traço do selo, padding 12 do segmentado conforme o print), a decisão menor nenhuma, o aceite marcado e o link do `comparar.html`. CI 100% verde. Se o classificador barrar o `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 6: Merge** com CI verde (merge contínuo do hub). **Deploy só do pacote D**, depois que o Eduardo aprovar o `comparar.html` com P05, P06 e P07.

- [ ] **Step 7: Smoke no consolidado** — título `## <letra>. Caixa de resposta (P07, PR #<n> — sobe com o pacote D, sem migração)`. Roteiro (dados reais só na tela, nada no doc):
  1. Comercial, conversa com a IA atendendo (Pendente), painel aberto: segmentado, chave só ícone colada ao Enviar (ligada), Enviar apagado; digitar → Enviar acende.
  2. Com a chave ligada, enviar → a conversa segue Pendente e o chip continua "IA atendendo". Em outra conversa, desligar a chave e enviar → a IA sai como hoje.
  3. Fechar o painel (conversa larga): "Manter a IA" e "Sugerir horários" com rótulo; passar o mouse e dar Tab na chave → dica com as duas linhas.
  4. Nota privada (clique ou Alt+P): moldura âmbar, "Só a equipe vê", "Salvar nota"; clicar "@" → lista "Mencionar"; ↑↓ + Enter menciona (azul); salvar → a nota aparece e a pessoa mencionada recebe a notificação de hoje.
  5. Conversa assumida por uma pessoa: a chave some.
  6. Escritório: "Andamento" só ícone com o painel aberto; sem chave (como hoje).
  7. Equipe (chat interno): caixa igual à de antes (pílula, Enter envia, @ dos participantes).
  8. WhatsApp com a janela de 24 h fechada: campo desabilitado com o aviso de hoje, só o ícone dos Modelos do WhatsApp na linha (abre e envia o modelo), sem chave; "Nota privada" continua clicável. Instagram fora da janela: "Nota privada" pressionada e "Responder" desabilitado.
  9. PC de 1366 com o painel aberto: linha de baixo numa linha só. Repetir 1 e 4 no tema escuro.
  10. Abrir uma conversa por link direto (recarregar a página nela): enquanto o fio está em esqueleto, a caixa fica desabilitada com "Carregando a conversa…" e sem chave; quando as mensagens chegam, volta ao normal.

- [ ] **Step 8: Deploy do pacote D** (comando para o Eduardo rodar com `!` depois de aprovar o `comparar.html`, com P05, P06 e P07 mergeados e o job de imagem do último merge verde no GitHub Actions; sem migração, sem env nova):

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Expected: a revisão impressa = o squash do último PR do pacote D (este). Depois de ~2 min: `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. Então o Eduardo roda o smoke do Step 7.

- [ ] **Step 9: Limpar** — depois do merge, `git worktree remove ../ramon-hub-wt-p07-caixa`; o `tmp/design-harness/` fica fora do git.
