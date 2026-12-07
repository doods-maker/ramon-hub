# Visual LiderHub · P10 — Backend do cliente ADVBOX da conversa do Escritório — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um endpoint fino `GET ramon_andamento/:conversation_id/cliente`, só da caixa do escritório, que devolve o cliente do ADVBOX, a advogada do processo (com o usuário do hub, para "Atribuir") e os processos ativos da conversa, servindo o dado guardado fora do expediente sem chamar o ADVBOX. É o dado que o painel de cliente ADVBOX do P11 desenha (prompt §6.2).

**Architecture:** Escolha pela menor interface (codebase-design). O `Ramon::Andamento` já identifica o cliente por telefone/CPF/id, já descarta casamento parcial e já monta o processo no formato do espelho. Ele ganha **um** método público, `ficha`, que é outra projeção dos mesmos dados: só campos de lista, nada de `notes`, CPF inteiro ou telefone. O cache e o expediente ficam fora dele (o cabeçalho do módulo diz "este módulo não usa Redis"). Eles moram num módulo novo e pequeno, `Ramon::ClienteDaConversa.consultar` (o nome vem de `ca84cb7`). A política fica no `RamonAndamentoController`: ele ganha uma ação, e o `before_action :conversa` (authorize `show?` + `portaria_enabled?`) é o mesmo. **Não** recuperamos `Ramon::ClienteDaConversa`/`Ramon::AdvboxCache` de `ca84cb7`, por três motivos. O de lá lia só o espelho `PortalCliente`, que tem só os clientes convidados ao Painel. Dependia de `Ramon::AdvboxUsuarios` e `Ramon::SemanaAdvboxService`, que não existem mais. E o `AdvboxCache` devolvia `[]` fora do expediente, sem distinguir "fora do expediente" de "vazio". Do `AdvboxCache` fica só a **regra do expediente**.

**Tech Stack:** Rails (fork Chatwoot v4.15.1, branch `ramon`), RSpec + `Ramon::AdvboxFake` (`spec/support/ramon/advbox_fake.rb`), `Rails.cache`, Vitest (só o cliente JS da API).

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` §10.3 (e §2, §5.5, §12). Detalhe: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §6.2 ("Painel de cliente ADVBOX", itens 2–7, "Vazios") e §9, PR 6a + aceite "Painel de cliente ADVBOX (PR 6)". Mockup: `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/conversas.html#escritorio` (o `<aside class="painel so-esc">`, linhas 1072–1140), prints `conversas-escritorio-claro.png` / `-escuro.png` em `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\`.

**Regra de engenharia (Eduardo):** neste PR, as skills do Matt: `mattpocock-skills:tdd` (spec antes do código em cada task), `mattpocock-skills:codebase-design` (as costuras são `Ramon::Andamento.ficha` e `Ramon::ClienteDaConversa.consultar`; o controller só traduz HTTP), `mattpocock-skills:code-review` antes do merge (nunca uma revisão genérica) e `mattpocock-skills:pr` no corpo.

## Global Constraints

