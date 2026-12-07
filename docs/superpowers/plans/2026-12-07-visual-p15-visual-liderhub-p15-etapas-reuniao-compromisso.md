# Visual LiderHub · P15 — Etapas passo 3: reunião como compromisso (tirar Reunião agendada e Reunião realizada) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a reunião deixa de ser etapa e passa a ser compromisso. Marcar uma reunião não move mais o lead. Registrar a reunião leva o lead à **Proposta**, só para a frente. Nenhum código, fluxo semeado, perfil pronto ou tela depende mais de `fase-reuniao-agendada` / `fase-reuniao-realizada`. Assim o Eduardo consegue remover as duas etapas pela tela, e o Funil fica com as 9 colunas do mockup (`funil-claro.png` / `funil-escuro.png`).

**Architecture:** o PR **tira dependências e não cria nada novo**. (1) A marcação (`Ramon::ReuniaoAgendamento`) perde o `advance_stage`. O fluxo migrado "Reunião marcada" perde o passo `mover_etapa`, e com isso some `Ramon::Fluxos::Reunioes.com_etapa`, que quebra sem a etapa. (2) O registro (`LeadComercial#registrar_reuniao!`) troca o destino para `fase-negociacao` (Proposta). `LeadStage::AUTOMATION_LABELS` perde os dois labels e `FunilObservador::Aplicar::ETAPAS` perde a origem `fase-reuniao-realizada`. (3) No Perfil da IA, a Equilibrada vai "até a proposta". Os perfis salvos com o marcador antigo são lidos como Proposta num ponto só (`Ramon::PerfilIa.normalizar`), sem migração e sem rake. (4) `MetaConversoes`, o seed, as três telas e as fixtures acompanham. A remoção das etapas, com a mudança dos leads para outra etapa (`StageMergeJob`), é **operação do Eduardo pela tela**, depois do deploy. Antes dela, um levantamento só de leitura no banco serve de trava.

**Tech Stack:** Rails (fork Chatwoot v4.15.1), RSpec (só no CI), Vue 3 `<script setup>` + Vuex, Vitest, JSON dos fluxos semeados (`db/seeds/ramon/fluxos/`).

**Spec:** `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md` §10.4 (E3), §5.2 pergunta 17, §5.5 itens 3 e 7, §8.3. O detalhe está em `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` §9, tabela "E3 · passo 3" (linhas 2844–2862), §5.5 (cores e ordem das 9 etapas) e §6.3, "Aceite da 6.3 contra os prints" (item "Colunas na ordem da 5.5 … nenhuma coluna de reunião"). A fonte de negócio é `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md` §1, §4 "Desenho 2 · Passo 3" e §6. Pacote de aprovação **H2 · Etapas (passo 3)**.

**Regra de engenharia (Eduardo):** neste PR entram as skills do Matt. `mattpocock-skills:tdd`: spec antes do código em cada task. `mattpocock-skills:codebase-design`: uma costura por regra, sem camada nova. `mattpocock-skills:code-review` antes do merge, nunca revisão genérica. `mattpocock-skills:pr` no corpo do PR.

**Costuras de teste (combinadas neste plano; nenhum teste fora delas):**
1. `Ramon::ReuniaoAgendamento.call`, mais o semear dos fluxos de reunião (`Ramon::Fluxos::Reunioes.semear`) e a comparação código × fluxos (`Ramon::Fluxos::CompararAgendamentos`). Pega: etapa que ainda anda, Closer que deixa de ser atribuído, fluxo semeado com `mover_etapa`. Não pega o fluxo já gravado no banco da VPS (esse fica para o levantamento da Task 1 e para a operação da Task 9).
2. `Lead#registrar_reuniao!`, pelo HTTP de hoje (`POST …/leads/:id/reuniao`, em `leads_controller_spec`). Pega: destino Proposta, "só para a frente", Closer de quem registra. Não pega a comissão (ela não muda e é conferida por diff na Task 8).
3. `Ramon::PerfilIa.de(...)` / `.cfg_salvo`, mais `Ramon::PerfilIa::Tela#corpo`. Pega: Equilibrada até a Proposta, perfil salvo com marcador antigo, linha de Logística. Não pega a tela (fica na costura 5).
4. `Ramon::MetaConversoes.registrar` (pelo `lead.update!`, como hoje). Pega o evento por etapa.
5. Componentes Vue montados (`ComoIaAtende`, `LeadPanelBody`, `LeadPlaybook`) e o helper `perfilIa`. Pegam: confirmação ao lado da Logística, bloco Qualificada/Não qualificada sem depender da etapa, destaque "nesta etapa".

## Global Constraints

- **Depende do P14 mergeado e do E2 rodado na VPS** (etapa Assinatura criada). Depende também do **E1** feito pela tela: Negociação renomeada para Proposta, com as cores da 5.5. O label `fase-negociacao` **fica**. Label da Assinatura: `Ramon::EtapaAssinatura::LABEL = 'fase-assinatura'` (Interfaces do P14, Task 1). **No código Ruby deste plano, a Assinatura se lê dessa constante** (`aplicar.rb`, `meta_conversoes.rb`), nunca de um literal novo; nos specs e no JS o literal `'fase-assinatura'` é o mesmo valor.
- **O que o P14 deixou e este plano precisa ajustar** (lido no plano do P14): o seed com 9 etapas (`STAGES` com Assinatura e as duas de reunião em `#6366f1`) e o teste `'Assinatura (roxa) logo depois de Negociação; as duas reuniões em índigo'` no `seed_default_config_service_spec.rb`; as contagens `eq(9)` em `spec/models/account_spec.rb:340` e `spec/controllers/api/v1/accounts/lead_config_controller_spec.rb:12`; o `funil_regras_spec.rb` com `let(:lead)` em `fase-reuniao-realizada`; o `aplicar_spec.rb` com `'ultima_chance leva Assinatura a Última chance'` já criado; `Aplicar::ETAPAS['ultima_chance'] = ['fase-ultima-chance', ['fase-reuniao-realizada', 'fase-negociacao', Ramon::EtapaAssinatura::LABEL]]`; as Variants `etapas-antes` e `etapas-e2` (`STAGES_E2`, 11 etapas) no `Funil.story.vue`.
- **As 9 etapas depois do E3, nesta ordem, com estas cores** (prompt §5.5, claro = escuro, valores em `lead_stages.color`, aplicados pela tela): Novo `fase-novo` #737373 · Qualificação `fase-qualificacao` #0EA5E9 · Proposta `fase-negociacao` #F59E0B · Assinatura `fase-assinatura` #8B5CF6 · Última chance `fase-ultima-chance` #F97316 · Fechado `fase-fechado` #14B8A6 (ganho) · Documentos `fase-documentos` #D946EF (ganho) · Jurídico `fase-juridico` #0F766E (ganho) · Perdido #E5484D (perda única). Saem Reunião agendada (#6366F1) e Reunião realizada (#6366F1 temporário desde o E2, decisão do Eduardo de 07/12).
- **No código, etapa se acha pelo label ou por `is_won`/`is_lost`, nunca pelo nome.** Isso vale também nos specs que este PR toca: `find_by(label: …)`.
- **Regra de negócio (Eduardo, 07/12, pergunta 17): o Closer só recebe com reunião.** Fica como é hoje: `closer_id` é preenchido só quando há reunião (`Ramon::Papeis.atribuir_closer!` ao marcar; `registrar_reuniao!` põe quem registra, se o lead não tinha Closer). Fechamento pela IA ou pelo SDR sem reunião, e o Closer de apoio, não geram comissão de Closer. **Este PR não toca** `app/services/ramon/extrato_variavel.rb`, `app/models/concerns/lead_comissao.rb` nem `app/services/ramon/papeis.rb`. O diff desses arquivos contra `origin/ramon` tem de ser vazio (Task 8).
- **Gates não mudam:** ganho pede valor, perda pede motivo, pular Documentos pede motivo (`is_won` / `is_lost` / `fase-documentos`).
- **Continua igual ao marcar reunião:** tarefa `meeting`, atividade `meeting_scheduled`, Closer automático, rascunho de confirmação (nunca enviado, salvo a regra de hoje da IA), lembretes (`MeetingReminderJob::OFFSETS`), agenda Google (`Fluxos::Reunioes.na_agenda`), sino e ntfy, o `reuniao_pela_ia`, remarcar e cancelar.
- **Destino ao registrar a reunião:** `fase-negociacao` (Proposta), só se `lead_stage.position < proposta.position`. Lead em Assinatura, Última chance, ganho ou perda fica onde está.
- **Perfil da IA:** `PRONTOS['equilibrada']['marcador'] = 'fase-negociacao'`. Perfil salvo com `marcador` igual a `fase-reuniao-agendada` é lido como `fase-negociacao`. Perfil salvo com `fase-reuniao-realizada` é lido conforme a Task 1, pergunta 4 (padrão `fase-negociacao`). Isso acontece só em `Ramon::PerfilIa.normalizar`, com comentário `ponytail:`. Gatilhos gravados com chave de etapa tirada ficam como estão: o front já os descarta ao salvar (`paraGravar`) e eles não valem em etapa nenhuma.
- **Meta (`LABEL_EVENTO`), decidido pelo Eduardo em 07/12 (pendência 5.5-7, resposta A):** entrar em **Proposta** (`fase-negociacao`) = `QualifiedLead`, entrar em **Assinatura** (`Ramon::EtapaAssinatura::LABEL`) = `InitiateCheckout`, Qualificação continua `LeadSubmitted`, e o contrato assinado (ganho) continua como a conversão `Purchase`. Vale quando a Meta for religada: ela segue desligada (`RAMON_META_CAPI=off`), e este PR não a liga.
- **i18n:** nenhuma chave nova. O namespace `RAMON.*` mora em `app/javascript/dashboard/i18n/locale/en/ramon.json` (fonte) **e** `pt_BR/ramon.json` (o que a tela mostra), e os dois se editam juntos, como nos PRs #384–#389 e nos planos P02/P04. Saem dos dois arquivos `RAMON.FUNIL.STAGE.CLIENT_SUGGEST.REUNIAO_AGENDADA` e `.REUNIAO_REALIZADA`. Quatro valores mentiriam depois do E3 e mudam de texto (Task 7), com estes valores exatos (en / pt_BR):
  - `RAMON.TASKS.MEETING_HINT`: "The lead stays in its stage, gets a Closer and a confirmation draft in the notes — nothing is sent to the client." / "O lead continua na etapa em que está, ganha Closer e um rascunho de confirmação nas notas — nada é enviado ao cliente."
  - `RAMON.TASKS.MEETING_SCHEDULED`: "Meeting scheduled — the confirmation draft is in the notes." / "Reunião marcada — o rascunho de confirmação está nas notas."
  - `RAMON.FUNIL.STAGE.REMOVE_LOCKED`: "Used by automations (quiz) — cannot be removed" / "Usada pelas automações (quiz) — não pode ser removida"
  - `RAMON.PLAYBOOKS.APARECE_EM.ROTEIRO`: "Shown in: panel Scripts · agent" / "Aparece em: Scripts do painel · agente"
  No Ruby, a mensagem de `Api::V1::Accounts::LeadStagesController#destroy_error` (`lead_stages_controller.rb:55`) passa a ser `'etapa usada pelas automações (quiz) — não pode ser removida'` (Task 4). Todos falam com a equipe, nenhum com o cliente: não há gate de texto. Os textos em PT-BR das fichas `db/seeds/ramon/fluxos/sistema/*.json` são dado, como hoje (`FichaSistema.vue`).
