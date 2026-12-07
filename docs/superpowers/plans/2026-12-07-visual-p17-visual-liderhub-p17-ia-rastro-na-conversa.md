# Visual LiderHub · P17 — IA: rastro na conversa (tipos de evento + CartaoProcesso no fio) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na caixa do Escritório, o fio da conversa mostra o que a IA de andamento fez: "IA leu a mensagem ✓", "Consultando o ADVBOX…" com spinner, trocado **no lugar** por "Consultou o ADVBOX · andamentos do processo ✓", e logo abaixo o `CartaoProcesso` do processo consultado. São linhas centrais de 12 px, neutras, com check `--ramon-ia-check`, exatamente como `ia.html#conversa`.

**Architecture:** Um módulo profundo no backend, `Ramon::RastroIa`, com duas funções. `leu(conversation)` é chamada no início do turno do `ResponseBuilderJob`. `consultando_advbox(conversation) { consulta }` embrulha o `Ramon::Andamento.consultar` da `ConsultaAndamentoTool`. Dentro dele ficam a regra de onde o rastro aparece (só caixa do escritório), a criação **síncrona** da atividade (a ordem no fio é a ordem dos fatos), a troca no lugar (`update!`, que já dispara `message.updated`), o texto (constantes PT no próprio módulo, como os textos dos eventos coach/doc_match/fluxo de hoje), a escolha do cartão e a garantia de que nada de dado pessoal ou de saúde entra no evento. O `Ramon::EventoInline.registrar` continua como está: ele é assíncrono (`perform_later`), então não consegue garantir a ordem nem trocar no lugar (o prompt §6.5.1 dizia "emitidos por evento_inline.rb": desvio explicado no PR). No front, o `RamonEvent.vue` (já neutro pelo P06) delega os três tipos novos a um componente `RastroIa.vue`, que lê o contexto da mensagem e reusa o `AvatarDaMensagem` 16 (P06), o `AvatarIniciais` integração (P01) e o `CartaoProcesso` (P11). O ponto de montagem continua sendo o `Message.vue:682`; o único toque no Chatwoot é uma classe `w-full` no invólucro da atividade (sem ela o cartão encolhe ao conteúdo e não chega a 440), registrada no FORK-PONTOS.