- **Só caixa do escritório:** `inbox.portaria_enabled? == true`. Fora dela, **404** mesmo para administrador. Agente sem acesso à conversa recebe **401** (`authorize @conversa, :show?`, ADR 0004). É o `before_action :conversa` de hoje, sem cópia.
- **Rota:** `get 'ramon_andamento/:conversation_id/cliente', to: 'ramon_andamento#cliente'`. Vai logo depois das duas rotas `ramon_andamento` de `config/routes.rb` (linhas 455–456 **no `origin/ramon`**; o checkout principal está atrás e mostra 438–439, por isso trabalhe só no worktree). `:conversation_id` = `display_id`. Parâmetro opcional `customer_id`, lido como `Integer(params[:customer_id], exception: false)`; com ele, o telefone é ignorado.
- **Expediente** (a regra do `Ramon::AdvboxCache` de `ca84cb7`): **segunda a sexta, das 7h00 às 19h59** em `America/Sao_Paulo` (`EXPEDIENTE = (7...20)`, use `Ramon::HorarioComercial::TIME_ZONE`). Feriado conta como dia útil (ponytail, como no `HorarioComercial`). É de propósito que **não** se usa o `Ramon::HorarioComercial.aberto?` (8h30–12h e 13h30–18h): ele fecha no almoço e às 18h, e o mockup mostra "Dados do ADVBOX de 18:02".
- **Cache:** chave `"ramon/cliente_advbox/#{account_id}/c#{customer_id}"` com `customer_id`, senão `"ramon/cliente_advbox/#{account_id}/t#{Ramon::Telefone.variantes(telefone).min}"`. A chave é a mesma para qualquer grafia do mesmo celular. Valor = a ficha + `atualizado_em`. `FRESCO = 15.minutes`: no expediente, a ficha com até 15 min não chama o ADVBOX. `GUARDA = 4.days` (`expires_in`, para passar do fim de semana). `advbox_fora` **não** é gravado e **não** apaga o que já estava guardado.
- **Fora do expediente nunca chama o ADVBOX:** com algo guardado, devolve o guardado com `em_cache: true`; sem nada guardado, devolve `situacao: 'fora_do_expediente'`.
- **Situações (códigos, sem texto):** `'ok'`, `'escolher'` (não identificado **ou** telefone de vários cadastros, a mesma palavra do botão Andamento), `'advbox_fora'` e `'fora_do_expediente'`. O texto que a pessoa lê ("Dados do ADVBOX de 18:02. Atualiza no próximo horário de expediente.", "Cliente não encontrado no ADVBOX") é i18n do **P11**. Este PR não cria string de tela nem chave em `en.yml`/`ramon.json`.
- **Nada sensível sai:** nunca `notes` (o cadastro do ADVBOX tem senhas nas anotações), nem CPF inteiro, nem telefone do cadastro, nem `notes` de tarefa. O CPF sai só mascarado: `"•••.#{d[3, 3]}.#{d[6, 3]}-••"` (ex.: `•••.456.789-••`, prompt §6.2 item 6). CPF que não tem 11 dígitos sai `nil`.
- **Processos:** só os **ativos** (`Ramon::PortalTexto.encerrado?` falso), na ordem do ADVBOX, até `Ramon::PortalSyncService::LIMITE_PROCESSOS` (10). `fase` = a **mesma** fase que a IA diz ao cliente (dicionário v2, via `fatos`), para o painel nunca contradizer a mensagem.
- **Cota do ADVBOX** (500/dia/rota, compartilhada): cada consulta nova faz 1 chamada a `customers`/`customer`, 1 a `lawsuits` e mais 2 por processo. O `settings` sai do cache de 24 h `ramon/advbox_users_email` (`Ramon::AgendaHojeService#usuario_do_hub`).
- **`usuario_do_hub` não usa o `advbox:` injetado:** ele chama `Ramon::AdvboxClient.settings` direto (e o `Ramon::AdvboxFake` não tem `settings`). Todo spec que chega na advogada **stuba** `allow(Ramon::AdvboxClient).to receive(:settings).and_raise(Ramon::AdvboxClient::UnavailableError)` num `before`, ou grava `ramon/advbox_users_email` num `MemoryStore`. Nunca depender do `null_store` + token vazio do CI (com token, o WebMock levanta `NetConnectNotAllowedError`, que não é resgatado).
- **`NotFoundError < UnavailableError`** (`lib/ramon/advbox_client.rb:12`): o 404 de `lawsuits` tem de ser resgatado **perto** da chamada (como no `montar`); se subir até o `rescue UnavailableError` do método, cliente sem processo vira `advbox_fora`.
- **Telefone sem DDD = sem telefone:** sem `customer_id` e com `Ramon::Telefone.variantes(telefone)` vazio, a resposta é `escolher`, sem ler o cache e sem chamar o ADVBOX (também fora do expediente).
- **Testes:** Ruby **sem ambiente local**. Specs rodam no CI, e o lint é `rubocop-vps <arquivos>` (linha ≤ 150). JS: `npx vitest run <arquivo>` e `npx eslint <arquivos>`, a partir da raiz do worktree. Em worktree novo: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` + `npx husky install` (a junção de `node_modules` quebra o vitest). Relógio fixo: **segunda 07/12/2026, 10h SP = `Time.zone.parse('2026-12-07 13:00:00 UTC')`**; sábado = `2026-12-05`.
- **Repo público:** fixtures fictícias (o `joao` e o `lawsuit` do `andamento_spec`, e-mail `@exemplo.test`). Nenhum dado real do ADVBOX no repo, nem no corpo do PR.
- **Arquivo do Chatwoot tocado** (`config/routes.rb`) → **editar a linha que já existe** em `docs/FORK-PONTOS-DE-REGISTRO.md` (linha 472 no `origin/ramon`: "`get 'ramon_andamento/:conversation_id'` e `get 'ramon_andamento/:conversation_id/clientes'`"), acrescentando a rota `/cliente`, "painel de cliente ADVBOX" e "P10". Não abrir linha nova para o mesmo bloco de rotas. Sem migração. Sem par em `enterprise/`: a `ConsultaAndamentoTool` usa `consultar`, que não muda.
- Conventional Commits: `feat(escritorio): …`. Um worktree por PR, a partir de `origin/ramon`.

## Review Focus

1. **O mesmo celular em grafias diferentes** (contato `+5548999990001`, depois `554899990001` sem o 9) tem de cair na **mesma** chave e fazer uma chamada só. Duas chaves gastariam cota e mostrariam "atualizado" diferente. O teste está na Task 2.
2. **Telefone compartilhado** (mãe e filho no mesmo número, dois cadastros) dá `escolher` e **nunca** o primeiro cadastro. O que vai para o cache é o próprio `escolher` (sem cliente), para não repetir a busca a cada abertura. Testes nas Tasks 1 e 2.
6. **Cliente com CPF e sem processo** (404 em `lawsuits`) dá `ok` com `processos: []`, nunca `advbox_fora` (o `NotFoundError` herda de `UnavailableError`). Teste na Task 1.
3. **Fora do expediente sem nada guardado** (fim de semana, ou logo depois de um deploy, porque o `Rails.cache` de produção é arquivo do contêiner e some no rebuild) dá `fora_do_expediente`, com zero chamadas e sem erro. Teste na Task 2.
4. **ADVBOX fora ou lento no expediente** dá `advbox_fora`, e o que estava guardado continua lá para a noite e o fim de semana. Teste na Task 2.
5. **Vazamento de dado sensível no JSON:** senha nas `notes` do cadastro, CPF inteiro ou telefone do cadastro. O JSON não contém nenhum deles. Teste na Task 1.

---

### Task 1: `Ramon::Andamento.ficha`, a projeção do painel

**Files:**
- Modify: `app/services/ramon/andamento.rb` (método público `ficha` + privados `cartao_cliente`, `cartao_processo`, `mascarar_cpf` e `advogada`; atualizar o comentário do topo: "e a ficha do painel de cliente ADVBOX (P10)")
- Test: `spec/services/ramon/andamento_spec.rb` (novo `describe 'ficha'`)

**Interfaces:**
- Consumes: os privados de hoje `identificar(advbox, telefone:, cpf:, customer_id:)`, `processo(advbox, lawsuit)`, `fatos(processo)`, `lista`, `digitos`; `Ramon::PortalTexto.encerrado?(processo)`; `Ramon::AgendaHojeService.new(account).usuario_do_hub(advbox_user_id) -> User | nil`.
- Produces: `Ramon::Andamento.ficha(account, telefone: nil, customer_id: nil, advbox: Ramon::AdvboxClient) -> Hash` com chaves símbolo:
  ```ruby
  { situacao: 'ok' | 'escolher' | 'advbox_fora',
    cliente: nil | { id: Integer, nome: String, cidade: String | nil, cpf_mascarado: String | nil, desde: 'AAAA-MM-DD' | nil,
                     advogada: nil | { nome: String, user_id: Integer | nil }, advbox_url: String | nil },
    processos: [{ id: Integer, numero: String | nil, protocolo: String | nil, assunto: String | nil, fase: String,
                  compromisso: nil | { tipo: 'pericia' | 'audiencia', quando: String, formato: 'presencial' | 'por vídeo' | nil },
                  ultimo_andamento_em: String | nil, advbox_url: String | nil }] }
  ```
  `nome`/`cidade` vêm como o ADVBOX grava (MAIÚSCULAS). Quem formata para "Tubarão/SC" é o P11.

- [ ] **Step 1: Worktree e conferência dos campos reais** (sem código)

```bash
cd /c/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub && git fetch origin
git worktree add ../ramon-hub-wt-p10 -b feat/p10-cliente-advbox origin/ramon
```

Com as ferramentas MCP de leitura do ADVBOX (`mcp__claude_ai_Advbox__advbox_cliente`, `advbox_processo`, `advbox_movimentacoes`) num cliente qualquer, anote **só os nomes das chaves**, nunca os valores:
(a) a chave da UF no cliente (`state`, `uf` ou nenhuma);
(b) se o processo traz `responsible`, `responsible_id`, `process_date` e `date`, e se o `responsible_id` é o mesmo `id` de `settings['users']` (é ele que casa com o e-mail do hub);
(c) o formato de `date` do andamento (com hora ou sem);
(d) se nem `process_date` nem `date` existirem no processo: a chave de data de cadastro do cliente (ex.: `created_at`). Aí `desde` sai dela, e não dos processos.

Peça ao Eduardo, numa linha, as URLs do ADVBOX de um cliente e de um processo abertos no navegador, com o número trocado por `N`. Se o Chrome dele estiver conectado (skill `claude-in-chrome`), o Claude pode ler as URLs direto. Registre (a)–(c) e as URLs no rascunho do corpo do PR. Regras que valem desde já:
- UF ausente → `cidade` = só `city`.
- Sem as URLs até o Step 3 → `ADVBOX_WEB_CLIENTE = nil` e `ADVBOX_WEB_PROCESSO = nil`, e os dois `advbox_url` saem `nil`. Aí o P11 **esconde** "Abrir no ADVBOX" e "Ver no ADVBOX" (não os desabilita).

- [ ] **Step 2: Escrever o spec da ficha** (no `andamento_spec.rb`, reaproveitando `joao`, `lawsuit`, `advbox`, `mov` e `cpf`)

Dentro do `describe 'ficha'`, sobrescreva os `let` de cima: `let(:clientes) { [joao.merge('city' => 'TUBARÃO', 'state' => 'SC')] }` (troque `'state'` pela chave achada no Step 1) e `let(:processos) { { cpf => [lawsuit.merge('responsible' => 'CAMILA ROCHA', 'responsible_id' => 7, 'process_date' => '2024-03-12')] } }`. Mais `before { allow(Ramon::AdvboxClient).to receive(:settings).and_raise(Ramon::AdvboxClient::UnavailableError) }` (Global Constraints: o `usuario_do_hub` não usa o fake). Helper: `def ficha(**ids) = described_class.ficha(account, advbox: advbox, **ids)`. A `ficha` **não** aceita `cpf:`: os exemplos identificam por `customer_id: 1` (o fake devolve o `joao` em `customer`) ou pelo telefone.

```ruby
it 'ok: cliente com CPF mascarado, cidade, desde e a advogada do processo', :aggregate_failures do
  f = ficha(telefone: '+5548999990001')
  expect(f[:situacao]).to eq('ok')
  expect(f[:cliente]).to include(id: 1, nome: 'JOAO DA SILVA', cidade: 'TUBARÃO/SC', cpf_mascarado: '•••.444.777-••',
                                 desde: '2024-03-12', advogada: { nome: 'CAMILA ROCHA', user_id: nil })
