# P14 · Etapas passos 1 e 2: Proposta (pela tela) e etapa Assinatura (PR) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O funil passa a mostrar o estado da venda até a assinatura: a Negociação vira **Proposta** (passo E1, o Eduardo faz, sem código) e nasce a etapa **Assinatura** (passo E2, este PR), para onde o lead vai sozinho quando o contrato é criado no ZapSign.

**Architecture:** Um módulo pequeno `Ramon::EtapaAssinatura` guarda o label (`LABEL = 'fase-assinatura'`) e cria a etapa de forma idempotente, no padrão de `Ramon::EtapasPosVenda` (reaproveita o `reposicionar!` dele). Uma rake chama esse módulo na VPS. As regras do funil automático que já existem passam a apontar para esse label: `Ramon::FunilRegras.contrato_criado` e `Ramon::FunilObservador::Aplicar::ETAPAS` (e o `Ramon::FunilTempoJob` só se o Eduardo disser que sim na Task 0). O nome, a cor, a ordem, a probabilidade e o prazo de "parado" vivem no banco (`lead_stages`). O código só procura a etapa pelo label, nunca pelo nome. O front não muda de comportamento. Ganha um teste dos gates e duas Variants na story do Funil para os prints.

**Tech Stack:** Rails (fork do Chatwoot v4.15.1, branch `ramon`), RSpec (só no CI), rake. Vue 3 e Vitest (só teste e story). Harness de prints `tmp/design-harness`.

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md`: §4 (Etapa), §5.2 resposta 2, §5.5 pendências 1 e 6, §10.4 E1/E2, §8 (aceite visual), §12 (regras do hub). Anexo: `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md`: §5.5 (tabela de etapas e cores), §9 "Etapas do funil · Desenho 2" (E1 e E2), §6.1.4 (o "›" de Assinatura vai ao ganho, consumido pelo P05). Proposta das etapas (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md`, seções 1, 3 (Desenho 2), 4 (passos 1 e 2) e 6.

**Código lido para este plano:** `origin/ramon` em `0ec32d4` (o checkout principal está atrás: leia sempre pelo worktree). Arquivos: `app/services/ramon/funil_regras.rb:5-8`, `app/services/ramon/funil_observador/aplicar.rb:4-6,33-41`, `app/services/ramon/funil_observador.rb:21` (prompt do LLM: não muda), `app/jobs/ramon/funil_tempo_job.rb`, `app/services/ramon/etapas_pos_venda.rb`, `app/services/leads/seed_default_config_service.rb:2-18,78-110`, `lib/tasks/ramon_funil.rake`, `app/models/lead_stage.rb`, `app/services/ramon/perfil_ia.rb:52-58,256-265` e `perfil_ia/tela.rb:4-10` (contrato ZapSign segue em `fase-negociacao` = Proposta, sem mudança), `app/models/concerns/lead_comercial.rb:44-50,78-102`, `app/controllers/public/portal_controller.rb:42` + `app/views/public/portal/show.html.erb` (o portal mostra ao cliente as etapas abertas), `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/StageHeaderMenu.vue:20-46` (paleta fixa de 10 cores), `pages/FunilConfig.vue` (edita prazo e probabilidade), `helpers/stage.js`.

**Pacote de aprovação:** H · Etapas (passos 1 e 2). Depende de: nada no código. Na ordem da spec §9, H vem antes de G (Funil): a **pele** do quadro ainda é a de hoje. O print deste pacote prova a coluna nova, a ordem e as cores, não a pele (pele = P12).

**Regra de engenharia (Eduardo):** skills do Matt neste PR. `mattpocock-skills:tdd`: spec antes do código em cada task. `mattpocock-skills:codebase-design`: a costura é `Ramon::EtapaAssinatura`, e quem precisa do label lê `LABEL`. `mattpocock-skills:code-review` antes do merge (nunca revisão genérica). `mattpocock-skills:pr` no corpo do PR.

## Global Constraints