- **Sem migração, sem env nova, sem rake.** Não há `db/schema.rb` para regenerar. Arquivo do Chatwoot tocado: só `spec/models/account_spec.rb` (bloco `ramon(fase2a)`, contagem do seed 9 → 7), que o P14 já registrou no `docs/FORK-PONTOS-DE-REGISTRO.md`. Se a linha do P14 citar o número ("8 → 9"), trocar por "9 → 7 (E3)"; se não citar, nada muda (Task 2). O par `enterprise/` foi conferido: só `spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb` (spec ramon) muda.
- **Ordem do pacote H2 (regra do hub: aprova os prints, depois um deploy):** `comparar.html` com os prints do harness (antes | depois | mockup, claro e escuro) aprovado pelo Eduardo → deploy → operação na VPS → print do funil real como conferência do smoke. **Operação na VPS, nesta ordem e nunca antes do deploy** (Task 9): levantamento → editar pela tela os fluxos que usam as etapas → levantamento de novo, sem nenhum uso (trava) → remover Reunião agendada (destino da pergunta 3) → remover Reunião realizada (destino Proposta). Comandos que alteram a VPS vão prontos para o Eduardo rodar com `!`.
- Sem Ruby local: specs rodam no CI. Lint Ruby com `rubocop-vps <arquivos>` (linha ≤ 150). JS: `npx vitest run <arquivo>` (o `pnpm test` roda tudo com `TZ=UTC`) e `npx eslint <arquivos>`, sempre dentro do worktree, que tem o próprio `node_modules` (Task 2, Step 0). Conventional Commits. Um worktree a partir de `origin/ramon`. Hook do husky que falhar se investiga e se corrige; nunca `--no-verify` nem `core.hooksPath=/dev/null`. Repo público: nenhum dado pessoal em spec, fixture, story ou smoke (só ids, labels e números).

## Review Focus

1. **Closer deixa de ser atribuído quando a etapa some** (a pessoa perde a comissão do contrato). O Closer só recebe com reunião, e o Closer automático roda na marcação. Esperado: marcar reunião em lead sem Closer continua atribuindo o Closer do time, com o lead parado na etapa em que estava. Teste na Task 3 (`marca reunião: Closer atribuído e etapa igual`). Na operação, o fluxo "Reunião marcada" publicado que ainda tiver o passo "Mover para Reunião agendada" falha **antes** do passo "Closer automático" quando a etapa some. Por isso existe a trava do levantamento na Task 9.
2. **Lead já adiante volta para Proposta ao registrar a reunião** (ex.: Closer registra tarde um lead que já está em Assinatura). Esperado: fica em Assinatura, e o resultado e o Closer são gravados. Teste na Task 4 (`registrar com o lead em Assinatura não volta`).
3. **Perfil "Equilibrada" salvo com o marcador antigo** vira "Personalizado" e a IA passa a mandar tudo como rascunho (o marcador desconhecido cai em `_inicio`). Esperado: continua "Equilibrada", até a Proposta. Teste na Task 5 (`cfg salvo com marcador de etapa tirada é lido como Proposta`). O `ramon_ia_conversas_controller_spec` fica igual e passa a provar isso sozinho, porque o seed não tem mais a etapa.
4. **Bloco "Qualificada / Não qualificada" no painel do lead** aparece cedo demais (com a reunião futura) ou some no lead em Proposta com reunião já passada. Esperado: aparece com reunião passada ou resultado registrado, em qualquer etapa; nunca só pela etapa. Teste na Task 7 (`não aparece só pela etapa`).
5. **Tela "Como a IA atende" sem a linha "Confirmação da reunião"**: hoje ela está presa a `fase-reuniao-agendada` no front e sumiria com a etapa. Esperado: aparece junto da linha de Logística, nas etapas que o backend der para ela (Task 1, pergunta 2). Teste na Task 5 (`confirmação aparece onde a Logística aparece`).

---

### Task 1: Levantamento no banco (só leitura) e decisões do Eduardo — TRAVA

Nada de código antes daqui. As perguntas abertas são as três escolhas pequenas que o prompt deixou como "ex.". O `LABEL_EVENTO` da Meta (resposta A, 07/12) e a pergunta 17 já têm resposta (Global Constraints) e não voltam ao formulário.

**Files:**
- Scratchpad (fora do repo): `levantamento-e3.rb`
- Modify: `C:\Users\dudsl\.claude\projects\C--Users-dudsl-RAdvogados\memory\liderhub-visual-no-hub.md` (respostas, com data)

**Interfaces:**
- Produces (para as Tasks 3–9): `ETAPAS_DA_LOGISTICA` ∈ {`%w[fase-qualificacao fase-negociacao]`, `%w[fase-qualificacao]`, `%w[fase-negociacao]`} (lista, como `citar_honorario`); `DESTINO_AGENDADA` ∈ {Qualificação, Proposta}; `MARCADOR_DA_REALIZADA` ∈ {`fase-negociacao`, `fase-qualificacao`}; e a lista de fluxos e perfis que usam as etapas de reunião. Nas Tasks 5 e 7, "a 1ª etapa da Logística" é `ETAPAS_DA_LOGISTICA.first`.

- [ ] **Step 1: Conferir os pré-requisitos.** O P14 está mergeado em `origin/ramon` (`git log origin/ramon --oneline | grep -i assinatura`). O E2 rodou (a etapa aparece no levantamento abaixo). O E1 também (Proposta com o label `fase-negociacao`). Se algum faltar, parar e avisar o Eduardo.

- [ ] **Step 2: Gravar `levantamento-e3.rb` no scratchpad.** O script imprime só ids, labels, números e nomes de etapa ou tese, nunca nome de pessoa:

```ruby
conta = Account.find(2)
reuniao = %w[fase-reuniao-agendada fase-reuniao-realizada]
ids = conta.lead_stages.where(label: reuniao).pluck(:id)
nomes = conta.lead_stages.where(id: ids).pluck(:name)
puts '== etapas'
conta.lead_stages.each { |s| puts [s.position, s.label, s.name, s.color, s.is_won && 'ganho', s.is_lost && 'perda', "#{s.leads.count} leads"].compact.join(' | ') }
puts '== fluxos que movem para, filtram ou escolhem pelas etapas de reunião'
# etapa_id (mover_etapa), de_/para_etapa_ids (gatilho), etapa_ids (relógio, relogio.rb:68); nome da etapa em "escolha" pelo campo etapa
chaves = %w[etapa_id de_etapa_ids para_etapa_ids etapa_ids]
usa = ->(g) { Array(g&.dig('nos')).select { |n| c = n['config'].to_h; (chaves.flat_map { |k| Array(c[k]).map(&:to_i) } & ids).any? || (c['campo'] == 'etapa' && nomes.any? { |nm| c.to_json.include?(nm) }) } }
conta.fluxos.find_each do |f|
  nos = (usa.(f.rascunho) + usa.(f.versao_publicada&.grafo)).uniq { |n| n['id'] }
  puts "fluxo ##{f.id} #{f.sistema_chave.inspect} modo=#{f.modo} ativo=#{f.ativo} nos=#{nos.map { |n| "#{n['id']}:#{n['tipo']}" }.join(',')}" if nos.any?
end
puts "reunioes assumidas pelos fluxos? #{Ramon::Fluxos::Reunioes.assumiu?(conta)} (RAMON_FLUXO_REUNIOES=#{ENV.fetch('RAMON_FLUXO_REUNIOES', 'off')})"
puts '== perfis salvos com marcador ou gatilhos nas etapas de reunião'
ia = conta.settings.to_h.fetch('ia_atendimento', {})
alvos = { 'padrao' => ia['padrao'] }.merge(*%w[teses caixas].map { |t| Hash(ia[t]).transform_keys { |id| "#{t}:#{id}" } })
alvos.each { |alvo, cfg| puts "#{alvo} marcador=#{cfg['marcador']} gatilhos=#{Hash(cfg['gatilhos']).keys & reuniao}" if cfg.is_a?(Hash) && (reuniao.include?(cfg['marcador']) || (Hash(cfg['gatilhos']).keys & reuniao).any?) }
puts "== meta: RAMON_META_CAPI=#{ENV.fetch('RAMON_META_CAPI', 'off')} eventos=#{MetaEvento.where(account_id: conta.id).group(:evento).count}"
puts "== leads com reunião aberta e futura: #{conta.leads.joins(:lead_tasks).merge(LeadTask.open_tasks).where(lead_tasks: { kind: 'meeting', due_at: Time.current.. }).distinct.count}"
```

- [ ] **Step 3: Pedir ao Eduardo que rode com `!` (só leitura):**

`! cat <scratchpad>/levantamento-e3.rb | ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose exec -T chatwoot-web bundle exec rails runner "eval(STDIN.read)"'`

Esperado: a lista das etapas (11 linhas: as 9 da 5.5 mais as duas de reunião); a contagem de leads em cada uma; os fluxos que usam as duas etapas (ao menos o `"reuniao_marcada"`, se a migração B4.1 foi semeada); os perfis salvos com o marcador antigo; o estado da Meta. Colar a saída no corpo do PR (Task 8). **Não há nome de pessoa** nela.