end

it 'advogada com usuário no hub (mesmo e-mail): nome do hub e user_id para "Atribuir"' do
  cache = ActiveSupport::Cache::MemoryStore.new
  allow(Rails).to receive(:cache).and_return(cache)
  camila = create(:user, account: account, email: 'camila@exemplo.test', name: 'Dra. Camila Rocha')
  cache.write('ramon/advbox_users_email', { 7 => 'camila@exemplo.test' })
  expect(ficha(customer_id: 1)[:cliente][:advogada]).to eq(nome: 'Dra. Camila Rocha', user_id: camila.id)
end

it 'ADVBOX sem settings não derruba a ficha: advogada sem user_id' # o before stuba settings com UnavailableError → situacao 'ok', advogada { nome: 'CAMILA ROCHA', user_id: nil }

it 'processo: número, assunto, fase da IA, último andamento e sem compromisso', :aggregate_failures do
  andamentos.replace([mov('Petição juntada', 3), mov('Perícia designada', 0)])
  p = ficha(customer_id: 1)[:processos].first
  expect(p).to include(id: 50, numero: '5001234-56.2025.8.24.0000', assunto: 'Auxílio-acidente', compromisso: nil,
                       ultimo_andamento_em: "#{Date.current.iso8601}T10:00:00")
  expect(p[:fase]).to eq(consultar(cpf: cpf).processos.first[:fase]) # mesma fase que a IA diz ao cliente (contrato)