**Tech Stack:** Rails (fork Chatwoot v4.15.1, branch `ramon`), RSpec (só no CI), Vue 3 `<script setup>`, Tailwind, Vitest + @vue/test-utils, harness de prints `tmp/design-harness` (Vite, porta 6180).

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` §4 (Rastro da IA, IA de andamento), §5.3 decisão menor i, §6 (linha "IA · agente na conversa"), §9 (P17), §10.5, §12. Detalhe fino: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.5.1 (inteira, com o "Aceite da 6.5.1"), §6.0 item 7, §5.6 (linha "IA: check do rastro"), §5.8–5.9 (`--rh-avatar-evento` 16, `--rh-radius-lg`), §9 "PR 10a". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/ia.html#conversa` (linhas 442–483), `base.css` 427–433 (`.evento`), 558–560 (`.spin`), 721–732 (`.cproc`). Prints: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\ia-conversa-claro.png` e `ia-conversa-escuro.png`. ADR: `docs/adr/0007-memoria-do-contato-sem-dado-de-saude.md`.

**Depende de:** P06 (pele neutra do `RamonEvent`, `AvatarDaMensagem` com `tamanho` 16, testid `evento-ok`, margem `mb-3` da atividade no `Message.vue`), P11 (`CartaoProcesso.vue` com `variante` `'fio'` — o padrão do P11 é `'painel'`, então aqui sempre explícito — e sem margem vertical no fio) e, por eles, P01 (`AvatarIniciais`, `--ramon-ia-check`, `n-sunken`, `n-ia`, `TEXTO_META`, `--ramon-spin`) e P10 (forma do processo). Backend: sim (tipos de evento, sem migração). Pacote de aprovação: **J · IA**.

**Regra de engenharia (Eduardo):** neste PR, as skills do Matt: `mattpocock-skills:tdd` (teste antes do código em toda task com lógica), `mattpocock-skills:codebase-design` (as costuras são `Ramon::RastroIa.leu`, `Ramon::RastroIa.consultando_advbox` e o `RamonEvent` montado com o contexto da mensagem; o resto fica atrás delas), `mattpocock-skills:code-review` antes do merge (dois eixos, nunca revisão genérica) e `mattpocock-skills:pr` no corpo.

**Costuras de teste (combinadas com o tdd):**
1. `Ramon::RastroIa` (RSpec): pega rastro na caixa errada, ordem e troca no lugar (uma mensagem só), texto por situação, cartão errado, fixture sem `numero`, `sender` preenchido e vazamento de dado. Não pega o visual.
2. Os pontos de chamada (RSpec, um exemplo em cada): `ResponseBuilderJob` chama `leu`; a tool só passa a conversa no atendimento. Não pegam o texto (é da costura 1).
3. `RamonEvent` montado com `provideMessageContext` (Vitest, no spec que já existe): pega ícone, check, spinner, spinner preso e cartão aparecendo na hora errada. Não pega medida nem cor, que ficam no print (Task 4).

## Global Constraints

- **Onde o rastro aparece:** só na caixa do escritório (`conversation.inbox.portaria_enabled? == true`) e só no **atendimento**, quando a IA responde a conversa (state sem `source`). Copiloto, Testar, fluxos e caixa comercial não gravam rastro. `conversation` nil não faz nada.
- **Síncrono:** `conversation.messages.create!(account_id:, inbox_id:, message_type: :activity, content:, content_attributes:)`, sem `perform_later`. A troca é `message.update!` na **mesma** mensagem: um evento de consulta = uma mensagem.
- **Sem `sender`:** a atividade nasce com `sender` nil. O `mensagem_superada?` do `ResponseBuilderJob:243-247` descarta o turno quando existe mensagem mais nova com `sender_type: 'Captain::Assistant'`; um rastro com o assistente como autor faria a IA deixar de responder a pergunta seguinte do cliente.
- **Tipos e estados** (`content_attributes`, chaves string, valores JSON nativos): `'ramon_event' => 'tool_lida' | 'tool_advbox' | 'dado_guardado'` e `'estado' => 'andamento' | 'ok' | 'falhou'`. `tool_advbox` com `estado 'ok'` leva ainda `'processo' => { 'numero' => String|nil, 'protocolo' => String|nil, 'compromisso' => nil | { 'tipo' => 'pericia'|'audiencia', 'quando' => 'AAAA-MM-DD HH:MM:SS', 'formato' => String|nil } }`. Todas as chaves aninhadas têm uma palavra só, porque o front camelcaseia fundo (`itemId` ← `item_id`).
- **Nunca dado pessoal ou de saúde no evento (ADR 0007):** fora do evento ficam nome, CPF, telefone, `painel_url`, senha, `cliente`, `assunto`, `fase`, `ultimo_marco`, `o_que_esperar`, `frase_delicada`, `notes` e o texto que a IA respondeu. Só entram número/protocolo e o compromisso (tipo, quando, formato).
- **Textos do rastro** (constante `Ramon::RastroIa::TEXTOS`, hash congelado, em PT; texto interno, não fala com cliente, não é gate). Ficam no módulo, e não no `en.yml`, porque: o texto é gravado no `content` da atividade (não é traduzido na tela, como os eventos coach/doc_match/fluxo de hoje, todos com o texto PT no serviço); as chaves ramon do `en.yml` são em inglês com par no `pt_BR.yml`; e o job roda no locale `:en` (Sidekiq, `fallbacks = [:en]`), então uma chave i18n sairia em inglês no fio:
  `leu: 'IA leu a mensagem'` · `consultando: 'Consultando o ADVBOX…'` (com o caractere `…`) · `consultou: 'Consultou o ADVBOX · andamentos do processo'` · `sem_processo: 'Consultou o ADVBOX · nenhum processo'` · `nao_achou: 'Consultou o ADVBOX · cliente não encontrado'` · `falhou: 'O ADVBOX não respondeu'`. Situação → (estado, chave): `:ok` → ok/`consultou` com cartão; `:sem_processo` → ok/`sem_processo`; `:nao_identificado` e `:varios_clientes` → ok/`nao_achou`; `:advbox_fora`, `nil` ou exceção → falhou/`falhou`. Os três últimos textos não estão no mockup e vão para a pergunta 2 do PR.
- **Cartão:** um só por consulta: o processo cujo `compromissos.first` tem o `quando` mais próximo; se nenhum tiver compromisso, o primeiro processo (com `compromisso: nil`). Só com `situacao :ok`. Ler com tolerância (`Array(p[:compromissos])`, `p[:numero]` ausente = nil) e calcular **dentro** do `rescue` do `trocar`: os fixtures de hoje do `consulta_andamento_tool_spec.rb` não têm `numero` e não podem quebrar.
- **O rastro nunca derruba o atendimento:** se gravar ou trocar falhar, vira `Rails.logger.warn` e o turno segue. Exceção **dentro** do bloco da consulta troca o evento para `falhou` e a exceção sobe (quem trata é o `BasePublicTool#execute`).
- **Linha do rastro** (mockup `.evento`; prompt §6.5.1):
  - centralizada, texto **12/16** (`TEXTO_META` = `text-xs leading-4`), cor `text-n-slate-11` (#666666 / #AAAAAA), **sem fundo e sem borda**;
  - `min-h-5` (20), `gap-1.5` (6);
  - **12 em cima e embaixo, contando o `Message.vue`:** o mockup (`.evento { margin: 12px 0 }` num `.fio-in` flex-coluna, sem colapso) dá msg→linha 28, linha→linha 24 (centros a 44), linha→msg 12, linha→cartão 16, cartão→msg 16. No hub o container da atividade já tem `mb-3` (P06, Task 4 Step 7) e a mensagem comum `mb-4`. Então a linha leva **só `mt-3`** e o cartão `mt-4 mb-1`: 16+12 = 28 · 12+12 = 24 · 12 · 16 · 4+12 = 16. Se o P06 tiver deixado outra margem na atividade, refaça a conta para dar esses cinco números;
  - nada em `iris`.
- **Ícone 16** (`aria-hidden="true"` nos dois):
  - IA = `AvatarDaMensagem tipo="ia" :tamanho="16"` (P06; por dentro é o `AvatarIniciais tipo="ia"`: `bg-n-ia` #0B5560 / #0E6B73, robô #5EEAD4, raio 25% = 4 px);
  - ADVBOX = `AvatarIniciais tipo="integracao" :tamanho="16"`, `nome` = `RAMON.RASTRO.ADVBOX`, com as classes `!bg-n-card ring-1 ring-inset ring-n-strong !text-[9px]` (cartão #FFFFFF / #1C1C1C, contorno #DCDCDC / #3A3A3A, letra "A" 9/600: é o `.evento .av-int` de `ia.html:41`). O raio fica em 25% = 4 px: o prompt diz 3, o `base.css:353` força 25% com `!important`, e o mockup vence.
- **Check:** `i-lucide-check size-3` (12) em `text-[rgb(var(--ramon-ia-check))]` (#4D7C6F / #7FB3A6), no fim da linha, só com `estado 'ok'`, com o `data-testid="evento-ok"` que o P06 já usa no mesmo check.
- **Spinner 12, no lugar do ícone e sem check:** `size-3 shrink-0 rounded-full border-2 border-solid border-n-sunken border-t-n-brand animate-spin [animation-duration:var(--ramon-spin)]`: anel #EFEFEF / #282828, arco #2563EB, 650 ms (1500 ms com reduced-motion, pelo P01). A linha em andamento tem `role="status"`.
- **Spinner preso:** se o `estado` for `'andamento'` e a mensagem tiver mais de **120 s** (`createdAt`), a linha mostra o ícone do ADVBOX, sem spinner e sem check. Isso cobre o worker reiniciado no meio da consulta.
- **Valor em mono** (D11): `content_attributes.valor`, se vier, aparece logo depois do texto em `font-mono tabular-nums` (só `dado_guardado`).
- **Cartão no fio:** `CartaoProcesso` (P11; passado com `variante="fio"` explícito, porque o padrão do P11 é `'painel'`: "Processo <número>" / "Requerimento <protocolo>", sem tese e sem rodapé, sem margem externa). Quem chama (o `RastroIa`) põe na raiz do cartão `w-full max-w-[440px] mx-auto mt-4 mb-1` (ver a conta da linha). Pele, cabeçalho e bloco são do P11 e não se mexem aqui.
  - A raiz do `RastroIa` é `flex w-full flex-col`; o invólucro da atividade no `Message.vue:681` ganha `w-full` quando há `contentAttributes.ramonEvent` (hoje ele encolhe ao conteúdo dentro do `flex justify-center` e o cartão ficaria com ~360 em vez de 440).
  - O local da perícia não existe no dado (P10): o bloco mostra data, hora e formato.
- **Larguras:** fio **502** a 1440 (trilho 78 + menu 200 + lista 320 + painel 340); **428** a 1366; cartão até 440.
- **Fora deste pacote (não implementar):** 👍/👎 na bolha da IA (P18, sem backend de avaliação); streaming (o canal não entrega parcial; **não inventar** no backend); carimbo "Rascunho da IA" (P06); selo "Rastro e cartão não existem no hub" (só existe no mockup); emissor de `dado_guardado` (a IA de andamento não grava nada hoje: pergunta 1 do PR).
- **Decisão menor i:** o rastro diz só "IA" (sem nome próprio, resposta 1). "IA de andamento" fica como descritor da caixa (no chip do cabeçalho, P05). Listar no PR.
- **Código e repo:**
  - i18n do front só em `app/javascript/dashboard/i18n/locale/en/ramon.json`: `RAMON.RASTRO.ADVBOX: "ADVBOX"` (marca, igual em toda língua; o rótulo da IA é o `RAMON.FIO.IA` do P06, dentro do `AvatarDaMensagem`);
  - só classes Tailwind; constantes novas em `R/helpers/ui.js` (`R/` = `app/javascript/dashboard/routes/dashboard/ramon/`);
  - eventos custom em camelCase;
  - preservar `data-testid` `ramon-event-confirm`, `ramon-event-dismiss` e `coach-usar` e os 3 testes de hoje do `RamonEvent.spec.js`;
  - Conventional Commits `feat(ia): …`;
  - arquivos do Chatwoot tocados (`enterprise/app/jobs/captain/conversation/response_builder_job.rb` e `app/javascript/dashboard/components-next/message/Message.vue`) → linha em `docs/FORK-PONTOS-DE-REGISTRO.md` (o `Message.vue` já tem linha: acrescentar "invólucro da atividade `w-full` para o rastro (P17)"). A tool é do fork e o `ResponseBuilderJob` não tem par fora do `enterprise/`;
  - sem migração;
  - repo público: fixtures fictícias (Osmar Pereira, "Maria", números de processo do mockup).
- **Como rodar:**
  - Ruby **sem ambiente local**: os specs rodam no CI, e o lint é `rubocop-vps <arquivos>` (linha ≤ 150);
  - JS: `npx vitest run <arquivo>` e `npx eslint <arquivos>`, da raiz do worktree. O checkout principal tem `node_modules`; em worktree novo, rode `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest);
  - um worktree por PR, a partir de `origin/ramon`.

## Review Focus

1. **Worker reiniciado no meio da consulta** (deploy, OOM) deixa "Consultando o ADVBOX…" girando para sempre no histórico. Esperado: passados 120 s, a linha para de girar. Teste na Task 3.
2. **Copiloto ou Testar chamando a consulta de andamento numa conversa do escritório** poria linhas de "IA leu/consultou" num fio em que a IA não falou com o cliente. Esperado: nenhum evento. Teste na Task 2.
3. **Dado sensível no evento** (painel com senha provisória, nome do cliente, "último acontecimento", "o que esperar", fase delicada). Esperado: o JSON da atividade só tem número/protocolo e compromisso. Teste na Task 1.
4. **Cliente manda a 2ª mensagem enquanto a IA ainda consulta** ("E o da minha esposa?" do mockup). Se o rastro tivesse o assistente como `sender`, o `mensagem_superada?` do turno seguinte o contaria como resposta da IA e a pergunta ficaria sem resposta. Esperado: rastro com `sender` nil e a 2ª pergunta respondida. Teste na Task 1 (e o cartão único do cliente com 2+ processos, também na Task 1).
5. **1366 e escuro:** com o fio a 428, "Consultou o ADVBOX · andamentos do processo" quebra centralizado sem cortar, e o cartão encolhe (`w-full`) sem estourar; a 1440 o cartão chega a 440 (o invólucro `w-full` do `Message.vue`). No escuro, o contorno do ADVBOX e o check continuam visíveis. Teste da classe na Task 3, print a 502 e 428 na Task 4.

---

### Task 1: `Ramon::RastroIa` — rastro síncrono, troca no lugar, cartão sem dado pessoal

**Files:**
- Create: `app/services/ramon/rastro_ia.rb`
- Modify: `app/services/ramon/andamento.rb` (`fatos`: duas chaves, `numero:` e `protocolo:`, lidas de `processo['numero']` e `processo['protocolo']`, que o `processo(advbox, lawsuit)` já monta. Se o P10 já tiver posto, pule)
- Modify: `app/services/ramon/evento_inline.rb` (só uma linha no comentário do topo: "Rastro da IA, síncrono e com troca no lugar: Ramon::RastroIa.")
- Test: `spec/services/ramon/rastro_ia_spec.rb` (novo)
- Test: `spec/services/ramon/andamento_spec.rb` (um exemplo em `describe 'fatos do processo'`)

**Interfaces:**
- Consumes: `Ramon::Andamento::Resultado` (`situacao`, `cliente`, `processos`, `painel_url`). Cada processo de `processos` é o hash de `fatos` (`compromissos: [{ tipo:, quando:, formato: }]`), agora com `numero:` e `protocolo:`.
- Produces:
  - `Ramon::RastroIa.leu(conversation) -> Message | nil`: cria `tool_lida`/`ok` com o texto `leu`.
  - `Ramon::RastroIa.consultando_advbox(conversation) { -> Ramon::Andamento::Resultado | nil } -> o valor do bloco`: cria `tool_advbox`/`andamento` com o texto `consultando`, roda o bloco e troca a mesma mensagem pelo estado e texto da situação (Global Constraints), mais o `'processo'` quando é `:ok`. Com `conversation` nil ou caixa comercial, só roda o bloco.
  - Constante `Ramon::RastroIa::TIPOS = %w[tool_lida tool_advbox dado_guardado].freeze` (o front repete a lista; o comentário aponta um para o outro) e `Ramon::RastroIa::TEXTOS` (os 6 textos das Global Constraints).
  - Contrato do `dado_guardado` para quem o emitir depois (P18): `content` = "Guardou <campo>:" e `content_attributes` `{ 'ramon_event' => 'dado_guardado', 'valor' => String }`, sem `estado` (ausente = ok). Dá para emitir com o `Ramon::EventoInline.registrar(conversa, texto, tipo: 'dado_guardado', extra: { 'valor' => … })` de hoje, porque não há troca no lugar.

- [ ] **Step 1: Worktree**

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub && git fetch origin
git worktree add ../ramon-hub-wt-p17-rastro -b feat/visual-p17-rastro-ia origin/ramon
cd ../ramon-hub-wt-p17-rastro && npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts && npx husky install
```

Confirme as dependências em `origin/ramon` (se faltar uma, pare: este pacote depende delas):
- `git log --oneline origin/ramon` mostra os merges do P06 e do P11;
- `R/components/conversation/CartaoProcesso.vue` tem a prop `variante` (`'painel'` padrão, `'fio'`) e, no fio, raiz `w-full max-w-[440px] mx-auto` sem margem vertical (P11 Interfaces "Para o P17");
- `R/components/conversation/AvatarDaMensagem.vue` aceita `tamanho` 16 (P06);
- `grep -n "ACTIVITY\|mb-3" app/javascript/dashboard/components-next/message/Message.vue` mostra a margem `mb-3` da atividade (P06). Outra margem → refazer a conta da linha (Global Constraints) antes da Task 3;
- `grep -n "EVENTO_IA\|RASTRO_" R/helpers/ui.js` (o P01 reservou o nome `EVENTO_IA` para P06/P17). Se o P06 já criou, reuse.

- [ ] **Step 2: Escrever o spec** (`spec/services/ramon/rastro_ia_spec.rb`)

Contexto: `let(:account) { create(:account) }`; `let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }`; `let(:conversa) { create(:conversation, account: account, inbox: inbox) }`; helper `resultado(situacao, processos: [], cliente: nil, painel_url: nil)` = `Ramon::Andamento::Resultado.new(situacao:, cliente:, processos:, painel_url:)`. Os processos são fictícios:
- `pericia = { numero: '5004321-18.2025.4.04.7207', protocolo: nil, assunto: 'Auxílio-acidente', fase: 'Justiça', delicado: false, ultimo_marco: { titulo: 'Petição juntada', data: '2026-11-20' }, o_que_esperar: 'Aguardar a perícia.', compromissos: [{ tipo: 'pericia', quando: '2027-01-12 09:00:00', formato: 'presencial' }] }`;
- `requerimento = { numero: nil, protocolo: '2026/118.204', assunto: 'Isenção de IR', fase: 'Pedido no INSS', compromissos: [] }`;
- `audiencia = pericia.merge(numero: '5000003-30.2025.4.04.7207', compromissos: [{ tipo: 'audiencia', quando: '2027-03-01 14:00:00', formato: 'por vídeo' }])`.

```ruby
it 'leu: atividade tool_lida, ok, com o texto, na caixa do escritório', :aggregate_failures do
  msg = described_class.leu(conversa)
  expect(msg).to be_activity
  expect(msg.content).to eq('IA leu a mensagem')
  expect(msg.content_attributes).to include('ramon_event' => 'tool_lida', 'estado' => 'ok')
end

it 'caixa comercial e conversa nil não gravam nada' do
  inbox.update!(portaria_enabled: false)
  expect { described_class.leu(conversa); described_class.leu(nil) }.not_to change(Message, :count)
  expect(described_class.consultando_advbox(conversa) { :valor }).to eq(:valor)
end

it 'durante a consulta o fio mostra Consultando o ADVBOX… em andamento' do
  durante = nil
  described_class.consultando_advbox(conversa) do
    durante = conversa.messages.activity.last
    resultado(:ok, processos: [pericia])
  end
  expect(durante.content).to eq('Consultando o ADVBOX…')
  expect(durante.content_attributes).to include('ramon_event' => 'tool_advbox', 'estado' => 'andamento')
end

it 'ok: troca no lugar (uma mensagem só) por Consultou… com o cartão, e devolve o resultado', :aggregate_failures do
  r = resultado(:ok, processos: [pericia])
  expect(described_class.consultando_advbox(conversa) { r }).to be(r)
  expect(conversa.messages.activity.count).to eq(1)
  msg = conversa.messages.activity.last
  expect(msg.content).to eq('Consultou o ADVBOX · andamentos do processo')
  expect(msg.content_attributes).to include(
    'estado' => 'ok',
    'processo' => { 'numero' => '5004321-18.2025.4.04.7207', 'protocolo' => nil,
                    'compromisso' => { 'tipo' => 'pericia', 'quando' => '2027-01-12 09:00:00', 'formato' => 'presencial' } }
  )
end

it 'cartão = o processo com o compromisso mais próximo; sem compromisso, o primeiro' do
  described_class.consultando_advbox(conversa) { resultado(:ok, processos: [requerimento, audiencia, pericia]) }
  expect(conversa.messages.activity.last.content_attributes.dig('processo', 'numero')).to eq('5004321-18.2025.4.04.7207')
  described_class.consultando_advbox(conversa) { resultado(:ok, processos: [requerimento]) }
  expect(conversa.messages.activity.last.content_attributes['processo'])
    .to eq('numero' => nil, 'protocolo' => '2026/118.204', 'compromisso' => nil)
end

it 'sem_processo, nao_identificado e varios_clientes: ok, sem cartão, com o texto de cada um' do
  { sem_processo: 'Consultou o ADVBOX · nenhum processo', nao_identificado: 'Consultou o ADVBOX · cliente não encontrado',
    varios_clientes: 'Consultou o ADVBOX · cliente não encontrado' }.each do |situacao, texto|
    described_class.consultando_advbox(conversa) { resultado(situacao) }
    msg = conversa.messages.activity.last
    expect([msg.content, msg.content_attributes['estado'], msg.content_attributes.key?('processo')]).to eq([texto, 'ok', false])
  end
end

it 'advbox_fora e bloco que devolve nil: falhou, O ADVBOX não respondeu, sem cartão' do
  [resultado(:advbox_fora), nil].each do |r|
    described_class.consultando_advbox(conversa) { r }
    msg = conversa.messages.activity.last
    expect([msg.content, msg.content_attributes['estado'], msg.content_attributes.key?('processo')])
      .to eq(['O ADVBOX não respondeu', 'falhou', false])
  end
end

it 'rastro sem sender (o mensagem_superada? do job conta mensagem do Captain::Assistant)' do
  described_class.leu(conversa)
  described_class.consultando_advbox(conversa) { resultado(:ok, processos: [pericia]) }
  expect(conversa.messages.activity.pluck(:sender_type, :sender_id)).to all(eq([nil, nil]))
end

it 'processo sem numero nem compromissos (fixture antiga) não quebra: cartão com nil' do
  described_class.consultando_advbox(conversa) { resultado(:ok, processos: [{ assunto: 'X', fase: 'Justiça' }]) }
  expect(conversa.messages.activity.last.content_attributes['processo'])
    .to eq('numero' => nil, 'protocolo' => nil, 'compromisso' => nil)
end

it 'exceção no bloco: o evento vira falhou e a exceção sobe' do
  expect { described_class.consultando_advbox(conversa) { raise ArgumentError, 'x' } }.to raise_error(ArgumentError)
  expect(conversa.messages.activity.last.content_attributes['estado']).to eq('falhou')
end

it 'nada de dado pessoal ou de saúde no evento' do
  r = resultado(:ok, processos: [pericia.merge(delicado: true, frase_delicada: 'Saiu uma decisão')],
                     cliente: { id: 1, primeiro_nome: 'Maria' }, painel_url: 'https://cliente.exemplo.test')
  described_class.consultando_advbox(conversa) { r }
  json = conversa.messages.activity.last.attributes.slice('content', 'content_attributes').to_json
  expect(json).not_to include('Maria', 'exemplo.test', 'Auxílio-acidente', 'Justiça', 'Petição juntada', 'Aguardar', 'Saiu uma decisão')
end

it 'falha ao gravar o rastro não derruba a consulta' do
  allow(conversa.messages).to receive(:create!).and_raise(ActiveRecord::RecordInvalid)
  expect(described_class.consultando_advbox(conversa) { :valor }).to eq(:valor)
end

it 'não mexe em waiting_since nem em first_reply_created_at' do
  conversa.update!(waiting_since: 5.minutes.ago.round, first_reply_created_at: nil)
  expect { described_class.leu(conversa) }.not_to(change { conversa.reload.attributes.slice('waiting_since', 'first_reply_created_at') })
end
```

No `andamento_spec.rb`, em `describe 'fatos do processo'`:

```ruby
it 'leva número e protocolo do processo (para o cartão do rastro)' do
  expect(consultar(cpf: cpf).processos.first).to include(numero: '5001234-56.2025.8.24.0000', protocolo: nil)
end
```

Ruby não roda local: o vermelho e o verde destes specs são do CI do PR (Task 5). Confira a olho que cada exemplo falharia sem o módulo.

- [ ] **Step 3: Implementar**
  - Em `app/services/ramon/rastro_ia.rb`, `module Ramon::RastroIa` com `module_function`, `TIPOS`, `TEXTOS`, `leu` e `consultando_advbox`. Privados:
    - `criar(conversation, tipo, estado, chave, extra = {})` (sem `sender`);
    - `trocar(evento, estado, chave, extra = {})`, que faz `update!(content: TEXTOS.fetch(chave), content_attributes: evento.content_attributes.to_h.merge('estado' => estado, **extra))`;
    - `situacao(resultado)`: a tabela das Global Constraints;
    - `cartao(processos)`, chamado dentro do `rescue` do `trocar`.
  - O `consultando_advbox` usa `begin … ensure` para trocar mesmo com exceção; o `estado` local começa em `'falhou'`.
  - `criar` e `trocar` fazem `rescue StandardError => e` com `Rails.logger.warn("Ramon::RastroIa: #{e.class}: #{e.message}")` e devolvem nil.
  - Comentário do topo: 3 linhas. O porquê do síncrono, a ADR 0007, e "só caixa do escritório e só atendimento (quem chama garante o atendimento)".
  - `# ponytail: um cartão só por consulta; mais de um = pedir ao Eduardo`.
  - `fatos` ganha `numero: processo['numero'], protocolo: processo['protocolo']`.

- [ ] **Step 4: Lint** (os specs rodam no CI): `rubocop-vps app/services/ramon/rastro_ia.rb app/services/ramon/andamento.rb app/services/ramon/evento_inline.rb spec/services/ramon/rastro_ia_spec.rb spec/services/ramon/andamento_spec.rb` → sem ofensa.

- [ ] **Step 5: Commit**

```bash
git add app/services/ramon/rastro_ia.rb app/services/ramon/andamento.rb app/services/ramon/evento_inline.rb \
  spec/services/ramon/rastro_ia_spec.rb spec/services/ramon/andamento_spec.rb
git commit -m "feat(ia): rastro da IA síncrono com troca no lugar e cartão sem dado pessoal"
```

---

### Task 2: Ligar o rastro onde a IA de andamento já trabalha

**Files:**
- Modify: `enterprise/app/jobs/captain/conversation/response_builder_job.rb` (uma linha depois de `Current.executed_by = @assistant`, antes de `if captain_v2_enabled?`: `Ramon::RastroIa.leu(@conversation) # ramon (P17): rastro da IA na caixa do escritório`)
- Modify: `enterprise/lib/captain/tools/consulta_andamento_tool.rb` (`perform`: a linha do `consultar` passa a ser `resultado = Ramon::RastroIa.consultando_advbox(rastro_em(conversa, tool_context)) { Ramon::Andamento.consultar(@assistant.account, **busca) }`; privado `rastro_em(conversa, tool_context) = (conversa if atendimento?(tool_context&.state))`; comentário do topo + "o rastro no fio é do Ramon::RastroIa")
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha nova: `` `enterprise/app/jobs/captain/conversation/response_builder_job.rb` (`perform`) `` | `Ramon::RastroIa.leu` no início do turno | rastro "IA leu a mensagem" no fio da caixa do escritório | visual P17)
- Test: `spec/lib/captain/tools/consulta_andamento_tool_spec.rb` (2 exemplos)
- Test: `spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb` (1 exemplo em `context 'when captain_v2 is enabled'`)

**Interfaces:**
- Consumes: `Ramon::RastroIa.leu`, `Ramon::RastroIa.consultando_advbox` (Task 1); `atendimento?(state)` (privado do `BasePublicTool`, visível na subclasse).
- Produces: as atividades `tool_lida` e `tool_advbox` no fio de verdade (o que o front da Task 3 desenha).

- [ ] **Step 1: Escrever os specs**

```ruby
# consulta_andamento_tool_spec.rb (o contexto de hoje não tem source = atendimento; caixa com portaria)
it 'no atendimento da caixa do escritório, a consulta deixa o rastro com o cartão' do
  allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo.merge(numero: '5004321-18.2025.4.04.7207')]))
  tool.perform(contexto)
  msg = conversa.messages.activity.last
  expect([msg.content_attributes['ramon_event'], msg.content_attributes['estado']]).to eq(%w[tool_advbox ok])
end

it 'fora do atendimento (Copiloto, com source) não deixa rastro' do
  allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))
  copiloto = Struct.new(:state).new({ conversation: { id: conversa.id }, source: 'copiloto' })
  expect { tool.perform(copiloto) }.not_to(change { conversa.messages.activity.count })
end

# response_builder_job_spec.rb
it 'na caixa do escritório, IA leu a mensagem antes da resposta' do
  inbox.update!(portaria_enabled: true)
  described_class.perform_now(conversation, assistant)
  leu = conversation.messages.activity.find_by("content_attributes->>'ramon_event' = 'tool_lida'")
  expect(leu.id).to be < conversation.messages.outgoing.last.id
end
```

Se o `perform_now` não sair com `outgoing` nesse contexto (perfil de rascunho), use o `perfil!('base' => 'acelerada')` que o arquivo já tem. Os exemplos de hoje (`messages.count == 2`) continuam com a caixa sem portaria, então não mudam. Os exemplos de hoje do `consulta_andamento_tool_spec.rb` (portaria `true`, contexto de atendimento) passam a gravar rastro: nenhum conta mensagens, e o fixture `processo` sem `numero` é coberto pelo exemplo "fixture antiga" da Task 1.

- [ ] **Step 2: Implementar** as três edições dos Files (uma linha no job, a troca de uma linha na tool e o privado `rastro_em`) e a linha do FORK-PONTOS. No job, junto da linha: `# ponytail: retry_on (FileNotFound/BadRequest) repete o "IA leu"; raro, aceito. Idempotente por message_id se incomodar.`

- [ ] **Step 3: Lint:** `rubocop-vps enterprise/app/jobs/captain/conversation/response_builder_job.rb enterprise/lib/captain/tools/consulta_andamento_tool.rb spec/lib/captain/tools/consulta_andamento_tool_spec.rb spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb` → sem ofensa.

- [ ] **Step 4: Commit**

```bash
git add enterprise/app/jobs/captain/conversation/response_builder_job.rb enterprise/lib/captain/tools/consulta_andamento_tool.rb \
  docs/FORK-PONTOS-DE-REGISTRO.md spec/lib/captain/tools/consulta_andamento_tool_spec.rb \
  spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb
git commit -m "feat(ia): IA de andamento deixa rastro ao ler e ao consultar o ADVBOX"
```

---

### Task 3: `RastroIa.vue` — linha neutra, ícone 16, check, spinner e cartão no fio

**Files:**
- Create: `app/javascript/dashboard/components-next/message/bubbles/RastroIa.vue`
- Modify: `app/javascript/dashboard/components-next/message/bubbles/RamonEvent.vue` (import + `TIPOS_RASTRO` + `<RastroIa v-if="ehRastro" />` antes do bloco de hoje, que passa a `v-else`; o bloco de hoje, com a pele do P06, não muda)
- Modify: `app/javascript/dashboard/components-next/message/Message.vue:681` (invólucro da atividade: `:class="{ 'w-full': contentAttributes.ramonEvent }"` + comentário `<!-- FORK(ramon): w-full para o cartão do rastro chegar a 440 (P17) -->`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha do `components-next/message/Message.vue`: acrescentar "invólucro da atividade `w-full` (rastro P17)")
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js` (constantes do rastro)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json` (`RAMON.RASTRO.ADVBOX`)
- Test: `app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js` (novo `describe('rastro da IA')`; os 3 testes originais e os 4 do P06 ficam)
- Test: `app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js` (1 exemplo: o spec que já monta o `Message`)

**Interfaces:**
- Consumes:
  - `useMessageContext()` → `content`, `contentAttributes` (camelCase: `ramonEvent`, `estado`, `valor`, `processo`) e `createdAt` (segundos unix; ler com `unref`, porque no app é ref e no spec pode ser número);
  - `AvatarDaMensagem` (P06: `tipo="ia"`, `tamanho` 16; aceita `aria-hidden` na raiz);
  - `AvatarIniciais` (P01: `nome`, `tamanho` 16, `tipo` `'integracao'`; aceita `class`/`aria-hidden` na raiz);
  - `CartaoProcesso` (P11: `processo`, `variante` `'fio'|'painel'`, padrão `'painel'`: passar `'fio'`; sem margem vertical no fio);
  - de `ui.js`, `TEXTO_META` (P01).
- Produces (constantes do `ui.js`, para quem desenhar rastro depois, como o P18):
  - `EVENTO_IA = \`flex min-h-5 max-w-full items-center justify-center gap-1.5 mt-3 text-center ${TEXTO_META} text-n-slate-11\`` (nome reservado pelo P01 §Global Constraints; se o P06 já o criou, reuse e não crie outro);
  - `RASTRO_CHECK = 'i-lucide-check size-3 shrink-0 text-[rgb(var(--ramon-ia-check))]'`;
  - `RASTRO_SPINNER = 'size-3 shrink-0 rounded-full border-2 border-solid border-n-sunken border-t-n-brand animate-spin [animation-duration:var(--ramon-spin)]'`;
  - `RASTRO_ADVBOX = '!bg-n-card ring-1 ring-inset ring-n-strong !text-[9px]'`;
  - `RASTRO_CARTAO = 'w-full max-w-[440px] mx-auto mt-4 mb-1'`.
  - `RastroIa.vue` não tem props nem emits: lê o contexto (interface zero para o `RamonEvent`).

- [ ] **Step 1: Escrever os testes** (no `RamonEvent.spec.js`; o helper `mountRamonEvent` ganha `createdAt` e `content` opcionais: `provideMessageContext({ content, contentAttributes: { value: attrs }, createdAt: { value: createdAt } })`, com `content` em string como hoje e `createdAt` em ref; `global.stubs: { CartaoProcesso: true }`; relógio com `vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-07T17:05:00Z'))` no `beforeEach` do `describe` e `vi.useRealTimers()` no `afterEach`; `AGORA = 1796663100` é esse instante em segundos; importar `AvatarDaMensagem` e `AvatarIniciais`)

```js
describe('rastro da IA', () => {
  it('tool_lida: ícone da IA de 16, texto do content e check, sem iris', () => {
    const w = mountRamonEvent({ ramonEvent: 'tool_lida', estado: 'ok' }, { content: 'IA leu a mensagem', createdAt: AGORA });
    const linha = w.find('[data-testid="rastro-ia"]');
    expect(linha.text()).toContain('IA leu a mensagem');
    expect(linha.classes()).toEqual(expect.arrayContaining(['text-xs', 'leading-4', 'text-n-slate-11', 'min-h-5', 'gap-1.5', 'mt-3']));
    expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({ tipo: 'ia', tamanho: 16 });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    expect(w.html()).not.toContain('iris');
  });

  it('tool_advbox em andamento: spinner no lugar do ícone, sem check, role status', () => {
    const w = mountRamonEvent({ ramonEvent: 'tool_advbox', estado: 'andamento' }, { content: 'Consultando o ADVBOX…', createdAt: AGORA - 5 });
    expect(w.find('[data-testid="rastro-spinner"]').exists()).toBe(true);
    expect(w.findComponent(AvatarIniciais).exists()).toBe(false);
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
    expect(w.find('[data-testid="rastro-ia"]').attributes('role')).toBe('status');
  });

  it('andamento há mais de 120 s: sem spinner (worker caiu), ícone do ADVBOX, sem check', () => {
    const w = mountRamonEvent({ ramonEvent: 'tool_advbox', estado: 'andamento' }, { createdAt: AGORA - 121 });
    expect(w.find('[data-testid="rastro-spinner"]').exists()).toBe(false);
    expect(w.findComponent(AvatarIniciais).props()).toMatchObject({ tipo: 'integracao', tamanho: 16, nome: 'RAMON.RASTRO.ADVBOX' });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
  });

  it('tool_advbox ok com processo: check e CartaoProcesso do fio com o processo, até 440', () => {
    const processo = { numero: '5004321-18.2025.4.04.7207', protocolo: null,
      compromisso: { tipo: 'pericia', quando: '2027-01-12 09:00:00', formato: 'presencial' } };
    const w = mountRamonEvent({ ramonEvent: 'tool_advbox', estado: 'ok', processo }, { createdAt: AGORA });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    const cartao = w.findComponent({ name: 'CartaoProcesso' });
    expect(cartao.props('processo')).toEqual(processo);
    expect(cartao.classes()).toEqual(expect.arrayContaining(['w-full', 'max-w-[440px]', 'mx-auto', 'mt-4', 'mb-1']));
  });

  it('tool_advbox falhou: sem check e sem cartão, mesmo com processo', () => {
    const w = mountRamonEvent({ ramonEvent: 'tool_advbox', estado: 'falhou', processo: { numero: '1' } }, { createdAt: AGORA });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
    expect(w.findComponent({ name: 'CartaoProcesso' }).exists()).toBe(false);
  });

  it('tool_advbox ok sem processo (nenhum processo, cliente não encontrado): check e sem cartão', () => {
    const w = mountRamonEvent({ ramonEvent: 'tool_advbox', estado: 'ok' }, { createdAt: AGORA });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    expect(w.findComponent({ name: 'CartaoProcesso' }).exists()).toBe(false);
  });

  it('dado_guardado sem estado (contrato do P18 via EventoInline): IA, valor em mono depois do texto e check', () => {
    const w = mountRamonEvent({ ramonEvent: 'dado_guardado', valor: '12/01, 9h' }, { content: 'Guardou Próxima perícia:', createdAt: AGORA });
    const valor = w.find('[data-testid="rastro-valor"]');
    expect(valor.text()).toBe('12/01, 9h');
    expect(valor.classes()).toEqual(expect.arrayContaining(['font-mono', 'tabular-nums']));
    expect(w.findComponent(AvatarDaMensagem).props('tipo')).toBe('ia');
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
  });

  it('coach e doc_match não viram rastro', () => {
    expect(mountRamonEvent({ ramonEvent: 'coach', opcoes: [] }).find('[data-testid="rastro-ia"]').exists()).toBe(false);
    expect(mountRamonEvent({ ramonEvent: 'doc_match' }).find('[data-testid="rastro-ia"]').exists()).toBe(false);
  });
});
```

No `Message.equipe.spec.js`, com o montador que o arquivo já tem:

```js
it('atividade com ramonEvent: invólucro w-full (cartão do rastro chega a 440); atividade nativa não', () => {
  const involucro = w => w.find('.message-bubble-container > div');
  const comRastro = montar({ messageType: ATIVIDADE, content: 'IA leu a mensagem', contentAttributes: { ramonEvent: 'tool_lida' } });
  const nativa = montar({ messageType: ATIVIDADE, content: 'Reaberta' });
  expect(involucro(comRastro).classes()).toContain('w-full');
  expect(involucro(nativa).classes()).not.toContain('w-full');
});
```

(`montar` e `ATIVIDADE` já existem no arquivo, linhas 73 e 117; se o `RamonEvent` real pesar no mount, stub `{ RamonEventBubble: true }` como o arquivo faz com os outros.)

- [ ] **Step 2: Ver falhar.** `npx vitest run app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js` → os 8 novos do rastro e o do invólucro FAIL (`rastro-ia` não existe, sem `w-full`); os de hoje PASS.

- [ ] **Step 3: Implementar.**
  - `RamonEvent.vue`: `const TIPOS_RASTRO = ['tool_lida', 'tool_advbox', 'dado_guardado']; // = Ramon::RastroIa::TIPOS` e `ehRastro`.
  - `RastroIa.vue`, raiz `<div data-bubble-name="ramon-event" class="flex w-full flex-col">`. Dentro:
    - a linha `<p data-testid="rastro-ia" :class="EVENTO_IA" :role="girando ? 'status' : undefined">`;
    - nela, spinner (`data-testid="rastro-spinner"`, `:class="RASTRO_SPINNER"`, `aria-hidden="true"`) **ou** o ícone 16: `AvatarDaMensagem tipo="ia" :tamanho="16" aria-hidden="true"` para `tool_lida`/`dado_guardado`; `AvatarIniciais tipo="integracao" :tamanho="16" :nome="t('RAMON.RASTRO.ADVBOX')" :class="RASTRO_ADVBOX" aria-hidden="true"` para `tool_advbox`. Depois `<span v-dompurify-html="content" />`, depois `valor` em `<span data-testid="rastro-valor" class="font-mono tabular-nums">` e o check `<span data-testid="evento-ok" :class="RASTRO_CHECK" aria-hidden="true">` só com `estado === 'ok'`;
    - abaixo da linha, `<CartaoProcesso v-if="mostraCartao" :processo variante="fio" :class="RASTRO_CARTAO" />` (variante explícita; o padrão do P11 é `'painel'`). Teste no `RastroIa.spec.js`: `expect(w.findComponent({ name: 'CartaoProcesso' }).props('variante')).toBe('fio')`.
  - Os `computed`: `girando` = `estado === 'andamento' && Date.now() / 1000 - unref(createdAt) <= SPINNER_PRESO_S` (constante `SPINNER_PRESO_S = 120`, com `// ponytail: sem relógio reativo; quem abre a conversa depois já vê parado`) e `mostraCartao` = `tipo === 'tool_advbox' && estado === 'ok' && !!processo`. `estado` ausente conta como `'ok'`.
  - `Message.vue:681`: `<div v-if="variant === MESSAGE_VARIANTS.ACTIVITY" :class="{ 'w-full': contentAttributes.ramonEvent }">` com o comentário `FORK(ramon)` dos Files. A raiz do P06 no `RamonEvent` (`mx-auto max-w-[78%]`) continua centrada.
  - FORK-PONTOS: a linha do `Message.vue`.
  - Chave no `ramon.json`: `"RASTRO": { "ADVBOX": "ADVBOX" }`, em ordem alfabética dentro de `RAMON`, como o arquivo já faz.

- [ ] **Step 4: Verde e lint.** O mesmo `npx vitest run …` do Step 2 → PASS (os de hoje + 8 novos do rastro + 1 do invólucro), e `npx vitest run app/javascript/dashboard/components-next/message` → PASS (nada do P06 quebrou). `npx eslint app/javascript/dashboard/components-next/message/bubbles/RastroIa.vue app/javascript/dashboard/components-next/message/bubbles/RamonEvent.vue app/javascript/dashboard/components-next/message/Message.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js` → sem erro.

- [ ] **Step 5: Commit**

```bash
git add app/javascript/dashboard/components-next/message/bubbles/RastroIa.vue app/javascript/dashboard/components-next/message/bubbles/RamonEvent.vue \
  app/javascript/dashboard/components-next/message/Message.vue docs/FORK-PONTOS-DE-REGISTRO.md \
  app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js app/javascript/dashboard/i18n/locale/en/ramon.json \
  app/javascript/dashboard/components-next/message/bubbles/specs/RamonEvent.spec.js \
  app/javascript/dashboard/components-next/message/specs/Message.equipe.spec.js
git commit -m "feat(ia): rastro da IA no fio, neutro, com check, spinner e cartão do processo"
```

---

### Task 4: Story `IaConversa` e aceite contra os prints

**Files:**
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/IaConversa.story.vue`
- Harness: copie `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/` (pasta ignorada)

**Interfaces:**
- Consumes: `MessageList` real (`next/message/MessageList.vue`), no padrão de `R/pages/EquipeChat.story.vue` (store semeada com `SET_INBOXES`, `SET_ALL_CONVERSATION`, `SET_CURRENT_CHAT_WINDOW`; rota por `provide(routeLocationKey, …)`; `locale.value = 'pt_BR'`).
- Produces: story `IaConversa`, Variant **`conversa`** (o nome da sub-rota do mockup). A raiz ocupa a janela inteira (`h-screen w-full`) com o fundo do `ConversationBox.vue:101` (`bg-n-surface-1`) e o fio colado embaixo (`flex flex-col justify-end`). A largura é a da janela: 502 (1440) ou 428 (1366).

- [ ] **Step 1: Escrever a story** com a sequência do mockup. Dados fictícios: Osmar Pereira, caixa do Escritório com `portaria_enabled: true`, horas de hoje 14:04/14:05/14:07, `createdAt` do "Consultando" = agora:
  1. recebida "Teve novidade no meu processo?" 14:04;
  2. atividade `tool_lida`/`ok` "IA leu a mensagem";
  3. atividade `tool_advbox`/`ok` "Consultou o ADVBOX · andamentos do processo" com `processo` `{ numero: '5004321-18.2025.4.04.7207', protocolo: null, compromisso: { tipo: 'pericia', quando: '2027-01-12 09:00:00', formato: 'presencial' } }`;
  4. enviada pela IA (`sender_type: 'Captain::Assistant'`) "Oi, seu Osmar! Tem novidade, sim: a perícia médica foi marcada para 12/01, às 9h, na Justiça Federal de Tubarão. Quer que eu mande a lista do que levar?" 14:05, lida;
  5. atividade `dado_guardado` (sem `estado`, como o P18 vai emitir) "Guardou Próxima perícia:" com `valor: '12/01, 9h'`;
  6. recebida "Quero sim! E o da minha esposa?" 14:07;
  7. atividade `tool_advbox`/`andamento` "Consultando o ADVBOX…".

  As atividades vão com `message_type: 2` e `content_attributes` em snake_case, como a API entrega.

- [ ] **Step 2: Prints "depois"** (worktree do PR; `npx vite --config tmp/design-harness/vite.config.mjs`, porta 6180; Git Bash):

```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
OUT="C:/Users/dudsl/RAdvogados/comercial/docs/mockups/2026-12-06-liderhub-no-hub/prints/J-ia"
mkdir -p "$OUT"
foto() { # porta prefixo tema largura altura
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="C:/Users/dudsl/AppData/Local/Temp/chrome-p17" \
    --window-size=$4,$5 --virtual-time-budget=20000 \
    --screenshot="$OUT/p17-$2-$3-$4.png" "http://localhost:$1/?s=IaConversa&v=conversa&tema=$3"
}
for t in light dark; do foto 6180 depois $t 502 712; foto 6180 depois $t 428 712; done
```

- [ ] **Step 3: Recorte do mockup** na mesma região (fio da conversa a 1440: x 598, y 48, 502 × 712):
  `python -c "from PIL import Image; import sys; Image.open(sys.argv[1]).crop((598,48,1100,760)).save(sys.argv[2])" <prints>/ia-conversa-claro.png "$OUT/p17-mockup-light.png"` e o mesmo com `-escuro` → `p17-mockup-dark.png`.

- [ ] **Step 4: Aceite contra os prints** (abrir lado a lado com a ferramenta Read; medir com o DevTools do harness, sem chute). Diferença **0 px** no que o prompt fixa. Lista do prompt §6.5.1 + as medidas:
  - [ ] Sequência no fio: pergunta → "IA leu a mensagem ✓" → "Consultou o ADVBOX · andamentos do processo ✓" → cartão do processo (440, número em mono) → resposta verde com avatar petróleo, hora e ✓✓ → "Guardou Próxima perícia: 12/01, 9h ✓" → nova pergunta → "Consultando o ADVBOX…" com spinner.
  - [ ] Eventos neutros: texto 12 `slate-11` (#666 / #AAA, Computed), sem fundo, ícone 16, check #4D7C6F / #7FB3A6. Nada em iris (`grep -c iris` no HTML da linha = 0).
  - [ ] Linhas de rastro seguidas com centros a **44 px** (20 + `mb-3` do container + `mt-3` da linha), como "IA leu" (y 216) e "Consultou" (y 260) no print; da hora da bolha recebida até a 1ª linha, 28; da última linha até a bolha seguinte, 12.
  - [ ] Da linha até o cartão, **16**; do cartão até a bolha seguinte, **16** (`mb-1` + `mb-3` do container). O cartão tem 440 de largura e fica centralizado no fio de 502 (31 px de cada lado no print: x 630–1070).
  - [ ] Ícone IA 16 petróleo com raio 4; ADVBOX 16 em cartão com contorno #DCDCDC / #3A3A3A e "A" 9/600; spinner 12 com anel cinza e arco azul girando (o print congela num ângulo: conferir no navegador).
  - [ ] Valor "12/01, 9h" em Geist Mono; o resto da linha em Geist.
  - [ ] A 428: a linha longa quebra centralizada, sem corte; o cartão ocupa a largura do fio, menos o padding, sem rolagem horizontal.
  - [ ] Contraste ≥ 4,5:1 no texto da linha e no título/linha do bloco, nos dois temas (checador do DevTools).
  - Diferenças aceitas sem perguntar:
    - dado fictício;
    - os 👍/👎 da bolha (P18);
    - o selo "Rastro e cartão não existem no hub" (só no mockup);
    - a linha do bloco sem "Justiça Federal, Tubarão/SC": o local não existe no dado (P10); mostra data, hora e formato.

- [ ] **Step 5: Commit:** `git add app/javascript/dashboard/routes/dashboard/ramon/components/conversation/IaConversa.story.vue && git commit -m "test(ia): story IaConversa para os prints do rastro"`

---

### Task 5: Página comparar do pacote J, revisão, PR, smoke e deploy

**Files:**
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\J-ia\comparar.html` (+ os PNGs da Task 4 e os "antes")
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, próxima letra livre)

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: PR `feat(ia): rastro da IA na conversa` mergeado e pacote J no ar.

- [ ] **Step 1: Prints "antes"** (nunca `git checkout origin/ramon -- arquivos` com edição não commitada):

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git worktree add --detach ../ramon-hub-wt-antes-p17 origin/ramon
cd ../ramon-hub-wt-antes-p17 && npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
mkdir -p tmp/design-harness && cp ../ramon-hub-wt-p17-rastro/tmp/design-harness/* tmp/design-harness/
cp ../ramon-hub-wt-p17-rastro/app/javascript/dashboard/routes/dashboard/ramon/components/conversation/IaConversa.story.vue \
   app/javascript/dashboard/routes/dashboard/ramon/components/conversation/   # sem commit: só para fotografar
npx vite --config tmp/design-harness/vite.config.mjs --port 6181
```

Com a função `foto` da Task 4: `foto 6181 antes light 502 712` e `foto 6181 antes dark 502 712`. Antes = a linha genérica do `RamonEvent` neutro do P06 (quadrado da IA + texto + check em todo tipo): sem ícone do ADVBOX, sem spinner, sem cartão e sem o valor em mono.

- [ ] **Step 2: `comparar.html`** — uma tabela por tema (primeiro claro, depois escuro), linha `ia.html#conversa`, três colunas **antes | depois | mockup** (`p17-antes-*-502`, `p17-depois-*-502`, `p17-mockup-*`), mais uma linha só "depois" a 428 (1366). Embaixo, a lista do Step 4 da Task 4 marcada e as diferenças aceitas. Por último, a linha "Cabeçalho, caixa de resposta e painel idênticos aos da 6.2", conferida no smoke (item 4), porque são as peças do P05, P07 e P11, sem mudança aqui.

- [ ] **Step 3: Revisão do Matt.** `mattpocock-skills:code-review` contra `origin/ramon`, nos dois eixos:
  - Standards: `CLAUDE.md` do hub, `docs/regras-de-design.md` e as Global Constraints;
  - Spec: spec §10.5, §4 "Rastro da IA" e prompt §6.5.1 / §9 PR 10a.

  Corrija o que for confirmado, um commit `fix(ia): …` por correção, e rode de novo o vitest e os prints afetados.

- [ ] **Step 4: Push e PR.** `git push -u origin feat/visual-p17-rastro-ia` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). Título `feat(ia): rastro da IA na conversa`. O corpo sai com `mattpocock-skills:pr` e traz:
  - o contrato do evento (tipos, estados, `processo`, `valor`), o porquê do síncrono e do `sender` nil, e o desvio do prompt §6.5.1 (rastro pelo `Ramon::RastroIa`, não pelo `EventoInline`, que é assíncrono);
  - a única linha no Chatwoot fora do job: o `w-full` do invólucro da atividade no `Message.vue` (FORK-PONTOS);
  - o caminho do `comparar.html`;
  - o aceite marcado;
  - a decisão menor i aplicada;
  - o que fica fora (👍/👎, streaming, rascunho, emissor de "Guardou").
  - As perguntas que **não travam** este PR, em formulário, em blocos de até 4:
    1. **"Guardou …" não tem emissor:** a IA de andamento só consulta, não grava nada. Recomendação: ligar quando ela ganhar uma escrita, ou, num plano próprio, nas ferramentas `registrar_*` do Comercial, só com o **nome** do campo (como "Guardou CPF e Função na época"). Até lá, o tipo existe só no front; o P18 pode emitir pelo `EventoInline` com o contrato da Task 1.
    2. **Textos fora do mockup:** "Consultou o ADVBOX · nenhum processo", "Consultou o ADVBOX · cliente não encontrado" e "O ADVBOX não respondeu" (sem check). Confirma?
    3. **Um cartão por consulta** (o do compromisso mais próximo), como no mockup. Confirma?
    4. **"IA leu a mensagem" a cada mensagem que a IA responde no Escritório**, como no mockup. Ou só na primeira do dia?

  Termine com a linha de atribuição do Claude Code. CI 100% verde → merge (squash), no ritmo do hub. CI vermelho não mergeia. Se o classificador barrar o `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 5: Aprovação do pacote J.** Mandar ao Eduardo o caminho clicável `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\J-ia\comparar.html` e esperar o "aprovado".

- [ ] **Step 6: Smoke no consolidado.** Seção `## <próxima letra livre>. Visual LiderHub · P17: rastro da IA (PR #<n> — pacote J, sem migração)`. O roteiro vai em bloco, primeiro no claro, depois no escuro, depois do deploy e com Ctrl+Shift+R:
  1. No WhatsApp de teste do smoke BC (contato com o telefone de um cliente com processo), escrever na caixa do Escritório: "Teve novidade no meu processo?". No fio aparecem "IA leu a mensagem ✓", depois "Consultando o ADVBOX…" girando, que vira "Consultou o ADVBOX · andamentos do processo ✓" **na mesma linha** (sem duplicar), e o cartão do processo logo abaixo.
  2. A resposta da IA vem depois das linhas. As linhas não aparecem no celular do cliente.
  3. A lista de conversas: a prévia da conversa mostra a última mensagem de verdade, não "Consultou o ADVBOX". O selo de prazo e o contador de não lidas não mudam por causa do rastro.
  4. Cabeçalho, caixa de resposta e painel de cliente ADVBOX iguais aos da 6.2 (pacotes D e F): nada mudou ali.
  5. Copiloto na mesma conversa, pedindo o andamento: nenhuma linha nova no fio.
  6. Conversa do Comercial com a IA: nenhuma linha "IA leu".
  7. Uma conversa antiga com evento de documento (doc_match) ou coach: continua igual, com Confirmar/Dispensar e Usar funcionando.
  7b. Logo depois do item 1, mandar uma 2ª pergunta antes da resposta chegar ("E o da minha esposa?"): a IA responde as duas (o rastro não "rouba" a vez da 2ª).
  8. Leitura sem dado pessoal (o Eduardo roda com `!`; a saída mostra só tipo, estado e chaves):

```
! ssh root@185.194.216.67 'docker exec intranet-ramon-chatwoot-web-1 bundle exec rails runner "puts Message.where(message_type: :activity).where(\"content_attributes->>%q(ramon_event) IN (%q(tool_lida),%q(tool_advbox))\").last(5).map { |m| [m.content_attributes[%q(ramon_event)], m.content_attributes[%q(estado)], m.content_attributes.keys.sort] }.to_json"'
```

  Esperado: `estado` só `ok`/`falhou` (nenhum `andamento` antigo) e chaves só `estado`, `processo`, `ramon_event`.

- [ ] **Step 7: Deploy do pacote J** (um por pacote, depois do "aprovado" e do merge; sem migração e sem env nova). Comando para o Eduardo rodar com `!`:

```
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

  Esperado: a revisão impressa = o squash do PR. Uns 2 min depois, `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`. O worker precisa subir junto, porque o rastro sai do Sidekiq. Então o Eduardo roda o smoke do Step 6. Registre no consolidado e na memória do hub o que subiu (squash, web+worker, sem migração).

- [ ] **Step 8: Limpar** — depois do merge e do deploy: `git worktree remove --force ../ramon-hub-wt-antes-p17` (tem a story sem commit) e `git worktree remove ../ramon-hub-wt-p17-rastro`.