- [ ] **Step 4: Formulário ao Eduardo** (um bloco de 3, cada pergunta com o exemplo real tirado do levantamento antes das opções; a antiga pergunta 1, evento da Meta, foi decidida em 07/12: resposta A, ver Global Constraints; as outras mantêm a numeração 2–4, citada nas Tasks 5 e 7):
  2. **Onde a tela "Como a IA atende" mostra a linha "Logística" e a "Confirmação da reunião".** Sem a etapa Reunião agendada, a reunião é marcada "em Qualificação ou em Proposta" e o lead não muda de coluna (proposta §4, Desenho 2). No mockup, o Sérgio Wagner está **em Proposta** com "Reunião 10/12 14h · Bruno" (`funil.html`, coluna Proposta). A IA marca a reunião em Qualificação (`marcar_reuniao`). A permissão é uma só; muda só onde a linha aparece.
     **A (recomendada):** nas duas, Qualificação e Proposta (como "Citar honorário", que já aparece em duas).
     **B:** só Qualificação.
     **C:** só Proposta (o exemplo do prompt).
  3. **Para onde vão os leads que estão hoje em Reunião agendada** (o levantamento diz quantos). O destino é escolhido na tela ao remover a etapa; Reunião realizada vai para Proposta.
     **A (recomendada):** Qualificação. A reunião ainda não aconteceu, e registrar leva à Proposta.
     **B:** Proposta.
  4. **Perfis salvos com marcador em Reunião realizada** (só se o levantamento achou algum; senão, pular e valer A).
     **A (recomendada):** passa para Proposta, a etapa logo depois da reunião.
     **B:** Qualificação, que mantém a Proposta em rascunho.

- [ ] **Step 5: Registrar as respostas** em `liderhub-visual-no-hub.md` (seção "P15", data). A Task 6 já tem a resposta (A, 07/12) e não espera nada.

---

### Task 2: Seed sem as etapas de reunião, e os specs que as usavam só como "uma etapa qualquer"

Primeiro, para que todo spec das próximas tasks já mire o funil final. Conta nova nasce sem as duas etapas. Os specs que pegavam "Reunião agendada" pelo nome só para ter uma etapa aberta passam a pegar pelo label.

**Files:**
- Modify: `app/services/leads/seed_default_config_service.rb` (`STAGES`, `STAGE_CADENCE` e o comentário `ponytail:` do P14 sobre as cores)
- Test: `spec/services/leads/seed_default_config_service_spec.rb`, `spec/models/account_spec.rb:340` (arquivo do Chatwoot), `spec/controllers/api/v1/accounts/lead_config_controller_spec.rb:12`, `spec/services/ramon/funil_regras_spec.rb`, `spec/models/lead_cadence_spec.rb`, `spec/requests/public/api/v1/ramon_leads_controller_spec.rb`, `spec/services/ramon/roteiro_reabrir_spec.rb`
- Modify (só se a linha do P14 citar a contagem): `docs/FORK-PONTOS-DE-REGISTRO.md`

**Interfaces:**
- Consumes: `STAGES` com a Assinatura do P14 (9 etapas: Novo, Qualificação, Reunião agendada, Reunião realizada, Negociação, Assinatura, Última chance, Fechado, Perdido).
- Produces: conta de teste semeada sem `fase-reuniao-agendada` / `fase-reuniao-realizada`. As Tasks 3–6 contam com isso.

- [ ] **Step 0: Worktree** (uma vez, para o PR inteiro)

```bash
cd C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub
git fetch origin ramon
git worktree add ../ramon-hub-wt-p15-reuniao -b feat/reuniao-compromisso origin/ramon
cd ../ramon-hub-wt-p15-reuniao
npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts
npx husky install
```

Esperado: `node_modules/` criado, sem junção (junção quebra o vitest), e `git log -1` igual ao HEAD de `origin/ramon`, já com o P14.

- [ ] **Step 1: Escrever os specs.**
  - `seed_default_config_service_spec.rb`: `'semeia 9 etapas…'` → `'semeia 7 etapas, idempotente'` com `eq(7)`. A linha `expect(account.lead_priorities.count).to eq(3)` fica como está enquanto o P08c (limpeza da prioridade única) não entrar; se ele já entrou, ela não existe mais (conferir no `origin/ramon`). O teste do P14 `'Assinatura (roxa) logo depois de Negociação; as duas reuniões em índigo'` é substituído por:

```ruby
it 'semeia o funil do E3: sem etapa de reunião, Assinatura (roxa) logo depois de Negociação', :aggregate_failures do
  described_class.new(account).perform
  expect(account.lead_stages.map(&:label)).to eq(%w[fase-novo fase-qualificacao fase-negociacao fase-assinatura
                                                    fase-ultima-chance fase-fechado fase-perdido])
  expect(account.lead_stages.find_by(label: 'fase-assinatura')).to have_attributes(name: 'Assinatura', color: '#8b5cf6', is_won: false)
end
```

  - `account_spec.rb:340` e `lead_config_controller_spec.rb:12`: `eq(9)` → `eq(7)`.
  - `funil_regras_spec.rb` (como o P14 deixou): `let(:lead)` nasce em `account.lead_stages.find_by(label: 'fase-qualificacao')`. O 1º exemplo do `.contrato_criado` (`'com a peça on leva de Reunião realizada a Assinatura e registra'`) vira `'com a peça on leva de Qualificação a Assinatura e registra'`, com as mesmas asserções. O exemplo do P14 `'leva de Qualificação a Assinatura'` sai (ficou igual ao de cima). Em `'conta sem a etapa Assinatura…'` e `'com a peça off não muda nada'`, `eq('fase-reuniao-realizada')` → `eq('fase-qualificacao')`.

  - `lead_cadence_spec.rb:14`: `find_by(name: 'Reunião agendada')` → `find_by(label: 'fase-negociacao')`. Na linha 50 ("is false when the stage has no stalled_after_days"): `stage = account.lead_stages.find_by(label: 'fase-negociacao').tap { |s| s.update!(stalled_after_days: nil) }`.
  - `ramon_leads_controller_spec.rb:8`: `let(:stage_reuniao)` → `let(:stage_adiante) { account.lead_stages.find_by!(label: 'fase-negociacao') }`. Trocar o nome nas linhas 68, 151, 161, 223, 228 e 234. É só uma etapa depois de Qualificação, e as asserções não mudam.
  - `roteiro_reabrir_spec.rb:94`: `find_by!(name: 'Reunião agendada')` → `find_by!(label: 'fase-negociacao')`. O marcador do teste é `fase-qualificacao`; Proposta continua depois dele, e a expectativa `:rascunho` fica.

- [ ] **Step 2: Conferir o vermelho (lido, sem Ruby local).** O teste novo do seed e as três contagens falham (`expected: 7, got: 9`), porque `STAGES` ainda tem as duas etapas. Os outros continuam verdes com qualquer seed. O vermelho e o verde de verdade são o CI.

- [ ] **Step 3: Implementar.** Tirar as duas linhas de reunião de `STAGES` e as chaves `'Reunião agendada'` e `'Reunião realizada'` de `STAGE_CADENCE`. O comentário `ponytail:` do P14 passa a ser `# ponytail: nomes e as outras cores da 5.5 vivem no banco (E1); o seed só acompanha a ordem do E3.` Não tocar em `db/migrate/20260703000002_add_cadence_to_ramon_crm.rb`, que é histórico.

- [ ] **Step 4: Conferir que nenhum spec acha as etapas de reunião pelo nome.**
Run: `git grep -nE "find_by!?\(name: 'Reunião (agendada|realizada)'|etapa\('Reunião" -- spec`
Esperado: só `spec/services/ramon/copiloto_limite_spec.rb` (a Task 5 o reescreve). Os títulos de exemplo com "Reunião agendada" e o texto de histórico em `ramon_dashboard_controller_spec.rb:159` ficam ou mudam nas Tasks 3–6. `lead_stages_controller_spec.rb:42` cria a própria etapa e fica.
Run: `git grep -n -E "(lead_stages\.count|stages'\]\.size)\)\.to eq\(9\)" -- spec` → nada.

- [ ] **Step 5: FORK-PONTOS.** `git grep -n "account_spec" -- docs/FORK-PONTOS-DE-REGISTRO.md`. Se a linha citar "8 → 9", trocar por "9 → 7 (E3)". Se não citar número, nada a fazer.

- [ ] **Step 6: Lint e commit**

Run: `rubocop-vps app/services/leads/seed_default_config_service.rb spec/services/leads/seed_default_config_service_spec.rb spec/models/account_spec.rb spec/controllers/api/v1/accounts/lead_config_controller_spec.rb spec/services/ramon/funil_regras_spec.rb spec/models/lead_cadence_spec.rb spec/requests/public/api/v1/ramon_leads_controller_spec.rb spec/services/ramon/roteiro_reabrir_spec.rb`
Esperado: `no offenses detected`.

```bash
git add app/services/leads/seed_default_config_service.rb spec/services/leads/seed_default_config_service_spec.rb spec/models/account_spec.rb spec/controllers/api/v1/accounts/lead_config_controller_spec.rb spec/services/ramon/funil_regras_spec.rb spec/models/lead_cadence_spec.rb spec/requests/public/api/v1/ramon_leads_controller_spec.rb spec/services/ramon/roteiro_reabrir_spec.rb docs/FORK-PONTOS-DE-REGISTRO.md
git commit -m "feat(funil): seed sem as etapas de reunião (E3)"
```

---

### Task 3: Marcar reunião não move o lead (código, fluxo semeado e ficha do sistema)

