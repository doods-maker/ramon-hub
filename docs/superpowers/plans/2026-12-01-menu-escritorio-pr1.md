# Menu da caixa do escritório (PR 1 de 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toda conversa nova da caixa do escritório recebe o menu **Recepção / Meu processo** e é roteada pela escolha (sem IA ainda: "Meu processo" cai na Recepção com etiqueta). O PR 1 não põe `pending`; isso vem no PR 2, com o gate do `AssistenteDaConversa`.

**Architecture:** Um módulo profundo `Ramon::MenuEscritorio` (interface: `processar(message)` e `reiniciar(conversation)`) guarda toda a regra do menu; o estado vive em `conversation.additional_attributes['ramon_escritorio']`. Um listener fino o liga aos eventos `message_created`/`conversation_resolved`. A ausência nativa do Chatwoot é desligada nessa caixa e passa a sair só pelo roteamento.

**Tech Stack:** Rails (fork Chatwoot v4.15.1), RSpec, `input_select` → botões do WhatsApp Cloud (núcleo já envia e já lê `interactive_reply_id`).

**Spec:** `docs/superpowers/specs/2026-12-01-menu-andamento-escritorio-design.md` (§5.1, §7 PR 1, §8). Os PRs 2 (pacote de fatos + IA + Conferir) e 3 (botão) ganham planos próprios depois do merge deste.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (spec antes do código em cada task), `mattpocock-skills:codebase-design` (a costura é `Ramon::MenuEscritorio`; o listener não decide nada), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

## Global Constraints