end

context 'with perícia agendada' do # mesmos let(:quando)/let(:tarefas) do contexto de consultar (andamento_spec.rb:152-154)
  it 'compromisso = o próximo, com tipo, quando e formato' do
    expect(ficha(customer_id: 1)[:processos].first[:compromisso]).to eq(tipo: 'pericia', quando: quando, formato: 'presencial')
  end
end

it 'cliente com CPF e sem processo no ADVBOX (404 em lawsuits): ok com processos [], nunca advbox_fora'
# let(:processos) { {} } → o fake levanta NotFoundError em lawsuits → { situacao: 'ok', cliente: presente, processos: [] }

it 'processo arquivado (step ARQUIVAMENTO) não entra; cliente continua ok' do
  # processos: { cpf => [lawsuit.merge('step' => 'ARQUIVAMENTO')] } → situacao 'ok', cliente presente, processos []
end

it 'cliente sem CPF no cadastro: ok, cpf_mascarado nil, processos [] e sem chamar lawsuits'
it 'telefone de dois cadastros: escolher, sem cliente' # irmao do spec de consultar → { situacao: 'escolher', cliente: nil, processos: [] }
it 'não identificado: escolher'                       # telefone '+5547999990009'
it 'ADVBOX fora: advbox_fora'                         # AdvboxFake.new(..., fora: true) → { situacao: 'advbox_fora', cliente: nil, processos: [] }

it 'com customer_id ignora o telefone' do
  ficha(telefone: '+5547000000000', customer_id: 1)
  expect(advbox.chamadas).to include(:customer)
  expect(advbox.chamadas).not_to include(:customers)
end

it 'nunca leva notes, CPF inteiro nem telefone do cadastro' do
  json = ficha(telefone: '+5548999990001').to_json
  expect(json).not_to include('Senha', '12345', '11144477735', '111.444.777-35', '99999-0001')
end
```

Se o Step 1 trouxe as URLs, acrescente: `it 'links do ADVBOX'`, com `advbox_url` do cliente e do processo iguais às URLs-modelo, trocando `N` por `1` e `50`.

- [ ] **Step 3: Rodar e ver falhar.** Sem Ruby local: `rubocop-vps spec/services/ramon/andamento_spec.rb` passa, e o vermelho esperado no CI é `NoMethodError: undefined method 'ficha'`. Não faça push só para ver vermelho: o ciclo vermelho → verde é conferido localmente pela leitura, e o CI roda no Step 5.

- [ ] **Step 4: Implementar `ficha(account, telefone: nil, customer_id: nil, advbox: Ramon::AdvboxClient) -> Hash`**, com estas decisões:
  - `clientes = identificar(advbox, telefone: (telefone if customer_id.blank?), cpf: nil, customer_id: customer_id)`. Se não for exatamente 1, devolve `escolher`.
  - Lawsuits por CPF, como no `montar` (CPF vazio → `[]`, sem chamada). `NotFoundError` em `lawsuits` dá `[]` com um `rescue` **local** (ou o `avisando_404` que já existe), porque `NotFoundError < UnavailableError` e o `rescue` do método inteiro o transformaria em `advbox_fora`.
  - Para cada lawsuit, use o hash de `processo(advbox, l)` com três chaves a mais: `'id'`, `'inicio' => l['process_date'] || l['date']` e `'ultimo_andamento_em'` (o `m['date']` cru mais recente dos andamentos; se precisar, mude o `processo` para guardá-lo, sem tocar no `'data'` de 10 caracteres que o tribunal usa). Descarte os `encerrado?` e projete com `fatos(p).slice(:assunto, :fase)` + `compromisso: fatos(p)[:compromissos].first`.
  - `desde` = o menor `'inicio'[0, 10]` entre **todos** os lawsuits (inclusive os encerrados; é o "cliente desde"). Sem nenhum, `nil`.
  - A advogada vem do 1º lawsuit ativo que tenha `responsible`: `{ nome: hub_user&.name || l['responsible'], user_id: hub_user&.id }`, com `rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError` **só** em volta do `usuario_do_hub` (ali, a falha vira `user_id: nil`).
  - Os links usam as constantes `ADVBOX_WEB_CLIENTE` e `ADVBOX_WEB_PROCESSO` (formato `format(modelo, id: id)`, ou `nil`).
  - `rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError` no método inteiro devolve `advbox_fora`.
  - Para o AbcSize, quebre em privados; o `# rubocop:disable Metrics/ModuleLength` que já existe cobre o tamanho.

- [ ] **Step 5: Lint e verde.** Rode `rubocop-vps app/services/ramon/andamento.rb spec/services/ramon/andamento_spec.rb` (sem ofensa). Os specs antigos de `consultar`/`rascunho`/`buscar_clientes` não mudam e continuam verdes no CI do PR (Task 4).

- [ ] **Step 6: Commit**

```bash
git add app/services/ramon/andamento.rb spec/services/ramon/andamento_spec.rb
git commit -m "feat(escritorio): ficha do cliente ADVBOX no Ramon::Andamento"
```

---

### Task 2: `Ramon::ClienteDaConversa.consultar`, com cache e expediente

**Files:**
- Create: `app/services/ramon/cliente_da_conversa.rb` (comentário do topo: o painel de cliente ADVBOX da caixa do escritório; o porquê do expediente 7–20 e não do `HorarioComercial`; `# ponytail: sem pausa depois de falha (o AdvboxCache de ca84cb7 pausava 10 min); somar se o ADVBOX lento travar o painel`)
- Test: `spec/services/ramon/cliente_da_conversa_spec.rb`