**Files:**
- Modify: `app/services/ramon/reuniao_agendamento.rb`: apagar `STAGE_LABEL`, `advance_stage` e a chamada em `efeitos_da_marcacao`; comentário do topo (linhas 1–5) sem "lead anda pra Reunião agendada".
- Modify: `app/services/ramon/fluxos/reunioes.rb`: apagar `com_etapa` (linhas 67–73).
- Modify: `app/services/ramon/fluxos/migracao.rb`: o grupo `'reunioes'` perde `preparar:` e o comentário dele (linhas 16–17).
- Modify: `db/seeds/ramon/fluxos/migrados/reuniao_marcada.json`: sai o nó `n5` (`mover_etapa`); as setas `n4→n5` e `n5→n6` viram `n4→n6`; a `descricao` passa a ser `"Reunião marcada ou remarcada (painel do lead), no lugar do código (B4.1): atividade, tarefa da reunião, Closer automático, sino para a conta e push. A etapa do lead não muda: a reunião é compromisso. O rascunho de confirmação nas notas é sempre do hub (não está neste desenho). Remarcar refaz a atividade e o sino, sem tarefa nova nem troca de Closer. Enquanto o selo disser \"em sombra\", só ensaia: quem faz ainda é o código."`
- Modify: `db/seeds/ramon/fluxos/sistema/lembretes_reuniao.json`: no `desenho`, sai `n4` (`mover_etapa`) e entra a seta `n3→n5`. Na `ficha`, `o_que_faz` perde "move o lead para Reunião agendada (só para a frente), ", e o 2º item de `o_que_mexe` passa a ser `"Tarefa da reunião (vence na hora marcada) e Closer."`. Na `descricao`, o bullet "a tarefa da reunião vence na hora marcada; a etapa só anda para a frente (quem já está adiante fica onde está);" vira "a tarefa da reunião vence na hora marcada; a etapa do lead não muda (a reunião é compromisso, não etapa);", e "(sem mexer em tarefa nova, etapa ou Closer)" vira "(sem tarefa nova nem troca de Closer)".
- Modify (só comentário): `app/services/ramon/funil_observador/aplicar.rb:72` passa a dizer "mesmo caminho do painel (Closer, lembretes, sino; a etapa não muda)"; `app/javascript/dashboard/api/leads.js:191` "(Closer, rascunho…)", sem "etapa"; `app/views/api/v1/accounts/lead_config/show.json.jbuilder:5` "label fixo do seed (fase-qualificacao…)"; `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue:397` (comentário do "+ Tarefa": sem "etapa") e `app/javascript/dashboard/store/modules/leads.js:176` ("Devolve o lead; a tarefa de reunião recarrega no painel").
- Test: `spec/services/ramon/reuniao_agendamento_spec.rb`, `spec/services/ramon/fluxos/reunioes_spec.rb`, `spec/services/ramon/fluxos/comparar_agendamentos_spec.rb`, `spec/controllers/api/v1/accounts/lead_reunioes_agendadas_controller_spec.rb`, `spec/models/copilot_suggestion_spec.rb`, `spec/services/ramon/funil_observador/aplicar_spec.rb`

**Interfaces:**
- Produces: `Ramon::ReuniaoAgendamento.call(lead:, starts_at:, title:, task_title: title, user: nil, formato: 'video', automatico: false) -> Lead` (mesma assinatura; não muda mais `lead_stage_id`). `Ramon::Fluxos::Reunioes` sem `com_etapa`. O grupo `'reunioes'` de `Ramon::Fluxos::Migracao::GRUPOS` sem `:preparar` (`criar` já trata `preparar` nil).

- [ ] **Step 1: Escrever os specs.**
  - `reuniao_agendamento_spec.rb`: apagar `let(:agendada)`. O teste "cria a tarefa de reunião, a atividade e anda o lead pra Reunião agendada" vira `'cria a tarefa de reunião e a atividade, e a etapa não muda (reunião é compromisso)'`, com a última linha `expect(lead.reload.lead_stage).to eq novo`. O teste "nunca regride a etapa de quem já passou de Reunião agendada" sai, porque o de cima cobre. Teste novo (Review Focus 1):

```ruby
it 'marca reunião: Closer atribuído e etapa igual', :aggregate_failures do
  closer = create(:user, account: account, role: :agent)
  create(:team_member, team: create(:team, account: account, name: 'closer'), user: closer)
  qualificacao = account.lead_stages.find_by!(label: 'fase-qualificacao')
  lead.update!(lead_stage: qualificacao)
  agendar
  expect(lead.reload).to have_attributes(closer: closer, lead_stage: qualificacao)
end
```

  - `fluxos/reunioes_spec.rb`: apagar `let(:agendada)`. O exemplo "semear cria os 3 … com a etapa do funil da conta" vira `'semear cria os 3 em sombra, ligados e publicados, uma vez só, sem passo de mover etapa'`, e as duas linhas da etapa passam a ser:

```ruby
nos = fluxos['reuniao_marcada'].versao_publicada.grafo['nos']
expect(nos.pluck('tipo')).not_to include('mover_etapa')
expect(nos.pluck('tipo')).to include('criar_tarefa', 'trocar_responsavel')
```

    No exemplo `'em sombra: o código agenda como sempre…'` (linhas 125–131), sai a linha `"faria: mover para #{agendada.name}",` do `include`. No `'marcar: os fluxos fazem tudo que o código fazia…'` (linha 187), o esperado vira `['Primeiro Atendimento', inicio, primeira, closer]` (a etapa não muda).
  - `fluxos/comparar_agendamentos_spec.rb`, exemplo `'o que só um dos lados fez aparece na linha (e não bate)'`: sem `mover_etapa` dos dois lados, o lado que falta passa a ser a tarefa. `ensaio.trilha.reject { |t| t['tipo'] == 'criar_tarefa' }` e `expect(linha[:so_no_codigo]).to contain_exactly(a_string_starting_with('tarefa "Primeiro Atendimento" para '))`; as outras duas linhas do exemplo ficam. Hoje ele passa por causa do `stage_changed` do `advance_stage` e quebraria sem esta troca.
  - `lead_reunioes_agendadas_controller_spec.rb:25`: o nome vira `'marca a reunião pelo painel e devolve o lead na mesma etapa'`, e `expect(response.parsed_body['lead_stage_id']).to eq lead.lead_stage_id` entra no lugar das linhas 29–30.
  - `copilot_suggestion_spec.rb:75`: o nome vira `'marca a reunião sem mover a etapa e enfileira os lembretes'`. Corpo: `antes = lead.lead_stage_id`; `expect { suggestion.apply! }.to have_enqueued_job(Ramon::MeetingReminderJob).at_least(:once)` (como hoje); `expect(lead.reload.lead_stage_id).to eq(antes)` no lugar da linha 79. Chamar `apply!` uma vez só: uma segunda chamada acharia a reunião aberta.
  - `funil_observador/aplicar_spec.rb:167`: o nome vira `'data futura vira tarefa de reunião, a etapa fica e o desfazer leva só a tarefa'`; `expect(lead.reload.lead_stage.label).to eq('fase-novo')`; `expect(FunilAcao.last.desfazer).to eq('task_id' => tarefa.id)`.

- [ ] **Step 2: Conferir o vermelho (lido).** `advance_stage` ainda move o lead para `fase-reuniao-agendada` (que, depois da Task 2, nem existe no seed: `find_by` devolve nil e não move). Os testes de etapa podem até passar já. Quem fica vermelho de verdade é o semear: `com_etapa` faz `find_by!` sem a etapa e dá `ActiveRecord::RecordNotFound` no `let!(:fluxos)` e no `before` do `comparar_agendamentos_spec`, ou seja, em **todos** os exemplos desses dois `describe`. É o bug que o prompt aponta (`fluxos/reunioes.rb:71`).

- [ ] **Step 3: Implementar.** Fazer as remoções listadas em **Files**. Em `aplicar.rb#agendar_reuniao`, a linha "só se a marcação moveu a etapa" **fica**: um fluxo editado pelo Eduardo ainda pode mover, e o desfazer continua certo.

- [ ] **Step 4: Conferir os JSON.**
Run: `node -e "for (const f of ['db/seeds/ramon/fluxos/migrados/reuniao_marcada.json','db/seeds/ramon/fluxos/sistema/lembretes_reuniao.json']) { const g = require('./'+f).desenho; const ids = new Set(g.nos.map(n=>n.id)); const solta = g.setas.filter(s=>!ids.has(s.de)||!ids.has(s.para)); console.log(f, g.nos.some(n=>n.tipo==='mover_etapa') ? 'TEM mover_etapa' : 'ok', solta.length ? 'SETA SOLTA' : 'setas ok'); }"`
Esperado: `ok setas ok` nas duas linhas.

- [ ] **Step 5: Vitest das fichas e da store da Automações** (o glob da story lê os JSON do sistema)
Run: `npx vitest run app/javascript/dashboard/routes/dashboard/captain/automacoes`
Esperado: PASS.

- [ ] **Step 6: Lint e commit**

Run: `rubocop-vps app/services/ramon/reuniao_agendamento.rb app/services/ramon/fluxos/reunioes.rb app/services/ramon/fluxos/migracao.rb app/services/ramon/funil_observador/aplicar.rb spec/services/ramon/reuniao_agendamento_spec.rb spec/services/ramon/fluxos/reunioes_spec.rb spec/services/ramon/fluxos/comparar_agendamentos_spec.rb spec/controllers/api/v1/accounts/lead_reunioes_agendadas_controller_spec.rb spec/models/copilot_suggestion_spec.rb spec/services/ramon/funil_observador/aplicar_spec.rb` e `npx eslint app/javascript/dashboard/api/leads.js app/javascript/dashboard/store/modules/leads.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue`
Esperado: sem ofensas.

```bash
git add app/services/ramon/reuniao_agendamento.rb app/services/ramon/fluxos/reunioes.rb app/services/ramon/fluxos/migracao.rb app/services/ramon/funil_observador/aplicar.rb app/views/api/v1/accounts/lead_config/show.json.jbuilder app/javascript/dashboard/api/leads.js app/javascript/dashboard/store/modules/leads.js app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue db/seeds/ramon/fluxos/migrados/reuniao_marcada.json db/seeds/ramon/fluxos/sistema/lembretes_reuniao.json spec/services/ramon/reuniao_agendamento_spec.rb spec/services/ramon/fluxos/reunioes_spec.rb spec/services/ramon/fluxos/comparar_agendamentos_spec.rb spec/controllers/api/v1/accounts/lead_reunioes_agendadas_controller_spec.rb spec/models/copilot_suggestion_spec.rb spec/services/ramon/funil_observador/aplicar_spec.rb
git commit -m "feat(funil): marcar reunião não move mais o lead (reunião é compromisso)"
```

---

### Task 4: Registrar a reunião leva à Proposta; labels protegidas e origens da Última chance

