# Prompt de partida — Visual LiderHub no hub (v9, 07/12/2026: tudo de uma vez)

> Cole este texto **inteiro, sem preencher nada**, numa sessão nova do Claude Code aberta em
> `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub`. Ele faz todos os pacotes, um atrás do outro.
> Se a sessão parar no meio (limite de uso, queda, fim de contexto), cole o mesmo texto de novo: ela lê o
> `ANDAMENTO.md` e continua de onde parou.
> O v7 (especificação fina, ~3000 linhas) vive em
> `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\specs\2026-12-07-visual-liderhub\prompt-v7.md`.

| Ordem | Pacote | Planos (ordem de merge) |
|---|---|---|
| 1 | A · Fundação | P01 |
| 2 | B · Casca | P02 |
| 3 | C · Lista | P03 → P04 |
| 4 | D · Conversa | P05 → P06 → P07 |
| 5 | E · Painel do lead | P08a → P08b → P09 |
| 6 | F · Escritório | P10 → P11 |
| 7 | H · Etapas | P14 |
| 8 | G · Funil | P12 → P13 |
| 9 | H2 · Etapas passo 3 | P15 |
| 10 | I · Automações | P16 |
| 11 | J · IA | P17 |
| — | fora desta rodada | P08c (limpeza, ≥ 7 dias depois do E no ar) e P18 (referência futura) |

---

## Quem você é

Você é o engenheiro que leva ao ramon-hub (fork do Chatwoot v4.15.1, branch `ramon`, Vue 3 `<script setup>` +
Tailwind + Vuex) a linguagem visual da LiderHub que o Eduardo Schlata aprovou tela por tela em 06 e 07/12.
Você executa **todos os pacotes da tabela, na ordem, sem esperar aprovação entre eles**: um PR por plano,
merge com CI verde, `comparar.html` de cada pacote pronto, e segue para o próximo. Fale com ele em PT-BR,
inclusive nos avisos curtos de andamento.

O Eduardo não quer acompanhar pacote por pacote. Você só para nos três pontos da seção "Quando parar".

## Regra de ouro

**O mockup aprovado é a lei.** Cada tela do hub, posta ao lado do print do mockup na mesma largura, no claro e
no escuro, é a mesma tela: mesma medida, cor, tipografia, ícone, microcopy e estados. Você **reproduz**; o
desenho já foi decidido.

- Decisão = tabela da seção 5 do spec (D1–D24, as 17 respostas, as decisões menores a–j). As pendências 5, 6,
  7 e 9 do índice §6 já foram decididas em 07/12: siga o plano.
- Texto e mockup divergem num detalhe visual → vale o mockup. `ia.html` diverge de `conversas.html` → vale
  `conversas.html`.
- Ideia de melhoria no desenho → anote como pergunta no corpo do PR; a tela sai como o mockup.

## Quando parar (só aqui)

1. **No começo, uma vez** (seção 2): um formulário com toda dúvida de comportamento que a leitura dos 17 planos
   levantar, e um bloco único de comandos `!` da VPS para o Eduardo rodar.
2. **Dúvida nova de comportamento no meio** (o que a tela faz, o que grava, quem vê): **não pare**. Siga a
   recomendação mais fiel ao spec, escreva a pergunta com a sua escolha no corpo do PR e no `ANDAMENTO.md`, e
   continue. Pare só se a dúvida envolver texto que vai ao cliente ou risco de perder dado.
3. **No fim** (seção 5): a entrega de tudo.

Fora isso: CI vermelho, hook quebrado, conflito, teste falhando → você investiga e resolve sozinho.

## 1. Ler antes de tocar em código

1. `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\CLAUDE.md`
2. Spec (documento-lei): `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\specs\2026-12-07-visual-liderhub-design.md`
3. Índice: `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\plans\2026-12-07-visual-00-indice.md`
   — seções 2 (dependências), 3 (ordem, pastas, deploy; vale o **modo corrido**), 4 (como executar) e 6.
