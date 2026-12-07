# P18 · IA e ligação: referência futura (plano curto, sem PR agora) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Este plano não gera PR, código nem print agora.** Ele registra, por recurso, (1) o **gatilho**
> verificável que faz o recurso virar plano e PR próprios, (2) o que o mockup **já fixa** (valores
> exatos, para o plano futuro não redesenhar) e (3) as **divergências achadas no código em 07/12**
> que viram a primeira task de decisão do plano futuro. Quando um gatilho abrir, o plano futuro nasce
> com `superpowers:writing-plans` a partir da task correspondente daqui.

**Goal:** Deixar pronto, para cada recurso desenhado e ainda inexistente (Ligação, Aprendizado por feedback, Dados que a IA anota, Assistente, Previsão de fechamento), o gatilho, os valores fixados pelo mockup e as perguntas que o Eduardo responde antes do primeiro commit.

**Architecture:** Nenhum módulo agora. Para o futuro, cada recurso entra como componente ramon montado por **uma linha** num arquivo do Chatwoot (registrado em `docs/FORK-PONTOS-DE-REGISTRO.md`), consumindo os tokens e o kit do P01 e o rastro do P17; o upstream de chamada (`components-next/call/*`, `VoiceCall.vue`) e o Copiloto (`components-next/copilot/*`) são **motores**, nunca editados.