**Files:**
- Modify: `app/models/concerns/lead_comercial.rb`: `ETAPA_REUNIAO_REALIZADA` vira `ETAPA_DEPOIS_DA_REUNIAO = 'fase-negociacao'.freeze` (com o comentário "Proposta; o label ficou no E1"); `#etapa_reuniao_realizada` vira `#etapa_depois_da_reuniao` (mesmo corpo, "só anda pra frente"); comentário das linhas 36–39: "o lead anda pra Proposta, nunca volta".
- Modify: `app/models/lead_stage.rb:2-5`: `AUTOMATION_LABELS = %w[fase-qualificacao].freeze`; o comentário fica "Etiqueta que o código procura pelo `label` (quiz/LP → qualificação)…".
- Modify: `app/controllers/api/v1/accounts/lead_stages_controller.rb:55`: mensagem `'etapa usada pelas automações (quiz) — não pode ser removida'` (Global Constraints, i18n). O spec `'recusa remover etapa usada pelas automações'` (`lead_stages_controller_spec.rb:135`) só confere o 422 e fica.
- Modify: `app/services/ramon/funil_observador/aplicar.rb:6`: `'ultima_chance' => ['fase-ultima-chance', ['fase-negociacao', Ramon::EtapaAssinatura::LABEL]]` (sai só a origem `fase-reuniao-realizada` da linha do P14).
- Test: `spec/controllers/api/v1/accounts/leads_controller_spec.rb` (bloco a partir da linha 885), `spec/models/lead_stage_spec.rb:38-41`. O `aplicar_spec.rb` já tem `'ultima_chance leva Assinatura a Última chance'` (P14) e `'ultima_chance leva Negociação…'`: os dois precisam continuar verdes, sem teste novo.

**Interfaces:**
- Produces: `Lead#registrar_reuniao!(resultado, user, task: nil, vou_pensar: false)` (mesma assinatura; destino `fase-negociacao`, só para a frente; `closer` e `reuniao_pela_ia` como hoje). `LeadStage#automacao?` só é true para `fase-qualificacao`. É isso que destrava o "Remover" das duas etapas na tela (`lead_stages_controller#destroy_error`).

- [ ] **Step 1: Escrever os specs.**
  - `leads_controller_spec.rb`: `let(:realizada)` vira `let(:proposta) { account.lead_stages.find_by(label: 'fase-negociacao') }`. O teste da linha ~948 vira `'Closer do lead marca: grava, anda pra Proposta e registra a atividade'`, com `expect(lead.lead_stage).to eq(proposta)`. Teste novo no mesmo `describe`, com o mesmo setup do de cima (Review Focus 2):

```ruby
it 'registrar com o lead em Assinatura não volta para Proposta', :aggregate_failures do
  assinatura = account.lead_stages.find_by!(label: 'fase-assinatura')
  lead.update!(closer: closer, lead_stage: assinatura)
  na_agenda
  registrar(closer)

  expect(response).to have_http_status(:success)
  expect(lead.reload).to have_attributes(lead_stage: assinatura, reuniao_resultado: 'qualificada', closer: closer)
end
```

    Os testes "membro do time closer marca lead sem Closer e vira o Closer dele" e "reunião que a IA marcou … (não paga o SDR)" **não mudam** e precisam continuar verdes. São a guarda da comissão (Global Constraints).
  - `lead_stage_spec.rb:38`:

```ruby
it 'só a Qualificação é protegida pelo label (as etapas de reunião saíram no E3)', :aggregate_failures do
  expect(described_class.new(label: 'fase-qualificacao')).to be_automacao
  expect(described_class.new(label: 'fase-reuniao-agendada')).not_to be_automacao
  expect(described_class.new(label: 'fase-negociacao')).not_to be_automacao
end
```

- [ ] **Step 2: Conferir o vermelho (lido).** `etapa_reuniao_realizada` procura `fase-reuniao-realizada`, que não está mais no seed, e devolve `{}`. O lead fica onde está e `eq(proposta)` falha. `automacao?` de `fase-reuniao-agendada` ainda é true. O teste da Assinatura passa antes e depois (é trava, não driver; dizer isso no PR).

- [ ] **Step 3: Implementar** as quatro mudanças de **Files**. Nada mais em `registrar_reuniao!`. A linha `attrs[:closer] = user if closer_id.blank?` fica como está.

- [ ] **Step 4: Lint e commit**

Run: `rubocop-vps app/models/concerns/lead_comercial.rb app/models/lead_stage.rb app/controllers/api/v1/accounts/lead_stages_controller.rb app/services/ramon/funil_observador/aplicar.rb spec/controllers/api/v1/accounts/leads_controller_spec.rb spec/models/lead_stage_spec.rb`
Esperado: `no offenses detected`.

```bash
git add app/models/concerns/lead_comercial.rb app/models/lead_stage.rb app/controllers/api/v1/accounts/lead_stages_controller.rb app/services/ramon/funil_observador/aplicar.rb spec/controllers/api/v1/accounts/leads_controller_spec.rb spec/models/lead_stage_spec.rb
git commit -m "feat(funil): registrar a reunião leva à Proposta; etapas de reunião deixam de ser protegidas"
```

---

### Task 5: Perfil da IA — Equilibrada até a Proposta, perfis salvos e a linha de Logística

**Files:**
- Modify: `app/services/ramon/perfil_ia.rb`: `PRONTOS['equilibrada']['marcador'] = 'fase-negociacao'`. Constante nova e uso em `normalizar`:

```ruby
# ponytail: marcador salvo numa etapa de reunião (tiradas no E3, P15) é lido como a etapa que ficou no lugar.
# Apagar quando o levantamento (P15, Task 1) não achar mais perfil salvo com elas: salvar na tela já grava o novo.
MARCADORES_TIRADOS = { 'fase-reuniao-agendada' => 'fase-negociacao', 'fase-reuniao-realizada' => <MARCADOR_DA_REALIZADA> }.freeze
# em normalizar:
'marcador' => (MARCADORES_TIRADOS.fetch(cfg['marcador'], cfg['marcador']) if cfg['marcador'].is_a?(String)),
```

- Modify: `app/services/ramon/perfil_ia/tela.rb:9`: `'logistica' => ETAPAS_DA_LOGISTICA` (Task 1, pergunta 2; padrão, a recomendada: `%w[fase-qualificacao fase-negociacao]`).
- Modify: `app/javascript/dashboard/routes/dashboard/captain/pages/comoIaAtende/LimitesDaEtapa.vue`: sai `const REUNIAO = 'fase-reuniao-agendada';` (linha 43). A `<li data-testid="limite-confirmacao">` passa a ter `v-if="linhas.some(l => l.chave === 'logistica')"`, para que a confirmação ande junto da Logística e nenhum label fique preso no front. O comentário da linha 42 fica.
- Modify (fixtures): `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIaDados.js`
- Test: `spec/services/ramon/perfil_ia_spec.rb`, `spec/services/ramon/copiloto_limite_spec.rb`, `spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb:409-420`, `spec/controllers/api/v1/accounts/ramon_ia_atendimento_controller_spec.rb:34`, `app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIa.spec.js`, `app/javascript/dashboard/routes/dashboard/captain/pages/specs/ComoIaAtende.spec.js`
- Sem mudança, e precisa continuar verde: `spec/controllers/api/v1/accounts/ramon_ia_conversas_controller_spec.rb:26-32`, onde o cfg salvo tem `'marcador' => 'fase-reuniao-agendada'` e o esperado é `'perfil' => 'Equilibrada'`. Sem o alias, viraria "Personalizado".

**Interfaces:**
- Produces: `Ramon::PerfilIa::PRONTOS['equilibrada']['marcador'] == 'fase-negociacao'`; `Ramon::PerfilIa::MARCADORES_TIRADOS` (Hash); `Ramon::PerfilIa::Tela::ETAPAS_DA_ACAO['logistica'] == ETAPAS_DA_LOGISTICA`.
- Fixture final do front (`perfilIaDados.js`): `PRONTOS.equilibrada.marcador = 'fase-negociacao'`; `ETAPAS = [{ chave: 'fase-novo', nome: 'Novo' }, { chave: 'fase-qualificacao', nome: 'Qualificação' }, { chave: 'fase-negociacao', nome: 'Proposta' }, { chave: 'fase-assinatura', nome: 'Assinatura' }, { chave: 'fase-ultima-chance', nome: 'Última chance' }]`; `export const ETAPAS_DA_LOGISTICA = [...]` (a mesma lista do Ruby) e `ETAPAS_DA_ACAO.logistica = ETAPAS_DA_LOGISTICA`. O `ComoIaAtende.spec.js` importa `ETAPAS_DA_LOGISTICA` dela.

- [ ] **Step 1: Specs Ruby.**
  - `perfil_ia_spec.rb:35-39`: comentário "marcador = Proposta"; `expect(perfil.estado(etapa['fase-negociacao'])).to eq(:sozinha)`; `expect(perfil.estado(etapa['fase-assinatura'])).to eq(:rascunho)`.
  - `perfil_ia_spec.rb:105`: `etapa['fase-reuniao-agendada']` → `etapa['fase-negociacao']` (continua `:rascunho`, depois da etapa nova de position 2).
  - `perfil_ia_spec.rb:192`: lead em `etapa['fase-qualificacao']`, que anda durante o turno para `etapa['fase-assinatura']`. As expectativas ficam iguais (`'antes_do_marcador'` vem da etapa do início).
  - Novo, em `perfil_ia_spec.rb` (Review Focus 3):