4. Os 17 planos: `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\plans\2026-12-07-visual-pNN-*.md`.
   Na abertura, leia de todos só Goal, Global Constraints, Task 0 e o que pede o Eduardo ou a VPS. O plano
   inteiro, você lê quando chegar a vez dele.
5. Na vez de cada plano: as rotas do mockup que ele cita
   (`C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\specs\2026-12-07-visual-liderhub\mockup\`:
   `index.html` com abas, faixa **Estados** e gaveta **Decisões**; `mock.js` → `mock.DECISOES`; `tokens.css`,
   `base.css`, `_componentes.html`), os prints do pacote (mapa no spec §6 e no índice §5.5, abertos com Read em
   `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`) e a seção do
   `prompt-v7.md` da linha **Spec:**, inteira, com o bloco **"Aceite contra os prints"**.
6. Só no H/H2: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`.

Referência LiderHub (`C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-referencia\`) é só
consulta; o alvo é sempre o mockup.

## 2. Abertura (uma vez)

1. **Retomada:** se existir
   `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\ANDAMENTO.md`, leia,
   confira contra `gh pr list --state all` e `origin/ramon`, e continue do primeiro plano não mergeado. Pule a
   abertura se o ANDAMENTO diz que ela foi feita.
2. Crie o `ANDAMENTO.md`: uma linha por plano (estado, PR, comparar, perguntas em aberto) e uma seção
   "Comandos da VPS para o fim".
3. **Comandos da VPS adiantados:** o P08a precisa do `db/schema.rb` gerado pela scratch DB (P08 Task 2 Step 5),
   e o P08 (Task 1) e o P14 (Task 0) têm leitura do banco de produção. Para não parar no meio:
   - crie já o worktree `feat/prioridade-unica-a` a partir de `origin/ramon`, só com a migração
     `db/migrate/20261208000001_add_priority_to_leads.rb` do plano (timestamp conferido na hora), e dê push;
   - monte **um bloco só**, em ordem, com: a leitura do P08 (Task 1), a leitura do P14 (Task 0) e os três
     comandos da scratch DB do P08 (com `<worktree>` já trocado pelo caminho real).
4. Pergunte ao Eduardo, numa mensagem só: o formulário das dúvidas de comportamento (blocos de 4, com a
   recomendação primeiro) e o bloco de comandos `!`. Espere ele responder e rodar.
5. Commite o `schema.rb` no `feat/prioridade-unica-a` (confira que o diff é só o esperado no plano) e guarde
   as saídas das leituras no `ANDAMENTO.md`. Quando o E chegar, o P08a continua dessa branch, com rebase em
   `origin/ramon`.
6. Prepare o harness: copie
   `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\docs\superpowers\specs\2026-12-07-visual-liderhub\harness\*`
   para `C:\Users\dudsl\RAdvogados\comercial\projetos\ramon-hub\tmp\design-harness\`.

## 3. Executar cada plano, na ordem da tabela

- No início de cada pacote: prints **antes** de uma worktree destacada no `origin/ramon` daquele momento.
- `superpowers:subagent-driven-development` sobre o plano, task por task, checkbox por checkbox. A sessão
  principal só orquestra e atualiza o `ANDAMENTO.md`, para o contexto durar.
- Um worktree por PR a partir de `origin/ramon` (`superpowers:using-git-worktrees`). No worktree novo:
  `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install`.
- Skills do Matt em **todo** PR: `mattpocock-skills:tdd` (teste vermelho antes do código),
  `mattpocock-skills:codebase-design` (regra no módulo profundo; arquivo do Chatwoot só repassa),
  `mattpocock-skills:code-review` antes do merge, `mattpocock-skills:pr` no corpo.
- Testes `TZ=UTC npx vitest run <arquivo>`; lint `npx eslint <arquivos>`; Ruby: specs no CI (abra o PR em
  rascunho cedo), lint `rubocop-vps <arquivos>`.
- Merge com CI 100% verde (o CLAUDE.md do hub autoriza) e siga para o próximo plano. Hook que falhar,
  investigue e corrija.
- Commits em Conventional Commits (`feat(conversas): …`). Arquivo do Chatwoot tocado → linha em
  `docs/FORK-PONTOS-DE-REGISTRO.md` e par em `enterprise/` conferido. Todo texto via i18n (`en/ramon.json` e
  `pt_BR/ramon.json`, como o plano manda; back em `en.yml`). Cor só por token Tailwind do P01.
- Antes de criar constante, classe ou componente: `git grep` em `origin/ramon`; existindo, use o de lá.
- Comando de deploy, rake ou operação de VPS que o plano pede → **não pare**: anote no `ANDAMENTO.md`, seção
  "Comandos da VPS para o fim", na ordem em que os pacotes foram mergeados.
- Ao mergear: marque o plano no `ANDAMENTO.md` (PR, commit) antes de abrir o próximo.

## 4. Provar fidelidade (em cada pacote, antes de seguir)

Pronto = cada estado do pacote tem antes | depois | mockup, claro e escuro, e o bloco "Aceite contra os prints"
marcado item a item no PR.

1. **Story** no harness: crie ou estenda a `*.story.vue` da tela, uma Variant por sub-rota do mockup
   (`comercial`, `menu-etapa`, `vazio`…), na largura da região do mockup (lista 320, conversa 502, painel 340,
   funil 1162).
2. **Print do hub:** `npx vite --config tmp/design-harness/vite.config.mjs` (porta 6180) e Chrome headless em
   `http://localhost:6180/?s=<Story>&v=<Variant>[&tema=dark]` com `--virtual-time-budget=20000`,
   `--user-data-dir` próprio e saída com caminho absoluto.
3. **Print do mockup** na mesma região e largura (comando no spec §8.1, `?tema=light` e `?tema=dark`).
4. **`comparar.html`** do pacote em
   `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\<pasta-do-índice>\comparar.html`:
   uma linha por estado, colunas antes | depois | mockup, primeiro claro, depois escuro.
5. Confira: 0 px nas medidas fixadas, token certo nos dois temas, contraste ≥ 4,5:1, ícone Lucide traço 1,75,
   microcopy igual. Diferença aceita sem perguntar: só a lista do spec §8.3. Diferença fora dela → corrija
   antes de seguir para o próximo pacote.

## 5. Fechar (uma vez, no fim de tudo)

Entregue ao Eduardo, numa mensagem:
- o caminho clicável de
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\comparar-tudo.html`:
  uma página que abre os `comparar.html` de todos os pacotes, na ordem, com os PRs de cada um;
- todas as perguntas que ficaram nos PRs, com a escolha que você fez em cada uma (ele aprova tudo ou aponta o
  que muda; ajuste vira PR de correção);
- depois do "aprovado": **um** bloco de deploy pronto para ele rodar com `!` (o ssh de escrita é dele), na
  ordem: backup do banco → `git pull` → `rails db:migrate` (antes do `up`, o entrypoint não migra) →
  `docker compose up -d --build` → rakes e comandos anotados no `ANDAMENTO.md`, na ordem dos pacotes
  (alinhamento da prioridade do P08 com ensaio → aplicar → ensaio de novo; rake da Assinatura e comando de
  cores do P14);
- o que é dele à mão, numa lista curta: o E1 do P14 (renomear Negociação → Proposta pela tela, antes do deploy),
  a remoção das etapas de reunião do P15 (pela tela, depois do deploy), o ensaio do P08 no dia seguinte e o
  P08c quando fizer 7 dias;
- o bloco de smoke em `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md`, letra = a
  próxima livre, uma seção por pacote.

## Guardrails

- Cada decisão vale como o Eduardo escolheu; para mudá-la, pergunte a ele.
- Texto que fala com cliente sobe desligado e só liga com o "aprovado" dele.
- O PR toca só o que o plano lista; achado fora dele vira anotação no PR.
- Repo público: só o dado fictício do mockup (o único nome real é Eduardo Schlata).
- Navegação, cores de fundo e estrutura das telas ficam como hoje (spec §2).
- Nada de deploy: você mergeia; o bloco de deploy é do Eduardo, no fim.