- **Etapa nova:** nome `Assinatura`, label `fase-assinatura`, cor `#8b5cf6` (= #8B5CF6 da 5.5, minúsculo como o resto do código), aberta (`is_won: false`, `is_lost: false`), posição **logo depois** da etapa de label `fase-negociacao` (a Proposta). As seguintes andam uma casa.
- **Proposta = label `fase-negociacao`**, que nunca muda. O nome "Proposta" e as cores do E1 vão só para o banco. Nenhuma linha de código procura etapa pelo nome.
- **A rake não grava `probability` nem `stalled_after_days`.** Ficam os padrões da coluna (0 e nil = nunca "parado"), e o Eduardo preenche na Configuração do Funil (valores da Task 0).
- **`nome_cliente` só se o Eduardo der o texto na Task 0** (2º argumento da rake). Texto que o cliente lê no portal é gate dele. Sem texto, o portal mostra o `name` ("Assinatura"), e isso também precisa do "aprovado" dele.
- **A chave da peça continua `zapsign_negociacao`.** Ela é chave gravada em `account.settings['funil_automatico']`, e renomear desligaria a peça. `tempo_ultima_chance` também não muda.
- **Reunião realizada:** cor `#6366f1` junto do E2 (decisão do Eduardo de 07/12, pendência 5.5-1). Na conta 2 vai por comando no deploy (Task 5). No código, só o seed muda (conta nova), para a Assinatura e as reuniões não nascerem com a mesma cor.
- **Cores e D5/D20:** D5 = bolinha (a bolinha usa `lead_stages.color`, sem emoji por etapa no banco) e D20 = conversão (o % da coluna). Nada disso muda código neste pacote: a cor vem do banco.
- **Fora deste pacote (P15/E3):** `LeadStage::AUTOMATION_LABELS`, `ReuniaoAgendamento#advance_stage`, `LeadComercial#registrar_reuniao!`/`#etapa_reuniao_realizada`, `Fluxos::Reunioes`, `PerfilIa::PRONTOS`/`Tela`, `LimitesDaEtapa.vue`, `MetaConversoes::LABEL_EVENTO`, o prompt do `FunilObservador`. As duas etapas de reunião continuam no banco: nada pode supor 9 colunas.
- **Comissão não muda:** `closer_id` só com reunião (`lead_comercial.rb:49`, decisão do Eduardo de 07/12), e nada em `extrato_variavel.rb` muda.
- **Sem migração**, sem env nova, sem `enterprise/` (nenhum model ou finder do núcleo muda). **Um arquivo do Chatwoot é tocado:** `spec/models/account_spec.rb` (o bloco `ramon(fase2a)` do seed, que hoje não está no registro). Por isso a Task 1 acrescenta a linha dele em `docs/FORK-PONTOS-DE-REGISTRO.md`. Confira com `git diff --stat origin/ramon` antes do PR que não há outro arquivo do upstream.
- **CI só roda em `pull_request`** (`run_foss_spec.yml`). Depois do commit da Task 1, empurre o branch e abra o PR **em rascunho**. Cada task seguinte confere o CI desse PR. A Task 5 tira o PR do rascunho.
- **Worktree próprio a partir de `origin/ramon`:** `git worktree add ../ramon-hub-wt-etapa-assinatura -b feat/etapa-assinatura origin/ramon`, depois `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts` e `npx husky install` (junção de `node_modules` quebra o vitest).
- **Ruby sem ambiente local:** os specs rodam no CI. Lint com `rubocop-vps <arquivos>` (linha ≤ 150). **JS:** `npx vitest run <arquivo>` e `npx eslint <arquivos>`. CI vermelho não mergeia.
- **ssh de escrita é barrado ao Claude:** todo comando na VPS vai pronto para o Eduardo rodar com `!` (conta id **2**, compose em `/opt/intranet-ramon`, serviços `chatwoot-web`/`chatwoot-worker`).
- Conventional Commits `feat(funil): …`/`test(funil): …`. Nunca `git add -A`: só os caminhos da task. Rodapé de atribuição da sessão que executar. Repo público: nenhum dado pessoal real (os nomes das stories são os fictícios do mockup).

## Review Focus

1. **Perfil salvo com o marcador em Proposta** ("Como a IA atende"): depois do E2, o lead com contrato criado fica em Assinatura, que está depois do marcador, e a IA passa a **só rascunhar** ali (antes, na Negociação, ela enviava). Quem usa nota: "a IA parou de responder 'como eu assino?'". Esperado: o Eduardo decide na Task 0 (mover o marcador para Assinatura pela tela, ou não). O teste que trava o comportamento está na Task 2 (`perfil_ia_spec`).
2. **ZapSign criado de novo** (reenvio, segundo contrato) para um lead que já está em Assinatura ou em Última chance: o lead fica onde está e nenhuma `FunilAcao` nova aparece no "IA moveu · Desfazer". Testes na Task 2 (`funil_regras_spec`).
3. **A etapa Assinatura não existe** (deploy subiu e a rake ainda não rodou, ou alguém removeu a etapa pela tela): o contrato é criado normalmente, o lead não anda e nada dá erro. Teste na Task 2.
4. **Lead em Assinatura que marca reunião** (dúvida do contrato com o Closer): continua em Assinatura e não volta para "Reunião agendada". Teste na Task 2 (`reuniao_agendamento_spec`).
5. **Saindo de Assinatura pelas telas:** perda sem motivo é recusada com a mensagem de sempre, e arrastar ou "›" para Fechado pede o valor (é ganho) e respeita o pular Documentos. Testes na Task 2 (`lead_spec`) e na Task 4 (`stage.spec.js`).

---

### Task 0: Leitura do banco, decisões do Eduardo e roteiro do E1 (sem código)

Esta task não abre PR. Ela deixa respondidas as perguntas que travam as Tasks 1 a 3. As respostas vão para o corpo do PR, na seção "Decisões".

**Files:**
- Create (fora do repo): `C:\Users\dudsl\AppData\Local\Temp\claude\<sessão>\scratchpad\p14-leitura.rb` e `p14-e1-cores.rb`

**Interfaces:**
- Produces: respostas (a)–(f) abaixo. A Task 1 usa (b), (c) e (d), a Task 5 usa (c) e (e). A (a) já foi respondida: **sim** (Eduardo, 07/12), e a Task 3 entra.

- [ ] **Step 1: Gravar o script só de leitura** `p14-leitura.rb` (não grava nada):

```ruby
a = Account.find(2)
puts '== Etapas: posição | nome | label | cor | tipo | prob | parado após | nome p/ cliente | leads'
a.lead_stages.each do |s|
  tipo = s.is_won ? 'ganho' : (s.is_lost ? 'perda' : 'aberta')
  puts [s.position, s.name, s.label, s.color, tipo, s.probability, s.stalled_after_days.inspect,
        s.nome_cliente.inspect, a.leads.where(lead_stage_id: s.id).count].join(' | ')
end
puts '== "Assinatura" ou fase-assinatura já em uso?'
p a.lead_stages.where('name = ? OR label = ?', 'Assinatura', 'fase-assinatura').pluck(:id, :name, :label)
puts '== Peças do funil automático'
p a.settings&.dig('funil_automatico')
puts '== Perfis salvos em Como a IA atende (base/marcador)'
ia = a.settings&.dig('ia_atendimento') || {}
puts "padrao: #{ia['padrao'].is_a?(Hash) ? ia['padrao'].slice('base', 'marcador') : ia['padrao'].inspect}"
%w[teses caixas].each { |t| (ia[t] || {}).each { |id, c| puts "#{t}:#{id}: #{c.is_a?(Hash) ? c.slice('base', 'marcador') : c.inspect}" } }
puts '== Fluxos publicados que citam etapa: id | nome | ativo | origem | chaves de etapa'
achar = lambda do |obj, acc|
  case obj
  when Hash then obj.each { |k, v| k.to_s.include?('etapa') ? acc << [k, v] : achar.(v, acc) }
  when Array then obj.each { |v| achar.(v, acc) }
  end
  acc
end
Fluxo.where(account: a).where.not(versao_publicada_id: nil).find_each do |f|
  refs = achar.(f.versao_publicada.grafo, [])
  puts [f.id, f.nome, f.ativo, f.origem, refs.inspect].join(' | ') if refs.any?
end
puts "== Teses que passam por Documentos: #{a.theses.where(passa_documentos: true).pluck(:name).inspect}"
puts "RAMON_ETAPA_DOCUMENTOS=#{ENV['RAMON_ETAPA_DOCUMENTOS'].inspect}"
```

- [ ] **Step 2: Entregar ao Eduardo o comando para rodar com `!`**

```
! cat "C:/Users/dudsl/AppData/Local/Temp/claude/<sessão>/scratchpad/p14-leitura.rb" | ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)"'
```

Esperado: a lista das 10 etapas de hoje (Novo … Perdido, com Documentos e Jurídico), nenhuma linha em "já em uso", e as outras seções preenchidas ou vazias. Se aparecer uma etapa chamada "Assinatura" sem label, pare: a rake da Task 1 levanta erro por nome repetido, então pergunte ao Eduardo se renomeia essa etapa ou se ela vira a Assinatura (nesse caso, gravar `label: 'fase-assinatura'` nela pelo runner é um passo à parte).

- [ ] **Step 3: Levar ao Eduardo, num bloco só, as decisões que travam** (com a recomendação e o porquê, em linguagem dele; formulário em blocos de até 4). A (a) **já está decidida** (sim, 07/12) e não volta ao formulário; o bloco leva só (b)–(f).
  - **(a) Pendência 5.5-6 — DECIDIDA 07/12: sim (Eduardo). Assinatura parada vai para Última chance (`FunilTempoJob`).** Era a recomendação: O Desenho 2 diz "Proposta ou Assinatura paradas → Última chance", e sem isso o lead que não assina fica parado em Assinatura para sempre. É código novo (Task 3) e só age com a peça `tempo_ultima_chance` ligada e com o prazo da etapa preenchido.
  - **(b) Label:** `fase-assinatura` (fixo para sempre; ele não vê na tela). Só confirmar.
  - **(c) O que o cliente lê no portal** quando o caso está na etapa nova (o portal mostra a trilha das etapas abertas, `show.html.erb`): "Assinatura" mesmo, ou um texto dele (ex.: "Assinatura do contrato"). É gate dele. O texto entra como 2º argumento da rake no deploy e **não vai para o código**. Lembrar que vírgula não cabe no argumento da rake.
  - **(d) Probabilidade e prazo de "parado" da Assinatura**, para ele preencher na Configuração do Funil depois do deploy. Sugestão: **85%** (acima dos 75% da Proposta de hoje) e **5 dias** (o mesmo da Proposta). Esses números entram também no `STAGE_CADENCE` do seed (Task 1), que só vale para conta nova.
  - **(e) Marcador dos perfis salvos** (saída "Perfis salvos" do Step 2): **só o marcador gravado exatamente em `fase-negociacao` muda de efeito** (`PerfilIa#estado` compara a posição da etapa com a do marcador nas etapas abertas). Se houver algum, mostrar o efeito do Review Focus 1 e perguntar se ele move o marcador para Assinatura pela tela "Como a IA atende" depois do deploy. Os outros casos não mudam. Com `_inicio` (padrão) e com as bases `cautelosa` e `equilibrada`, a Negociação já ficava depois do marcador, então era rascunho antes e a Assinatura também fica. Com `_fim` (`acelerada`) ou com o marcador em Última chance, a Assinatura fica antes do marcador e envia sozinha, como a Negociação já fazia.
  - **(f) Fluxos publicados** (saída do Step 2) com `para_etapa_ids` contendo o id da Negociação: o caminho "ZapSign criado" deixa de passar pela Negociação, e esses fluxos param de disparar nesse caminho. Mostrar a lista e perguntar se ele inclui a Assinatura no filtro pela tela de Automações. Lista vazia: dizer que não há impacto.

- [ ] **Step 4: Roteiro do E1 (passo 1, o Eduardo faz, independe do PR)**
  1. **Renomear pela tela:** no Funil, menu ⋯ do cabeçalho da coluna **Negociação** → "Renomear" → `Proposta`. O label `fase-negociacao` fica. Efeito: o histórico guarda o nome, então o `bi_stage_transitions` (Metabase) e a coorte de "qualificados" do painel do SDR perdem a série antiga. O time ainda não começou, então o efeito é pequeno, mas ele confere os cartões do Metabase que filtram etapa pelo nome.
  2. **Cores:** a tela só oferece uma paleta fixa de 10 cores (`StageHeaderMenu.vue:34-46`). Das 10 cores que este passo e o E2 gravam (as 9 da 5.5 e o índigo das reuniões), 6 não estão nela: `#0ea5e9`, `#6366f1`, `#f97316`, `#d946ef`, `#0f766e` e `#e5484d`. Por isso as cores vão por comando (sem código). Gravar `p14-e1-cores.rb`:

```ruby
a = Account.find(2)
cores = { 'fase-novo' => '#737373', 'fase-qualificacao' => '#0ea5e9', 'fase-reuniao-agendada' => '#6366f1',
          'fase-negociacao' => '#f59e0b', 'fase-ultima-chance' => '#f97316', 'fase-fechado' => '#14b8a6',
          'fase-documentos' => '#d946ef', 'fase-juridico' => '#0f766e' }
LeadStage.transaction do
  cores.each { |label, cor| a.lead_stages.find_by(label: label)&.update!(color: cor) }
  a.lead_stages.find_by!(is_lost: true).update!(color: '#e5484d')
end
a.lead_stages.reload.each { |s| puts "#{s.position}. #{s.name} (#{s.label}) #{s.color}" }
```

     Comando para ele: `! cat "<scratchpad>/p14-e1-cores.rb" | ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)"'`. A Reunião realizada **não** entra aqui: ela vira `#6366f1` junto do E2 (Task 5), como ele decidiu.
  3. Opcional: o "Nome para o cliente" de cada etapa aberta, pelo menu ⋯ da coluna (gate dele).

- [ ] **Step 5: Registrar as respostas** no rascunho do corpo do PR (seção "Decisões do Eduardo", com data). A (a) entra como "sim, 07/12": a Task 3 está no PR. Sem as respostas (b) e (c), não rode a Task 1 em produção (o código pode subir).

---

### Task 1: `Ramon::EtapaAssinatura` + rake + seed

**Files:**
- Create: `app/services/ramon/etapa_assinatura.rb`
- Modify: `lib/tasks/ramon_funil.rake` (task nova `etapa_assinatura`)
- Modify: `app/services/leads/seed_default_config_service.rb:2-18` (`STAGES` e `STAGE_CADENCE`)
- Test: `spec/services/ramon/etapa_assinatura_spec.rb` (novo), `spec/services/leads/seed_default_config_service_spec.rb`, `spec/models/account_spec.rb:340` (8 → 9), `spec/controllers/api/v1/accounts/lead_config_controller_spec.rb:12` (`body['stages'].size` 8 → 9)
- Modify: `docs/FORK-PONTOS-DE-REGISTRO.md` (+1 linha: `spec/models/account_spec.rb`, bloco `ramon(fase2a)` "semeia a configuração de leads", contagem de etapas do seed, fase 2A)

**Interfaces:**
- Consumes: `Ramon::EtapasPosVenda.reposicionar!(account, ancora, novas)` (é `module_function`: põe `novas` logo depois de `ancora` e regrava as posições 0..n só onde mudou).
- Produces:
  - `Ramon::EtapaAssinatura::LABEL = 'fase-assinatura'`: única fonte do label no Ruby. As Tasks 2 e 3 e o P15 (`MetaConversoes`, `Aplicar::ETAPAS`) leem daqui.
  - `Ramon::EtapaAssinatura::PROPOSTA = 'fase-negociacao'` (âncora da posição).
  - `Ramon::EtapaAssinatura.criar!(account, nome_cliente: nil) -> LeadStage`: idempotente, roda numa transação. Reaproveita a etapa pelo label (nome, cor e `nome_cliente` ficam como a equipe deixou) e cria com `name: 'Assinatura'`, `color: '#8b5cf6'` e `nome_cliente` (só na criação). Sempre a reposiciona logo depois de `PROPOSTA`. Levanta `ActiveRecord::RecordNotFound` sem etapa `fase-negociacao` e `ActiveRecord::RecordInvalid` se o nome "Assinatura" já for de outra etapa. Nos dois casos, nada é gravado.
  - Rake: `rails "ramon:funil:etapa_assinatura[account_id,nome_cliente]"` (nome_cliente opcional). Imprime `posição. nome (label) cor ganho|perdido`.
  - JS (para a Task 4; o P05 não precisa dele, ver Produces da Task 4): `export const ASSINATURA = 'fase-assinatura'` em `app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js`. Se o P05 já criou, reusar. Se não, criar na Task 4, com o mesmo valor do `LABEL`.

- [ ] **Step 1: Escrever o spec do módulo** (`spec/services/ramon/etapa_assinatura_spec.rb`). A conta seeda o funil no `after_create` e, depois desta task, o seed já traz a Assinatura. O `before` a apaga para simular a conta de produção.

```ruby
RSpec.describe Ramon::EtapaAssinatura do
  let(:account) { create(:account) }
  def labels = account.lead_stages.reload.map(&:label)

  before { account.lead_stages.find_by(label: described_class::LABEL)&.destroy! }

  it 'cria Assinatura aberta e roxa logo depois de Proposta, com Última chance em seguida', :aggregate_failures do
    etapa = described_class.criar!(account)

    expect(labels.index('fase-assinatura')).to eq(labels.index('fase-negociacao') + 1)
    expect(labels[labels.index('fase-assinatura') + 1]).to eq('fase-ultima-chance')
    expect(etapa).to have_attributes(name: 'Assinatura', color: '#8b5cf6', is_won: false, is_lost: false, nome_cliente: nil)
    expect(account.lead_stages.reload.map(&:position)).to eq((0...labels.size).to_a)
  end

  it 'grava o nome que o cliente lê só quando é passado' do
    expect(described_class.criar!(account, nome_cliente: 'Assinatura do contrato').nome_cliente).to eq('Assinatura do contrato')
  end

  it 'etapa já existente com o label: mantém nome, cor e nome para o cliente e volta para depois de Proposta', :aggregate_failures do
    antiga = account.lead_stages.create!(name: 'Contrato', label: 'fase-assinatura', color: '#123456', nome_cliente: 'X', position: 99)

    described_class.criar!(account, nome_cliente: 'Outro')

    expect(antiga.reload).to have_attributes(name: 'Contrato', color: '#123456', nome_cliente: 'X')
    expect(labels.index('fase-assinatura')).to eq(labels.index('fase-negociacao') + 1)
  end

  it 'rodar de novo não duplica nem mexe na ordem' do
    described_class.criar!(account)
    antes = account.lead_stages.reload.map { |s| [s.id, s.position] }

    described_class.criar!(account)

    expect(account.lead_stages.reload.map { |s| [s.id, s.position] }).to eq(antes)
  end

  it 'conta sem Proposta (fase-negociacao): levanta e não cria nada' do
    account.lead_stages.find_by!(label: 'fase-negociacao').destroy!

    expect { described_class.criar!(account) }.to raise_error(ActiveRecord::RecordNotFound)
    expect(account.lead_stages.exists?(label: 'fase-assinatura')).to be(false)
  end

  it 'nome "Assinatura" já usado por etapa sem label: levanta e não cria outra' do
    account.lead_stages.create!(name: 'Assinatura', position: 50)

    expect { described_class.criar!(account) }.to raise_error(ActiveRecord::RecordInvalid)
    expect(account.lead_stages.exists?(label: 'fase-assinatura')).to be(false)
  end
end
```

Se o Zeitwerk reclamar no CI (lição do #369/#371), troque por `RSpec.describe 'Ramon::EtapaAssinatura'` e `def described_class = Ramon::EtapaAssinatura`.

- [ ] **Step 2: Ajustar os specs do seed** (`spec/services/leads/seed_default_config_service_spec.rb`):
  - `'semeia 8 etapas…'` → `'semeia 9 etapas…'` e `eq(9)`. Faça o mesmo em `spec/models/account_spec.rb:340` e em `spec/controllers/api/v1/accounts/lead_config_controller_spec.rb:12` (`body['stages'].size`). Antes de commitar, rode `git grep -n -E "(lead_stages\.count|stages'\]\.size)\)\.to eq\(8\)" spec`. Esperado: nenhuma linha.
  - Novo:

```ruby
it 'Assinatura (roxa) logo depois de Negociação; as duas reuniões em índigo', :aggregate_failures do
  described_class.new(account).perform
  expect(account.lead_stages.map(&:label)).to eq(%w[fase-novo fase-qualificacao fase-reuniao-agendada fase-reuniao-realizada
                                                    fase-negociacao fase-assinatura fase-ultima-chance fase-fechado fase-perdido])
  expect(account.lead_stages.find_by(label: 'fase-assinatura')).to have_attributes(name: 'Assinatura', color: '#8b5cf6', is_won: false)
  expect(account.lead_stages.where(label: %w[fase-reuniao-agendada fase-reuniao-realizada]).pluck(:color).uniq).to eq(['#6366f1'])
end
```

- [ ] **Step 3: Conferir o vermelho (lido, sem Ruby local).** Rode `rubocop-vps spec/services/ramon/etapa_assinatura_spec.rb spec/services/leads/seed_default_config_service_spec.rb`. Esperado: `no offenses`. O vermelho esperado, lido no código, é `NameError: uninitialized constant Ramon::EtapaAssinatura` no spec novo e `expected: 9, got: 8` nos três de contagem. Não faça push só para ver o vermelho: o vermelho e o verde de verdade aparecem no CI do PR em rascunho (Step 8).

- [ ] **Step 4: Implementar `Ramon::EtapaAssinatura.criar!(account, nome_cliente: nil) -> LeadStage`** em `app/services/ramon/etapa_assinatura.rb`. Use `module_function`, como o `EtapasPosVenda`. Dentro de `account.transaction`: `proposta = account.lead_stages.find_by!(label: PROPOSTA)`; `account.lead_stages.find_or_create_by!(label: LABEL) { |nova| nova.assign_attributes(name: 'Assinatura', color: '#8b5cf6', nome_cliente: nome_cliente) }`; `Ramon::EtapasPosVenda.reposicionar!(account, proposta, [etapa])`; devolve a etapa. Comentário de topo dizendo para que serve (Desenho 2, passo E2) e: `# ponytail: conta nova ganha a Assinatura pelo seed; esta rake é para a conta que já existe.`

- [ ] **Step 5: Seed.** Em `STAGES`, inserir depois de Negociação `{ name: 'Assinatura', label: 'fase-assinatura', color: '#8b5cf6', is_won: false, is_lost: false }`, e trocar a cor de Reunião agendada (`#8b5cf6`) e de Reunião realizada (`#06b6d4`) por `'#6366f1'`. Em `STAGE_CADENCE`: `'Assinatura' => [85, 5]` (ou os valores da resposta (d)). **Não** renomear Negociação no seed: vários specs acham a etapa pelo nome e o `seed_stages` cria por `find_or_create_by!(name:)`, então renomear criaria uma segunda etapa com o mesmo label numa conta antiga. Comentário: `# ponytail: nomes e as outras cores da 5.5 vivem no banco (E1); o seed só não deixa Assinatura e Reunião com a mesma cor.`

- [ ] **Step 6: Rake** em `lib/tasks/ramon_funil.rake`, no padrão da `etapas_pos_venda`:

```ruby
desc 'Cria a etapa Assinatura logo depois de Proposta (idempotente). Uso: rake "ramon:funil:etapa_assinatura[account_id,nome_cliente]"'
task :etapa_assinatura, [:account_id, :nome_cliente] => :environment do |_task, args|
  # account, criar!(account, nome_cliente: args[:nome_cliente].presence), e a lista com a cor
end
```

  A lista imprime `"#{s.position}. #{s.name} (#{s.label}) #{s.color} #{'ganho' if s.is_won}#{'perdido' if s.is_lost}"`.

- [ ] **Step 7: Lint e FORK-PONTOS.** Rode `rubocop-vps app/services/ramon/etapa_assinatura.rb app/services/leads/seed_default_config_service.rb lib/tasks/ramon_funil.rake spec/services/ramon/etapa_assinatura_spec.rb spec/services/leads/seed_default_config_service_spec.rb spec/models/account_spec.rb spec/controllers/api/v1/accounts/lead_config_controller_spec.rb`. Esperado: `no offenses`. Acrescente em `docs/FORK-PONTOS-DE-REGISTRO.md` a linha do `spec/models/account_spec.rb` (veja Files).

- [ ] **Step 8: Commit, push e PR em rascunho**

```bash
git add app/services/ramon/etapa_assinatura.rb lib/tasks/ramon_funil.rake app/services/leads/seed_default_config_service.rb spec/services/ramon/etapa_assinatura_spec.rb spec/services/leads/seed_default_config_service_spec.rb spec/models/account_spec.rb spec/controllers/api/v1/accounts/lead_config_controller_spec.rb docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(funil): etapa Assinatura depois de Proposta (rake idempotente e seed)"
git push -u origin feat/etapa-assinatura
gh pr create --draft --base ramon --title "feat(funil): etapa Assinatura (Desenho 2, passo 2)" --body "Rascunho; corpo final na Task 5."
```

  Esperado no CI do PR: `etapa_assinatura_spec`, `seed_default_config_service_spec`, `account_spec` e `lead_config_controller_spec` verdes.

---

### Task 2: ZapSign criado leva a Assinatura; Assinatura entra nas origens de Última chance

**Files:**
- Modify: `app/services/ramon/funil_regras.rb:5-8`
- Modify: `app/services/ramon/funil_observador/aplicar.rb:5-6`
- Test: `spec/services/ramon/funil_regras_spec.rb`, `spec/services/ramon/funil_observador/aplicar_spec.rb`, `spec/services/ramon/reuniao_agendamento_spec.rb`, `spec/services/ramon/perfil_ia_spec.rb`, `spec/models/lead_spec.rb`

**Interfaces:**
- Consumes: `Ramon::EtapaAssinatura::LABEL` (Task 1). A Assinatura existe nas contas de spec pelo seed.
- Produces: `Ramon::FunilRegras.contrato_criado(lead)` com a mesma assinatura, agora levando a `LABEL` (só para a frente, peça `zapsign_negociacao`, `FunilAcao` com `acao: 'mover_etapa'`, `alvo: <nome da etapa>`, `desfazer: { 'etapa_id' => <de onde>, 'etapa_produzida_id' => <assinatura> }`). `Aplicar::ETAPAS['ultima_chance']` tem as origens `['fase-reuniao-realizada', 'fase-negociacao', Ramon::EtapaAssinatura::LABEL]`.

- [ ] **Step 1: Specs do `contrato_criado`** (`funil_regras_spec.rb`, `describe '.contrato_criado'`). Adicione `let(:assinatura) { account.lead_stages.find_by!(label: 'fase-assinatura') }`.
  - Troque o primeiro exemplo por `'com a peça on leva de Reunião realizada a Assinatura e registra'`: `lead.reload.lead_stage.label == 'fase-assinatura'` e `FunilAcao.last` com `acao: 'mover_etapa', alvo: 'Assinatura', peca: 'zapsign_negociacao'`.
  - Novos:

```ruby
it 'leva de Qualificação a Assinatura' do
  ligar('zapsign_negociacao')
  lead.update!(lead_stage: account.lead_stages.find_by!(label: 'fase-qualificacao'))
  described_class.contrato_criado(lead)
  expect(lead.reload.lead_stage).to eq(assinatura)
end

it 'leva de Proposta a Assinatura, com o desfazer de volta a Proposta' do
  ligar('zapsign_negociacao')
  proposta = account.lead_stages.find_by!(label: 'fase-negociacao')
  lead.update!(lead_stage: proposta)
  described_class.contrato_criado(lead)
  expect(lead.reload.lead_stage).to eq(assinatura)
  expect(FunilAcao.last.desfazer).to eq('etapa_id' => proposta.id, 'etapa_produzida_id' => assinatura.id)
end

it 'já em Assinatura (contrato reenviado): fica e não registra nada' do
  ligar('zapsign_negociacao')
  lead.update!(lead_stage: assinatura)
  described_class.contrato_criado(lead)
  expect(lead.reload.lead_stage).to eq(assinatura)
  expect(FunilAcao.count).to eq(0)
end

it 'conta sem a etapa Assinatura: não move, não levanta e não registra' do
  ligar('zapsign_negociacao')
  assinatura.destroy!
  expect { described_class.contrato_criado(lead) }.not_to raise_error
  expect(lead.reload.lead_stage.label).to eq('fase-reuniao-realizada')
  expect(FunilAcao.count).to eq(0)
end
```

  - Os exemplos de Última chance, Perdido e "peça off" ficam como estão: continuam valendo.
  - Em `describe '.contrato_assinado'`, novo: `'lead em Assinatura vira ganho na etapa de entrada'`, com a peça `zapsign_ganho` on, lead em `assinatura` → `lead.reload.lead_stage` `is_won` e label `'fase-fechado'` (chave de Documentos desligada no CI).

- [ ] **Step 2: Spec do observador** (`aplicar_spec.rb`, `describe 'etapa'`): `'ultima_chance leva Assinatura a Última chance'`. O lead está em `fase-assinatura` (num `context` com `let(:etapa) { 'fase-assinatura' }`, porque o `let(:lead)` do arquivo lê a etapa de `etapa`), `aplicar('etapa' => 'ultima_chance', 'etapa_motivo' => 'vou pensar no contrato')` → label `'fase-ultima-chance'`, e `FunilAcao.last` com `peca: 'etapa_ia'`.

- [ ] **Step 3: Specs que travam o comportamento (passam sem código; Review Focus 1, 4 e 5):**
  - `reuniao_agendamento_spec.rb`, no padrão do `'nunca regride a etapa de quem já passou de Reunião agendada'`: `'lead em Assinatura que marca reunião continua em Assinatura'` (`lead.update!(lead_stage: assinatura)`; `agendar`; `lead.reload.lead_stage == assinatura`).
  - `perfil_ia_spec.rb`, no padrão das linhas 36-41:

```ruby
it 'marcador em Proposta: na Assinatura a IA só rascunha; marcador na Assinatura: envia sozinha', :aggregate_failures do
  gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => 'fase-negociacao' })
  expect(described_class.de(conversa).estado(etapa['fase-assinatura'])).to eq(:rascunho)
  gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => 'fase-assinatura' })
  expect(described_class.de(conversa).estado(etapa['fase-assinatura'])).to eq(:sozinha)
end
```

  - `lead_spec.rb`: `'pessoa marcando perdido saindo de Assinatura sem motivo é recusada'`. Com `Current.user = create(:user, account: account)` (e `Current.reset` no `after`), o lead em `fase-assinatura` e `lead.update(lead_stage: account.lead_stages.find_by!(is_lost: true))`: `false`, e `lead.errors[:base]` inclui `'Escolha o motivo da perda para marcar o lead como perdido.'`.

- [ ] **Step 4: Conferir o vermelho (lido).** `rubocop-vps` nos specs tocados. Esperado: `no offenses`. O vermelho esperado é: os novos de `contrato_criado` falham com `expected "fase-assinatura", got "fase-negociacao"`, e o do observador falha com `got "fase-assinatura"`. Os do Step 3 passam (são trava, não driver; diga isso no PR). O vermelho e o verde de verdade aparecem no CI do PR em rascunho.

- [ ] **Step 5: Implementar.**
  - `funil_regras.rb`: em `contrato_criado`, troque `'fase-negociacao'` por `Ramon::EtapaAssinatura::LABEL`. O comentário passa a ser `# Contrato criado no ZapSign → Assinatura (Desenho 2; só avança, nunca volta). Sem a etapa, nada muda.` e ganha a linha `# ponytail: sem cair na Proposta quando a Assinatura não existe; o deploy roda a rake logo depois do up.` A peça continua `'zapsign_negociacao'`.
  - `aplicar.rb`: `'ultima_chance' => ['fase-ultima-chance', ['fase-reuniao-realizada', 'fase-negociacao', Ramon::EtapaAssinatura::LABEL]]`. O `SYSTEM_PROMPT` do `FunilObservador` **não** muda (fora do escopo; registrar no PR que "ultima_chance só depois da reunião" segue no prompt).

- [ ] **Step 6: Lint e CI.** Rode `rubocop-vps app/services/ramon/funil_regras.rb app/services/ramon/funil_observador/aplicar.rb spec/services/ramon/funil_regras_spec.rb spec/services/ramon/funil_observador/aplicar_spec.rb spec/services/ramon/reuniao_agendamento_spec.rb spec/services/ramon/perfil_ia_spec.rb spec/models/lead_spec.rb`. Esperado: `no offenses`. CI verde, inclusive `zapsign_contract_service_spec` (que só confere a chamada de `contrato_criado`).

- [ ] **Step 7: Commit**

```bash
git add app/services/ramon/funil_regras.rb app/services/ramon/funil_observador/aplicar.rb spec/services/ramon/funil_regras_spec.rb spec/services/ramon/funil_observador/aplicar_spec.rb spec/services/ramon/reuniao_agendamento_spec.rb spec/services/ramon/perfil_ia_spec.rb spec/models/lead_spec.rb
git commit -m "feat(funil): ZapSign criado leva o lead a Assinatura"
git push
```

  Esperado: CI do PR verde.

---

### Task 3: Assinatura parada → Última chance (pendência 5.5-6: "sim", Eduardo, 07/12)

Entra no PR. O código só age com a peça `tempo_ultima_chance` ligada e com o prazo da etapa preenchido.

**Files:**
- Modify: `app/jobs/ramon/funil_tempo_job.rb:1-2,12,30-35`
- Test: `spec/jobs/ramon/funil_tempo_job_spec.rb`

**Interfaces:**
- Consumes: `Ramon::EtapaAssinatura::LABEL`, e `cada_parado(account, label) { |lead| … }` (já existe: lock por lead e erro isolado).
- Produces: `Ramon::FunilTempoJob::ORIGENS_ULTIMA_CHANCE = ['fase-negociacao', Ramon::EtapaAssinatura::LABEL].freeze`. O método privado `avancar_negociacao` vira `avancar_para_ultima_chance(account)`. O motivo da `FunilAcao` passa a ser `"#{lead.lead_stage.name} parada sem resposta"` (o nome do banco: "Proposta parada…" depois do E1).

- [ ] **Step 1: Specs** (`funil_tempo_job_spec.rb`). Use `let(:assinatura) { account.lead_stages.find_by!(label: 'fase-assinatura') }`.

```ruby
it 'Assinatura parada vai para Última chance, com o desfazer' do
  lead = lead_parado(assinatura, assinatura.stalled_after_days + 1)
  described_class.perform_now
  expect(lead.reload.lead_stage).to eq(ultima_chance)
  acao = FunilAcao.find_by(lead: lead, peca: 'tempo_ultima_chance')
  expect(acao.desfazer).to eq('etapa_id' => assinatura.id, 'etapa_produzida_id' => ultima_chance.id)
  expect(acao.motivo).to eq('Assinatura parada sem resposta')
end

it 'Assinatura sem prazo de parado (nil) nunca anda' do
  assinatura.update!(stalled_after_days: nil)
  lead = lead_parado(assinatura, 90)
  described_class.perform_now
  expect(lead.reload.lead_stage).to eq(assinatura)
end

it 'o motivo usa o nome atual da etapa (Negociação renomeada para Proposta)' do
  negociacao.update!(name: 'Proposta')
  lead = lead_parado(negociacao, negociacao.stalled_after_days + 1)
  described_class.perform_now
  expect(FunilAcao.find_by(lead: lead, peca: 'tempo_ultima_chance').motivo).to eq('Proposta parada sem resposta')
end
```

  Os exemplos existentes (Negociação parada, não anda duas etapas, cliente escreveu há 1 dia, chaves off, erro isolado, conta sem Última chance) continuam sem mudança.

- [ ] **Step 2: Conferir o vermelho (lido).** `rubocop-vps spec/jobs/ramon/funil_tempo_job_spec.rb`. Esperado: `no offenses`. O vermelho esperado é: o 1º falha com `expected Última chance, got Assinatura`, e o 3º falha com `got "Negociação parada sem resposta"`. O 2º passa (trava). O vermelho e o verde de verdade aparecem no CI do PR.

- [ ] **Step 3: Implementar.** `avancar_para_ultima_chance(account)` faz `ORIGENS_ULTIMA_CHANCE.each { |label| cada_parado(account, label) { |lead| Ramon::FunilRegras.mover_para_frente(lead, 'fase-ultima-chance', peca: 'tempo_ultima_chance', motivo: "#{lead.lead_stage.name} parada sem resposta") } }`. Atualize o comentário do topo para "Proposta ou Assinatura parada → Última chance" e a chamada em `perform`.

- [ ] **Step 4: Lint e CI.** Rode `rubocop-vps app/jobs/ramon/funil_tempo_job.rb spec/jobs/ramon/funil_tempo_job_spec.rb`. Esperado: `no offenses` e o CI verde.

- [ ] **Step 5: Commit**

```bash
git add app/jobs/ramon/funil_tempo_job.rb spec/jobs/ramon/funil_tempo_job_spec.rb
git commit -m "feat(funil): Assinatura parada vai para Última chance"
git push
```

---

### Task 4: Gates do front com a etapa nova + story e prints do quadro

O front não muda de comportamento. O que muda são o teste dos gates e duas Variants da story do Funil para o print "antes | depois | mockup".

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js` (só `export const ASSINATURA = 'fase-assinatura';`, se o P05 ainda não criou)
- Test: `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js`
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue` (2 Variants)

**Interfaces:**
- Consumes: `entraNoGanho(destino, origem)`, `pulaDocumentos(destino, origem, lead, etapas, ligada)`, `DOCUMENTOS` de `helpers/stage.js`. A saída da Task 0, Step 2 (etapas de hoje no banco).
- Produces: `ASSINATURA` (para os gates e testes desta task e para quem precisar achar a etapa pelo label). O P05 **não** o consome: o `proximaEtapa` dele leva ao ganho a última etapa aberta antes de Última chance sem olhar o label, e depois do E2 essa etapa é a Assinatura (teste "Assinatura e Última chance vão ao ganho" do P05, Task 1). Variants `etapas-antes` e `etapas-e2` em `Ramon/Funil`.

- [ ] **Step 1: Teste dos gates** (`stage.spec.js`), com fixture própria:

```js
const assinatura = { id: 6, label: ASSINATURA, is_won: false, is_lost: false };
const fechado = { id: 8, label: 'fase-fechado', is_won: true };
const documentos = { id: 9, label: DOCUMENTOS, is_won: true };

it('ASSINATURA é o mesmo label do Ruby (Ramon::EtapaAssinatura::LABEL)', () => {
  expect(ASSINATURA).toBe('fase-assinatura');
});
it('sair de Assinatura para Fechado é ganho (pede valor)', () => {
  expect(entraNoGanho(fechado, assinatura)).toBe(true);
});
it('de Assinatura para Fechado com a tese em Documentos pede o motivo de pular', () => {
  const lead = { thesis_passa_documentos: true, docs_total: 3 };
  expect(pulaDocumentos(fechado, assinatura, lead, [assinatura, fechado, documentos], true)).toBe(true);
});
it('de Assinatura para Documentos não pede motivo de pular', () => {
  const lead = { thesis_passa_documentos: true, docs_total: 3 };
  expect(pulaDocumentos(documentos, assinatura, lead, [assinatura, fechado, documentos], true)).toBe(false);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js`. Esperado, se o export ainda não existe: FAIL só no 1º teste (`expected undefined to be 'fase-assinatura'`). O ESM do vitest não quebra a importação de um nome que falta: ele vira `undefined`, e por isso o teste do valor existe. Se o P05 já criou o export, os quatro passam de primeira (trava). Crie o export em `stage.js` (com um comentário de uma linha: "label da etapa Assinatura, igual a `Ramon::EtapaAssinatura::LABEL`") e rode de novo. Esperado: PASS (os gates já são por `is_won`; o teste trava o aceite "ganho e perda saindo de Assinatura passam pelos mesmos gates").

- [ ] **Step 3: Variants na story** (`Funil.story.vue`). Crie duas listas de etapas com ids 21–31 e uma lista de leads `LEADS_ETAPAS`, e uma função `trocarFunil(stages)` que faz `API.lead_config.stages = stages`, `LEADS.splice(0, LEADS.length, ...LEADS_ETAPAS)` e `API.ramon_dashboard.conversion = CONVERSAO_ETAPAS`, chamada no `init-state` antes do que o `colunas` faz. Isso funciona porque o `dispatch('leadConfig/get')` do topo da story só lê a resposta depois do render, e a harness roda o `init-state` no 1º render da Variant. Os títulos das Variants são exatamente `etapas-antes` e `etapas-e2`, porque a harness casa o `?v=` com o `title`. Template igual ao da Variant `Colunas`. Cada etapa tem `position` 1…11 na ordem abaixo, e as de label protegido (`fase-qualificacao` e as duas de reunião) têm `automacao: true`, como na `STAGES` de hoje.
  - "Antes" aqui é o **banco de hoje**, não o código de hoje. O front não muda neste pacote, então não é preciso o worktree destacado em `origin/ramon` da spec §8.2.
  - `STAGES_E2` (o banco depois do E1 e do E2), na ordem: Novo `fase-novo` `#737373` · Qualificação `fase-qualificacao` `#0ea5e9` · Reunião agendada `fase-reuniao-agendada` `#6366f1` · Reunião realizada `fase-reuniao-realizada` `#6366f1` · Proposta `fase-negociacao` `#f59e0b` · **Assinatura `fase-assinatura` `#8b5cf6`** · Última chance `fase-ultima-chance` `#f97316` · Fechado `fase-fechado` `#14b8a6` (`is_won`) · Documentos `fase-documentos` `#d946ef` (`is_won`) · Jurídico `fase-juridico` `#0f766e` (`is_won`) · Perdido `#e5484d` (`is_lost`). `probability`: 10, 25, 40, 60, 75, 85, 50, 100, 100, 100, 0.
  - `STAGES_HOJE`: os nomes, labels, cores e ordem **lidos na Task 0** (Negociação no lugar de Proposta, sem Assinatura).
  - `LEADS_ETAPAS` (nomes fictícios do mockup, `funil.html` `ETAPAS` linhas 270–312). Proposta com os 4 do mockup: Gilmar Schmitt (R$ 9.600, Trabalhista · Joinville), Sérgio Wagner (R$ 4.800, Isenção de IR · Joinville), Denise Rocha (R$ 6.000, BPC/LOAS · Tubarão) e Rafael Medeiros (R$ 12.000, Trabalhista · Tubarão). Assinatura com Ivone Bittencourt (R$ 7.200, Auxílio-acidente · Blumenau) e Luciana Back (R$ 7.200, Auxílio-acidente · Itajaí). Mais um lead em Novo e um em Qualificação. Assim, a contagem e a soma das duas colunas batem com o print: Proposta 4 · R$ 32.400,00 e Assinatura 2 · R$ 14.400,00. No `etapas-antes`, os de Assinatura ficam na Negociação (6 · R$ 46.800,00).
  - `CONVERSAO_ETAPAS` (valores do mockup, D20 = conversão), por `stage_id`: Novo 62, Qualificação 48, Proposta 58, Assinatura 72, Última chance 30, Fechado 95, Documentos 88. No `etapas-antes`, a Negociação fica com 58 e não há Assinatura.

- [ ] **Step 4: Lint.** `npx eslint app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue`. Esperado: sem erro.

- [ ] **Step 5: Prints.** Copie `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/` (se ainda não estiver lá) e rode `npx vite --config tmp/design-harness/vite.config.mjs` da raiz do worktree (porta 6180). Com o comando do Chrome da spec §8.1 (`--headless=new --disable-gpu --hide-scrollbars`), com os ajustes da §8.2 (`--virtual-time-budget=20000`, `--window-size=3400,900` para caberem as 11 colunas, `--user-data-dir` próprio, saída com caminho **absoluto**), fotografe:
  - `http://localhost:6180/?s=Funil&v=etapas-antes` e `…&tema=dark`
  - `http://localhost:6180/?s=Funil&v=etapas-e2` e `…&tema=dark`
  - O alvo do mockup já existe: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\funil-claro.png` e `funil-escuro.png`. Se precisar regenerar, use `mockup/funil.html?tema=light` e `?tema=dark`, a 1440×900, como na spec §8.1.

  Abra cada PNG com a ferramenta Read.

- [ ] **Step 6: Aceite contra os prints** (prompt §6.3 e §9 E2, só o que é deste pacote). Cole a lista marcada no PR:
  - [ ] Colunas na ordem do banco: Novo · Qualificação · Reunião agendada · Reunião realizada · Proposta · **Assinatura** · Última chance · Fechado · Documentos · Jurídico · Perdido. As duas de reunião são a diferença aceita enquanto o E3 não sai (spec §8.3).
  - [ ] A ordem Proposta → Assinatura → Última chance é a mesma do mockup (`funil-claro.png`, 3ª e 4ª colunas).
  - [ ] A bolinha/pílula da Assinatura é `#8B5CF6` (D5 = bolinha, cor de `lead_stages.color`). Reunião agendada e Reunião realizada são índigo `#6366F1`, diferente da Assinatura. A Proposta é `#F59E0B`. Vale nos dois temas (a cor vem do banco, igual no claro e no escuro).
  - [ ] Cabeçalho e rodapé das duas colunas como no mockup: Proposta "4 · 58%" e soma R$ 32.400,00; Assinatura "2 · 72%" e soma R$ 14.400,00 (o formato do número e o "Soma ⌄" são do P12).
  - [ ] Os cartões em Assinatura abrem, arrastam e mostram o tempo na etapa como os das outras colunas. Nenhum erro no console do harness.
  - [ ] Nada além disso muda entre `etapas-antes` e `etapas-e2` (pele, larguras e cartão são do P12).
  - A coluna Assinatura **vazia** não tem Variant aqui. Ela nasce vazia em produção depois da rake, e o smoke item 1 confere. A área "Arraste um lead para cá" do `#vazio` é do P12.

- [ ] **Step 7: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon/helpers/stage.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/stage.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue
git commit -m "test(funil): gates e story do quadro com a etapa Assinatura"
git push
```

  Esperado: CI do PR verde (o `frontend-fe` roda o vitest).

---

### Task 5: PR, página comparar do pacote H, roteiro de smoke e comando de deploy

**Files:**
- Create (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\H-etapas\comparar.html` (+ os 4 PNG do hub copiados ao lado)
- Modify (fora do repo): `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, na próxima letra livre)

**Interfaces:**
- Consumes: as respostas da Task 0, os prints da Task 4 e o CI verde das Tasks 1 a 4.

- [ ] **Step 1: Revisão do Matt.** Rode `mattpocock-skills:code-review` desde `origin/ramon` (padrões do repo + este plano e a spec §10.4 como "spec"). Aplique o que for confirmado com commit próprio e CI verde.

- [ ] **Step 2: Corpo do PR e saída do rascunho.** Reescreva o corpo do PR aberto na Task 1 (`gh pr edit --body-file <arquivo>`) pela `mattpocock-skills:pr` e rode `gh pr ready`. O corpo contém: o porquê (Desenho 2, resposta 2 de 07/12), o que muda, as decisões do Eduardo da Task 0 com data, as decisões de 07/12 que valem aqui (Reunião realizada `#6366F1`; Closer só recebe com reunião, nada de comissão mudou), o que fica fora (P15/E3, o prompt do observador, a paleta do `StageHeaderMenu`, o destaque do roteiro no `LeadPlaybook` para Assinatura), a lista de aceite da Task 4 marcada, e o comando de deploy do Step 5. Por fim, o rodapé de atribuição.

- [ ] **Step 3: `comparar.html`** do pacote H, no formato da spec §8.2: uma linha por estado, três colunas **antes | depois | mockup**, primeiro o claro, depois o escuro.
  - Linha "Quadro · claro": `etapas-antes` | `etapas-e2` | `funil-claro.png`.
  - Linha "Quadro · escuro": as mesmas três, com `funil-escuro.png`.
  - Legenda curta em cada linha: "a pele é do pacote G; aqui vale ordem, cor e coluna nova; as colunas de reunião saem no H2".
  - Os prints do hub têm 3400 de largura (11 colunas) e o do mockup tem 1440. Cada célula mostra a imagem com `width:100%` e um link para abrir no tamanho real. O mockup é recortado só no quadro (sem o trilho e o menu), como na spec §8.2.

  Entregue o caminho clicável da pasta ao Eduardo para aprovar.

- [ ] **Step 4: Merge** com CI verde (ritmo do hub: merge contínuo). O **deploy só depois** do "aprovado" do Eduardo no `comparar.html` e com as respostas (b) e (c) da Task 0.

- [ ] **Step 5: Comando de deploy para o Eduardo rodar com `!`** (o código sobe e a rake roda logo em seguida, para o ZapSign não cair numa conta sem Assinatura). Troque `<NOME_CLIENTE>` pela resposta (c), ou apague `,<NOME_CLIENTE>` se ele aprovou "Assinatura":

```
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1 && docker compose exec -T chatwoot-web bundle exec rails "ramon:funil:etapa_assinatura[2,<NOME_CLIENTE>]" && docker compose exec -T chatwoot-web bundle exec rails runner "Account.find(2).lead_stages.find_by!(label: %q(fase-reuniao-realizada)).update!(color: %q(#6366f1)); puts %q(reuniao realizada indigo)"'
```

  Esperado: primeiro o sha do merge (se vier o sha antigo, a imagem do merge ainda não foi publicada: pare antes da rake, que não existiria, e rode de novo depois do `ramon-publish`; se o `pull` cair por reset do GHCR, repita); depois a lista das 11 etapas, com `5. Assinatura (fase-assinatura) #8b5cf6` logo depois da Proposta/Negociação (a posição exata depende do banco), e `reuniao realizada indigo`. O web responde 200 em cerca de 2 minutos. Sem migração.

- [ ] **Step 6: Roteiro de smoke** (seção nova no consolidado, título `## <letra>. Etapa Assinatura — Desenho 2 passo 2 (PR #<n> — NO AR <data>, VPS web+worker=<sha>, sem migração; rake etapa_assinatura[2] rodada)`). O Eduardo marca cada item:
  1. Funil: a coluna **Assinatura** aparece logo depois de Proposta, roxa e **vazia** (só a contagem, sem quebrar a largura). As duas de reunião ficam índigo. Nenhuma coluna some, e "Raias" e "Lista" abrem.
  2. Configuração do Funil: preencher probabilidade e "parado após" da Assinatura (resposta (d)). Os valores ficam gravados ao reabrir a tela, e a probabilidade entra na previsão ponderada.
  3. Num lead de teste em Qualificação ou Proposta, criar o contrato pelo ZapSign (peça `zapsign_negociacao` ligada): o lead vai sozinho para Assinatura, e o cartão mostra "IA moveu · Desfazer". Desfazer o devolve para a etapa anterior.
  4. Arrastar esse lead de Assinatura para Fechado: abre a janela de valor. Arrastar para Perdido: pede o motivo.
  5. Painel do lead e cabeçalho da conversa desse lead mostram a etapa "Assinatura" com a bolinha roxa, e o seletor de etapa lista a Assinatura.
  6. Portal do cliente (link mágico do lead de teste): a trilha mostra o texto aprovado na resposta (c).
  7. "Como a IA atende": a Trilha mostra a Assinatura entre Proposta e Última chance. Se a resposta (e) foi mover o marcador, conferir que ele ficou na Assinatura.
  8. Task 3 (decidida 07/12): com `tempo_ultima_chance` ligada, um lead de teste parado em Assinatura além do prazo vai para Última chance no job do dia seguinte, com o motivo "Assinatura parada sem resposta".
  9. Fluxos da resposta (f), se havia algum: conferir que dispararam no caminho novo, ou que o filtro foi ajustado.

- [ ] **Step 7: Registro.** Atualize a memória do hub (`ramon-hub-plano-mestre-e-frentes.md` e `liderhub-visual-no-hub.md`) com "P14 NO AR", o sha, a letra do smoke e o que falta (H2/P15). Remova o worktree depois do deploy conferido.