```ruby
it 'cfg salvo com marcador de etapa tirada (E3) é lido como Proposta', :aggregate_failures do
  gravar('padrao' => { 'base' => 'equilibrada', 'marcador' => 'fase-reuniao-agendada' })
  perfil = described_class.de(conversa)
  expect(perfil.marcador).to eq('fase-negociacao')
  expect(perfil.nome).to eq('Equilibrada')
  expect(perfil.estado(etapa['fase-negociacao'])).to eq(:sozinha)
end
```

  (O helper `gravar` do spec já é `account.update!` cru: o `Ramon::PerfilIa.gravar!` recusaria o marcador, que é exatamente o dado antigo do banco.)
  - `ramon_ia_atendimento_controller_spec.rb:34` (teste "admin lê o catálogo…"): `include('sem_nunca' => true, 'etapas' => ETAPAS_DA_LOGISTICA)`.
  - `copiloto_limite_spec.rb`: `def etapa(label) = account.lead_stages.find_by!(label: label)`; o `let(:lead)` nasce em `etapa('fase-negociacao')`; comentário "Marcador = Proposta". "Cruzar" passa a ser ir para `etapa('fase-assinatura')`, com `include('limite' => 'marcador', 'marcador' => 'fase-negociacao', 'etapa' => 'fase-assinatura')`. O "segundo passo que não avisa de novo" vai para `etapa('fase-ultima-chance')`. Nos outros exemplos: `'Qualificação'` → `'fase-qualificacao'`, `'Reunião realizada'` → `'fase-assinatura'`, `'Negociação'` → `'fase-ultima-chance'` (onde é "depois do marcador") ou `'fase-negociacao'` (onde é o lead sem conversa). O teste "mudar o Marcador na conta" passa a usar `'marcador' => 'fase-qualificacao'`, e o lead anda de `fase-assinatura` para `fase-ultima-chance` (2 avisos).
  - `response_builder_job_spec.rb:409-420`: comentário "Marcador = Proposta"; `lead = lead_em('fase-negociacao')`; dentro do turno, `lead.update!(lead_stage: etapa['fase-assinatura'])`; `expect(msg.content_attributes.dig('ramon_piloto', 'etapa')).to eq('fase-negociacao')`.

- [ ] **Step 2: Specs do front.**
  - `perfilIaDados.js`: a fixture final das Interfaces.
  - `perfilIa.spec.js`: linha 27 `toBe('fase-negociacao')`. Linhas 68–70: `const m = 'fase-negociacao'`, `estadoDaEtapa('fase-negociacao', m, ETAPAS)` → `'sozinha'`, `estadoDaEtapa('fase-assinatura', m, ETAPAS)` → `'rascunho'`. Linhas 116, 126 e 131: `'fase-reuniao-agendada'` → `'fase-negociacao'`, com os mesmos valores esperados (equilibrada: Proposta = marcador, sozinha e liberada; inicial: depois de `_inicio`, a própria `'s'`; cautelosa: depois de Qualificação, rascunho). Linha 175: `'RAMON.COMO_IA.FRASE.ATE Qualificação > Proposta'`.
  - `ComoIaAtende.spec.js`, teste "mover o Marcador com ArrowRight": a frase inicial contém `'up to Proposta. When the lead reaches Assinatura'`; `achar(wrapper, 'etapa-fase-assinatura')` contém `'Draft'`. Depois do `ArrowRight`, a frase contém `'up to Assinatura. When the lead reaches Última chance'` e a etapa `fase-assinatura` contém `'On its own'`.
  - `ComoIaAtende.spec.js`, teste "clicar na Permissão … pula Nunca em logística". Com a 1ª etapa da Logística = `fase-qualificacao` (respostas A e B): tirar o `clicar(wrapper, 'etapa-fase-reuniao-agendada')` da linha 112 (o teste já está em Qualificação pelo bloco de cima). `limite-confirmacao` existe. O bloco "antes do Marcador" fica igual. O comentário da linha 123 vira "Marcador antes de Qualificação: logística vale a própria e pula Nunca", e isso pede **dois** `ArrowLeft` (Proposta → Qualificação → Novo); depois deles, `log()` é `'Draft'`, e o resto do teste fica igual. Com a resposta C (`fase-negociacao` só): clicar `'etapa-fase-negociacao'` e um `ArrowLeft` só.
  - `ComoIaAtende.spec.js`, teste "depois do Marcador mostra o valor efetivo; desconto travado…" (linha 132). Com a Equilibrada em Proposta, a Proposta deixa de estar depois do Marcador e o teste quebraria. Logo depois do `clicar(wrapper, 'etapa-fase-negociacao')`, mover o Marcador para Qualificação: `await achar(wrapper, 'marcador').trigger('keydown', { key: 'ArrowLeft' })`. O resto fica, e a última linha passa a ser `expect(achar(wrapper, 'selo').text()).toContain('3 adjustments')` com o comentário `// marcador (1) + contrato (1) + nao_le (1)`.
  - Novo, no mesmo arquivo (Review Focus 5), com `ETAPAS_DA_LOGISTICA` importado de `perfilIaDados.js`:

```js
it('confirmação da reunião aparece onde a Logística aparece, e só lá', async () => {
  const wrapper = await montar();
  for (const chave of ETAPAS_DA_LOGISTICA) {
    await clicar(wrapper, `etapa-${chave}`);
    expect(achar(wrapper, 'limite-logistica').exists()).toBe(true);
    expect(achar(wrapper, 'limite-confirmacao').exists()).toBe(true);
  }
  await clicar(wrapper, 'etapa-fase-ultima-chance');
  expect(achar(wrapper, 'limite-confirmacao').exists()).toBe(false);
});
```

- [ ] **Step 3: Rodar o front (vermelho)**
Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIa.spec.js app/javascript/dashboard/routes/dashboard/captain/pages/specs/ComoIaAtende.spec.js`
Esperado: FAIL no teste da confirmação (o `v-if` ainda procura `fase-reuniao-agendada`). Os outros já batem com a fixture nova, porque a regra do helper não muda.

- [ ] **Step 4: Implementar** `perfil_ia.rb`, `tela.rb` e `LimitesDaEtapa.vue` como em **Files**.

- [ ] **Step 5: Rodar (verde) e lint**
Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIa.spec.js app/javascript/dashboard/routes/dashboard/captain/pages/specs/ComoIaAtende.spec.js` → PASS.
Run: `npx eslint app/javascript/dashboard/routes/dashboard/captain/pages/comoIaAtende/LimitesDaEtapa.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIaDados.js app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/perfilIa.spec.js app/javascript/dashboard/routes/dashboard/captain/pages/specs/ComoIaAtende.spec.js` e `rubocop-vps app/services/ramon/perfil_ia.rb app/services/ramon/perfil_ia/tela.rb spec/services/ramon/perfil_ia_spec.rb spec/controllers/api/v1/accounts/ramon_ia_atendimento_controller_spec.rb spec/services/ramon/copiloto_limite_spec.rb spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb` → sem ofensas.

- [ ] **Step 6: Commit**

```bash
git add app/services/ramon/perfil_ia.rb app/services/ramon/perfil_ia/tela.rb app/javascript/dashboard/routes/dashboard/captain/pages/comoIaAtende/LimitesDaEtapa.vue app/javascript/dashboard/routes/dashboard/ramon/helpers/specs/ app/javascript/dashboard/routes/dashboard/captain/pages/specs/ComoIaAtende.spec.js spec/services/ramon/perfil_ia_spec.rb spec/controllers/api/v1/accounts/ramon_ia_atendimento_controller_spec.rb spec/services/ramon/copiloto_limite_spec.rb spec/enterprise/jobs/captain/conversation/response_builder_job_spec.rb
git commit -m "feat(ia): Equilibrada até a Proposta; perfis salvos e Logística sem as etapas de reunião"
```

---

### Task 6: Meta — `LABEL_EVENTO` sem as etapas de reunião (resposta A do Eduardo, 07/12)

**Files:**
- Modify: `app/services/ramon/meta_conversoes.rb:3-4`
- Test: `spec/services/ramon/meta_conversoes_spec.rb`

**Interfaces:**
- Consumes: `Ramon::EtapaAssinatura::LABEL` (P14).
- Produces: `Ramon::MetaConversoes::LABEL_EVENTO = { 'fase-qualificacao' => 'LeadSubmitted', 'fase-negociacao' => 'QualifiedLead', Ramon::EtapaAssinatura::LABEL => 'InitiateCheckout' }`. O `Purchase` do contrato assinado (ganho) não muda.

- [ ] **Step 1: Reescrever o spec.**
  - Nos dois primeiros testes ("chave off" e "sem ctwa_clid"), `etapa('fase-reuniao-agendada')` vira `etapa('fase-negociacao')`: com a chave desligada ou sem `ctwa_clid`, entrar em Proposta não avisa nada.
  - "avisa QualifiedLead uma única vez…" passa a usar `etapa('fase-negociacao')` nas duas idas.
  - "pulando para Reunião realizada…" vira `'pulando para Assinatura avisa só InitiateCheckout'` com `etapa('fase-assinatura')`.
  - O exemplo do ganho (`Purchase`) fica como está.

- [ ] **Step 2: Conferir o vermelho (lido).** `LABEL_EVENTO['fase-negociacao']` ainda é nil (hoje o `QualifiedLead` sai na Reunião agendada), e nenhum evento sai em Proposta nem em Assinatura.

- [ ] **Step 3: Implementar** a constante das Interfaces.

- [ ] **Step 4: Grep e lint.** `git grep -n "reuniao" -- app/services/ramon/meta_conversoes.rb` não acha nada. `rubocop-vps app/services/ramon/meta_conversoes.rb spec/services/ramon/meta_conversoes_spec.rb` → sem ofensas.

- [ ] **Step 5: Commit** — `git add app/services/ramon/meta_conversoes.rb spec/services/ramon/meta_conversoes_spec.rb && git commit -m "feat(meta): eventos da Meta saem das etapas de reunião"`

---

### Task 7: Telas — bloco da reunião no painel, destaque do roteiro e sugestão de nome para o cliente

Nenhuma mudança de layout ou de cor. São três mapas que citavam as etapas de reunião, mais as fixtures e as stories.