- Só age em caixa com `inbox.portaria_enabled? == true` (hoje só a #6 "Escritório (teste)"); nenhuma outra caixa muda.
- Texto do menu (aprovado, sem emoji): `Olá! Aqui é o Ramon Antonio Advogados. Pra te atender mais rápido, toque na opção do seu assunto:`
- Botões: `{ title: 'Recepção', value: 'recepcao' }`, `{ title: 'Meu processo', value: 'meu_processo' }` (≤ 20 caracteres, nessa ordem: 1 e 2).
- Confirmação ao escolher Recepção dentro do horário (aprovada): `Certo! Já te passei para a nossa Recepção. Em instantes alguém te responde por aqui.`
- Fora do horário, escolher Recepção manda a mensagem de ausência da caixa (a mesma de hoje) em vez da confirmação.
- Etiqueta de "Meu processo": `andamento-ia`.
- Textos de cliente ficam em constantes Ruby do módulo (padrão do `Ramon::ReuniaoAgendamento`), não em i18n.
- Sem Ruby local: spec roda no CI. Lint Ruby com `rubocop-vps <arquivos>` antes do commit (linha ≤ 150). Conventional Commits.
- Repo público: nenhum dado pessoal em spec/código.

## Review Focus

1. **Duas mensagens seguidas do cliente** ("oi" + "bom dia" em menos de 1 s) → um único menu. Teste na Task 1 (`processar` duas vezes antes de responder → 1 menu; o lock por conversa cobre a corrida real).
2. **Resposta só com áudio/anexo** (content `nil`) depois do menu → Recepção, sem erro. Teste na Task 1.
3. **Gabriela responde antes do cliente tocar** → o menu para de agir; um "2" depois não roteia nem manda nada. Teste na Task 1.
4. **Toque no botão com título diferente do rótulo** (o WhatsApp manda o título no `content` e o id em `interactive_reply_id`) → vale o id. Teste na Task 1.
5. **Conversa resolvida que reabre** (se a caixa tiver "conversa única" ligada) → o menu volta. Teste na Task 1 (`reiniciar`).

---

### Task 1: `Ramon::MenuEscritorio` + listener

O PR 1 não põe `pending` na conversa; `pending` entra no PR 2, junto com o gate do `AssistenteDaConversa`.

**Files:**
- Create: `app/services/ramon/menu_escritorio.rb`
- Create: `app/listeners/ramon_escritorio_listener.rb`
- Modify: `app/dispatchers/async_dispatcher.rb` (incluir `RamonEscritorioListener.instance` em `listeners`, junto dos `Ramon*Listener`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha nova na tabela de arquivos novos + linha do `async_dispatcher.rb`; a do listener antigo fica riscada como está)
- Test: `spec/services/ramon/menu_escritorio_spec.rb`, `spec/listeners/ramon_escritorio_listener_spec.rb`

**Interfaces:**
- Produces:
  - `Ramon::MenuEscritorio.processar(message) -> Symbol | nil` — `:menu`, `:recepcao`, `:meu_processo` ou `nil` (não agiu).
  - `Ramon::MenuEscritorio.reiniciar(conversation) -> void` — apaga a chave de estado.
  - Constantes: `MENU`, `CONFIRMACAO_RECEPCAO`, `OPCOES`, `ETIQUETA = 'andamento-ia'`, `CHAVE = 'ramon_escritorio'`.
  - Estado em `conversation.additional_attributes['ramon_escritorio']`: `nil` → `'menu'` → `'recepcao'` | `'meu_processo'`. O PR 2 lê `'meu_processo'` para ligar a IA.

- [ ] **Step 1: Escrever o spec do módulo** (`spec/services/ramon/menu_escritorio_spec.rb`)

Setup: `inbox` com `portaria_enabled: true`; helper `incoming(content, attrs = {})` e `menus = conversation.messages.outgoing.where(content_type: 'input_select')` (como no spec antigo, `git show 'a5c0616^:spec/listeners/ramon_portaria_listener_spec.rb'`).

```ruby
it 'manda o menu na primeira mensagem' do
  expect(described_class.processar(incoming('oi'))).to eq(:menu)
  expect(menus.count).to eq(1)
  expect(menus.last.content).to eq(described_class::MENU)
  expect(menus.last.content_attributes['items'].pluck('value')).to eq(%w[recepcao meu_processo])
  expect(menus.last.content_attributes['items'].pluck('title')).to eq(['Recepção', 'Meu processo'])
end

it 'não repete o menu (duas mensagens antes de escolher)' do
  described_class.processar(incoming('oi'))
  described_class.processar(incoming('bom dia')) # texto livre = escolha (vai à Recepção no PR 1)
  expect(menus.count).to eq(1)
end

it 'Meu processo pelo id do botão: etiqueta, estado e confirmação' do
  described_class.processar(incoming('oi'))
  expect(described_class.processar(incoming('Meu processo', { interactive_reply_id: 'meu_processo' }))).to eq(:meu_processo)
  expect(conversation.reload.label_list).to include('andamento-ia')
  expect(conversation.additional_attributes['ramon_escritorio']).to eq('meu_processo')
end

it 'vale o id quando o título veio diferente' do
  described_class.processar(incoming('oi'))
  expect(described_class.processar(incoming('Outro título', { interactive_reply_id: 'recepcao' }))).to eq(:recepcao)
end

it 'casa texto digitado: "2", "meu processo", "Recepcao" sem acento, "1"' # um exemplo por entrada, resultado esperado

it 'Recepção dentro do horário manda a confirmação' do
  described_class.processar(incoming('oi'))
  described_class.processar(incoming('1'))
  expect(conversation.messages.outgoing.last.content).to eq(described_class::CONFIRMACAO_RECEPCAO)
  expect(conversation.reload.assignee).to be_nil
end

it 'Recepção fora do horário manda a ausência da caixa, não a confirmação'
# inbox.update!(working_hours_enabled: true, out_of_office_message: 'Fora do horário') + travel_to num domingo;
# última mensagem = 'Fora do horário'; nenhuma com CONFIRMACAO_RECEPCAO

it 'só áudio/anexo depois do menu vai à Recepção' do
  described_class.processar(incoming('oi'))
  expect(described_class.processar(incoming(nil))).to eq(:recepcao)
end

it 'não age com responsável' # conversation.update!(assignee: agente) → processar('oi') == nil, menus.count == 0
it 'não age depois que uma pessoa escreveu' # outgoing com sender: User, private: false → processar('2') == nil, sem nova mensagem
it 'não age em caixa sem portaria' # inbox.update!(portaria_enabled: false) → nil
it 'não age em mensagem que não é do cliente' # outgoing → nil
it 'não age depois de escolhido' # após :recepcao, processar('2') == nil
it 'reiniciar faz o menu voltar' # após :recepcao, reiniciar(conversation); processar('oi') == :menu
```

- [ ] **Step 2: Escrever o spec do listener** (`spec/listeners/ramon_escritorio_listener_spec.rb`)

```ruby
it 'message_created chama processar com a mensagem' do
  expect(Ramon::MenuEscritorio).to receive(:processar).with(message)
  listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
end

it 'conversation_resolved chama reiniciar com a conversa' do
  expect(Ramon::MenuEscritorio).to receive(:reiniciar).with(conversation)
  listener.conversation_resolved(Events::Base.new('conversation.resolved', Time.zone.now, conversation: conversation))
end
```

- [ ] **Step 3: Implementar `Ramon::MenuEscritorio`** em `app/services/ramon/menu_escritorio.rb`

`processar` faz guardas baratas fora do lock (incoming, `portaria_enabled?`) e o resto dentro de `conversation.with_lock` (relê o estado: cobre o retry do Sidekiq e duas mensagens juntas). Guardas: `assignee_id` presente, ou `messages.outgoing.where(private: false, sender_type: 'User').exists?`, ou estado já `'recepcao'`/`'meu_processo'` → `nil`. Estado `nil` → cria o menu (`message_type: :outgoing`, `content_type: 'input_select'`, `content: MENU`, `content_attributes: { items: OPCOES }`, sem sender) e grava `'menu'`. Estado `'menu'` → `opcao(message)`: `interactive_reply_id` tem prioridade; senão `content` normalizado (`I18n.transliterate(...).strip.downcase`) casa com `value`, com o título normalizado ou com `'1'`/`'2'`; qualquer outra coisa (inclusive `nil`) = `'recepcao'`. `'meu_processo'` → grava o estado, `conversation.add_labels([ETIQUETA])`, manda a confirmação. `'recepcao'` → grava o estado; se `inbox.out_of_office? && inbox.out_of_office_message.present?` → `MessageTemplates::Template::OutOfOffice.new(conversation:).perform`, senão a confirmação. Gravar o estado com `additional_attributes.merge(CHAVE => ...)` + `update!` (não pisar nas outras chaves). `reiniciar`: remove só a `CHAVE`.

- [ ] **Step 4: Implementar o listener e registrá-lo**

`RamonEscritorioListener < BaseListener`: `message_created(event)` → `Ramon::MenuEscritorio.processar(event.data[:message])`; `conversation_resolved(event)` → `Ramon::MenuEscritorio.reiniciar(event.data[:conversation])`. Incluir `RamonEscritorioListener.instance` em `AsyncDispatcher#listeners`. Atualizar `docs/FORK-PONTOS-DE-REGISTRO.md`.

- [ ] **Step 5: Lint**

Run: `rubocop-vps app/services/ramon/menu_escritorio.rb app/listeners/ramon_escritorio_listener.rb app/dispatchers/async_dispatcher.rb spec/services/ramon/menu_escritorio_spec.rb spec/listeners/ramon_escritorio_listener_spec.rb`
Expected: `no offenses detected`

- [ ] **Step 6: Commit**

```bash
git add app/services/ramon/menu_escritorio.rb app/listeners/ramon_escritorio_listener.rb app/dispatchers/async_dispatcher.rb docs/FORK-PONTOS-DE-REGISTRO.md spec/services/ramon/menu_escritorio_spec.rb spec/listeners/ramon_escritorio_listener_spec.rb
git commit -m "feat(escritorio): menu Recepção / Meu processo na caixa do escritório"
```

---

### Task 2: Ausência nativa calada na caixa do escritório

**Files:**
- Modify: `app/services/message_templates/hook_execution_service.rb` (`should_send_out_of_office_message?`: `return false if inbox.portaria_enabled?` com comentário `# ramon:` apontando o `Ramon::MenuEscritorio`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (linha do arquivo de núcleo)
- Test: `spec/services/message_templates/hook_execution_service_spec.rb` (no bloco de out of office, perto da linha 135)

**Interfaces:**
- Consumes: nada da Task 1 (independente); o par enterprise (`Enterprise::MessageTemplates::HookExecutionService#should_send_out_of_office_message?`) chama `super`, então herda sem mudança.

- [ ] **Step 1: Escrever o teste**

```ruby
it 'não manda a ausência nativa em caixa do escritório (sai pelo menu)' do
  conversation.inbox.update(working_hours_enabled: true, out_of_office_message: 'We are out of office', portaria_enabled: true)
  # mesmo arranjo do exemplo de out of office existente (domingo / fora do horário)
  expect(MessageTemplates::Template::OutOfOffice).not_to receive(:new)
  described_class.new(message: message).perform
end
```

- [ ] **Step 2: Implementar a guarda** (uma linha, ver Files)

- [ ] **Step 3: Lint**

Run: `rubocop-vps app/services/message_templates/hook_execution_service.rb spec/services/message_templates/hook_execution_service_spec.rb`
Expected: `no offenses detected`

- [ ] **Step 4: Commit**

```bash
git add app/services/message_templates/hook_execution_service.rb spec/services/message_templates/hook_execution_service_spec.rb docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(escritorio): ausência nativa só pelo menu na caixa do escritório"
```

---

### Task 3: Desenho, smoke e PR

**Files:**
- Add: `docs/superpowers/specs/2026-12-01-menu-andamento-escritorio-design.md` (já escrito e aprovado; entra neste PR) e este plano
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` — seção nova **"BA. Menu da caixa do escritório (PR 1)"**

- [ ] **Step 1: Commit dos docs**

```bash
git add docs/superpowers/specs/2026-12-01-menu-andamento-escritorio-design.md docs/superpowers/plans/2026-12-01-menu-escritorio-pr1.md
git commit -m "docs(escritorio): desenho do menu + andamento pela IA e plano do PR 1"
```

- [ ] **Step 2: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon` (Standards + Spec contra o desenho §5.1/§7). Corrigir o que for confirmado.

- [ ] **Step 3: Push e PR** — `git push -u origin feat/menu-andamento-escritorio`; corpo com `mattpocock-skills:pr` (Eduardo roda `gh pr create --body-file` se o classificador barrar). CI 100% verde.

- [ ] **Step 4: Escrever o smoke BA** no consolidado (caixa #6, cliente simulado pela public API, identificador `JKBQRz1WaV2vWjkZZ1FLjbcg`):
  a. "oi" → menu com Recepção e Meu processo; b. "2" → etiqueta `andamento-ia` + confirmação; c. conversa nova, "1" → confirmação; d. conversa nova, "quero falar com a Dra. Brenda" → Recepção; e. Gabriela responde antes da escolha → "2" não faz nada; f. fora do horário (depois das 18h) "1" → ausência, sem confirmação; g. caixas comerciais (Teste #1): nada mudou, ausência nativa continua.

- [ ] **Step 5: Merge e deploy** — merge com o OK do Eduardo + CI verde (o classificador pede OK a cada merge); deploy web+worker sem migração, conferir a label da imagem e `/app/login` 200.