**Interfaces:**
- Consumes: `Ramon::Andamento.ficha` (Task 1), `Ramon::Telefone.variantes(numero) -> Array<String>` e `Ramon::HorarioComercial::TIME_ZONE`.
- Produces:
  - `Ramon::ClienteDaConversa.consultar(conversation, customer_id: nil, agora: Time.current, advbox: Ramon::AdvboxClient) -> Hash`, que é a ficha da Task 1 com mais duas chaves: `atualizado_em: String | nil` (`agora.utc.iso8601` de quando saiu do ADVBOX, ex.: `"2026-12-07T13:00:00Z"`) e `em_cache: Boolean` (`true` só fora do expediente, servindo o guardado). Situação extra: `'fora_do_expediente'`, que vem com `cliente: nil, processos: [], atualizado_em: nil, em_cache: false`.
  - `Ramon::ClienteDaConversa.expediente?(momento) -> Boolean`.
  - Constantes: `EXPEDIENTE = (7...20)`, `FRESCO = 15.minutes`, `GUARDA = 4.days`.

- [ ] **Step 1: Escrever o spec**

Setup: `cache = ActiveSupport::Cache::MemoryStore.new` + `before { allow(Rails).to receive(:cache).and_return(cache) }` + o mesmo stub de `Ramon::AdvboxClient.settings` com `UnavailableError` da Task 1 (com o `MemoryStore`, o `usuario_do_hub` chamaria o `settings` de verdade). Para a conversa, use a `inbox` com `portaria_enabled: true`, um contato `+5548999990001` e o `Ramon::AdvboxFake` com o `joao`/`lawsuit` do `andamento_spec` (copie as fixtures mínimas, sem `notes`). Os momentos: `seg10 = Time.zone.parse('2026-12-07 13:00:00 UTC')` e `sab10 = Time.zone.parse('2026-12-05 13:00:00 UTC')`. Helper: `def consultar(agora, **opcoes) = described_class.consultar(conversa, agora: agora, advbox: advbox, **opcoes)`.

```ruby
describe '.expediente?' do
  it 'seg–sex das 7h às 19h59 em SP', :aggregate_failures do
    expect(described_class.expediente?(Time.zone.parse('2026-12-07 09:59:00 UTC'))).to be(false) # 6h59
    expect(described_class.expediente?(Time.zone.parse('2026-12-07 10:00:00 UTC'))).to be(true)  # 7h00
    expect(described_class.expediente?(Time.zone.parse('2026-12-07 22:59:00 UTC'))).to be(true)  # 19h59
    expect(described_class.expediente?(Time.zone.parse('2026-12-07 23:00:00 UTC'))).to be(false) # 20h00
    expect(described_class.expediente?(sab10)).to be(false)
  end
end

it 'no expediente busca, guarda e diz quando', :aggregate_failures do
  r = consultar(seg10)
  expect(r).to include(situacao: 'ok', em_cache: false, atualizado_em: '2026-12-07T13:00:00Z')
  expect(r[:cliente][:id]).to eq(1)
end

it 'com menos de 15 min não chama de novo; com 15 min chama' do
  consultar(seg10)
  expect { consultar(seg10 + 14.minutes) }.not_to(change { advbox.chamadas.size })
  expect(consultar(seg10 + 15.minutes)[:atualizado_em]).to eq('2026-12-07T13:15:00Z')
end

it 'fora do expediente devolve o guardado, marcado em_cache, sem chamar', :aggregate_failures do
  consultar(Time.zone.parse('2026-12-04 21:02:00 UTC')) # sexta 18h02
  r = nil
  expect { r = consultar(sab10) }.not_to(change { advbox.chamadas.size })
  expect(r).to include(situacao: 'ok', em_cache: true, atualizado_em: '2026-12-04T21:02:00Z')
end

it 'fora do expediente sem nada guardado: fora_do_expediente e nenhuma chamada' do
  expect(consultar(sab10)).to eq(situacao: 'fora_do_expediente', cliente: nil, processos: [], atualizado_em: nil, em_cache: false)
  expect(advbox.chamadas).to be_empty
end

it 'ADVBOX fora no expediente: advbox_fora, sem apagar o guardado' do
  consultar(seg10)
  fora = Ramon::AdvboxFake.new(fora: true)
  expect(described_class.consultar(conversa, agora: seg10 + 20.minutes, advbox: fora)[:situacao]).to eq('advbox_fora')
  expect(consultar(sab10)).to include(situacao: 'ok', em_cache: true, atualizado_em: '2026-12-07T13:00:00Z')
end

it 'o mesmo celular em outra grafia usa a mesma chave' do
  consultar(seg10)
  contato.update!(phone_number: '+554899990001') # sem o 9
  expect { consultar(seg10 + 1.minute) }.not_to(change { advbox.chamadas.size })
end

it 'escolher também é guardado (telefone de dois cadastros não vira o primeiro)' # fake com joao + irmao → 'escolher' nas duas consultas, 1 chamada só
it 'customer_id tem chave própria e chama customer'                             # consultar(seg10, customer_id: 1) → chamadas inclui :customer
it 'sem telefone e sem customer_id: escolher sem chamar nem ler o cache'        # contato.update!(phone_number: nil) → { situacao: 'escolher', cliente: nil, processos: [], atualizado_em: nil, em_cache: false }
it 'sem telefone, no sábado: escolher (não fora_do_expediente)'                 # contato sem telefone + consultar(sab10) → situacao 'escolher', chamadas vazias
```