**Tech Stack:** Vue 3 `<script setup>` + Tailwind + Vuex/Pinia, vitest; Rails (fork Chatwoot v4.15.1, branch `ramon`) só nos recursos que pedem backend (avaliação/versões, dados anotados estruturados, previsão).

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` (§11, §5.2 respostas 5 e 6, §5.3 decisão b, §6 linhas "IA ·" e "Ligação"). Detalhe fino: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.5.2, §6.5.3, §6.5.4, §6.6, §5.6, §7, §9 (PR 10b e "depois"). Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/ia.html` (`#aprendizado`, `#dados`, `#assistente`, `#assistente-inicio`, `#assistente-pensando`, `#assistente-rascunho`) e `mockup/ligacao.html` (`#tocando`, `#chamada`, `#encerrada`). Prints (conferidos em 07/12, 24 arquivos): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\` — `ia-aprendizado-claro/escuro.png`; `ia-dados-claro/escuro.png`, `index-ia-dados.png`; `ia-assistente-claro/escuro.png` (painel sobre o Funil); `ia-assistente-inicio-claro/escuro.png`, `ia-assistente-pensando-claro/escuro.png`, `ia-assistente-rascunho-claro/escuro.png`; `ligacao-claro/escuro.png` (1ª dobra), `ligacao-claro/escuro-inteira.png` (1440×2540), `ligacao-index.png`. Os `*-alternativas*.png` (`ia-aprendizado-`, `ia-dados-`, `ia-assistente-`, `ia-assistente-inicio-`, `ia-assistente-rascunho-`, `ligacao-alternativas-inteira`) são **só comparação**: não são alvo. Estados do seletor do `index.html` cobertos: Ligação `tocando` · `chamada` · `encerrada`; IA `aprendizado` · `dados` · `assistente` (painel sobre o Funil) · `assistente-inicio` · `assistente-pensando` · `assistente-rascunho` (o `conversa` é do P17).

**Regra de engenharia (Eduardo):** cada plano futuro que nascer daqui leva as skills do Matt em todo PR: `mattpocock-skills:tdd` (teste antes do código), `mattpocock-skills:codebase-design` (costura e módulo profundo antes de criar componente), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica) e `mattpocock-skills:pr` no corpo.

## Global Constraints

- **D24 nas telas de conversa da IA** (`ia.html#conversa`, `#dados`): o botão `panel-left` fica no topo da lista de conversas, e o P09 já o entrega (`BotaoRecolherMenu` + `useMenuConversas`, Task 8). As telas futuras que forem conversa herdam; só uma página nova fora de Conversas (o Assistente) decide se usa o `useMenuConversas`, e por padrão não usa (o mockup do Assistente não tem o botão).
- **Nenhum recurso deste plano vira código sem o gatilho da sua task estar verdadeiro e o Eduardo dizer "pode abrir".** Até lá, nada de rota, chave i18n, componente, migração ou story.
- Precedência: decisão = spec §5; detalhe visual = mockup (se o prompt divergir, vale o mockup); divergência que muda **comportamento** = parar e perguntar ao Eduardo (as achadas em 07/12 estão em cada task).
- IA sem nome próprio: "IA" (resposta 1). "IA do Comercial" / "IA de andamento" só como descritor da caixa (decisão menor i).
- **Princípio de aprovação:** nada vai ao cliente pelo Assistente, pela ligação ou pela avaliação; texto que fala com cliente (rascunho, regra nova da IA) é gate do Eduardo.
- **Ligação:** gravada; o aviso é **falado** por quem atende; **nenhum** aviso escrito nem chip de consentimento de gravação em estado nenhum (resposta 5, 06/12). O player "Gravação" do estado encerrado fica.
- **Avaliação:** todos da equipe dão 👍/👎 (sem trava de papel); **só o Eduardo** aprova e publica regra nova (resposta 6, 06/12). No código, "Eduardo" é uma permissão (papel/flag), **nunca** nome ou e-mail (repo público).
- **Histórico do Assistente:** coluna de **260** ao lado da página (decisão menor b = mockup; a alternativa ghost "Histórico" fica só como registro).
- Nunca editar `app/javascript/dashboard/components-next/call/*` nem `components-next/message/bubbles/VoiceCall.vue` (upstream ativo: #14745, #14636, #14637, #14640, #14579). Nunca editar `_next-colors.scss` nem as rampas do core.
- Cores só por token: `--ramon-*` em `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (par `:root`/`.dark`, canais RGB) e entrada nova em `theme/colors.js` dentro de `n:`; estilo novo = constante em `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`. Nada de hex nem `p-[13px]` no template (degradê inclusive: vira variável + constante, Task 5). Escala de espaço 4·6·8·12·16·20·24·32.
- Mapa de token → hub que vale aqui (prompt §5), **pelos nomes do Interfaces do P01** (se o P01 mergeado mudou um nome, vale o mergeado): `--rh-text-1/2/3` = `text-n-slate-12/11/10`; `--rh-text-disabled` = `text-n-slate-8`; `--rh-border` = `border-n-weak`; `--rh-border-strong` = `border-n-strong`; `--rh-sunken` = `bg-n-sunken`; `--rh-selected` = `bg-n-selected` (= `bg-n-alpha-2`); `--rh-canvas` = `bg-n-canvas` (= `bg-n-background`); `--rh-pop` = `MENU`/`JANELA` (`--solid-2`); `--rh-card` = `CARTAO` (`--solid-1`); `--rh-surface` = `n-surface-2`; `--rh-accent` = `n-brand`; `--rh-accent-text` = `text-n-blue-11`; `--rh-accent-tint` = `TOM.blue` (`/10`, escuro `/[0.16]`); `--rh-accent-tint-weak` = `bg-n-blue-9/5`; `--rh-success-*`, `--rh-warning-*`, `--rh-danger-*` = `TOM.teal`/`TOM.amber`/`TOM.ruby` do P01 (texto solto: `text-[rgb(var(--ramon-sucesso-texto|atencao-texto|perigo-texto))]`); `--rh-ia` = `n-ia` (#0B5560 / #0E6B73, glifo `--ramon-ia-robo` #5EEAD4); `--rh-ring` = `ANEL`; raios xs 6 `rounded-md` · sm 8 `rounded-lg` · md 10 `RAIO_MEDIO` · lg 12 `rounded-xl` · xl 16 `rounded-2xl` · pill `rounded-full`; sombras `SOMBRA_XS`/`SOMBRA_POP`/`SOMBRA_FLOAT`/`SOMBRA_COMPOSER` (todas do P01, Task 3; o P01 já cita "composer do Assistente, P18"); movimento `--ramon-dur-*` / `--ramon-ease-out` / `--ramon-stagger` (P01; `--rh-ease-out` do prompt = `--ramon-ease-out`).
- Avatar: `<AvatarIniciais :nome :tamanho :tipo />` do P01. O `tipo="ia"` do P01 só desenha o robô (`i-lucide-bot`); o Assistente usa o ✦ (`sparkles`, D8: "o agente usa o robô, o Assistente usa o ✦"). O plano futuro da Task 5 acrescenta ao `AvatarIniciais` a prop `glifo: 'bot' | 'sparkles'` (padrão `'bot'`, nada muda para quem já usa) com o teste dela. A forma e a cor do quadrado vêm da constante `AVATAR_IA = 'rounded-[25%] bg-n-ia text-[rgb(var(--ramon-ia-robo))]'`, que o P01 (Task 3) cria e o `tipo="ia"` já usa: nenhum plano daqui recria. Halo e selo do WhatsApp ficam **fora** do `AvatarIniciais` (P01, Task 4): a Task 2 os põe por fora.
- Tipografia: Geist; número (hora, duração, contagem, versão, id) em Geist Mono `tabular-nums` (D11); escala 11/12/13/14/16/24/32 pelas constantes do P01 (`TEXTO_DESTAQUE` = 24/32 −0,01em 600; o 32/40 −0,02em do título do Assistente é local).
- Ícones Lucide, traço 1,75. Avatar redondo = pessoa; quadrado-arredondado 25% = IA e integrações (D7); iniciais pastel por `corDoNome` (D21, P01).
- i18n: nada de string solta. Texto ramon novo em `app/javascript/dashboard/i18n/locale/en/ramon.json` (fonte, **em inglês**) **e** `app/javascript/dashboard/i18n/locale/pt_BR/ramon.json` (o que a tela mostra, com o PT-BR exato do mockup), como fazem P02/P04 e os PRs #384–#389 e como registra o `FORK-PONTOS-DE-REGISTRO.md` (linha do bloco `COPILOT.*`). É a regra do `CLAUDE.md` do hub desde 07/12 (decisão do Eduardo, índice §6, pendência 9): `en.json` **e** `pt_BR.json`, inclusive os `ramon.json`. Back em `config/locales/en.yml`. Nas tabelas abaixo, o texto entre aspas é o valor **pt_BR**. Atenção ao "@" cru e ao `vue/no-bare-strings-in-template` (montar "·", "ms", "#" no `<script>` ou dentro da chave). Namespaces reservados para os planos futuros (conferido em 07/12 nos dois arquivos: livres): `RAMON.LIGACAO.*`, `RAMON.IA_AVALIACOES.*`, `RAMON.IA_ANOTOU.*`, `RAMON.ASSISTENTE_PAGINA.*`; itens de menu `RAMON.NAV.IA_AVALIACOES` e `RAMON.NAV.IA_ASSISTENTE` (já existe uma chave `ASSISTENTE` dentro de outro bloco, `en/ramon.json` linha ~3852: não reaproveitar).
- Movimento (prompt §7): nada quica; saída só por opacidade e mais curta que a entrada; tudo parado sob `prefers-reduced-motion` (bloco do P01).
- Ambiente: um worktree por PR a partir de `origin/ramon`; worktree novo roda `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest). Testes `npx vitest run <arquivo>` da raiz do worktree (`pnpm test` roda tudo com `TZ=UTC`); lint `npx eslint <arquivos>`; Ruby sem ambiente local (spec no CI, lint `rubocop-vps <arquivos>`, linha ≤ 150). Migração → `db/schema.rb` regenerado via scratch DB na VPS, comando pronto para o Eduardo (ssh de escrita é barrado ao Claude).
- Conventional Commits; arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md`; núcleo tocado → conferir o par em `enterprise/`. Repo **público**: nenhum dado pessoal real nas stories/specs (só os nomes fictícios do mockup e "Eduardo Schlata").

## Review Focus

1. **Nome longo do contato no título do rascunho** ("Rascunho para <contato> · <canal>") no painel de 400 → até 2 linhas, o trecho do canal nunca quebra, nada sai do cartão. Teste na Task 5 (`RascunhoParaCliente.spec.js`, nome de 48 caracteres).
2. **Tema escuro** → o check do stepper em `--rh-surface` sobre `--rh-success-fg` (#2DD4BF), a pílula em chamada em #2A2A30 com borda `rgba(255,255,255,.08)` e a duração "02:47" em `--rh-text-2` sobre `--rh-sunken`; nada com contraste < 4,5:1. Conferência no aceite de cada task (print escuro + checador do DevTools); testes de classe na Task 2 (`duração da gravação em text-n-slate-11`) e na Task 3 (`passo concluído com o check em text-n-surface-2`).
3. **1280 / 1366** (PCs da equipe) → "Testar com os casos" quebra para a linha de baixo no cartão 3; com o painel do Assistente sobre o funil, "Novo lead" fica inteiro; a página do Assistente com o histórico de 260 fica com 742 a 1280. Aceite das Tasks 3 e 5 em 1280 e 1366 além de 1440.
4. **Contato sem lead / lead sem nada anotado** → na ligação o subtítulo sai sem "Lead/Cliente" (só a tese, ou nada); o cartão "O que a IA anotou" **não aparece** (sem cartão vazio). Testes nas Tasks 2 e 4.
5. **Dado pessoal ou de saúde na tela** → CPF sempre mascarado (`•••.456.789-••`), nunca dado de saúde no cartão nem no evento (ADR 0007), e a IA não repete o número no fio. Teste na Task 4 (`mascararCpf` no front; `rastro_ia_spec.rb` "CPF entra só pelo nome" no evento) e pergunta de decisão D-DADOS-1.

---

### Task 1: Conferir os gatilhos (só leitura, agora e a cada revisão)

Única task executável hoje. Não muda arquivo; o resultado vai na conversa com o Eduardo.

**Files:**
- Nenhum (só leitura).

**Interfaces:**
- Consumes: nada.
- Produces: a tabela "gatilho → estado" abaixo, atualizada.

- [ ] **Step 1: Rodar as conferências no checkout do hub** (`C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub`, depois de `git fetch` e olhando `origin/ramon`)

```bash
git show origin/ramon:config/features.yml | grep -n -A3 "name: channel_voice"
git show origin/ramon:enterprise/app/listeners/captain_listener.rb | grep -n "feature_memory"
git show origin/ramon:enterprise/lib/captain/tools/mover_etapa_tool.rb | grep -n "description"
git grep -n -E 'create_table "[a-z_]*(avaliac|feedback|assistant_vers|versoes_assist)' origin/ramon -- db/schema.rb
git grep -n "expected_close\|previsao_fechamento" origin/ramon -- db/schema.rb
git grep -n "captain_assistente_index\|avaliacoes_index" origin/ramon -- app/javascript/dashboard/routes/dashboard/captain/captain.routes.js
```

Expected (07/12): `channel_voice` com `enabled: false` e `premium: true`; a linha do `feature_memory` presa ao `conversation_resolved`; a descrição "Propoe mover … NAO move: cria uma sugestao pendente"; as três últimas sem saída. (Grep largo por "avaliacao" não serve: casa com a Colheita e com o `IaAvaliadorService` dos casos de teste, que não são este recurso.) As chaves `channel_voice` da conta e `feature_memory` do assistente vivem no banco: o Eduardo confere na tela (recursos da conta no Super Admin; Inteligência → Assistentes → Regras).

- [ ] **Step 2: Comparar com o estado de 07/12** (escrito em `095ed91`; reconferido em `0ec32d4`, depois dos PRs do Planner #386–#390, sem mudança)

| Recurso | Gatilho | Estado em 07/12 | Como saber que abriu |
|---|---|---|---|
| Ligação (Task 2) | `channel_voice` ligado na conta **e** WhatsApp Cloud com chamada liberada pela Meta (App Review + número oficial) | `enabled: false`, `premium: true`; App Review pendente (memória `meta-app-ra-crm`) | Eduardo confirma o número oficial com chamada; `isCloudFeatureEnabled(FEATURE_FLAGS.CHANNEL_VOICE)` verdadeiro na conta |
| Aprendizado (Task 3) | Eduardo pede o 👍/👎 (PR 10b) e, depois, o ajuste + versões | não existe tabela de avaliação nem versão de assistente | pedido explícito do Eduardo |
| Dados anotados (Task 4) | Memória do contato (A5, `assistant.config['feature_memory']`) ligada **e** D-DADOS-1/2 respondidas | chave desligada; a A5 grava nota livre ao resolver | chave ligada em Inteligência → Assistentes → Regras + respostas |
| Assistente (Task 5) | Eduardo aprova abrir a página + D-ASSIST-1 respondida | motor pronto (Copiloto + `SkillsService` da A4 com as ferramentas da banca); `mover_etapa` só propõe | pedido explícito + D-ASSIST-1 respondida |
| Previsão (Task 6) | Eduardo quer o campo | campo não existe em `leads` | pedido explícito |

Expected: nenhuma linha mudou → P18 segue sem PR. Linha que mudou → abrir o plano próprio pela task dela.

---

### Task 2: Ligação (tocando, em chamada, encerrada)

Referência: prompt §6.6, §5.6 (tokens de ligação), §7 (popup, atender/desligar, cartão de evento); mockup `ligacao.html#tocando|#chamada|#encerrada`; prints `ligacao-claro.png`, `ligacao-escuro.png`, `ligacao-claro-inteira.png`, `ligacao-escuro-inteira.png` (1440×2540).

**Gatilho:** `channel_voice` ligado + chamada do WhatsApp Cloud liberada (Task 1). Pacote de aprovação futuro: **K · Ligação**.