**Files:**
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue:502-517`: apagar `STAGE_REUNIAO_REALIZADA` e `MEETING_STAGE_LABELS`, e a 1ª linha de `showReuniao`. O comentário passa a ser "Reunião (Closer): Qualificada / Não qualificada no Andamento quando há reunião em jogo — reunião já passada ou resultado já registrado; a etapa não conta (reunião é compromisso, E3)". `leadStage` fica: `showContrato` o usa. Se o P09 tiver movido esse computed, aplicar onde ele estiver.
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/conversation/LeadPlaybook.vue:37-38`: saem as entradas `fase-reuniao-agendada` e `fase-reuniao-realizada` de `STAGE_SECTION`. As outras ficam, incluindo o que o P14 tiver posto para `fase-assinatura`.
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/StageHeaderMenu.vue:24-26`: saem as duas entradas de `SUGESTAO_CLIENTE`.
- Modify: `app/javascript/dashboard/i18n/locale/en/ramon.json` **e** `pt_BR/ramon.json`: saem `RAMON.FUNIL.STAGE.CLIENT_SUGGEST.REUNIAO_AGENDADA` e `.REUNIAO_REALIZADA`; `RAMON.TASKS.MEETING_HINT`, `RAMON.TASKS.MEETING_SCHEDULED`, `RAMON.FUNIL.STAGE.REMOVE_LOCKED` e `RAMON.PLAYBOOKS.APARECE_EM.ROTEIRO` recebem os valores exatos das Global Constraints (o primeiro aparece no "+ Tarefa → Reunião" do painel, o segundo no alerta depois de marcar, o terceiro no ⋯ da coluna, o quarto na ajuda das seções do roteiro, que deixa de ter destaque).
- Modify (stories, coerência com o funil novo, sem dado pessoal): `LeadPanelBody.story.vue`: `STAGES` id 3 vira `{ name: 'Proposta', label: 'fase-negociacao', color: '#F59E0B' }`, id 4 vira `{ name: 'Assinatura', label: 'fase-assinatura', color: '#8B5CF6' }` e id 5 vira `{ name: 'Última chance', label: 'fase-ultima-chance', color: '#F97316' }`, com as mesmas `position`/`probability`. O comentário de `LEAD_CONTRATO` passa a ser "Em Assinatura: fase de contrato". O de `LEAD_REUNIAO` passa a ser "Reunião (compromisso) que já passou". Linha 429: `to_value: 'Qualificação'`. Também `PlaybooksConfig.story.vue:162,262` (etapa do lead fictício → `fase-negociacao`, "Proposta"), `AgendaReunioes.story.vue:246` e `ExtratoRadarPosVenda.story.vue:114` (`stage_name: 'Qualificação'`).
- Modify: `app/javascript/dashboard/routes/dashboard/ramon/components/kanban/Funil.story.vue`: Variant nova `etapas-e3`, ao lado das `etapas-antes` e `etapas-e2` do P14, no mesmo padrão (`trocarFunil(STAGES_E3)` no `init-state`). `STAGES_E3` = `STAGES_E2` sem as duas etapas de reunião, com `position` 1…9, na ordem e nas cores das Global Constraints. Os leads de `LEADS_ETAPAS` que estavam nas etapas de reunião passam para Qualificação (Reunião agendada, o destino padrão da pergunta 3) e para Proposta (Reunião realizada), como o `StageMergeJob` faria; o que tinha reunião futura mostra "Reunião dd/mm hh h · <Closer>" na linha 3 (P12), como o Sérgio Wagner do mockup. O `STAGES` padrão da story (do P12) não muda.
- Test: `components/lead/specs/LeadPanelBody.spec.js`, `components/conversation/specs/LeadPlaybook.spec.js`, `components/kanban/specs/StageHeaderMenu.spec.js` (não cita as chaves de reunião hoje; só precisa continuar verde)

**Interfaces:**
- Consumes: nada novo. `leadConfig/getStages` e `leadTasks/getByLead` como hoje.

- [ ] **Step 1: Specs.**
  - `LeadPanelBody.spec.js`, fixture `getStages` (linhas 82–110): id 4 vira `{ id: 4, name: 'Proposta', label: 'fase-negociacao', position: 2 }`, id 5 vira `{ id: 5, name: 'Assinatura', label: 'fase-assinatura', position: 3 }`, id 6 vira `{ id: 6, name: 'Última chance', label: 'fase-ultima-chance', position: 4 }`. As posições não mudam, para que `qualificacaoNoTopo` e `temContrato` (linhas 459–464) deem o mesmo resultado. O teste "aparece em etapa de reunião (pelo label)" é substituído por (Review Focus 4):

```js
it('não aparece só pela etapa (reunião é compromisso)', () => {
  expect(
    reuniaoVisivel({ props: { lead: { ...lead, lead_stage_id: 4 } } })
  ).toBe(false);
});
it('aparece em Proposta quando a reunião (tarefa) já passou', () => {
  const tasks = [{ id: 1, kind: 'meeting', due_at: '2020-01-01T10:00:00Z' }];
  expect(
    reuniaoVisivel({ props: { lead: { ...lead, lead_stage_id: 4 } }, spies: { tasks } })
  ).toBe(true);
});
```

  - `LeadPlaybook.spec.js`: o teste "na etapa de reunião, o roteiro vem primeiro…" vira `'etapa sem destaque mapeado (ex.: Assinatura sem mapa): nenhuma seção com o selo "nesta etapa"'`, montado com `[{ id: 3, name: 'Reunião marcada', label: 'fase-reuniao-agendada' }]` (a etapa velha ainda existe entre o deploy e a remoção). Esperado: `wrapper.find('[data-testid="playbook-stage-badge"]').exists()` é `false`; `'Colher CPF'` continua fora do texto. A ordem das seções segue `SECTIONS`.

- [ ] **Step 2: Rodar (vermelho)**
Primeiro com a fixture de `getStages` ainda **antiga** (id 4 = `fase-reuniao-agendada`) e os testes novos já escritos:
Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components/lead/specs/LeadPanelBody.spec.js app/javascript/dashboard/routes/dashboard/ramon/components/conversation/specs/LeadPlaybook.spec.js`
Esperado: FAIL em `não aparece só pela etapa` (o `MEETING_STAGE_LABELS` ainda mostra o bloco) e no novo do `LeadPlaybook` (a etapa velha ainda destaca `roteiro`). Depois trocar a fixture para a final.

- [ ] **Step 3: Implementar** os três mapas, os dois `ramon.json`, as stories e a Variant `etapas-e3`.

- [ ] **Step 4: Rodar (verde), lint e i18n**
Run: `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components app/javascript/dashboard/routes/dashboard/captain` → PASS (inclui o `LeadPanelBody.spec.js:1039`, que confere só a chave `RAMON.TASKS.MEETING_SCHEDULED`).
Run: `npx eslint <os .vue, .js e .story.vue tocados>` → sem ofensas.
Run: `git grep -n "CLIENT_SUGGEST.REUNIAO\|REUNIAO_AGENDADA\|REUNIAO_REALIZADA\|to Meeting scheduled\|para Reunião agendada\|meeting stages\|etapas de reunião\|scheduling, contract\|agendamento, contrato" -- app/javascript` → nada. (O `"meeting_scheduled": "Reunião agendada"` da atividade fica: é o nome do evento, não da etapa.)
Run: `node -e "for (const l of ['en','pt_BR']) JSON.parse(require('fs').readFileSync('app/javascript/dashboard/i18n/locale/'+l+'/ramon.json','utf8'))"` → sem erro.

- [ ] **Step 5: Print das stories tocadas (claro e escuro, mesma largura de antes)**, com o harness (`tmp/design-harness`, porta 6180, `--virtual-time-budget=20000`). Fotografar `?s=LeadPanelBody&v=Resumo`, `&v=FaseContrato` e `&v=ReuniaoPassada` a 340 de largura, e `?s=Funil&v=etapas-e2` (o "antes", do P14) e `?s=Funil&v=etapas-e3` (o "depois") a 1440×900. Fazer o mesmo do painel na worktree "antes" (`git worktree add --detach ../ramon-hub-antes origin/ramon`, reusar se existir). Esperado:
  - `ReuniaoPassada`: igual ao antes, salvo o nome da etapa na fixture (o bloco Qualificada / Não qualificada continua, pela tarefa vencida).
  - `Resumo` e `FaseContrato`: o bloco Qualificada / Não qualificada **some** (o lead está em Proposta / Assinatura sem reunião passada nem resultado: é a regra do E3, Review Focus 4). O resto, igual.
  - `etapas-e3`: 9 colunas na ordem da 5.5, nenhuma de reunião; a 1440, as 4 visíveis são Novo · Qualificação · Proposta · Assinatura com bolinhas #737373 · #0EA5E9 · #F59E0B · #8B5CF6, como em `funil-claro.png` / `funil-escuro.png`.
  Esses prints entram no `comparar.html` (Task 9).

- [ ] **Step 6: Commit**

```bash
git add app/javascript/dashboard/routes/dashboard/ramon app/javascript/dashboard/i18n/locale/en/ramon.json app/javascript/dashboard/i18n/locale/pt_BR/ramon.json
git commit -m "feat(funil): telas sem as etapas de reunião (painel, roteiro, nome para o cliente)"
```

---

### Task 8: Varredura, guarda da comissão, revisão e PR

**Files:** nenhum novo. O corpo do PR fica no scratchpad (`pr-p15.md`).

- [ ] **Step 1: Varredura dos labels.**
Run: `git grep -n "reuniao-agendada\|reuniao-realizada\|ETAPA_REUNIAO\|STAGE_LABEL\|MEETING_STAGE_LABELS" -- app lib config enterprise db/seeds spec`
Esperado: só `ramon_ia_conversas_controller_spec.rb:27` e o novo `perfil_ia_spec` (o dado antigo de propósito), `lead_stage_spec.rb` (o `not_to be_automacao` de propósito), `lead_stages_controller_spec.rb:42` (cria a própria etapa para testar o renomear), `stage_slug_spec.rb:10` (slug puro), `LeadPlaybook.spec.js` (a etapa velha de propósito) e `perfil_ia.rb` (`MARCADORES_TIRADOS`). O padrão usa hífen: o endpoint `reuniao_agendada` (sublinhado) não aparece. Qualquer outro resultado é dependência esquecida.

- [ ] **Step 2: Guarda da comissão (pergunta 17).**
Run: `git diff origin/ramon --stat -- app/services/ramon/extrato_variavel.rb app/models/concerns/lead_comissao.rb app/services/ramon/papeis.rb`
Esperado: vazio. Run também `git diff origin/ramon -- app/services/ramon/reuniao_agendamento.rb | grep -n "atribuir_closer"`; esperado: nenhuma linha removida.

- [ ] **Step 3: Suíte JS inteira**
Run: `npx vitest run` (ou `pnpm test`)
Esperado: PASS.

- [ ] **Step 4: Revisão** com `mattpocock-skills:code-review` desde `origin/ramon`. Standards: o CLAUDE.md do hub mais as Global Constraints deste plano. Spec: §10.4 E3 do spec e a tabela "E3" do prompt §9. Corrigir o que for confirmado, em commits `fix(funil): …`.