- [ ] **Step 2: Ver falhar.** `rubocop-vps spec/services/ramon/cliente_da_conversa_spec.rb`; o vermelho esperado é `NameError: uninitialized constant Ramon::ClienteDaConversa`.

- [ ] **Step 3: Implementar** `module Ramon::ClienteDaConversa` (`module_function`), seguindo as regras das Global Constraints, nesta ordem:
  1. sem `customer_id` e com `Ramon::Telefone.variantes(telefone)` vazio (sem telefone ou sem DDD) → `escolher`, com `atualizado_em: nil, em_cache: false`;
  2. lê a chave;
  3. fora do expediente → o guardado com `em_cache: true`, ou `fora_do_expediente`;
  4. guardado com `Time.iso8601(atualizado_em) > agora - FRESCO` → o guardado com `em_cache: false`;
  5. senão, `Ramon::Andamento.ficha(conversation.account, telefone:, customer_id:, advbox:)`;
  6. `advbox_fora` → devolve sem gravar; senão grava `ficha.merge(atualizado_em: agora.utc.iso8601)` com `expires_in: GUARDA`.

  O telefone é o de `conversation.contact&.phone_number`. Com o passo 1, toda chave de telefone tem `variantes` não vazio (não há chave de dígitos crus).

- [ ] **Step 4: Lint.** `rubocop-vps app/services/ramon/cliente_da_conversa.rb spec/services/ramon/cliente_da_conversa_spec.rb` sem ofensa. Se o shard do CI acusar o Zeitwerk (lição do #369/#371), troque o `described_class` por `def described_class = Ramon::ClienteDaConversa` no spec.

- [ ] **Step 5: Commit**

```bash
git add app/services/ramon/cliente_da_conversa.rb spec/services/ramon/cliente_da_conversa_spec.rb
git commit -m "feat(escritorio): cliente ADVBOX da conversa com cache e expediente"
```

---

### Task 3: Endpoint `ramon_andamento#cliente` + cliente JS

**Files:**
- Modify: `app/controllers/api/v1/accounts/ramon_andamento_controller.rb` (ação `cliente`; comentário do topo passa a citar o painel de cliente ADVBOX)
- Modify: `config/routes.rb:456` (rota nova logo abaixo de `ramon_andamento/:conversation_id/clientes`)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (a linha 472 que já registra as rotas `ramon_andamento` passa a citar também `get 'ramon_andamento/:conversation_id/cliente'`, "painel de cliente ADVBOX" e "P10")
- Modify: `app/javascript/dashboard/api/ramonAndamento.js` (método `cliente`; comentário: "e o painel de cliente ADVBOX")
- Test: `spec/controllers/api/v1/accounts/ramon_andamento_controller_spec.rb` (acrescentar; os 8 exemplos de hoje ficam como estão)
- Test: `app/javascript/dashboard/api/specs/ramonAndamento.spec.js` (novo)

**Interfaces:**
- Consumes: `Ramon::ClienteDaConversa.consultar(conversation, customer_id:)` (Task 2).
- Produces (o que o P11 usa):
  - HTTP `GET /api/v1/accounts/:account_id/ramon_andamento/:display_id/cliente[?customer_id=N]` → 200 com o Hash da Task 2 em JSON (chaves snake_case); 401 sem acesso; 404 fora da caixa do escritório ou conversa inexistente.
  - JS `RamonAndamentoAPI.cliente(conversationId, customerId) -> Promise<AxiosResponse>` (`app/javascript/dashboard/api/ramonAndamento.js`).
  - Busca de cliente para o vazio "Buscar por CPF ou nome": `RamonAndamentoAPI.clientes(conversationId, q)`, que já existe e não muda. Escolhido o cliente, o P11 chama `cliente(id, customerId)`.
  - Exemplo, com os dados fictícios do mockup, para a story do P11 (`conversas.html#escritorio`):
    ```json
    { "situacao": "ok", "atualizado_em": "2026-12-07T16:59:00Z", "em_cache": false,
      "cliente": { "id": 1, "nome": "ROSÂNGELA BECKER", "cidade": "TUBARÃO/SC", "cpf_mascarado": "•••.456.789-••",
                   "desde": "2024-03-12", "advogada": { "nome": "Dra. Camila Rocha", "user_id": 7 }, "advbox_url": null },
      "processos": [
        { "id": 50, "numero": "5004321-18.2025.4.04.7207", "protocolo": null, "assunto": "Auxílio-acidente", "fase": "Justiça",
          "compromisso": { "tipo": "pericia", "quando": "2027-01-12 09:00:00", "formato": "presencial" },
          "ultimo_andamento_em": "2026-12-07 13:59:00", "advbox_url": null },
        { "id": 51, "numero": null, "protocolo": "2026/118.204", "assunto": "Isenção de IR", "fase": "Pedido no INSS",
          "compromisso": null, "ultimo_andamento_em": "2026-12-02", "advbox_url": null } ] }
    ```
  - Para o P11, onde o mockup não vira dado deste endpoint:
    - Protocolo, Atribuída a, Time, Status, Canal, nome e telefone vêm da **conversa** que já está na store.
    - "Atualizado hoje, 13:59" = `ultimo_andamento_em`.
    - "Requerimento 2026/118.204" = `protocolo` quando `numero` é nulo.
    - O local da perícia ("Justiça Federal, Tubarão/SC") **não existe** no dado: está nas `notes` da tarefa, que nunca saem. O bloco mostra data, hora e `formato`.
    - "pela IA" na linha de atribuição **não tem fonte** no hub (o Chatwoot não guarda quem atribuiu, só a frase da atividade): ver Task 4, Step 1.
    - "clique mostra o CPF" fica fora (Task 4, Step 1).
    - **"Fase: perícia" / "Fase: administrativo"** do mockup: o `fase` deste endpoint é o nome da fase do dicionário v2 que a IA usa com o cliente (`config/ramon/portal_etapas_v2.yml`: Documentos, Pedido no INSS, Justiça, Recurso, Pagamento, Concluído). A perícia do 1º cartão sai como "Justiça" na linha da tese e aparece inteira no bloco do compromisso. Vai como pergunta 5 da Task 4 (não trava).
  - **Contrato do P11 escrito antes deste:** o plano do P11 (`docs/superpowers/plans/2026-12-07-visual-p11-visual-liderhub-p11-painel-cliente-advbox.md`, seção "JSON do P10") rascunhou outros nomes e diz que "o P10 é a fonte". De-para que o P11 aplica: `nao_encontrado` → `escolher`; `fora_do_expediente: true` → `em_cache: true` (com dado) ou `situacao: 'fora_do_expediente'` (sem dado); `advogada` no topo → `cliente.advogada`; `cliente.url`/`processo.url` → `advbox_url`; `tese` → `assunto`; `compromisso { titulo, data, hora, local }` → `{ tipo, quando, formato }` (título pelo `tipo` em i18n do P11; sem `local`); `processo.atualizado_em` → `ultimo_andamento_em`. O método JS `cliente()` é criado **aqui**: o P11 só o consome (a Task 3 dele não o recria).

- [ ] **Step 1: Escrever o spec do controller** (dentro do `context 'with acesso à caixa'`, mais um exemplo no topo)

```ruby
it 'cliente: caixa comercial dá 404, mesmo admin' do
  inbox.update!(portaria_enabled: false)
  ler("#{base}/cliente", admin)
  expect(response).to have_http_status(:not_found)
end

it 'cliente: agente sem acesso à caixa dá 401' # fora do context, como o 1º exemplo de hoje

it 'cliente: repassa o resultado do Ramon::ClienteDaConversa', :aggregate_failures do
  allow(Ramon::ClienteDaConversa).to receive(:consultar)
    .and_return({ situacao: 'fora_do_expediente', cliente: nil, processos: [], atualizado_em: nil, em_cache: false })
  ler("#{base}/cliente")
  expect(response).to have_http_status(:ok)
  expect(response.parsed_body).to eq('situacao' => 'fora_do_expediente', 'cliente' => nil, 'processos' => [],
                                     'atualizado_em' => nil, 'em_cache' => false)
  expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: nil)
end

it 'cliente: customer_id numérico vai como Integer; lixo vira nil' do
  allow(Ramon::ClienteDaConversa).to receive(:consultar).and_return({ situacao: 'escolher' })
  ler("#{base}/cliente?customer_id=7")
  ler("#{base}/cliente?customer_id=abc")
  expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: 7).ordered
  expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: nil).ordered
end

it 'cliente: integração com relógio fixo fora do expediente não chama o ADVBOX' do
  travel_to(Time.zone.parse('2026-12-05 13:00:00 UTC')) do # sábado 10h SP
    allow(Ramon::AdvboxClient).to receive(:customers)
    ler("#{base}/cliente")
    expect(response.parsed_body['situacao']).to eq('fora_do_expediente')
    expect(Ramon::AdvboxClient).not_to have_received(:customers)
  end
end
```

- [ ] **Step 2: Escrever o spec do cliente JS** (`app/javascript/dashboard/api/specs/ramonAndamento.spec.js`, no padrão de `agentCapacityPolicies.spec.js`: `window.axios` mockado e `accountIdFromRoute` = `'1'`)

```js
it('#cliente sem customer_id', () => {
  ramonAndamentoAPI.cliente(12);
  expect(axiosMock.get).toHaveBeenCalledWith('/api/v1/accounts/1/ramon_andamento/12/cliente', { params: {} });
});
it('#cliente com customer_id', () => {
  ramonAndamentoAPI.cliente(12, 345);
  expect(axiosMock.get).toHaveBeenCalledWith('/api/v1/accounts/1/ramon_andamento/12/cliente', { params: { customer_id: 345 } });
});
it('#clientes continua igual', () => {
  ramonAndamentoAPI.clientes(12, 'maria');
  expect(axiosMock.get).toHaveBeenCalledWith('/api/v1/accounts/1/ramon_andamento/12/clientes', { params: { q: 'maria' } });
});
```

- [ ] **Step 3: Ver o JS falhar.** `npx vitest run app/javascript/dashboard/api/specs/ramonAndamento.spec.js` → FAIL `ramonAndamentoAPI.cliente is not a function` (os dois primeiros).

- [ ] **Step 4: Implementar.**
  - Ação `def cliente = render(json: Ramon::ClienteDaConversa.consultar(@conversa, customer_id: Integer(params[:customer_id], exception: false)))`.
  - A rota nova.
  - `cliente(conversationId, customerId)` em `ramonAndamento.js`, no mesmo formato do `get`, com o sufixo `/cliente`.
  - A linha 472 do `FORK-PONTOS-DE-REGISTRO.md`, editada.

- [ ] **Step 5: Verde e lint.** Rode `npx vitest run app/javascript/dashboard/api/specs/ramonAndamento.spec.js` (PASS, 3 testes). Depois `npx eslint app/javascript/dashboard/api/ramonAndamento.js app/javascript/dashboard/api/specs/ramonAndamento.spec.js` e `rubocop-vps app/controllers/api/v1/accounts/ramon_andamento_controller.rb config/routes.rb spec/controllers/api/v1/accounts/ramon_andamento_controller_spec.rb`, os dois sem ofensa.

- [ ] **Step 6: Commit**

```bash
git add app/controllers/api/v1/accounts/ramon_andamento_controller.rb config/routes.rb docs/FORK-PONTOS-DE-REGISTRO.md \
  app/javascript/dashboard/api/ramonAndamento.js app/javascript/dashboard/api/specs/ramonAndamento.spec.js \
  spec/controllers/api/v1/accounts/ramon_andamento_controller_spec.rb
git commit -m "feat(escritorio): endpoint do cliente ADVBOX da conversa"
```

---

### Task 4: Revisão, PR, smoke e deploy (com o pacote F)

O P10 **não tem prints próprios**: a tela é o P11, e o `comparar.html` do pacote F (`C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\F\comparar.html`, antes | depois | mockup, claro e escuro) sai no plano do P11. O endpoint fica dormente até o P11 o chamar. Por isso o merge acontece com o CI verde, e o deploy vai junto com o do pacote F.

**Files:**
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md`, com uma seção nova na próxima letra livre: **"Visual LiderHub · P10: backend do cliente ADVBOX (PR #N)"**.

- [ ] **Step 1: Perguntas que ficam para o Eduardo** (no corpo do PR e no resumo da sessão, em formulário, em blocos de até 4). Nenhuma trava este PR.
  1. **"pela IA" na linha de atribuição** (prompt §6.2 item 3). O hub não guarda quem atribuiu. Recomendação: um PR pequeno, à parte, que grava `additional_attributes['ramon_atribuido_por']` (`{ tipo: 'ia' | 'pessoa', nome }`) quando a atribuição muda. Até lá, o P11 mostra "Atribuída a **Helena Duarte** (Recepção) · menu Meu processo · Devolver", sem "pela X".
  2. **Mostrar o CPF inteiro no clique** (prompt §6.2 item 6, "para quem tem permissão"). Recomendação: só administrador, numa ação própria (`GET …/cliente/cpf`), registrada no log. Até lá, só o mascarado.
  3. **Expediente do ADVBOX = seg–sex 7h–20h** (diferente do horário comercial 8h30–18h). Confirma?
  4. **URLs do ADVBOX**, se não vieram no Step 1 da Task 1.
  5. (2º bloco) **"Fase:" no cartão do processo.** O mockup mostra "Fase: perícia"; o endpoint dá a fase que a IA diz ao cliente ("Justiça"), para o painel nunca contradizer a mensagem. Recomendação: manter a da IA, porque a perícia já aparece inteira no bloco do compromisso. Confirma?

- [ ] **Step 2: Revisão do Matt.** `mattpocock-skills:code-review` contra `origin/ramon`, nos dois eixos: Standards (este `CLAUDE.md` e as Global Constraints) e Spec (§10.3 + prompt §6.2 e §9 PR 6a). Corrija o que for confirmado, um commit por correção.

- [ ] **Step 3: PR.** Push com `git push -u origin feat/p10-cliente-advbox` (hook que falhar se investiga e se corrige; nunca pular hook, ver o índice `2026-12-07-visual-00-indice.md`). O corpo sai com `mattpocock-skills:pr`, título `feat(escritorio): backend do cliente ADVBOX`, e traz:
  - o contrato JSON (o exemplo da Task 3);
  - os nomes das chaves conferidas na Task 1 (sem valores);
  - as 5 perguntas do Step 1;
  - a lista de aceite do prompt §9, "Painel de cliente ADVBOX (PR 6)", marcada só na parte de backend: "[x] fora do expediente não chama o ADVBOX (spec com relógio fixo)", "[ ] mostra cliente, atribuição, processos → P11".

  Termine com a linha de atribuição do Claude Code. CI 100% verde → merge (squash). CI vermelho não mergeia.

- [ ] **Step 4: Smoke** (seção nova no consolidado; leitura em produção, depois do deploy do pacote F). O Eduardo roda com `!`. A saída não mostra dado pessoal, só a situação e as contagens:

```
! ssh root@185.194.216.67 'docker exec intranet-ramon-chatwoot-web-1 bundle exec rails runner "c = Conversation.find_by(account_id: 2, display_id: <N>); r = Ramon::ClienteDaConversa.consultar(c); puts r.slice(:situacao, :atualizado_em, :em_cache).merge(cliente: r[:cliente].present?, processos: r[:processos].size).to_json"'
```

  `<N>` = a conversa de teste da caixa #6 usada no smoke BC, cujo contato tem o telefone de um cliente com processo.
  - a. Dia útil, entre 7h e 20h → `ok`, `em_cache: false`, `cliente: true`, `processos ≥ 1`.
  - b. Repetir antes de 15 min → o mesmo `atualizado_em` (não chamou o ADVBOX de novo).
  - c. Depois das 20h → o mesmo `atualizado_em`, `em_cache: true`.
  - d. Cadastro inexistente, sem mexer no contato: no mesmo comando, `Ramon::ClienteDaConversa.consultar(c, customer_id: 0)` → `escolher`, `cliente: false` (1 chamada ao ADVBOX; nada é gravado em produção além da chave de cache `c0`).
  - e. Na tela (P11): o painel abre com cliente, advogada e processos. Fica no smoke do pacote F.

- [ ] **Step 5: Deploy (um por pacote).** Depois que o Eduardo aprovar o `comparar.html` do pacote F (P11), um deploy só, sem migração, para o Eduardo rodar com `!`:

```
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

  Conferir:
  - a revisão impressa = o squash do merge mais recente do pacote F;
  - `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200` (o web leva ~2 min);
  - depois, o Step 4.

  Se outro pacote subir antes, o P10 vai junto sem efeito, porque nenhuma tela chama o endpoint. Registre na memória do hub o que subiu e a seção de smoke.