**Divergências achadas no código (07/12) → primeira task do plano futuro, decisão do Eduardo:**
- **D-LIG-1 (posição):** o upstream monta `FloatingCallWidget.vue` em `fixed right-4 bottom-4 w-[400px]` com `CallCard.vue` dentro. O mockup põe o popup 360 **centrado e a 120 px do topo** e a pílula 520 **centrada na coluna da conversa, 12 px abaixo do cabeçalho**. Sem editar o upstream, isso só sai com **componentes ramon próprios** (popup e pílula) que usam a sessão do upstream (`composables/useCallSession.js`/`useWhatsappCallSession.js`, `stores/calls.js` = `useCallsStore`, Pinia). O ponto de montagem do widget é **uma linha** em `app/javascript/dashboard/routes/dashboard/Dashboard.vue:206` (`<FloatingCallWidget v-if="hasActiveCall || hasIncomingCall" />`; o P02 também mexe nesse arquivo: conferir a linha no `origin/ramon` da época). Recomendação: componentes ramon no lugar dessa linha (FORK-PONTOS) e popup/pílula ramon; alternativa: aceitar o widget no canto só com as cores (diferença visual registrada).
- **D-LIG-2 (tokens):** o upstream só tem 4 tokens de chamada (`--call-widget`, `--call-widget-border`, `--call-widget-text`, `--call-widget-sub-text` em `_next-colors.scss`, expostos como `n-call-widget*` em `theme/colors.js`). Atender/recusar/desligar usam `Button color="teal|ruby|amber"` e o status `text-n-teal-9` no `CallCard`: não há token para sobrescrever. Os 4 viram override no `_ramon-brand.scss` (a pílula ramon usa `bg-n-call-widget` etc., então a cor vem do override); os que faltam viram 7 variáveis novas, usadas só pelos componentes ramon: `--ramon-call-accept`, `--ramon-call-decline-bg`, `--ramon-call-decline-fg`, `--ramon-call-end`, `--ramon-call-wave`, `--ramon-call-halo`, `--ramon-callbar-btn` (mais `--ramon-scrim` do véu).
- **D-LIG-3 (cartão no fio):** a bolha `VoiceCall.vue` (upstream) já toca a gravação (`AudioChip` com `recordingUrl`/`transcript`), mas não tem "Resumo da chamada" nem o cartão 440 do mockup. Resumo = backend novo (LLM sobre a transcrição, texto interno). Decidir: cartão ramon no lugar da bolha (como o `RamonEvent`) ou só cores na bolha upstream.

**Valores que o mockup fixa:**

