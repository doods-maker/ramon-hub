# Andamento pela IA na caixa do escritório (PR 2 de 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quem toca "Meu processo" (ou escreve/manda áudio em vez de tocar) na caixa do escritório é atendido pela IA de andamento, que consulta o ADVBOX pelo telefone do contato e responde fase, último acontecimento, o que esperar, perícia e link do Painel; a conversa fica Pendente ("Conferir andamento") até a Recepção resolver, e volta para a triagem quando a IA passa ou uma pessoa escreve.

**Architecture:** Um módulo profundo `Ramon::Andamento.consultar` monta o **pacote de fatos** (só dados, sem texto ao cliente) com o ADVBOX como único adapter (fake em memória nos specs). A `ConsultaAndamentoTool` passa a usá-lo por dentro e o serializa para a IA. A IA entra só pela costura que já existe, `Captain::AssistenteDaConversa.para`, que na caixa do escritório devolve o assistente "Andamento do escritório" apenas para conversa marcada `meu_processo` e sem responsável. `Ramon::MenuEscritorio` continua dono do estado da conversa: liga a IA (status `pending` + agenda a resposta) e a desliga (passar para a Recepção).

**Tech Stack:** Rails (fork Chatwoot v4.15.1), RSpec, Captain (enterprise: specs com `if: ChatwootApp.enterprise?`), Sidekiq-cron.

**Spec:** `docs/superpowers/specs/2026-12-01-menu-andamento-escritorio-design.md` (§5.1–§5.4, §7 PR 2, §8). PR 1 no ar (#370, `0d24745`): `app/services/ramon/menu_escritorio.rb`, `app/listeners/ramon_escritorio_listener.rb`. O PR 3 (botão) ganha plano próprio depois.

**Regra de engenharia (Eduardo):** skills do Matt neste PR — `mattpocock-skills:tdd` (spec antes do código em cada task), `mattpocock-skills:codebase-design` (as costuras são `Ramon::Andamento` e `Captain::AssistenteDaConversa`; o listener e a tool não decidem regra de fato), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica), `mattpocock-skills:pr` no corpo do PR.

## Fatos levantados (01/12, não redescobrir)

- **ADVBOX `/customers?phone=`** (leitura real 01/12): aceita só dígitos e é **tolerante** — casa `48984026966`, `5548984026966` e `4884026966` (sem o 9) com o cadastro `(48) 98402-6966`; sem DDD não casa. Nada encontrado = **HTTP 404**, que o `Ramon::AdvboxClient.get` levanta como `NotFoundError` (subclasse de `UnavailableError`). Telefone mora em `cellphone` e às vezes em `phone`. O cadastro traz `notes` com senha: **nunca** sai do módulo.
- O 404 da busca por CPF hoje vira "AdvBox não respondeu" na tool (bug): o módulo novo trata `NotFoundError` como "não achou".
- A caixa do escritório **não tem** `CaptainInbox`. Consequências que este PR trata: `inbox.captain_active?` é falso (o hook faria handoff na hora) e o `Captain::InboxPendingConversationsResolutionJob` **não** roda nela (Pendente não se encerra sozinho — bom, é o §5.4).
- `Ramon::PerfilIa#estado` devolve `:fechado` (rascunho) para lead ganho e `segura` põe rascunho fora do horário se a permissão for `r`: o assistente de andamento tem de sair direto (§5.3).
- `Captain::Tools::HandoffTool` grava o motivo como nota privada e chama `conversation.bot_handoff!` (evento `conversation.bot_handoff`) + ausência fora do horário (Q29 já atendido).
- `Notification#push_message_title` de `ramon_fluxo_*` usa `primary_actor.name` — `Conversation` não tem `name`. O sino do front (`SinoNotificacoes.vue`) já abre notificação com `primary_actor_type == 'Conversation'`.
- Assistente se identifica pelo `name` no seed (`db/seeds/ramon/inteligencia/assistentes.yml`, `rake ramon:inteligencia:seed[2]`); tools entram pelas instruções `[Rótulo](tool://id)`. Análogo existente: assistente da etapa Documentos (por etapa, não por caixa).

