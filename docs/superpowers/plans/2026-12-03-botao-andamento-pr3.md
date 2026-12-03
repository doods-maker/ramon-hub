# Botão "Andamento" (PR 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na caixa do escritório, um botão no campo de escrever busca o andamento do cliente e põe o texto pronto no editor para quem atende conferir e enviar.

**Architecture:** O texto já é determinístico desde o PR #374: `Ramon::Andamento.consultar` dá os fatos e `Ramon::Andamento::Mensagem.texto` monta as frases aprovadas. O botão reaproveita os dois sem chamar modelo (o §6 do desenho deixava aberto "reusar o copiloto ou o assistente em rascunho"; o texto pronto torna isso desnecessário, custo zero e nada inventado). Uma rota devolve o rascunho pela conversa (telefone do contato ou `customer_id` escolhido); outra busca cliente por CPF ou nome; o botão Vue insere com `BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR`.

**Tech Stack:** Rails 7.1 (RSpec, request specs), Vue 3 `<script setup>` + Vitest, i18n `ramon.json` (en + pt_BR).

**Spec:** `docs/superpowers/specs/2026-12-01-menu-andamento-escritorio-design.md` §5.5 e §7 item 3. Base: PRs #371–#375 (todos no ar).

## Global Constraints

- Só em conversa de caixa com `inboxes.portaria_enabled` (caixa do escritório); fora dela a rota responde 404 e o botão não aparece.
- Quem pode: quem já pode ver a conversa (`authorize conversa, :show?`) — Gabriela, Thais, advogada atribuída, admin.
- Voz do escritório: sem "assistente virtual", sem assinatura, sem emoji de apresentação, sem o fecho "Se quiser falar com a Recepção": `"Oi, <primeiro nome>!\n\n" + Mensagem.texto(...)`.
- Senha provisória do Painel no rascunho do botão **sempre que o cliente nunca entrou** (`Ramon::Andamento.senha_provisoria`), seja pelo telefone, seja pelo cliente escolhido na busca — decisão do Eduardo (03/12): quem atende confere pelas mensagens quem é o cliente antes de enviar. Quem já entrou → "3. Digite a sua senha" e, na voz do escritório, a última linha é **"Se esqueceu a senha, me avise que eu te mando uma nova."** (a IA segue com a regra do PR #375: senha só pelo telefone).
- Nada sai sozinho: o texto vai para o editor; a pessoa envia.
- `:sem_processo` / `:advbox_fora` → aviso curto, nada no editor. `:nao_identificado` / `:varios_clientes` (ou contato sem telefone) → abre a busca "CPF ou nome do cliente".
- Lista da busca: nome + cidade do ADVBOX, no máximo 10, só para quem atende (nunca CPF, telefone ou notes na resposta).
- Repo público: nenhum dado pessoal real em spec/fixture.
- Ruby: `rubocop-vps` antes do commit; JS/Vue: eslint; eventos custom camelCase; só classes Tailwind; textos de tela só via `ramon.json` (en + pt_BR).
- Commits: `git -c core.hooksPath=/dev/null commit` (husky quebrado no worktree), Conventional Commits, rodapé de atribuição da sessão.

## Review Focus

1. Contato sem telefone (conversa criada sem número) → tem de cair na busca, não em erro 500. (Task 2: spec "contato sem telefone".)
2. Cliente com processo em fase delicada → o rascunho traz só "saiu uma decisão no seu processo, e a advogada vai te explicar." daquele processo. (Task 1: spec "delicada".)
3. Busca com CPF formatado ("068.140.249-00") ou nome com acento/minúsculas → normalizar antes do ADVBOX; termo curto (< 3 letras) não chama o ADVBOX. (Task 1: specs de `buscar_clientes`.)
4. Clique duplo no botão / resposta lenta do ADVBOX → um pedido por vez (loading). (Task 3: vitest "não repete enquanto carrega".)
5. Conversa de caixa comercial → rota 404 e botão escondido, mesmo para admin. (Tasks 2 e 3.)

---

### Task 1: Rascunho na voz do escritório + busca de cliente

**Files:**
- Modify: `app/services/ramon/andamento/mensagem.rb`
- Modify: `app/services/ramon/andamento.rb`
- Modify: `spec/support/ramon/advbox_fake.rb` (filtro por `name`)
- Test: `spec/services/ramon/andamento/mensagem_spec.rb`, `spec/services/ramon/andamento_spec.rb`

**Interfaces:**
- Consumes: `Ramon::Andamento::Resultado` (`situacao`, `cliente: { id, primeiro_nome }`, `processos`, `painel_url`), `Mensagem.texto(processos, painel_url, senha:)`.
- Produces:
  - `Ramon::Andamento::Mensagem.rascunho(resultado, senha: nil) -> String` = `"Oi, #{primeiro_nome}!\n\n#{texto(...)}"`, com a linha `SENHA_ESQUECIDA` trocada por `SENHA_ESQUECIDA_ESCRITORIO = 'Se esqueceu a senha, me avise que eu te mando uma nova.'` (sem senha nova).
  - `Ramon::Andamento.buscar_clientes(termo, advbox: Ramon::AdvboxClient) -> Array<{ id: Integer, nome: String, cidade: String|nil }>` (máx. 10; `[]` se termo curto, 404 ou nada).
  - `Ramon::Andamento.rascunho(account, telefone: nil, customer_id: nil, advbox: Ramon::AdvboxClient) -> { situacao: 'ok'|'escolher'|'sem_processo'|'advbox_fora', texto: String|nil }` — a interface única do botão (codebase-design, 03/12): consulta, mapeia a situação (`:nao_identificado`/`:varios_clientes` ou sem telefone e sem customer_id → `'escolher'`, sem chamar o ADVBOX no último caso), gera a senha (`senha_provisoria` quando `:ok` e há `painel_url`) e monta `Mensagem.rascunho`. `texto` só no `'ok'`.

- [ ] **Step 1: Specs que falham**

```ruby
# mensagem_spec.rb
it 'rascunho na voz do escritório: nome, texto pronto, sem apresentação nem fecho' do
  r = Ramon::Andamento::Resultado.new(situacao: :ok, cliente: { id: 1, primeiro_nome: 'Maria' }, processos: [processo], painel_url: nil)
  expect(described_class.rascunho(r)).to eq("Oi, Maria!\n\n#{described_class.texto([processo], nil)}")
  expect(described_class.rascunho(r)).not_to include('assistente virtual', 'Se quiser falar com a Recepção', '😊')
end
it 'rascunho com fase delicada traz só a frase da decisão daquele processo' # processo.merge(delicado: true, o_que_esperar: nil)
it 'rascunho sem senha nova: "Se esqueceu a senha, me avise que eu te mando uma nova."' # com painel_url, senha: nil; e não inclui 'a Recepção te manda'
it 'rascunho com senha: passo 3 com a senha provisória' # senha: '482913'

# andamento_spec.rb — describe '.buscar_clientes'
# fake com clientes [{ 'id' => 1, 'name' => 'MARIA DA SILVA', 'identification' => '111.444.777-35', 'city' => 'TUBARÃO' }, ...]
it 'CPF formatado busca por identification e confere exato' # buscar_clientes('111.444.777-35', advbox:) == [{ id: 1, nome: 'MARIA DA SILVA', cidade: 'TUBARÃO' }]
it 'nome sem acento/minúsculo busca por name' # buscar_clientes('maria', advbox:) inclui id 1
it 'termo curto não chama o ADVBOX' # buscar_clientes('ma', advbox:) == [] e advbox.chamadas vazio
it '404 vira lista vazia; nunca devolve CPF, telefone ou notes' # chaves só [:id, :nome, :cidade]
it 'no máximo 10'

# andamento_spec.rb — describe '.rascunho' (fake do ADVBOX + PortalCliente reais, sem stub interno)
it 'pelo telefone: ok, "Oi, <nome>!" e senha provisória de quem nunca entrou' # create(:portal_cliente, advbox_customer_id: id, convidado_em:); texto inclui 'senha provisória:'; a senha passa a valer
it 'por customer_id: ok e também gera a senha (decisão Eduardo 03/12)'
it 'quem já entrou: sem senha nova e "Se esqueceu a senha, me avise que eu te mando uma nova."'
it 'não identificado / vários clientes: escolher, sem texto'
it 'sem telefone e sem customer_id: escolher sem chamar o ADVBOX' # advbox.chamadas vazio
it 'sem processo / ADVBOX fora: só a situação'
```

- [ ] **Step 2:** Rodar só pelo CI (sem Ruby local) — o red é conferido pela leitura; seguir.
- [ ] **Step 3: Implementar.** `rascunho` em `Mensagem`. `buscar_clientes` em `Ramon::Andamento`: 11 dígitos → `advbox.customers(identification:)` + filtro exato (reusar `por_cpf`); senão termo com ≥ 3 letras → `advbox.customers(name: termo, limit: 10)` (o ADVBOX filtra por nome parcial, sem acento na prática — `I18n.transliterate(termo)`); mapear para `{ id:, nome: c['name'], cidade: c['city'] }`, `.first(10)`; `NotFoundError` → `[]`. No fake, `casa?` aceita `params[:name]` (transliterado, contém, sem caixa).
- [ ] **Step 4:** `rubocop-vps` limpo.
- [ ] **Step 5: Commit** `feat(andamento): rascunho na voz do escritório e busca de cliente por CPF ou nome`.

### Task 2: Rotas do botão

**Files:**
- Create: `app/controllers/api/v1/accounts/ramon_andamento_controller.rb`
- Modify: `config/routes.rb` (perto de `ramon_ia_conversas`)
- Test: `spec/controllers/api/v1/accounts/ramon_andamento_controller_spec.rb` (request spec, como `ramon_ia_conversas_controller_spec.rb`)

**Interfaces:**
- Consumes: `Ramon::Andamento.rascunho(account, telefone:, customer_id:)` e `.buscar_clientes(termo)` (Task 1). O controlador só traduz HTTP: nada de consultar, senha ou texto nele.
- Produces (o `:conversation_id` é o `display_id`):
  - `GET /api/v1/accounts/:account_id/ramon_andamento/:conversation_id[?customer_id=N]` → `{ situacao: 'ok', texto: String }` | `{ situacao: 'escolher' }` | `{ situacao: 'sem_processo' }` | `{ situacao: 'advbox_fora' }`.
  - `GET /api/v1/accounts/:account_id/ramon_andamento/:conversation_id/clientes?q=termo` → `{ clientes: [{ id, nome, cidade }] }`.

- [ ] **Step 1: Specs que falham** (stubar só `Ramon::Andamento.rascunho` e `.buscar_clientes` — a lógica é testada na Task 1):

```ruby
it 'agente sem acesso à caixa: 401'
it 'caixa comercial (portaria_enabled false): 404, mesmo admin'
it 'sem customer_id: rascunho pelo telefone do contato' # rascunho(account, telefone: contato.phone_number, customer_id: nil); body == o hash devolvido
it 'com customer_id: rascunho por ele' # rascunho(account, telefone: contato.phone_number, customer_id: 1) ('1' → Integer)
it 'clientes: devolve a busca' # { 'clientes' => [{ 'id' => 1, 'nome' => 'MARIA DA SILVA', 'cidade' => 'TUBARÃO' }] }
```

- [ ] **Step 2:** (red pelo CI.)
- [ ] **Step 3: Implementar** `Api::V1::Accounts::RamonAndamentoController < Api::V1::Accounts::BaseController` com `show` e `clientes`; `before_action` acha `Current.account.conversations.find_by!(display_id:)`, `authorize conversa, :show?`, `head :not_found unless conversa.inbox.portaria_enabled?`. Rotas: `get 'ramon_andamento/:conversation_id', to: 'ramon_andamento#show'` e `get 'ramon_andamento/:conversation_id/clientes', to: 'ramon_andamento#clientes'`.
- [ ] **Step 4:** `rubocop-vps` limpo.
- [ ] **Step 5: Commit** `feat(andamento): rota do rascunho de andamento e da busca de cliente`.

### Task 3: Botão no campo de escrever

**Files:**
- Create: `app/javascript/dashboard/api/ramonAndamento.js` (padrão de `ramonIaConversas.js`: `get(conversationId, customerId)`, `clientes(conversationId, q)`)
- Create: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue`
- Modify: `app/javascript/dashboard/components/widgets/WootWriter/ReplyBottomPanel.vue` (ao lado de `BotaoSugerirHorarios`, mesma condição `!isNote && !isEditorDisabled && !equipe`)
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json` e `pt_BR/ramon.json` (bloco `RAMON.ANDAMENTO`)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js`

**Interfaces:**
- Consumes: as duas rotas da Task 2; `useMapGetter('getSelectedChat')`, `useMapGetter('inboxes/getInbox')` (`portaria_enabled`, como `ChaveManterIa.vue`); `emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, texto)`.
- Produces: componente `BotaoAndamento` (sem props).

Textos (pt_BR; en traduzido): `BOTAO` "Andamento do processo", `SEM_PROCESSO` "Não achei processo deste cliente no ADVBOX.", `ADVBOX_FORA` "O ADVBOX não respondeu. Tente de novo em instantes.", `ESCOLHER_TITULO` "Qual cliente?", `ESCOLHER_DICA` "Não achei pelo telefone. Busque pelo CPF ou nome do cliente.", `BUSCAR` "CPF ou nome do cliente", `NENHUM` "Nenhum cliente encontrado.", `ERRO` "Não consegui buscar o andamento."

- [ ] **Step 1: Vitest que falha**

```js
it('não aparece fora da caixa do escritório')            // inbox.portaria_enabled false → sem data-testid="botao-andamento"
it('ok: põe o texto no editor')                          // API.get → { situacao: 'ok', texto: 'Oi, Maria!…' } → emitter.emit(INSERT_INTO_NORMAL_EDITOR, 'Oi, Maria!…')
it('sem processo / ADVBOX fora: aviso e nada no editor') // useAlert com a chave certa; emit não chamado
it('escolher: abre a busca; escolher um cliente põe o texto do cliente escolhido') // clientes(conv, 'maria') → lista; clique → get(conv, 1) → emit
it('não repete enquanto carrega')                        // dois cliques com a 1ª promessa pendente → API.get 1 vez
```

- [ ] **Step 2:** `pnpm vitest run app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/BotaoAndamento.spec.js` → FAIL (componente não existe). Sem `node_modules` no worktree: rodar no checkout principal com o arquivo copiado ou confiar no CI.
- [ ] **Step 3: Implementar.** `NextButton` ícone `i-lucide-scale`, `slate faded sm`, tooltip `RAMON.ANDAMENTO.BOTAO`, `data-testid="botao-andamento"`, `v-if` caixa do escritório. Busca: `Dialog` de `components-next/dialog/Dialog.vue` com um input (busca a partir de 3 caracteres, com debounce de 400 ms) e a lista "nome — cidade" como botões; escolher fecha o diálogo.
- [ ] **Step 4:** eslint dos arquivos tocados limpo; vitest PASS.
- [ ] **Step 5: Commit** `feat(andamento): botão Andamento no campo de escrever da caixa do escritório`.

### Fechamento (controlador)

- `mattpocock-skills:code-review` (dois eixos) contra `origin/ramon`; corrigir; PR com `mattpocock-skills:pr`; CI 100% verde → merge + deploy (web+worker) — sem seed (o botão não depende do assistente).
- Smoke (seção nova **BC** no consolidado): na caixa #6, conversa do contato de teste com o telefone do Felix (já entrou no Painel → sem troca de senha) → botão → texto no editor; contato sem telefone → busca "smiel" → escolher → texto; caixa comercial → sem botão. Depois apagar o telefone do contato de teste.