- [ ] **Step 5: Push e PR.** `git push -u origin feat/reuniao-compromisso`. Se o pre-push do husky falhar, ler o erro e corrigir (no worktree com `node_modules` próprio ele roda); nunca pular o hook. Título: `feat(funil): reunião como compromisso`. O corpo, escrito com `mattpocock-skills:pr`, traz: a saída do levantamento (Task 1, só ids e números); as 3 respostas da Task 1 e a do `LABEL_EVENTO` (A, 07/12); a tabela "E3" do prompt marcada linha a linha (`AUTOMATION_LABELS` ✓, `advance_stage` ✓, `registrar_reuniao!` ✓, `com_etapa` ✓, fluxos publicados → operação da Task 9, `PRONTOS` + perfis salvos (alias em `normalizar`, no lugar da "migração" que o prompt citava, com o porquê) ✓, `Tela` + `LimitesDaEtapa` ✓, `MetaConversoes` ✓, `Aplicar::ETAPAS` ✓, telas ✓, leads nas duas etapas → operação, relatórios e comissão inalterados (diff vazio), specs ✓); os 4 textos de equipe trocados (en / pt_BR); a "Operação na VPS" (Task 9) colada como checklist; e o que fica fora: filtro "Com reunião", Closer primeiro no gov.br, o portal do cliente, e a frase `"ultima_chance" só depois da reunião` do `SYSTEM_PROMPT` do `Ramon::FunilObservador` (`funil_observador.rb:21`), que o P14 também deixou fora e que, depois do E3, segura na Proposta o lead que fechou sem reunião (perguntar ao Eduardo num PR próprio). CI 100% verde. Se o classificador barrar `gh pr create`, o Eduardo roda `! gh pr create --body-file <arquivo>`.

- [ ] **Step 6: Merge** com CI verde (merge contínuo do hub). O deploy é a Task 9.

---

### Task 9: Página comparar do pacote H2, deploy, operação na VPS e smoke

O P15 muda poucos pixels de componente (o bloco Qualificada / Não qualificada e os textos de equipe). As colunas do Funil vêm do banco. Por isso o `comparar.html` do H2 usa os prints do harness (a Variant `etapas-e3` mostra o quadro depois do E3 com dado fictício). Assim vale a regra do hub: **o Eduardo aprova os prints, depois um deploy**. O print do funil real, depois da operação, entra como conferência do smoke, não como aprovação.

**Files:**
- Create: `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\H2-etapas-passo-3\comparar.html`, com os prints ao lado. Fica fora do repo: os prints do funil real têm nomes de clientes e **nunca** vão para o repo público.
- Modify: `C:\Users\dudsl\RAdvogados\comercial\docs\2026-09-14-smoke-consolidado.md` (seção nova, na próxima letra livre; o P03 reservou `BD`)
- Proposta (não gravar sem o "aprovado"): entrada em `C:\Users\dudsl\RAdvogados\comercial\decision-log.md`: "07/12/2026 — Closer só recebe com reunião; fechamento pela IA/SDR sem reunião e Closer de apoio não geram comissão de Closer (pergunta 17 do visual LiderHub)."

- [ ] **Step 1: `comparar.html`.** Uma linha por estado, três colunas **antes | depois | mockup** (o mockup recortado na mesma região e largura), primeiro claro, depois escuro. Linha 1: Funil 1440 — `?s=Funil&v=etapas-e2` | `?s=Funil&v=etapas-e3` | `funil-claro.png` / `funil-escuro.png`. Linha 2: painel do lead (Task 7, Step 5: `Resumo`, `FaseContrato`, `ReuniaoPassada`, antes | depois; sem mockup, que é do P09). Aceite marcado ao pé da página (prompt §6.3 e §8.3):
  - [ ] Colunas na ordem da 5.5 (Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado · Documentos · Jurídico · Perdido); **nenhuma coluna de reunião**.
  - [ ] A 1440, as 4 colunas visíveis são Novo · Qualificação · Proposta · Assinatura, com bolinhas #737373 · #0EA5E9 · #F59E0B · #8B5CF6; rolando: #F97316 · #14B8A6 · #D946EF · #0F766E · #E5484D.
  - [ ] Lead com reunião marcada fica na etapa em que estava, com a reunião como próximo passo no cartão (linha 3 do P12: "Reunião dd/mm hh h · <Closer>"), como o Sérgio Wagner em Proposta no mockup.
  - [ ] Bloco Qualificada / Não qualificada só com reunião passada ou resultado registrado, em qualquer etapa.
  - [ ] Diferenças aceitas: dado fictício diferente; o logo PNG do hub no lugar do "RA".
  - [ ] Contraste ≥ 4,5:1 nos nomes das colunas, nos dois temas.

- [ ] **Step 2: Aprovação.** Mandar ao Eduardo o caminho clicável da pasta `prints\H2-etapas-passo-3\`. Sem o "aprovado" do H2, nada de deploy.

- [ ] **Step 3: Print "antes"** do Funil de produção, a 1440×900, claro e escuro (seletor de tema do hub). Quem tira é o Eduardo, ou o Claude pelo `claude-in-chrome` na sessão dele, só leitura. Esperado: 11 colunas, a 3ª e a 4ª = as duas de reunião, índigo.

- [ ] **Step 4: Deploy** (comando para o Eduardo rodar com `!`; sem migração, sem env nova):

```bash
! ssh root@185.194.216.67 'cd /opt/intranet-ramon && docker compose pull chatwoot-web chatwoot-worker && docker compose up -d chatwoot-web chatwoot-worker && docker inspect --format "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" intranet-ramon-chatwoot-web-1'
```

Esperado: a revisão impressa = o squash do PR do P15 (se vier o sha antigo, a imagem ainda não foi publicada: esperar o `ramon-publish` e repetir). Depois de cerca de 2 min, `curl -s -o /dev/null -w "%{http_code}" https://chat.ramonantonio.adv.br/app/login` → `200`.

- [ ] **Step 5: Editar os fluxos pela tela** (Eduardo, Intranet → Inteligência → Automações), um por um, na lista que o levantamento imprimiu. No "Reunião marcada", apagar o passo "Mover para Reunião agendada (só para a frente)", ligar "Tarefa da reunião" direto a "Closer automático" e publicar. Nos outros fluxos, trocar ou tirar a etapa do gatilho (`de_etapa_ids` / `para_etapa_ids`), do relógio (`etapa_ids`), da escolha por etapa ou do passo "Mover etapa", e publicar.

- [ ] **Step 6: Trava.** Rodar de novo o levantamento da Task 1 (mesmo comando com `!`). Esperado: **nenhuma** linha em "fluxos que movem para, filtram ou escolhem pelas etapas de reunião". Com qualquer linha, não remover etapa nenhuma (Review Focus 1: o fluxo falharia antes do Closer automático).

- [ ] **Step 7: Remover as etapas pela tela** (Eduardo, Funil → ⋯ da coluna → Remover). Reunião agendada vai para o destino da pergunta 3 (padrão Qualificação). Reunião realizada vai para Proposta. Os leads andam em segundo plano (`StageMergeJob`), e a etiqueta `fase-reuniao-*` some das conversas. Rodar o levantamento uma 3ª vez. Esperado: 9 etapas, na ordem e com as cores das Global Constraints; 0 leads órfãos.

- [ ] **Step 8: Print "depois"** do Funil de produção e do menu de etapa de uma conversa com lead, a 1440×900, claro e escuro, igual ao Step 3. Entram no `comparar.html` como linha "produção (conferência)", ao lado de `funil-claro.png` / `-escuro.png` e `conversas-menu-etapa-claro.png` / `-escuro.png`. Conferir: o quadro bate com a linha 1 aprovada; o menu de etapa tem as 9 opções, "pede valor" em Fechado, Documentos e Jurídico, e "pede motivo" em Perdido (o desenho do menu é do P05; aqui confere a lista). Diferença aceita: dado real no lugar do fictício.

- [ ] **Step 9: Smoke no consolidado.** Título `## <letra>. Reunião como compromisso (P15, PR #<n> — E3, sem migração)`. Roteiro:
  1. **Marcar** reunião pelo painel num lead de teste em Qualificação: a tarefa aparece no cartão como próximo passo, o lead **fica** em Qualificação, o Closer é atribuído (se não havia), o rascunho de confirmação vai para as notas e o sino toca. Remarcar e cancelar funcionam como antes.
  2. **Registrar** a reunião (Closer, "Qualificada"): o lead vai para Proposta; o bloco Qualificada/Não qualificada mostra o resultado. Num lead de teste em Assinatura, registrar **não** o tira de Assinatura.
  3. **Comissão:** em Resultados → Extrato do mês, os números do SDR e do Closer de antes do deploy são iguais aos de depois (mesmo mês, mesma tela).
  4. **Como a IA atende:** o perfil pronto "Equilibrada" diz "até Proposta". Os perfis do levantamento que tinham o marcador antigo aparecem como antes ("Equilibrada", não "Personalizado"). A linha Logística e a "Confirmação da reunião" ficam juntas, nas etapas da pergunta 2.
  4b. **Textos de equipe:** no painel, "+ Tarefa → Reunião" mostra "O lead continua na etapa em que está…"; depois de marcar, o alerta diz "Reunião marcada — o rascunho de confirmação está nas notas."; o ⋯ da coluna Qualificação diz "Usada pelas automações (quiz)"; e o ⋯ das outras colunas abertas deixa "Remover etapa" habilitado.
  5. **Automações:** a ficha "Lembretes de reunião" (aba Do sistema) não fala mais em mover etapa. A comparação "código × fluxos" do grupo Reuniões não aponta "mover para Reunião agendada".
  6. **Metabase:** conferir cartão a cartão os que contam as etapas de reunião pelo nome; eles perdem a série a partir de hoje (efeito esperado; anotar quais).
  7. **Meta:** continua `RAMON_META_CAPI=off` (nada a ver na tela).

- [ ] **Step 10: Registro.** Registrar em `ramon-hub-plano-mestre-e-frentes.md` (memória) o que subiu e o smoke. Propor a ele a entrada do decision-log (texto em **Files**). Grava-se só com o "aprovado".

- [ ] **Step 11: Limpar** — `git worktree remove ../ramon-hub-wt-p15-reuniao`.