## Global Constraints

- Só age em caixa com `inbox.portaria_enabled? == true` (hoje só a #6 "Escritório (teste)"). Caixas comerciais: a consulta continua **só por CPF** (ADR 0008); telefone só na caixa do escritório.
- Nome do assistente (identidade do seed e do gate): `Andamento do escritório`. Modelo: o mesmo do Atendimento (Claude Haiku 4.5).
- Estado da conversa: `additional_attributes['ramon_escritorio']` ∈ `nil | 'menu' | 'recepcao' | 'meu_processo'` (PR 1). Etiqueta da IA: `andamento-ia`.
- "Conferir andamento" = conversas **Pendentes** da caixa do escritório (sem etiqueta nova, sem lista nova no código).
- Fases delicadas = `delicada: true` no V2 (`config/ramon/portal_etapas_v2.yml`); vale **só a fase atual**.
- Nunca prazo, valor, data de pagamento ou resultado de decisão; nunca data/fase que não veio do ADVBOX; nunca nome/processo de outro cliente; CPF não é gravado (nem em log, nem em Execuções).
- Sem chave de liga nova: **o assistente existir é a chave**. Sem o assistente (seed não rodado, ou CI sem enterprise), o menu se comporta exatamente como o PR 1.
- Texto que fala com cliente (instruções e `handoff_message` do assistente) é gate do Eduardo: o seed entra no PR como **rascunho marcado** e só roda em produção depois do "aprovado".
- Sem Ruby local: spec roda no CI. Lint Ruby com `rubocop-vps <arquivos>` antes do commit (linha ≤ 150). Conventional Commits. Commit com `git -c core.hooksPath=/dev/null commit` (husky quebrado na worktree; só Ruby/YAML/MD neste PR).
- Spec que cria `Conversation` e depois trava/relê: lembrar do `display_id` sujo (lição do PR 1 → `reload` antes de `with_lock`).
- Repo público: nenhum dado pessoal em spec/código/log (telefones e CPFs de spec são inventados).

## Review Focus

1. **Telefone compartilhado** (dois cadastros no ADVBOX com o mesmo celular, ex.: mãe e filho) → `:varios_clientes`, sem nome nenhum no resultado; a IA pede o CPF. Teste na Task 1.
2. **Casamento parcial do ADVBOX** (filtro devolve um cadastro cujo número normalizado é outro) → descartado; sobrando nenhum, `:nao_identificado`. Teste na Task 1.
3. **Processo que já passou de uma decisão** (marco "sentença" antigo, fase atual não delicada) → `delicado: false` e o último marco aparece como "Saiu uma decisão", nunca o resultado. Teste na Task 1.
4. **Pessoa escreve na conversa Pendente** (Gabriela ou eco do app do WhatsApp) → a IA para de vez, a conversa vai para `open`, sai a etiqueta; a mensagem seguinte do cliente não chama a IA. Teste na Task 4.
5. **Cliente sem lead ou com lead ganho, fora do horário** → a resposta da IA de andamento sai direto (não vira rascunho). Teste na Task 3.

---

### Task 1: `Ramon::Andamento` — o pacote de fatos

**Files:**
- Create: `app/services/ramon/andamento.rb`
- Create: `spec/support/ramon/advbox_fake.rb` (fake em memória do ADVBOX, carregado pelo `rails_helper` como os demais de `spec/support`)
- Test: `spec/services/ramon/andamento_spec.rb`

**Interfaces:**
- Consumes: `Ramon::AdvboxClient.customers(params)`, `.customer(id)`, `.lawsuits(params)`, `.movements(id, limit:)`, `.posts(params)`; `Ramon::PortalTexto` (`etapa_real`, `fase_de`, `marcos`, `achado_do_tribunal`, `identificacao`, `normalizar`, `V2`); `Ramon::PortalSyncService` (`agenda`, `aberta?`, `LIMITE_*`, `TAREFA_SOLICITAR`); `account.portal_clientes`.
- Produces:
  - `Ramon::Andamento.consultar(account, telefone: nil, cpf: nil, customer_id: nil, advbox: Ramon::AdvboxClient) -> Ramon::Andamento::Resultado` (exatamente um dos três identificadores; prioridade `customer_id` > `cpf` > `telefone`).
  - `Ramon::Andamento::Resultado = Data.define(:situacao, :cliente, :processos, :painel_url)`; `situacao` ∈ `:ok | :nao_identificado | :varios_clientes | :sem_processo | :advbox_fora`; `cliente` = `{ id:, primeiro_nome: }` só em `:ok`; `processos` = lista de `{ assunto:, fase:, fase_desde:, delicado:, ultimo_marco: { titulo:, data: } | nil, o_que_esperar:, compromissos: [{ tipo: 'pericia'|'audiencia', quando:, formato: }] }`; `painel_url` = String | nil.
  - `Ramon::Andamento.mesmo_telefone?(a, b) -> Boolean` (público: o PR 3 e os specs usam).

Regras que o código e os specs fixam (spec §5.2, com duas decisões minhas marcadas):
- **Telefone canônico** = só dígitos; tira `55` à frente quando sobram 12+ dígitos; com 11 dígitos e o 3º dígito `9`, tira esse 9 → DDD + 8. `mesmo_telefone?` compara os canônicos. Consulta ao ADVBOX com o número **sem** o 55 (`customers(phone: ...)`), e só vale cadastro cujo `cellphone` **ou** `phone` tenha o mesmo canônico. Número com menos de 10 dígitos canônicos (sem DDD) → `:nao_identificado` sem chamar o ADVBOX.
- **CPF**: 11 dígitos e igualdade exata com `identification` (mesma regra da tool hoje). `customer_id`: `advbox.customer(id)`.
- **Vários** cadastros válidos para o telefone → `:varios_clientes` (resultado sem `cliente`, sem `processos`).
- `NotFoundError` em busca de cliente → `:nao_identificado`; em `lawsuits` → `:sem_processo`; qualquer outro `UnavailableError`/`RequestError` → `:advbox_fora`.
- **Processo**: o mesmo espelho que a tool monta hoje (`numero, protocolo, tipo, etapa, fase, andamentos, tribunal, agenda, docs_pendentes`) — o código sai da tool para cá. `fase` = `V2['fases']` nome da `fase_de(etapa_real, step)` (sem fase → `'documentos'`); `o_que_esperar` = `V2['etapas'][etapa_real]['o_que_esperar']` ou `V2['padrao']['o_que_esperar']` (etapa interna também cai no padrão); `delicado` = `V2['etapas'][etapa_real]['delicada'] == true`; `fase_desde` = data do achado do tribunal quando a etapa veio dele, senão `nil`; `assunto` = `identificacao(processo).first`.
- **Último marco** = o mais recente de `marcos(andamentos)`; marco `delicada` vira `titulo: 'Saiu uma decisão'` (a data fica).
- **Compromissos** *(decisão minha: o spec diz `pericia`, mas a tool já mostra audiência desde 20/10 — trocar por só perícia tiraria isso das caixas comerciais)* = `PortalSyncService.agenda(tarefas)` mapeado para símbolos.
- **Limite de 3 falhas/hora** *(decisão minha: o spec põe `:limite` no módulo)* fica na tool, que é quem conhece a conversa; o módulo não usa Redis.
- **Painel**: `account.portal_clientes.find_by(cpf:)` com `convidado_em` e não `suspenso?` → `ENV.fetch('PORTAL_URL', "#{ENV.fetch('FRONTEND_URL', nil)}/cliente")`; senão `nil`.
- **primeiro_nome**: primeira palavra do `name`, capitalizada (`'ADEMIR DA LUZ'` → `'Ademir'`).

- [ ] **Step 1: Escrever o fake e o spec (vermelho)**

`Ramon::AdvboxFake.new(clientes: [...], processos: { cpf => [lawsuit] }, andamentos: { id => [...] }, tarefas: { id => [...] }, fora: false)` responde `customers(phone:|identification:)` com o filtro **tolerante** (casa pelo canônico **ou** por sufixo de 8 dígitos, para simular o parcial) e levanta `Ramon::AdvboxClient::NotFoundError` quando a lista dá vazia; `fora: true` levanta `UnavailableError` em tudo.

```ruby
RSpec.describe Ramon::Andamento do
  let(:account) { create(:account) }
  let(:joao) { { 'id' => 1, 'name' => 'JOAO DA SILVA', 'identification' => '111.444.777-35', 'cellphone' => '(48) 99999-0001' } }

  it 'identifica pelo telefone do WhatsApp com 55 e com o 9' # telefone: '+5548999990001' → :ok, cliente { id: 1, primeiro_nome: 'Joao' }
  it 'identifica número antigo sem o 9'                       # telefone: '554899990001' → :ok
  it 'acha pelo campo phone quando cellphone está vazio'
  it 'descarta casamento parcial do ADVBOX'                  # cadastro (48) 98888-0001 devolvido pelo filtro → :nao_identificado
  it 'telefone compartilhado: varios_clientes, sem nome'     # dois cadastros válidos → situacao :varios_clientes, cliente nil, processos []
  it 'sem DDD não chama o ADVBOX'                            # telefone: '99990001' → :nao_identificado e fake sem chamadas
  it 'CPF exige igualdade exata'                             # cpf parcial devolvido pelo filtro → :nao_identificado
  it '404 na busca de cliente é nao_identificado, não advbox_fora'
  it 'sem processo'                                          # lawsuits 404 ou [] → :sem_processo
  it 'ADVBOX fora'                                           # fora: true → :advbox_fora
  it 'monta fase, o que esperar V2, delicado e fase_desde'   # andamento "Sentença proferida" recente → delicado true
  it 'decisão antiga com fase atual não delicada'            # sentença em 01/03 + "trânsito/cumprimento" depois → delicado false, ultimo_marco titulo 'Saiu uma decisão'
  it 'perícia agendada vira compromisso com data, hora e formato'
  it 'painel_url só para cliente convidado e não suspenso'
  it 'customer_id busca pelo cadastro'
  it 'nunca expõe notes, CPF ou telefone no resultado'       # Resultado#to_h.to_s não contém 'Senha', o CPF nem o celular
end
```

Valores exatos dos andamentos: use títulos que os regex do V2 casam (veja `tribunal:`/`marcos:` em `portal_etapas_v2.yml`, ex.: `'Sentença proferida'`, `'Juntada de laudo pericial'`); a perícia é tarefa `task: 'PERICIA AGENDADA'`, `date` futura, `notes: 'PRESENCIAL'`.

- [ ] **Step 2: `rubocop-vps` no spec e commit do vermelho não é necessário** — sem Ruby local, o vermelho/verde é provado no CI do PR; escreva o código em seguida.

- [ ] **Step 3: Implementar `Ramon::Andamento`** (module_function; `Resultado` com `Data.define`; métodos privados para canônico, identificação, espelho do processo e fatos). Comentário de cabeçalho no padrão do repo citando spec §5.2 e as duas decisões.

- [ ] **Step 4: Lint** — `rubocop-vps app/services/ramon/andamento.rb spec/services/ramon/andamento_spec.rb spec/support/ramon/advbox_fake.rb` → `no offenses`.

- [ ] **Step 5: Commit** — `feat(andamento): pacote de fatos Ramon::Andamento (telefone, CPF, V2, perícia)`

---

### Task 2: `ConsultaAndamentoTool` por dentro do `Ramon::Andamento`

**Files:**
- Modify: `enterprise/lib/captain/tools/consulta_andamento_tool.rb`
- Modify: `config/agents/tools.yml` (descrição da `consulta_andamento`: "CPF nas caixas comerciais; na caixa do escritório, sem CPF usa o telefone do contato")
- Test: `spec/lib/captain/tools/consulta_andamento_tool_spec.rb` (`if: ChatwootApp.enterprise?`)

**Interfaces:**
- Consumes: `Ramon::Andamento.consultar` (Task 1), `Ramon::AdvboxFake`.
- Produces: tool `consulta_andamento` com `param :cpf, required: false`; `perform(tool_context, cpf: nil) -> String` (fatos para a IA, nunca texto pronto ao cliente).

Regras:
- `cpf` em branco: na caixa do escritório (`conversation.inbox.portaria_enabled?`) consulta por `telefone: conversation.contact.phone_number`; fora dela devolve `'Peca o CPF com simpatia antes de consultar.'` sem chamar o ADVBOX.
- Mapa de saída (constantes ASCII como as de hoje): `:nao_identificado`/`:varios_clientes` **pelo telefone** → `PEDIR_CPF = 'NAO ACHEI PELO TELEFONE: peca o CPF com simpatia, explicando que e so para localizar o cadastro.'` (não conta falha); pelo CPF → a contagem de hoje (`CONFERIR` na 1ª, `NAO_CONFERIU` da 2ª em diante; `LIMITE` com 3 em 1h); `:sem_processo` → `SEM_PROCESSO`; `:advbox_fora` → `ADVBOX_FORA`.
- `:ok` → `"Conferiu. Cliente: <primeiro_nome>.\n"` + uma linha por processo: `- <assunto>: fase <fase>[ desde <dd/mm/aaaa>]. Ultimo acontecimento: <titulo> em <dd/mm/aaaa>. O que esperar: <o_que_esperar>[ Compromisso: Pericia|Audiencia em <dd/mm/aaaa>[ as <H>h[MM]][ (<formato>)].][ DECISAO: fase delicada - nao conte o resultado; diga que saiu uma decisao e que a advogada vai explicar, e passe para humano.]` + linha do Painel (`Painel do Cliente (...): <url>` ou `SEM_PAINEL`). Formato de hora = o de hoje (`compromissos`).
- `marcar_cliente` (lead → Perdido "Já é cliente") e `registrar_execucao` com `[oculto]` continuam.
- Remover da tool o código que foi para o módulo (busca, espelho, `pedidos`, `painel`).

- [ ] **Step 1: Spec (vermelho)** — com `allow(Ramon::Andamento).to receive(:consultar)` devolvendo `Resultado`s fixos (a tool não testa ADVBOX de novo):
  - `'caixa do escritório sem CPF consulta pelo telefone do contato'` (espera `consultar(account, telefone: contato.phone_number)`);
  - `'caixa comercial sem CPF pede o CPF e não consulta'`;
  - `'não achou pelo telefone pede CPF sem contar falha'` (Redis da chave de falhas segue nil);
  - `'CPF que não confere: CONFERIR, depois NAO_CONFERIU, depois LIMITE'`;
  - `'ok lista fase, desde, último acontecimento, o que esperar, perícia e painel'` (string contém `'fase '`, `'desde 12/11/2026'`, `'Pericia em 15/12/2026 as 14h'`, `'(presencial)'`);
  - `'fase delicada leva a instrução DECISAO'`;
  - `'não grava o CPF na execução'` (params registrados = `{ 'cpf' => '[oculto]' }`).
- [ ] **Step 2: Implementar.**
- [ ] **Step 3: Lint** (`rubocop-vps` nos dois .rb).
- [ ] **Step 4: Commit** — `refactor(andamento): ConsultaAndamentoTool usa Ramon::Andamento; telefone só na caixa do escritório`

---

### Task 3: Gate da IA — `AssistenteDaConversa`, hook e Perfil

**Files:**
- Modify: `app/services/captain/assistente_da_conversa.rb`
- Modify: `app/services/ramon/menu_escritorio.rb` (só `NOME_ASSISTENTE`, `andamento?(conversation)` e `assistente_de_andamento(conversation)`)
- Modify: `enterprise/app/services/enterprise/message_templates/hook_execution_service.rb` (`return perform_handoff unless inbox.captain_active?`)
- Modify: `app/services/ramon/perfil_ia.rb` (`estado` e `segura`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (hook enterprise)
- Test: `spec/services/captain/assistente_da_conversa_spec.rb`, `spec/services/ramon/perfil_ia_spec.rb`, `spec/services/message_templates/hook_execution_service_spec.rb` (casos novos com `if: ChatwootApp.enterprise?`)

**Interfaces:**
- Produces:
  - `Ramon::MenuEscritorio::NOME_ASSISTENTE = 'Andamento do escritório'`.
  - `Ramon::MenuEscritorio.andamento?(conversation) -> Boolean` = caixa do escritório **e** estado `'meu_processo'` **e** `assignee_id` nil.
  - `Ramon::MenuEscritorio.assistente_de_andamento(conversation) -> Captain::Assistant | nil` = `account.try(:captain_assistants)&.find_by(name: NOME_ASSISTENTE)` (sem condição; quem decide é `andamento?`).
  - `Captain::AssistenteDaConversa.para(conversation)`: caixa com `portaria_enabled?` → `assistente_de_andamento` **se** `andamento?`, senão `nil` (mesmo que a caixa tenha assistente próprio); demais caixas = como hoje.

Regras:
- **Hook:** trocar `inbox.captain_active?` por "há assistente para esta conversa **e** respostas disponíveis na conta" (`assistente.present? && account.usage_limits[:captain][:responses][:current_available].positive?`). Comentário `# ramon:` explicando que a caixa do escritório não tem `CaptainInbox`.
- **Perfil:** em `estado`, depois da linha da pausa: `return :sozinha if Ramon::MenuEscritorio.andamento?(@conversa)` (antes de `:fechado`); em `segura`, a regra de fora do horário não vale quando `perfil.estado == :sozinha` por andamento (24h, §5.1). Pausa manual da conversa continua valendo. `@conversa` nil (Testar) → falso.

- [ ] **Step 1: Specs (vermelho)**
  - `AssistenteDaConversa`: `'caixa do escritório devolve o assistente de andamento só na conversa meu_processo sem responsável'`, `'nil com responsável'`, `'nil no estado menu/recepcao'`, `'nil sem o assistente criado'`, `'caixa do escritório nunca usa assistente da caixa'` (enterprise para os que criam assistente).
  - `PerfilIa`: `'andamento do escritório sai direto com lead ganho'` (`decidir_turno` → `:envia`), `'e fora do horário mesmo com permissão rascunho'`, `'pausa manual ainda segura'`.
  - Hook (enterprise): `'conversa pending de andamento agenda a resposta, não faz handoff'` (espera `Captain::Conversation::ResponseBuilderJob` enfileirado e conversa ainda `pending`).
- [ ] **Step 2: Implementar.**
- [ ] **Step 3: Lint** nos arquivos tocados.
- [ ] **Step 4: Commit** — `feat(andamento): gate da IA de andamento na caixa do escritório`

---

### Task 4: Menu liga e desliga a IA

**Files:**
- Modify: `app/services/ramon/menu_escritorio.rb`
- Modify: `app/listeners/ramon_escritorio_listener.rb` (novo `conversation_bot_handoff(event)` → `Ramon::MenuEscritorio.para_recepcao(event.data[:conversation])`)
- Test: `spec/services/ramon/menu_escritorio_spec.rb`, `spec/listeners/ramon_escritorio_listener_spec.rb`

**Interfaces:**
- Consumes: `assistente_de_andamento`, `andamento?` (Task 3); `Captain::Conversation::ResponseBuilderJob.set(wait:).perform_later(conversation, assistente, message_id)` (enterprise; só chamado com assistente presente).
- Produces: `Ramon::MenuEscritorio.para_recepcao(conversation) -> Boolean` (true se desligou a IA).

Regras:
- `escolher`: botão/"2"/rótulo **Meu processo** ou **texto/áudio que não casa** com nenhuma opção → `ligar_ia(conversation, message)`. Com assistente: grava `'meu_processo'`, etiqueta `andamento-ia`, `conversation.pending!`, agenda a resposta para essa mensagem (`wait: 5.seconds` se a mensagem tem anexo, senão 0 — mesmo `ATRASO_ANEXO` do hook) e **não** manda confirmação nem ausência. Sem assistente: comportamento do PR 1 (Meu processo → etiqueta + `avisar_recepcao`; texto livre → `'recepcao'`).
- Recepção (botão/"1"/rótulo) = PR 1, sem mudança.
- `processar` passa a olhar também mensagem **de saída**: mensagem não privada, `human_response?` (cobre agente e eco do app), em conversa no estado `'meu_processo'` → `para_recepcao`. Mensagem da própria IA (`sender` `Captain::Assistant`) não conta.
- `para_recepcao(conversation)`: só se o estado é `'meu_processo'` (senão `false`) → grava `'recepcao'`, remove a etiqueta `andamento-ia`, `open!` se `pending?`. Não manda mensagem (a da IA/handoff já saiu; pessoa escrevendo dispensa).
- `reiniciar` (resolvida) = PR 1; o estado `'recepcao'` gravado aqui também é zerado por ele.

- [ ] **Step 1: Specs (vermelho)** — reaproveitar os helpers do spec do PR 1; assistente criado com `create(:captain_assistant, account:, name: 'Andamento do escritório')` nos casos enterprise:
  - `'Meu processo com assistente: pending, etiqueta, agenda a IA e nada de confirmação'` (enterprise; `have_enqueued_job(Captain::Conversation::ResponseBuilderJob)`);
  - `'texto livre com assistente vai para a IA'` (enterprise; `"quero saber da minha perícia"` → `'meu_processo'`);
  - `'áudio sem texto com assistente vai para a IA com espera do anexo'` (enterprise);
  - `'sem assistente, Meu processo e texto livre seguem o PR 1'` (os specs do PR 1 continuam verdes como estão);
  - `'pessoa escreve na conversa de andamento: recepcao, sem etiqueta, open'`;
  - `'eco do app do WhatsApp também desliga'`;
  - `'mensagem da IA não desliga'`;
  - `'handoff da IA desliga (para_recepcao)'` e `'para_recepcao fora de meu_processo não faz nada'`;
  - listener: `'conversation_bot_handoff delega para para_recepcao'`.
- [ ] **Step 2: Implementar.**
- [ ] **Step 3: Lint.**
- [ ] **Step 4: Commit** — `feat(escritorio): Meu processo e texto livre ligam a IA de andamento; pessoa/handoff desligam`

---

### Task 5: Seed do assistente "Andamento do escritório" (texto em rascunho)

**Files:**
- Modify: `db/seeds/ramon/inteligencia/assistentes.yml` (assistente novo, no fim)
- Test: `spec/lib/tasks/rake/task_ramon_inteligencia_spec.rb` (acrescentar `'semeia o assistente Andamento do escritório com a tool consulta_andamento e o handoff'`)

**Interfaces:**
- Consumes: tool `consulta_andamento` (Task 2), handoff nativo.
- Produces: assistente `name: Andamento do escritório` com uma skill "Andamento do processo" que referencia `[Consulta de andamento](tool://consulta_andamento)`.

Conteúdo (comentário no yml: `# RASCUNHO — aguarda aprovado do Eduardo; não rodar o seed em produção antes`):
- `config.handoff_message`: `Certo! Vou te passar para a nossa Recepção, que continua o atendimento por aqui.` *(proposta minha: serve dentro e fora do horário, porque fora dele a ausência sai logo depois)*.
- `response_guidelines` = as regras do §5.3, uma por linha: apresentar-se como "assistente virtual do Ramon Antonio Advogados" só na primeira resposta e fechar com "Se quiser falar com a Recepção, é só me dizer."; um bloco curto por processo pelo assunto; emojis com moderação; tom "médico de confiança"; **os fatos vêm só da Consulta de andamento**; nunca prazo (explicar do que depende e que o escritório avisa a cada avanço); `DECISAO` no resultado → "saiu uma decisão no seu processo, a advogada vai te explicar" e passar para humano com nota; perícia → data, hora, formato e "a equipe confirma o local com você"; valor, pagamento, "quando recebo", documento ou outro assunto → passar para humano com nota-resumo (o que perguntou e o que já foi respondido); nunca repetir CPF; CPF não conferiu 2× → humano.
- Skill "Andamento do processo": consultar primeiro **sem** CPF (o telefone do contato); `NAO ACHEI PELO TELEFONE` → pedir o CPF; montar a resposta no formato do exemplo aprovado (Q22, copiar o exemplo do spec §5.3 como referência de forma, sem os dados).

- [ ] **Step 1: Spec do seed (vermelho)**, **Step 2: yml**, **Step 3: Lint** (`rubocop-vps` no spec), **Step 4: Commit** — `feat(andamento): seed do assistente Andamento do escritório (textos em rascunho)`

---

### Task 6: Aviso de 24h sem conferir

**Files:**
- Create: `app/jobs/ramon/escritorio_conferir_aviso_job.rb`
- Modify: `config/schedule.yml` (`ramon_escritorio_conferir_aviso_job`, `cron: '0 * * * *'`, fila `low`)
- Modify: `app/models/notification.rb` (no ramo `ramon_fluxo_`/…: `name: primary_actor.try(:name) || primary_actor.try(:contact)&.name`) + `docs/FORK-PONTOS-DE-REGISTRO.md`
- Test: `spec/jobs/ramon/escritorio_conferir_aviso_job_spec.rb`, caso novo em `spec/models/notification_spec.rb` (criar o arquivo se não existir)

**Interfaces:**
- Produces: `Ramon::EscritorioConferirAvisoJob#perform` (sem argumentos).

Regras:
- Para cada caixa `portaria_enabled`: conversas `pending`, estado `'meu_processo'`, `last_activity_at < 24.hours.ago`, e `additional_attributes['ramon_escritorio_aviso'] != last_activity_at.to_i` → notificação para cada membro da caixa (`inbox.members`): `user.notifications.create!(notification_type: 'ramon_fluxo_aviso', account:, primary_actor: conversation, meta: { 'label' => 'Conferir andamento há mais de 24h' })`; depois grava `ramon_escritorio_aviso = last_activity_at.to_i` (cliente que volta a escrever muda o `last_activity_at` e rearma o aviso). Sem ntfy (repo público / push público).
- Título no sino: `Automação: Conferir andamento há mais de 24h (<nome do contato>)`.

- [ ] **Step 1: Specs (vermelho)**: `'avisa os membros da caixa uma vez'` (rodar 2× → 1 notificação por membro), `'não avisa antes de 24h'`, `'não avisa conversa aberta ou fora de meu_processo'`, `'rearma quando o cliente volta a escrever'`; notification: `'título de ramon_fluxo_aviso com Conversation usa o nome do contato'`.
- [ ] **Step 2: Implementar.** **Step 3: Lint.** **Step 4: Commit** — `feat(escritorio): aviso no sino de andamento sem conferir há 24h`

---

### Depois das tasks (fora do código)

- `mattpocock-skills:code-review` do branch desde `origin/ramon`; corpo do PR com `mattpocock-skills:pr`; push com `git -c core.hooksPath=/dev/null push`.
- Merge e deploy (web+worker, sem migração) com o CI verde, no ritmo de sempre.
- **Gate do Eduardo antes de ligar:** (1) página com os textos V2 de "o que esperar" (fase → texto) e (2) as instruções + `handoff_message` do assistente. Com o "aprovado": rodar `rake ramon:inteligencia:seed[2]` em produção (liga a IA na #6) e, se ele quiser, `PORTAL_TEXTOS_V2=on` para o Painel.
- Visão salva "Conferir andamento" (status Pendente + caixa do escritório) para Gabriela e Thais, pela API de filtros, depois do seed.
- Smoke: seção nova **BB** no consolidado (caixa #6): toque em Meu processo com um telefone de cliente real de teste; texto livre de perícia; telefone desconhecido → pede CPF; fase delicada → passa para a Recepção; Gabriela escreve → IA para; 24h → sino.