| Peça | Valor | No hub |
|---|---|---|
| Faixa "Recebendo" sob o cabeçalho | altura 32, padding 0 16, gap 6; `phone-incoming` 14; 12/500; nome em 600 | `TOM.teal` (`--rh-success-bg` / `--rh-success-fg`); i18n `RAMON.LIGACAO.RECEBENDO` = "Recebendo uma ligação · {nome}" |
| Véu | `--rh-scrim` rgba(0,0,0,.08) / rgba(0,0,0,.40), **sem desfoque** | `--ramon-scrim` novo |
| Popup | 360, `--rh-pop`, raio 16, `--rh-shadow-float`, padding 16, top 120, centrado no quadro; entra subindo 24 px em 400 ms `--rh-ease-out`, opacidade cheia em 130 | `rounded-2xl` + constante de sombra float |
| Linha de apoio | selo WhatsApp 14 sem anel + "Ligação recebida no WhatsApp" 13/20 `text-n-slate-11`, gap 6 | `RAMON.LIGACAO.RECEBIDA_WHATSAPP` |
| Quem liga | avatar 56 sem selo, halo 4 `--rh-call-halo` (rgba(37,211,102,.25) / .30) pulsando 550 ms vai e volta, parado com `motion-reduce:animate-none` (o bloco reduced-motion do P01 deixa o halo para o próprio componente); gap 12; nome 24/600 (`TEXTO_DESTAQUE`); subtítulo 13/20 `text-n-slate-10`; margem 12 em cima, 16 embaixo | subtítulo = `rotuloDoContato` (abaixo) + " · " + tese |
| Botões | 2 colunas, gap 10, altura 40, raio 8, 14/600, ícone 16; "Recusar" `--rh-call-decline-bg/fg` (rgba(220,38,38,.12)/#B42318; escuro rgba(229,72,77,.18)/#FF8A8F) `phone-off`; "Atender" `--rh-call-accept` #15803D, texto branco, `phone` | `--ramon-call-decline-bg`, `--ramon-call-decline-fg`, `--ramon-call-accept` |
| Pílula em chamada | 520 × 56, raio pílula, padding 0 10, gap 10, `--rh-callbar` #101118 / #2A2A30 + borda transparente / rgba(255,255,255,.08), `--rh-shadow-float`; 12 px abaixo do cabeçalho, centrada na coluna da conversa; desce 12 px + fade em 140 ms | override `--call-widget` = 16,17,24,1 / 42,42,48,1; `--call-widget-border` = transparente / 255,255,255,0.08 |
| Texto da pílula | avatar 36; nome 14/600 `--rh-callbar-text-1` #FFFFFF; "em chamada · 00:32" 12/16 `--rh-callbar-text-2` #A1A1AA (só "00:32" em mono) | override `--call-widget-text` = 255,255,255,1; `--call-widget-sub-text` = 161,161,170,1 |
| Onda da pílula | 34 barras de 2, gap 2, raio 1, altura 28, `--rh-call-wave` #34D399; `scaleY(.35→1)` 900 ms ease-in-out alternate, defasagem negativa; reduced-motion = `scaleY(.7)` parado | `--ramon-call-wave` |
| Botões da pílula | redondos 36, ícone `--rh-callbar-text-1`; microfone `--rh-callbar-btn` #272731 / #3A3A42; desligar `--rh-call-end` #DC2626 | `--ramon-callbar-btn`, `--ramon-call-end` |
| Cartão no fio (2 e 3) | largura máx. 440 **igual nos dois estados**, margem 8 auto 16, `CARTAO`, raio 12, padding 12, `--rh-shadow-xs`; grade 32 / 1fr / auto, gap 12; círculo 32 `TOM.teal` com `phone`; título 14/500; linha 12/16 `text-n-slate-10` | estado 2: "Ligação em andamento" + "WhatsApp · 00:32" + onda 24 barras altura 20 `--rh-success-fg`; estado 3: "Ligação atendida" + "Duração 02:47"; altura final reservada |
| Gravação (3) | barra 40, `--rh-sunken`, raio 10, padding 0 12 0 6, gap 10; play redondo 28 (`CARTAO`, borda `border-n-weak`, `play` 14 `text-n-slate-12`, 2 px à direita); "Gravação" 13 `text-n-slate-11`; onda estática altura 20 `text-n-slate-10` ocupando o resto; "02:47" 12/16 mono **`text-n-slate-11`** | `RAMON.LIGACAO.GRAVACAO` |
| Resumo (3) | "Resumo da chamada" 14/600 + chip neutro `lock` "Só a equipe vê"; tópicos 14/22, bolinha 4 `currentColor`, recuo 16, gap 2, cascata 250 ms, cada um de `text-n-slate-10` a `text-n-slate-12` em 600 ms; "⌄ Transcrição" 13 `text-n-slate-11`, altura 28, raio 6 | carregando: spinner + "Gerando o resumo da chamada…" 12/16 `text-n-slate-11`; o resumo nunca vai ao cliente |

**Files (futuros, conferidos em 07/12):**
- Modify: `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (override dos 4 `--call-widget*` + `--ramon-call-*` + `--ramon-scrim`)
- Modify: `theme/colors.js` (entradas `n-call-*` novas dentro de `n:`)
- Modify: `app/javascript/dashboard/components/widgets/conversation/ConversationHeader.vue` (1 linha: monta a faixa ramon; já registrado no FORK nas linhas do `LeadPanelToggle` e da Equipe)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/FaixaRecebendo.vue` (+ popup e pílula conforme D-LIG-1)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ligacao.js`
- Create (se a D-LIG-3 escolher o cartão ramon): `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/CartaoLigacao.vue` (estados 2 e 3, gravação, resumo); se escolher "só cores", o teste da duração vira asserção de print.
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/ligacao.spec.js`, `.../components/conversation/specs/FaixaRecebendo.spec.js`, `.../components/conversation/specs/CartaoLigacao.spec.js`
- O resto do quadro dos prints (trilho, menu, lista, cabeçalho, bolhas D1 verde / D9 branca / D10 LiderHub, caixa de resposta) **não é desta task**: vem de P02–P07 já mergeados. O aceite confere só as peças da tabela acima.
- Não tocar: `components-next/call/CallCard.vue`, `FloatingCallWidget.vue`, `CallCard.story.vue`, `components-next/message/bubbles/VoiceCall.vue`.

**Interfaces (previstas):**
- Consumes: tokens e kit do P01 (`TEXTO_DESTAQUE`, `CARTAO`, `TOM`, constantes de sombra), a regra de recolhimento do cabeçalho do P05 (a ~790: chip da pessoa só `user-round` + bolinha abaixo de 900, "Aberta", Macros e "Resolver" com rótulo, nome inteiro), `useCallsStore` do upstream.
- Produces: `rotuloDoContato(lead: object|null, etapas: Array<{id, is_won}>) -> 'LEAD'|'CLIENTE'|null` em `helpers/ligacao.js` (chave i18n `RAMON.LIGACAO.LEAD`/`CLIENTE`); "Cliente" a partir de etapa `is_won` (Fechado, Documentos, Jurídico), **nunca pelo nome da etapa**.

- [ ] **Step 1 (quando o gatilho abrir): levar D-LIG-1, D-LIG-2 e D-LIG-3 ao Eduardo com o print `ligacao-claro-inteira.png` ao lado de um print do widget upstream; anotar as respostas no topo do plano novo**
- [ ] **Step 2: escrever o plano próprio com `superpowers:writing-plans`, partindo desta task; testes que ele tem de ter:**

```js
// helpers/specs/ligacao.spec.js
it('lead em etapa aberta é LEAD', () => {
  expect(rotuloDoContato({ lead_stage_id: 2 }, [{ id: 2, is_won: false }])).toBe('LEAD');
});
it('lead em etapa de ganho é CLIENTE (Fechado, Documentos e Jurídico)', () => {
  const etapas = [{ id: 6, is_won: true }, { id: 7, is_won: true }, { id: 8, is_won: true }];
  [6, 7, 8].forEach(id => expect(rotuloDoContato({ lead_stage_id: id }, etapas)).toBe('CLIENTE'));
});
it('sem lead não tem rótulo', () => { expect(rotuloDoContato(null, [])).toBeNull(); });

// components/conversation/specs/FaixaRecebendo.spec.js
it('só aparece com chamada tocando nesta conversa'); // calls store com outra conversationId → não renderiza
it('mostra o nome em 600 e nenhum aviso escrito de gravação', () => {
  // texto = 'Recebendo uma ligação · Valdir Schmitz'; wrapper.text() não casa /grava/i
});

// components/conversation/specs/CartaoLigacao.spec.js (Review Focus 2)
it('duração da gravação em text-n-slate-11, mono', () => {
  // estado 'encerrada', duracao 167 → find('[data-testid="ligacao-duracao"]').text() === '02:47'
  // e classes() contém 'text-n-slate-11', 'font-mono', 'tabular-nums' (nunca text-n-slate-10 sobre n-sunken)
});
it('o cartão tem max-w-[440px] nos estados 2 e 3'); // mesma classe de largura em 'chamada' e 'encerrada'
it('resumo carregando mostra "Gerando o resumo da chamada…" e nenhum tópico');
```

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/ligacao.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/` → FAIL antes do código, PASS depois.

- [ ] **Step 3: aceite contra os prints** — story `Ligacao.story.vue` com Variants `tocando`, `chamada`, `encerrada`, na largura do quadro do mockup (**1392 × 740** = 1440 − 2×24); harness `http://localhost:6180/?s=Ligacao&v=tocando[&tema=dark]`, Chrome headless `--window-size=1440,900 --virtual-time-budget=20000`; comparar com o recorte do quadro em `ligacao-claro-inteira.png` / `ligacao-escuro-inteira.png`. Lista: véu sem desfoque; popup 360 a 120 px com halo, "Cliente · Auxílio-acidente", Recusar/Atender; faixa verde translúcida sob o cabeçalho; pílula escura centrada na coluna da conversa com onda verde; cartão no fio com a mesma largura nos estados 2 e 3; gravação + resumo + "Só a equipe vê" + 3 tópicos; **nenhum aviso escrito de gravação**; cabeçalho a ~790 com chip da pessoa só ícone + bolinha, "Aberta", Macros e "Resolver" com rótulo e o nome inteiro.

---

### Task 3: Aprendizado por feedback (👍/👎, ajuste de regra, versões)

Referência: prompt §6.5.2 e §9 (PR 10b); mockup `ia.html#aprendizado` e os botões 👍/👎 nas respostas da IA em `ia.html#conversa` (linha ~473) e `#assistente-rascunho` (linha ~1097, com "Copiar resposta"); prints `ia-aprendizado-claro.png`, `ia-aprendizado-escuro.png`.

**Gatilho:** pedido do Eduardo. Divide em dois PRs, nesta ordem: **10b `feat(ia): avaliação 👍/👎`** (botões + popover + gravação, backend novo; todos avaliam) e, depois, **ajuste + versões** (a IA propõe a regra; só o Eduardo publica). Pacote de aprovação futuro: **L · Aprendizado**. Os 👍/👎 no fio da conversa são deste recurso, não do P17.

**Divergências / decisões → primeira task do plano futuro:**
- **D-APR-1:** quem é "o Eduardo" no código (papel/flag da conta; nunca nome/e-mail). Recomendação: flag de conta com os ids que publicam, conferida no backend.
- **D-APR-2:** para quem não publica, o "Publicar versão 4" fica **desabilitado no lugar** com a trava "Só o Eduardo publica…" (recomendado, mesmo padrão da D23) ou some.
- **D-APR-3:** "versão" do assistente não existe (Captain guarda regras em `guidelines`/`guardrails` do assistente, sem histórico). O padrão a copiar é `fluxo_versao.rb` (versões de fluxo das Automações).

**Valores que o mockup fixa (vale o mockup onde o prompt diverge):**
- Onde vive: aba nova **"Avaliações"** com chip "novo" no grupo `ia_assistentes` do `navIntranet.js` (depois de Caixas); o selo "Não existe no hub: referência visual" é só do mockup.
- Página `bg-n-background`, padding 24 16. Título "Aprender com feedback" 24/600 −0,01em centrado, margem 20 embaixo; subtítulo 14 `text-n-slate-11`, 4 acima: "Qualquer pessoa da equipe avalia a resposta; a IA propõe a regra e ela só vale depois que o Eduardo publica."
- Stepper: gap 40, sem conector, margem 24 embaixo; item gap 10, rótulo 14/500; círculo 24 com número 12/600 mono; pendente `--rh-sunken` + `text-n-slate-11` (rótulo `text-n-slate-10`); ativo `bg-n-slate-12` + número `--rh-surface`; concluído `--rh-success-fg` + `check` 14 traço 2,5 em **`--rh-surface`**. Rótulos: "A equipe avalia" · "A IA propõe o ajuste" · "Você publica".
- Três cartões: `flex: 1`, máx. 360, **altura 566**, gap 24, padding 20, `CARTAO`, raio 16, borda `border-n-weak`, sombra pop; rótulo na borda (top −10, left 16, altura 20, padding 0 8, pílula, fundo `bg-n-background`, contorno `border-n-weak`, 11/600 caps `text-n-slate-10`): "1 · Na conversa", "2 · Avaliações", "3 · Publicar".
- Cartão 1 (fio em miniatura): cabeçalho `flex` com avatar 24 de iniciais "Joel Machado" + nome 14/600 truncado (ocupa o resto) + "Comercial · hoje" 12 `text-n-slate-10` à direita; fio com padding-top 8 e pilhas de bolha até 82% (bolhas do P06: recebida branca, IA verde com o avatar `n-ia`; "16:02" em mono).
- Botões 👍/👎 na resposta da IA: ghost 24, ícone 14, na linha da hora (justify-end, gap 2); 👎 ativo `--rh-danger-fg`, `aria-pressed`. `aria-label` "Resposta boa" / "Resposta ruim".
- Popover "O que não funcionou?": até 320, `MENU` (`--rh-pop`), raio 12, sombra pop, padding 12, ancorado sob o 👎; título 13/600, 10 embaixo; motivos (pílula 24, padding 0 10, borda `border-n-weak`, 12 `text-n-slate-11`, gap 6, quebram linha; hover `border-n-strong` + `text-n-slate-12`; selecionado `TOM.blue` + borda `n-brand` + `--rh-accent-text`): "Informação errada" · "Não entendeu o cliente" · "Tom inadequado" · "Devia ter passado para a equipe" · "Prometeu o que não pode"; textarea 64 (`CAMPO` + `TEXTAREA`) "O que a IA deveria ter dito? (opcional)"; rodapé à direita, gap 8, margem 10: "Cancelar" (secundário 28) e "Enviar" (primário 28); depois de enviar, 12 `text-n-slate-10` centrado: "Obrigado. Isso ajuda a melhorar a IA."
- Cartão 2: "Avaliações" 14/600 + "IA do Comercial · últimos 7 dias" 12 `text-n-slate-10`; chips de contagem sem borda (gap 6, margem 12): "0 positivas" (neutro), "1 negativa" (`TOM.ruby`), "1 aguardando ajuste" (neutro); primário "Propor ajuste com as avaliações" (`wand-sparkles`); origem (`bg-n-background`, raio 10, padding 10 12, 12 `text-n-slate-11`, 👎 14 `--rh-danger-fg`): "**Larissa Prado** em Joel Machado · 16:02" + motivo entre aspas; linha de ação 28: spinner "Lendo as avaliações…" → `circle-check` `--rh-success-fg` "Ajuste proposto com 1 avaliação"; diff (borda `border-n-weak`, raio 10; cabeçalho 36, padding 0 12, "Regras" 13/600 + "+1" 12/600 mono `--rh-success-fg` + "−0" 12 mono `text-n-slate-10`; corpo padding 8, gap 2; regra 12 `text-n-slate-11` padding 4 6; regra nova `TOM.teal` raio 6 500 "+ Se o cliente pedir para falar com um advogado, passar para a equipe."). O mockup mostra **3 regras existentes** antes da nova (a lista vem do assistente real).
- Cartão 3: avatar `n-ia` 32 + "IA do Comercial" 14/600 + "Assistente · Auxílio-acidente" 12 `text-n-slate-10` (gap 12); versões em grade 2 colunas gap 8, margem 16 em cima e 12 embaixo, blocos 48 raio 8 padding 6 10 ("No ar · versão 3" 12 `text-n-slate-11` / "12 regras" 13/500 mono, borda `border-n-weak`; "Vai ao ar · versão 4" `--rh-accent-text` / "13 regras", fundo `bg-n-blue-9/5`, borda `n-brand` a 30%); frase 13 `text-n-slate-11` (o efeito da regra proposta, ex. do print: "A partir da próxima conversa, a IA passa para a equipe quando o cliente pedir um advogado."; vem da proposta, não é chave fixa); trava 12 `text-n-slate-10` com `lock` 14 `text-n-slate-10`: "Só o Eduardo publica. Até lá, vale a versão 3."; ações com wrap, gap 8, margem 16: primário "Publicar versão {n}" + secundário "Testar com os casos" (`flask-conical`, leva a Testar → Casos de teste, rota `captain_assistants_casos_teste_index`); rodapé (borda `border-n-weak` em cima, padding-top 12, 12 `text-n-slate-10`): "Depois de publicar:" + selo 24 `TOM.teal` `check` 12 "No ar · versão {n}" (o primário vira esse selo depois do clique).

**Files (futuros):**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/navIntranet.js` (aba `IA_AVALIACOES` no grupo `ia_assistentes`) + `helpers/specs/navIntranet.spec.js` (mapas das linhas ~17 e ~181)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/captain.routes.js` (rota `captain_ia_avaliacoes_index`, `meta` de todos; publicar barra no backend)
- Create: componentes em `app/javascript/dashboard/routes/dashboard/ramon/components/ia/` (`AvaliarResposta.vue`, `PassosAprendizado.vue`), helper `helpers/avaliacoes.js`
- Test: `ramon/helpers/specs/avaliacoes.spec.js`, `ramon/components/ia/specs/AvaliarResposta.spec.js`, `ramon/components/ia/specs/PassosAprendizado.spec.js`, `ramon/helpers/specs/navIntranet.spec.js`
- Backend 10b: modelo + tabela de avaliação (mensagem, autor, positiva/negativa, motivo, texto), controller fino, `config/locales/en.yml`; spec RSpec no CI.

**Interfaces (previstas):**
- Consumes: bolhas do P06 (onde os 👍/👎 entram, só em mensagem da IA), kit do P01, avatar `AVATAR_IA`.
- Produces: `estadoDoPasso(etapa: 1|2|3, situacao: {avaliadas: number, propostas: number, publicada: boolean}) -> 'concluido'|'ativo'|'pendente'`; `podePublicar(usuario, conta) -> boolean` (resposta da D-APR-1).

- [ ] **Step 1 (quando abrir): levar D-APR-1/2/3 ao Eduardo; anotar as respostas**
- [ ] **Step 2: plano 10b com `superpowers:writing-plans`; testes que ele tem de ter:**

```js
// helpers/specs/avaliacoes.spec.js
it('antes de qualquer avaliação, o passo 1 é o ativo', () => {
  expect(estadoDoPasso(1, { avaliadas: 0, propostas: 0, publicada: false })).toBe('ativo');
  expect(estadoDoPasso(3, { avaliadas: 0, propostas: 0, publicada: false })).toBe('pendente');
});
it('com avaliação e proposta, 1 e 2 concluídos e 3 ativo (o print)', () => {
  const s = { avaliadas: 1, propostas: 1, publicada: false };
  expect([1, 2, 3].map(e => estadoDoPasso(e, s))).toEqual(['concluido', 'concluido', 'ativo']);
});
// PassosAprendizado.spec.js (Review Focus 2)
it('passo concluído com o check em text-n-surface-2', () => {
  // situacao { avaliadas: 1, propostas: 1, publicada: false } → 1º círculo tem a classe da cor --rh-success-fg
  // e o filho i-lucide-check tem 'text-n-surface-2'; o 3º (ativo) tem 'bg-n-slate-12' e número 'text-n-surface-2'
});
// AvaliarResposta.spec.js
it('👍/👎 aparecem para qualquer agente, só em mensagem da IA'); // agente comum → 2 botões; mensagem de pessoa → 0
it('Enviar sem motivo nem texto fica desabilitado; com um motivo, habilita');
it('depois de enviar, mostra "Obrigado. Isso ajuda a melhorar a IA." e fecha o popover');
// navIntranet.spec.js
it('Avaliações acende o grupo ia_assistentes'); // grupoDaRota('captain_ia_avaliacoes_index', false).key === 'ia_assistentes'
```

- [ ] **Step 3: aceite contra os prints** — story `Avaliacoes.story.vue`, Variant `aprendizado`, largura **1162** (1440 − 78 − 200), claro e escuro, e de novo a 1280 (área 1002) e 1366 (área 1088) para o wrap de "Testar com os casos" (Review Focus 3). Lista: faixa de abas com "Avaliações" sublinhada; título 24/600; stepper 2 concluídos + 1 ativo; três cartões de mesma altura (566) com rótulos na borda; popover com o motivo selecionado em azul translúcido; diff com a regra nova em verde translúcido; blocos de versão com o "Vai ao ar" em azul 5%.

---

### Task 4: Dados que a IA anota (cartão no painel do lead)

Referência: prompt §6.5.3, §7 ("Item lateral", "Dado citado"); mockup `ia.html#dados`; prints `ia-dados-claro.png`, `ia-dados-escuro.png`, `index-ia-dados.png`.

**Gatilho:** Memória do contato (A5) ligada **e** D-DADOS-1/2 respondidas. Pacote de aprovação futuro: **M · Dados anotados** (ou junto do pacote E se sair cedo).

**Divergências achadas no código (07/12) → primeira task do plano futuro (mudam comportamento: perguntar ao Eduardo):**
- **D-DADOS-1 (CPF):** `Ramon::MemoriaContato::PROMPT` diz "NUNCA anote: … CPF, RG, telefone, e-mail ou endereço" (decisão N1). O mockup mostra "Anotado · CPF" mascarado. Ou o CPF sai do cartão (recomendado, mantém a N1), ou a N1 muda com o "aprovado" do Eduardo.
- **D-DADOS-2 (forma do dado):** a A5 roda **ao resolver** a conversa (`CaptainListener`, `feature_memory`) e grava **uma nota de texto livre** no lead ("MEMÓRIA DA IA (conversa #N):" + itens, `lead_notes`). O cartão pede **pares rótulo · valor** (Benefício, Função na época, Data do acidente) atualizados **durante** a conversa, e "Usado às 09:12" quando a IA cita o dado. Isso é backend novo (dado estruturado no lead + evento "Guardou…" do P17 + marca de uso). Alternativa mínima: o cartão lê os itens da última nota "MEMÓRIA DA IA" sem rótulo nem "Usado às" (diferença visual registrada).

**Valores que o mockup fixa:**
- Posição: no painel do lead, **logo depois do Resumo da IA** (`conversation/LeadCopilot.vue`, montado em `lead/LeadPanelBody.vue` ~linha 1318, depois de `QualificacaoViva`), na ordem completa da 6.1.8 (o mockup encurta o painel só para caber na 1ª dobra).
- Cartão `CARTAO`; cabeçalho (gap 8, margem 12 embaixo): avatar `n-ia` 20 + "O que a IA anotou" 14/600 (o selo âmbar "Só com a A5 ligada" é só do mockup).
- Itens (lista gap 8): altura 56, padding 10 12, raio 10 (`RAIO_MEDIO`), borda `border-n-weak`, fundo `CARTAO`, gap 12; quadrado 32 raio 8 `TOM.blue` com `check` 14 `--rh-accent-text`; rótulo "Anotado · {campo}" 12 `text-n-slate-10`; valor 14/600 (mono para CPF/telefone, `tabular-nums` para data).
- Exemplos: "Anotado · Benefício" "Auxílio-acidente" · "Anotado · CPF" "•••.456.789-••" (se D-DADOS-1 mantiver) · "Anotado · Função na época" "Operador de prensa" · "Anotado · Data do acidente" "14/03/2025".
- Item citado: borda `n-brand` + `ANEL` aceso em 150 ms, segura 1 s, sai em 240 ms; marca "Usado às 09:12" 11/16 500 `--rh-accent-text` à direita, `nowrap`.
- Entrada: cascata de 150 ms, `translateX(-16px)` → 0 + fade, 220 ms `--rh-ease-out`; parado com reduced-motion.
- No fio, a IA não repete o número ("o CPF que o senhor mandou ontem já está anotado aqui"); eventos "Guardou Data do acidente: 14/03/2025 ✓" vêm do P17.
- Link "Ver o que a IA anotou" do menu do chip da IA (decisão menor c): o P05 **não** o pôs (divergência (2) do P05: sem A5 não há destino). Entra **aqui**, no menu da IA do P05 (depois de "Devolver à IA"/"Assumir", antes de "Perfil da IA"), com testid `ia-conversa-anotou` e chave `RAMON.IA_ANOTOU.VER` = "Ver o que a IA anotou"; só aparece quando o lead tem item anotado e rola até o cartão.

**Files (futuros):**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/IaAnotou.vue`, `helpers/dadosAnotados.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue` (1 linha, depois do `LeadCopilot`) e `LeadPanelBody.story.vue` (Variant `dados`)
- Backend conforme D-DADOS-2 (`app/services/ramon/memoria_contato.rb` + `enterprise/app/services/captain/llm/contact_notes_service.rb` se a forma mudar; arquivo do enterprise tocado → linha no `FORK-PONTOS-DE-REGISTRO.md`).
- Modify: `app/services/ramon/rastro_ia.rb` (criado pelo P17: só a função `guardou`) + `spec/services/ramon/rastro_ia_spec.rb`; texto em `config/locales/en.yml` no bloco `ramon_rastro` do P17.
- Modify: o componente do menu da IA que o P05 criou (conferir o nome com `git grep -n "ia-conversa-trilha" origin/ramon -- app/javascript`) e o spec dele.
- Test: `components/lead/specs/IaAnotou.spec.js`, `helpers/specs/dadosAnotados.spec.js`; manter verde `LeadPanelBody.spec.js` (linhas ~1131–1139 contam `QualificacaoViva`).

**Interfaces (previstas):**
- Consumes: painel do P09 (ordem e seções); o tipo `dado_guardado` do P17 (`content_attributes` `'ramon_event' => 'dado_guardado'`, `'estado' => 'ok'`, `'valor'`; o front `RastroIa.vue` já o desenha, **sem emissor**: pergunta 1 do PR do P17); `ANEL` e `RAIO_MEDIO` do P01; menu da IA do P05.
- Emissor (este recurso, backend): função pública nova em `Ramon::RastroIa` (P17), `guardou(conversation, campos:)` com `campos: Array<{nome:, valor:}>`, criando a atividade **síncrona** pelo `criar` privado do módulo. **Não** usar `Ramon::EventoInline.registrar` (assíncrono, perde a ordem no fio; motivo registrado no P17). Regra do print: campo com dado pessoal (CPF, RG, telefone, e-mail, endereço) sai **só pelo nome** ("Guardou CPF e Função na época"); campo neutro leva o valor ("Guardou Data do acidente: 14/03/2025"); saúde nunca (ADR 0007).
- Produces: `mascararCpf(cpf: string) -> string` (`'123.456.789-01'` → `'•••.456.789-••'`; entrada sem 11 dígitos → `''`); `<IaAnotou :lead="lead" />` que não renderiza nada sem itens.

- [ ] **Step 1 (quando abrir): levar D-DADOS-1 e D-DADOS-2 ao Eduardo, com o print `ia-dados-claro.png` e um exemplo real (sem dado pessoal) da nota "MEMÓRIA DA IA"**
- [ ] **Step 2: plano próprio com `superpowers:writing-plans`; testes que ele tem de ter:**

```js
it('mascara o CPF mostrando só o miolo', () => {
  expect(mascararCpf('123.456.789-01')).toBe('•••.456.789-••');
  expect(mascararCpf('12345678901')).toBe('•••.456.789-••');
  expect(mascararCpf('123')).toBe('');
});
it('lead sem nada anotado não mostra o cartão'); // wrapper.html() === '<!--v-if-->'
it('item citado mostra "Usado às 09:12" e a classe do anel só nele');
it('nunca mostra item que bate na regra de saúde'); // espelha Ramon::MemoriaContato.saude? se o front receber texto livre
it('"Ver o que a IA anotou" só aparece no menu da IA com item anotado'); // testid ia-conversa-anotou
```

```ruby
# spec/services/ramon/rastro_ia_spec.rb (CI), describe '.guardou'
it 'CPF entra só pelo nome, nunca o número' do
  ev = described_class.guardou(conversation, campos: [{ nome: 'CPF', valor: '123.456.789-01' }, { nome: 'Função na época', valor: 'Operador de prensa' }])
  expect(ev.content).not_to match(/\d{3}\.\d{3}/)
  expect(ev.content_attributes['valor']).to be_nil
end
it 'campo neutro leva o valor' # 'Data do acidente' / '14/03/2025' → content_attributes['valor'] == '14/03/2025'
```

Lint Ruby: `rubocop-vps app/services/ramon/rastro_ia.rb spec/services/ramon/rastro_ia_spec.rb` → sem ofensa.

- [ ] **Step 3: aceite contra os prints** — `LeadPanelBody.story.vue`, Variant `dados`, largura **340**, claro e escuro. Lista: itens de 56 (4 na 1ª dobra com a identidade compacta D22) com quadrado azul translúcido; CPF (se mantido) mascarado em mono com anel e "Usado às 09:12"; eventos "Guardou…" neutros no fio; resposta da IA sem o número.

---

### Task 5: Assistente (página em Intranet → Inteligência e painel sobre o Funil)

Referência: prompt §6.5.4, §5.6 (`--rh-grad-titulo`), §7 ("IA move cartão", "Status assíncrono", "Rascunho confirmado"); mockup `ia.html#assistente-inicio`, `#assistente-pensando`, `#assistente-rascunho`, `#assistente`; prints `ia-assistente-inicio-*`, `ia-assistente-pensando-*`, `ia-assistente-rascunho-*`, `ia-assistente-claro.png`, `ia-assistente-escuro.png`.

**Gatilho:** pedido do Eduardo para abrir a página. Primeiro PR = página (início, pensando, rascunho); o painel de 400 sobre o Funil vem depois, no pacote G se o funil já estiver pronto. Pacote de aprovação futuro: **N · Assistente**.

**Divergências achadas no código (07/12) → primeira task do plano futuro:**
- **D-ASSIST-1 (motor e "Moveu"):** o motor é o Copiloto (`components-next/copilot/Copilot.vue` + `components/copilot/CopilotContainer.vue`; threads por usuário em `copilot_threads` com `user_id`, `title`, `assistant_id`; `GET captain/copilot_threads` existe, então o histórico de 260 tem dado). Com o assistente da equipe, o `Captain::Copilot::SkillsService` (A4) roda o agente do Testar com as ferramentas da banca (`enterprise/lib/captain/tools/`: `consulta_andamento`, `processo_advbox`, `funil_hoje`, `historico_do_contato`…) e aceita **página sem conversa** (`Ramon::CopilotoPainel.contexto` devolve "nenhuma conversa aberta na tela"). **Mas** `MoverEtapaTool` **não move**: cria `CopilotSuggestion` pendente que a pessoa aplica no Cockpit (guardrail da Fatia 2, 26/07; só etapa aberta). O mockup mostra "✓ Moveu o lead de etapa" e o chip "IA moveu · Desfazer" (move direto). Isso muda comportamento: o Eduardo escolhe entre manter a proposta (a linha vira "Propôs mover…" com "Aplicar", recomendado) ou liberar o mover direto com "Desfazer". "Colocar na conversa" é só front (põe o texto na caixa de resposta da conversa #N, sem enviar).
- **D-ASSIST-2:** o `Copilot.vue` usa `SidebarActionsHeader` e `CopilotEmptyState` (painel lateral). A página não edita esses arquivos: compõe um componente ramon novo que reaproveita `CopilotInput`/mensagens ou só o store `copilotMessages`/`copilotThreads`. A costura certa (o store, não o componente) se confirma com `mattpocock-skills:codebase-design`.

**Valores que o mockup fixa:**
- Menu da Intranet: item **"Assistente"** (`wand-sparkles` + chip "novo") como **último** do grupo Inteligência, depois de Histórico, dentro da casca (trilho + menu da Intranet); nunca menu global. Grupo novo `ia_assistente` em `navIntranet.js` com a aba `captain_assistente_index`.
- Histórico (decisão b): coluna **260**, `--rh-surface`, borda direita `border-n-weak`; cabeçalho 44 (padding 0 8 0 16, gap 10): avatar `n-ia` 24 com `sparkles` + "Assistente" 14/600 + ghost "Nova conversa" `square-pen`; busca pequena "Buscar conversas…" (padding 12 12 4); grupos "Hoje" / "Ontem" / "Últimos 7 dias" 11/600 caps `text-n-slate-10` (padding 16 16 4); itens com a pele do item de menu (32, 13/500, ativo `bg-n-alpha-2`); em andamento: spinner 12 à direita; com rascunho esperando: `file-pen-line` 14 `--rh-warning-fg`; rodapé (borda em cima, padding 12 16 16, gap 6, 12 `text-n-slate-10`, `lock` 12): "Só você vê as suas conversas com o Assistente."
- Área `bg-n-background`; faixa de 44 (gap 8), sem sino. No início: só "Nova conversa" 13/500 `text-n-slate-11` (não é título). Em conversa (pensando/rascunho): título 14/600 truncado ("Valdir Rosa · laudo e ADVBOX") + "hoje, 14:20" 12 `text-n-slate-10` (só "14:20" em mono) + à direita ghost xs `ellipsis` `aria-label` "Mais ações da conversa". O selo "Não existe no hub: referência visual" é só do mockup.
- Início, bloco central máx. 640, centrado, padding-bottom 60: pílula 32 (padding 0 12 0 6, gap 8, `--rh-surface`, borda, sombra xs, 13 `text-n-slate-11`, avatar IA 20): "Ele consulta e rascunha. **Nada vai ao cliente sem você.**" (2ª frase 500 `text-n-slate-12`); título 32/40 600 −0,02em, margem 16 / 20: "Como posso ajudar, {primeiro nome}?" com "posso ajudar" em `--rh-grad-titulo` (claro `linear-gradient(90deg,#111111 0%,#1E3A8A 22%,#2563EB 55%,#1D4ED8 100%)`, escuro `linear-gradient(90deg,#EDEDED 0%,#93C5FD 45%,#60A5FA 100%)`, classe local da página); composer 100%, mín. 120, `--rh-surface`, borda, raio 16, `--rh-shadow-composer`, padding 12, textarea 64, placeholder 14 "Pergunte sobre seus leads, conversas e processos…"; rodapé interno: `paperclip` e `mic` 16 ghost 28 à esquerda, enviar 36×36 raio 10 `n-brand` com `corner-down-left` branco, **desabilitado com o campo vazio** (`disabled:opacity-50`); aviso pílula 28 "A IA pode errar. Confira os dados importantes." 12 `text-n-slate-10`, 12 abaixo do composer **sempre** (empurra, não sobrepõe), 24 antes das sugestões; sugestões grade 2×2 gap 12, cartão mín. 60, padding 10 12, raio 12, borda, tile 32 raio 8 `--rh-sunken` ícone 16 `text-n-slate-11`, título 13/500, linha 12 `text-n-slate-10`; hover/foco `bg-n-blue-9/5` + borda `n-brand` 30%:
  - "Leads parados há mais de 3 dias" · "Funil · Comercial"
  - "Quem tem perícia esta semana" · "ADVBOX · agenda dos processos"
  - "Resumo do funil do mês" · "Funil · entradas, reuniões e contratos"
  - "Rascunhar follow-up de quem está em Follow-up 1" · "Conversas · você revisa antes de enviar"
- Conversa: o composer **desce para o pé** (mesma pele do início, largura até 760 + 2×24, padding 0 24, o aviso "A IA pode errar…" 12 abaixo e 16 até a borda); fio (coluna até 760, padding 24 24 8): pedido em bloco `--rh-sunken` à direita (máx. 72% na página, 88% no painel; raio 12; padding 10 14; 14/22); linhas de ação altura 28, ícone 16, gap 8, 13: `brain` "Pensando…" `text-n-slate-10`; "Pensou por 4,2 s · 3 consultas ⌄" (o "· N consultas" só com consulta); spinner "Movendo o lead de etapa…"; `circle-check` `--rh-success-fg` + texto `text-n-slate-12` "Moveu o lead de etapa · Rosana Becker ⌄"; nome de pessoa com avatar 16; passo planejado `circle-dashed` `text-n-slate-8` + texto `text-n-slate-10`; linha aberta com fio 1 px `border-n-weak` a 7 do ícone, padding 4 0 4 17, margem 6 embaixo, tópicos 13 `text-n-slate-11` com recuo 12, gap 2 e bolinha 4 `text-n-slate-10` (ex. do print: "Última mensagem, 14:04: …" com a hora em mono); "Consultando o ADVBOX · {o que} de {quem}…" vira "Consultou o ADVBOX · {resultado}"; enquanto trabalha, o enviar vira **"Parar"** (36, `n-brand`, `square` cheio 14, `aria-label` "Parar o Assistente").
- Rascunho para o cliente (página máx. 600; painel 100%): fundo `bg-n-background`, borda, raio 12, padding 12; tile 28 raio 8 `TOM.amber` com `file-pen-line` 16; título 13/600 "Rascunho para {contato} · {canal}" (canal = nome da caixa, trecho do canal `nowrap`, até 2 linhas no painel de 400); 12 `text-n-slate-10` "Mensagem para o cliente · não enviada"; corpo 13 só o texto entre aspas; tabela `--rh-surface` raio 8 padding 4 10, linhas de 26 em grade 76 / 1fr, rótulo 11/16 **mono** `text-n-slate-10`: Conversa (avatar 20 + #id + caixa), Etapa (chip de etapa), "Responde a" (mensagem do cliente truncada, `text-n-slate-11`) só quando é resposta; aviso `info` 14 + 12 `text-n-slate-10`: "Nada é enviado sem você. O texto entra na caixa de resposta da conversa #{n} para você revisar e enviar."; ações à direita, gap 8: "Descartar" (secundário 28) e "Colocar na conversa" (primário 28); depois do clique "✓ Na conversa como rascunho" `--rh-success-fg` ~170 ms e o cartão vira a linha "Criou rascunho · {contato} ⌄", sem animar altura. Na página, a resposta em texto 14/22 vem antes do cartão com copiar / 👍 / 👎 ghost 24 (ligados à Task 3).
- Painel sobre o Funil (depois): 400, altura inteira, `--rh-surface`, borda esquerda; cabeçalho 52 (padding 0 8 0 16, gap 10): avatar `n-ia` 28 com `sparkles` + "Assistente" 16/600 + ghost "Nova conversa" `square-pen` + X; fio padding 16, gap 2; composer no pé (margem 0 16, mesma pele, textarea 44, placeholder "Peça uma tarefa ou faça uma pergunta…", `aria-label` "Pedido ao Assistente"; o "Nova conversa" do cabeçalho tem `aria-label` "Nova conversa com o Assistente") e, abaixo, a pílula "A IA pode errar. Confira os dados importantes." (12 acima, 16 abaixo); cabeçalho do funil encolhe (título + resumo "8 leads · R$ 28.800" sem quebrar, busca só ícone 32, Filtros, botão "Assistente" pressionado `bg-n-alpha-2`, "Novo lead +"; saem segmentado de vista, período e CSV; a faixa de teses com "Fila do dia" fica como o P12 deixou; o cartão de Qualificação é **Nilton Pires**, correção v7.1 da spec §5.4); cartão movido pela IA faz a física do arraste (D19: voo 300 ms, 2º cartão 400 ms depois, coluna fecha em 340 ms) e ganha o chip "IA moveu · Desfazer" (quadrado `n-ia` com ✦). Tanto o cartão que voa quanto as linhas "Moveu…" dependem da resposta da D-ASSIST-1; com a proposta mantida, nada voa até a pessoa aplicar.

**Files (futuros, conferidos em 07/12):**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/navIntranet.js` (grupo `ia_assistente`, último de `RAMON.NAV.INTELIGENCIA`) + `helpers/specs/navIntranet.spec.js` (mapas das linhas ~13–40 e ~174–191)
- Modify: `app/javascript/dashboard/routes/dashboard/captain/captain.routes.js` (rota `captain_assistente_index`, `frontendURL('accounts/:accountId/captain/assistente')`, `meta`)
- Create: `app/javascript/dashboard/routes/dashboard/captain/pages/Assistente.vue`; componentes em `app/javascript/dashboard/routes/dashboard/ramon/components/assistente/` (`HistoricoAssistente.vue`, `LinhaDeAcao.vue`, `RascunhoParaCliente.vue`); helper `helpers/assistente.js`
- Não editar: `components-next/copilot/*` (motor; o `Copilot.story.vue`/`InteligenciaA4.story.vue` ficam como estão).
- Test: `helpers/specs/assistente.spec.js`, `components/assistente/specs/RascunhoParaCliente.spec.js`, `navIntranet.spec.js`, `captain/pages/specs/Assistente.spec.js`, `components/specs/AvatarIniciais.spec.js` (prop `glifo`; caminho real = onde o P01 pôs o componente).

**Interfaces (previstas):**
- Consumes: store `copilotThreads`/`copilotMessages` (upstream, registrados em `store/index.js`), `AVATAR_IA` + `AvatarIniciais` com `glifo="sparkles"`, `CAMPO`, `SOMBRA_XS`/`SOMBRA_COMPOSER` do P01; `CAIXA_ICONE` do P07 para os ghost 28 `paperclip`/`mic` (o enviar 36×36 raio 10 é local: o `CAIXA_BOTAO` do P07 é o primário 28 com rótulo); chip de etapa do P12; física do arraste do P12 (painel sobre o funil).
- Produces: `rotuloRaciocinio(segundos: number, consultas: number) -> string` (pt-BR com vírgula); `agruparHistorico(threads: Array<{id, updated_at}>, agora: Date) -> Array<{grupo: 'HOJE'|'ONTEM'|'SETE_DIAS', itens}>`; `<RascunhoParaCliente :rascunho :resposta-a />` emite `colocarNaConversa` e `descartar` (camelCase).

- [ ] **Step 1 (quando abrir): levar D-ASSIST-1 e D-ASSIST-2 ao Eduardo com os prints `ia-assistente-inicio-claro.png` e `ia-assistente-rascunho-claro.png`**
- [ ] **Step 2: plano próprio com `superpowers:writing-plans`; testes que ele tem de ter:**

```js
// helpers/specs/assistente.spec.js
it('sem consulta não mostra a contagem', () => {
  expect(rotuloRaciocinio(2.1, 0)).toBe('Pensou por 2,1 s');
});
it('com consulta mostra "· N consultas"', () => {
  expect(rotuloRaciocinio(4.2, 3)).toBe('Pensou por 4,2 s · 3 consultas');
  expect(rotuloRaciocinio(1.6, 1)).toBe('Pensou por 1,6 s · 1 consulta');
});
it('agrupa o histórico em Hoje, Ontem e Últimos 7 dias e deixa de fora o mais velho'); // agora = 2026-12-07T12:00Z, TZ=UTC
// RascunhoParaCliente.spec.js
it('nunca envia: o único efeito é emitir colocarNaConversa'); // nenhum dispatch de envio de mensagem
it('"Responde a" só aparece quando há mensagem do cliente');
it('nome de 48 caracteres não empurra o canal para outra linha'); // o trecho do canal tem a classe whitespace-nowrap
// navIntranet.spec.js
it('Assistente é o último item de Inteligência e acende com captain_assistente_index');
// Assistente.spec.js
it('enviar fica desabilitado com o campo vazio e vira "Parar" enquanto o Assistente trabalha');
it('no início a faixa mostra só "Nova conversa"; com conversa, título + "hoje, 14:20" e o ⋯');
// AvatarIniciais.spec.js
it('glifo sparkles troca o robô pelo ✦ e mantém AVATAR_IA'); // tipo="ia" glifo="sparkles" → filho i-lucide-sparkles; sem glifo → i-lucide-bot
```

Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/assistente.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/assistente/specs/ app/javascript/dashboard/routes/dashboard/captain/pages/specs/Assistente.spec.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/navIntranet.spec.js` → FAIL antes, PASS depois; `npx eslint` nos arquivos tocados → limpo.

- [ ] **Step 3: aceite contra os prints** — story `Assistente.story.vue`, Variants `assistente-inicio`, `assistente-pensando`, `assistente-rascunho` na largura **1162** (histórico 260 + página 902), claro e escuro, e de novo a 1280 (página 742) e 1366 (página 828) (Review Focus 3). Lista: `#assistente-inicio`: histórico de 260 com grupos e rodapé de privacidade; pílula de aprovação; título com "posso ajudar" em gradiente; composer de mín. 120 com enviar a 50%; aviso logo abaixo; 4 sugestões 2×2. `#assistente-pensando`: faixa com título + "hoje, 14:20" + ⋯; composer no pé com o aviso abaixo; pedido cinza à direita; "Leu a conversa" aberto com o fio e os tópicos; spinner "Consultando o ADVBOX…"; passo pendente apagado; "Parar" no lugar do enviar; spinner no item do histórico. `#assistente-rascunho`: passos recolhidos; resposta em texto com copiar/👍/👎; cartão "Rascunho para Valdir Rosa · WhatsApp Comercial" com Conversa #212, Etapa e "Responde a"; ícone âmbar de rascunho esperando no histórico. Painel sobre o funil (PR seguinte): `Funil.story.vue` Variant `assistente` a 1162: casca do Funil intacta (Qualificação com Rosana Becker e Nilton Pires), painel de 400 com pedido cinza, composer "Peça uma tarefa…" e aviso no pé, linhas de 28, cartão de rascunho com "Descartar"/"Colocar na conversa" e o aviso "Nada é enviado sem você…".

---

### Task 6: Previsão de fechamento

Referência: spec §11; prompt §6.3 (linha 3 do cartão: "o campo não existe em `leads`"), §9 PR 7b "Fora" e "Fora desta frente". **O mockup não desenha a previsão:** a linha 3 do cartão usa o próximo passo; o único texto fixado é o vazio por extenso "Sem previsão" (princípio P7 do prompt §3, nunca "—").

**Gatilho:** o Eduardo quer o campo. Antes de qualquer migração, ele aprova o desenho num mockup novo (onde aparece: painel do lead, cartão do funil, Lista; quem preenche; se entra no CSV).

**Files (futuros):** migração própria em `db/migrate/` (data, nula), `db/schema.rb` regenerado por scratch DB na VPS (comando para o Eduardo), API do lead + `Leads` CSV se aprovado; i18n `RAMON.FUNIL.SEM_PREVISAO` = "Sem previsão".

**Interfaces (previstas):** Produces: `leads.expected_close_on` (date, null) no jbuilder do lead. Consumes: cartão do P12 e painel do P09 (sem mudar a linha 3 enquanto o Eduardo não decidir onde a previsão aparece).

- [ ] **Step 1 (quando o Eduardo pedir): rodada de mockup com a previsão no lugar escolhido; só depois o plano próprio (migração + spec RSpec no CI + teste vitest do vazio "Sem previsão")**

---

### Task 7: Página comparar, smoke e deploy (não se aplicam agora)

P18 não tem pacote de prints nem deploy: nada sobe. O que fica registrado para quando cada recurso virar plano:

**Files:** nenhum agora.

- [ ] **Step 1: confirmar com o Eduardo, ao fechar a frente visual, que o P18 segue "sem PR" (resposta esperada: sim) e que as decisões D-LIG-1..3, D-APR-1..3, D-DADOS-1..2 e D-ASSIST-1..2 ficam guardadas aqui até o gatilho**
- [ ] **Step 2: modelo para cada plano futuro (copiar para a última task dele)**
  - Antes do merge de cada PR: `mattpocock-skills:code-review` (desde o merge-base com `origin/ramon`; nunca revisão genérica), corpo com `mattpocock-skills:pr`, CI verde; `docs/FORK-PONTOS-DE-REGISTRO.md` com uma linha por arquivo do Chatwoot tocado (ex.: `Dashboard.vue` na D-LIG-1, `captain.routes.js`, `ConversationHeader.vue`) e o par em `enterprise/` conferido; texto que fala com cliente (rascunho do Assistente, regra nova publicada) só liga com o "aprovado" do Eduardo.
  - Comparar: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\<pacote K|L|M|N>\comparar.html`, uma linha por Variant, colunas **antes | depois | mockup** (mockup recortado na mesma região e largura das Tasks 2–5), primeiro claro, depois escuro; "antes" de worktree destacada em `origin/ramon` (nunca `git checkout origin/ramon -- arquivos` com edição não commitada).
  - Smoke em bloco por seção (memória `feedback-smoke-em-bloco-nao-formulario`): Ligação (receber, atender, desligar, gravação e resumo numa conversa de teste); Avaliações (👎 com motivo por um agente comum; publicar só pelo Eduardo); Dados anotados (lead de teste com a A5 ligada); Assistente (pergunta de leitura, rascunho colocado na conversa e **não enviado**).
  - Deploy: um por pacote aprovado, comando pronto para o Eduardo rodar com `!` (ssh de escrita é barrado ao Claude): puxar a imagem **pela tag `sha-<mergesha>`** de `ghcr.io/doods-maker/ramon-hub` (a flutuante `v4.15.1-ramon` perde para builds concorrentes), retagear local e `docker compose up -d chatwoot-web chatwoot-worker` (nunca `docker compose pull` sem serviço: recria postgres/redis/metabase); conferir `docker inspect --format={{.Image}}` = id da sha-tag e esperar ~2 min pelo 200. Migração (Tasks 3, 4, 6): antes, o comando do scratch DB para o `schema.rb` e, depois do up, `rails db:migrate` + restart (o `up` não migra).
