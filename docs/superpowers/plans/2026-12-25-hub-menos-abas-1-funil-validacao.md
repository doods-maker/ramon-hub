# Hub com menos abas, pacote 1 (funil e validação): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o contrato só fica apto por decisão de uma pessoa, com prazo e avisos, e Radar, Pós-venda e Validação viram filas dentro do Funil.

**Architecture:** `Ramon::ContratoApto` perde o apto automático e ganha a conta de dias e os avisos. `Ramon::FilasDoFunil` é o único dono de quem está em cada fila; o índice de leads (`?fila=`) e os contadores leem dele. No front, `fila` é mais uma chave de filtro do store; as três abas saem e as rotas viram redirect.

**Tech Stack:** Rails 8, RSpec, Vue 3 (`<script setup>`), Vuex, Vitest, Tailwind, Redis (`Redis::Alfred`).

**Spec:** `docs/superpowers/specs/2026-12-25-hub-menos-abas-design.md` (Parte 1; Partes 2 e 3 têm plano próprio)

## Global Constraints

- Prazo = 5 dias úteis, conta atual (feriados, fim do 5º dia), também para contrato sem assinatura conferida.
- Avisos só em dia útil; um por caso, momento e pessoa. Nenhuma mensagem sai para cliente.
- `apto_em` = momento em que a pessoa valida. `apto_por_prazo` nunca mais é criado, mas continua legível.
- Contrato sem assinatura conferida continua fora do lote e pede confirmação.
- `docs/regras-de-design.md` + Padrões Astryx; textos em `pt_BR/ramon.json` e `en/ramon.json`; eventos em camelCase; só classes Tailwind; rubocop até 150 colunas.
- A aba só sai no mesmo PR que põe a função no lugar novo. Repositório público: nenhum dado de cliente.
- Sem Ruby local: specs Ruby rodam no CI do PR; lint com `rubocop-vps`. Um PR só, com todas as tarefas.
- Preparar o front uma vez: `npx -y pnpm@10.2.0 install --frozen-lockfile --offline --ignore-scripts`.

## Review Focus

1. Prazo venceu na sexta e hoje é sábado: o selo diz "atrasado há 1 dia", nunca "vence hoje" (Tarefa 1).
2. Job roda de hora em hora, inclusive de madrugada: um aviso por dia, a partir das 8h de São Paulo (Tarefa 1).
3. Filtro salvo de outro dia esconderia caso da fila: abrir a fila zera os outros filtros, e a fila não fica salva (Tarefa 3).
4. Validador designado que não é do time `advogados` nem administrador vê a fila dele (Tarefa 2).
5. `?fila=` desconhecida devolve lista vazia, nunca o funil inteiro (Tarefa 2).

---

### Task 1: Validação sem apto automático, com prazo e avisos

**Files:**
- Modify: `app/services/ramon/contrato_apto.rb`, `app/controllers/api/v1/accounts/lead_apto_controller.rb`, `app/jobs/ramon/contrato_apto_job.rb` (comentário)
- Test: `spec/services/ramon/contrato_apto_spec.rb`, `spec/controllers/api/v1/accounts/lead_apto_controller_spec.rb`

**Interfaces — Produces:**
- `Ramon::ContratoApto.prazo(lead) -> Time | nil`: existe para todo `aguardando`, sem olhar assinatura.
- `Ramon::ContratoApto.dias_restantes(lead, agora = Time.current) -> Integer | nil`: positivo = faltam; 0 = vence hoje; negativo = atrasado.
- `Ramon::ContratoApto.dados(lead)` ganha `apto_dias_restantes:` (vai no card, no painel e no broadcast).
- `Ramon::ContratoApto.fila(account, user)`: aguardando por `validacao_desde`, devolvidos no fim.

- [ ] **Step 1: Trocar os testes da regra antiga e escrever os novos** (`sexta` = 13/11/2026 10h; prazo = seg 23/11)

```ruby
def as(dia, hora) = Time.find_zone('America/Sao_Paulo').local(2026, 11, dia, hora)

it 'prazo vencido não dá apto: o caso espera uma pessoa', :aggregate_failures do
  lead = aguardando
  described_class.rodar!(sexta + 30.days)
  expect(lead.reload).to have_attributes(apto_em: nil, apto_por_id: nil)
  expect(described_class.situacao(lead)).to eq('aguardando')
  expect(avisos_de(closer).count).to eq(0)
end

it 'sem assinatura conferida também tem prazo' do
  expect(described_class.prazo(aguardando(assinado: false))).to eq(as(23, 23).change(min: 59, sec: 59))
end

it 'dias restantes: falta, vence hoje, atrasado e fim de semana depois do prazo', :aggregate_failures do
  lead = aguardando
  expect(described_class.dias_restantes(lead, as(19, 9))).to eq(1)  # sex 20 é feriado
  expect(described_class.dias_restantes(lead, as(23, 9))).to eq(0)
  expect(described_class.dias_restantes(lead, as(25, 9))).to eq(-2)
  na_sexta = aguardando(carimbo: as(20, 10))                        # prazo = sex 27/11
  expect(described_class.dias_restantes(na_sexta, as(28, 9))).to eq(-1)
end

it 'véspera: avisa só quem valida, uma vez no dia, a partir das 8h', :aggregate_failures do
  aguardando
  described_class.rodar!(as(19, 7))
  expect(avisos_de(rafaela).count).to eq(0)
  2.times { |i| described_class.rodar!(as(19, 8 + i)) }
  expect(avisos_de(rafaela).count).to eq(1)
  expect(avisos_de(admin).count).to eq(0)
end

it 'vencido: avisa validadores e administradores a cada dia útil', :aggregate_failures do
  aguardando(validador_id: admin.id)
  aguardando
  [24, 25, 28].each { |dia| described_class.rodar!(as(dia, 9)) } # 28 = sábado
  expect(avisos_de(rafaela).count).to eq(2)
  expect(avisos_de(admin).count).to eq(4) # 2 casos × 2 dias; validador e admin ao mesmo tempo recebe um só
end

it 'devolvido não recebe aviso de atraso' do
  aguardando(devolvido_em: sexta + 1.day, devolvido_motivo: 'Falta o laudo')
  expect { described_class.rodar!(as(24, 9)) }.not_to(change { avisos_de(rafaela).count })
end

it 'reenviado recomeça o prazo' do
  lead = aguardando
  described_class.devolver!(lead, rafaela, 'Falta o laudo')
  travel_to(as(24, 10)) { described_class.reenviar!(lead, closer) }
  expect(described_class.prazo(lead.reload).to_date).to eq(Date.new(2026, 12, 1))
end

it 'apto por prazo antigo continua legível' do
  lead = aguardando
  lead.update_columns(apto_em: sexta, apto_por_id: nil) # rubocop:disable Rails/SkipsModelValidations
  expect(described_class.situacao(lead)).to eq('apto_por_prazo')
end
```

  Remover os testes "vencido o prazo sem resposta, fica apto sozinho", "estoque da fila segue a regra antiga" e "não existe sem assinatura conferida". Limpar as chaves `ramon:apto_aviso:*` no `before`.

- [ ] **Step 2: Implementar `dias_restantes` e `prazo`.** Dias úteis entre as datas em `ZONA`; depois do prazo, `-[contagem, 1].max`. O controller usa o módulo no lugar do `dias_restantes` privado dele, que sai.
- [ ] **Step 3: Implementar o aviso em `rodar!`**, no lugar do bloco que gravava `apto_em`. Nova função `avisar_prazo(lead, agora)`: sai se `!dia_util?` ou antes das 8h em `ZONA`; `dias_restantes == 1` avisa `validadores`; negativo avisa `(validadores + gestor_ids).uniq`. Trava: `Redis::Alfred.set("ramon:apto_aviso:#{lead.id}:#{hoje}", 1, nx: true, ex: 2.days.to_i)`. Textos:
  - `Falta 1 dia útil para validar: #{lead.name}`
  - `Validação atrasada há #{n} dia útil: #{lead.name}` (n > 1: `dias úteis`)
- [ ] **Step 4: Reescrever o comentário do módulo e do job** com a regra nova e a data (decisão do Eduardo, 25/12/2026); `ASSINATURA_DESDE` fica só para o lote.
- [ ] **Step 5: `rubocop-vps` nos arquivos tocados.** Esperado: sem ofensas.
- [ ] **Step 6: Commit** `feat(apto): contrato espera a validação de uma pessoa, com prazo e avisos`

### Task 2: Filas do funil no servidor

**Files:**
- Create: `app/services/ramon/filas_do_funil.rb`, `app/controllers/api/v1/accounts/ramon_filas_controller.rb`
- Modify: `app/controllers/api/v1/accounts/leads_controller.rb`, `app/services/ramon/lead_radar.rb`, `app/controllers/api/v1/accounts/ramon_prescription_radar_controller.rb`, `config/routes/ramon_contas.rb`
- Delete: `ramon_pos_venda_controller.rb`, `app/views/api/v1/accounts/ramon_pos_venda/`, `app/views/api/v1/accounts/ramon_prescription_radar/`
- Test: `spec/services/ramon/filas_do_funil_spec.rb`, `spec/requests/api/v1/accounts/ramon_filas_spec.rb`, `spec/controllers/api/v1/accounts/ramon_prescription_radar_controller_spec.rb`

**Interfaces — Produces:**
- `Ramon::FilasDoFunil.new(account:, user:, leads:)`; `leads` = `policy_scope(account.leads).funil`.
  - `#ids(nome) -> Array<Integer>` na ordem da fila; `nome` em `prescrevendo`, `falta_documento`, `para_validar`; outro = `[]`.
  - `#resumo -> Hash`
- `GET /api/v1/accounts/:id/ramon_filas` →

```json
{ "prescrevendo": { "total": 3, "mensal_prescrevendo": 3000.0, "mensal_em_risco": 500.0, "contatos_resgate": 2 },
  "falta_documento": { "total": 4 }, "para_validar": { "total": 1, "visivel": true } }
```
- `GET leads?fila=<nome>`: leads da fila, na ordem dela, sem a janela de 90 dias.
- `POST ramon_prescription_radar/resgate` continua igual; o `show` sai.

- [ ] **Step 1: Testes do serviço**
  - `prescrevendo`: mover para cá os quatro casos de seleção e ordem de `ramon_prescription_radar_controller_spec.rb`, com os mesmos valores (`[big.id, small.id, risk.id]`; fora: docs completos, cálculo, sem DCB, menos da metade do prazo; dentro: ganho juntando documentos).
  - `falta_documento`: ganho com checklist incompleto entra; completo não; tese sem item de documento não; ganho sem tese entra **depois** dos pendentes.
  - `para_validar`: `eq([aguardando_antigo.id, aguardando_novo.id, devolvido.id])`.
  - `visivel`: `true` para admin, time `advogados`, `validador_id` de algum lead e `validador_ids` de alguma tese; `false` para os demais.
  - `ids('qualquer')` → `[]`.
- [ ] **Step 2: Testes de requisição:** `leads?fila=prescrevendo` devolve perdido há mais de 90 dias, na ordem; `leads?fila=xyz` devolve `[]`; agente sem visão do lead recebe total 0; formato do `ramon_filas` como acima.
- [ ] **Step 3: Implementar.** A lógica de `radar_rows`, `prazo` e `summary` sai do controller para o serviço; `resgate` passa a usá-lo. `falta_documento` usa `LeadRadar.pos_venda`, que recebe a relação e devolve só `pendentes` e `sem_tese` (apagar os métodos de concluídos). No índice: `leads.where(id: ids).in_order_of(:id, ids)`, `none` se vazio; `:fila` entra em `CLOSED_WINDOW_BYPASS`. O controller novo autoriza `Lead, :index?`.
- [ ] **Step 4: `rubocop-vps`.** Esperado: sem ofensas.
- [ ] **Step 5: Commit** `feat(funil): filas prescrevendo, falta documento e para validar`

### Task 3: Filtro `fila` no store e botões no quadro

**Files:**
- Create: `app/javascript/dashboard/api/ramonFilas.js`, `.../ramon/components/kanban/FilasDoFunil.vue`
- Modify: `store/modules/leads.js`, `.../kanban/KanbanBoard.vue`, `.../kanban/LeadListView.vue`, `.../kanban/FilterChips.vue`, `i18n/locale/{pt_BR,en}/ramon.json`
- Test: `store/modules/specs/leads/filters.spec.js`, `.../kanban/specs/{FilasDoFunil,KanbanBoard,LeadListView,FilterChips}.spec.js`

**Interfaces:**
- Consumes: `GET ramon_filas` e `leads?fila=` (Tarefa 2).
- Produces: `EMPTY_FILTERS.fila = ''`; `toParams` → `fila`; `leads/loadFilters` aceita `{ fila }`.
  `FilasDoFunil`: props `resumo`, `ativa`; emite `escolher(nome | '')`, `resgatado`.
  `LeadListView`: prop `ordemDoServidor: Boolean` (mantém a ordem recebida até a pessoa clicar numa coluna).

- [ ] **Step 1: Testes do store:** `toParams({ fila: 'prescrevendo' })` → `{ fila: 'prescrevendo' }`; `setFilters({ fila })` não grava `fila` no localStorage; `loadFilters({ fila: 'para_validar' })` ignora os filtros salvos e não os apaga.
- [ ] **Step 2: Testes de `FilasDoFunil`:** mostra `Prescrevendo 3`, `Falta documento 4`, `Para eu validar 1`; `visivel: false` esconde só o terceiro; total 0 deixa o botão `disabled`, salvo se for a fila ativa; clicar na ativa emite `escolher('')`; com `prescrevendo` ativa mostra os dois valores por mês; "Preparar campanha de resgate" só para administrador, abre a confirmação atual e só então chama `resgate()`.
- [ ] **Step 3: Testes do quadro:** escolher fila despacha `leads/setFilters` com `{ ...EMPTY_FILTERS, fila }`; com fila ativa aparece `LeadListView` com `ordemDoServidor`, mesmo com "Colunas" salvo; clicar em Colunas ou Raias sai da fila; `?fila=` na rota abre a fila ao montar e ao mudar; falha em `ramon_filas` não derruba o quadro (os botões somem).
- [ ] **Step 4: Teste da lista:** `ordemDoServidor` mantém `[3, 1, 2]`; ganho sem tese mostra o selo "Sem tese".
- [ ] **Step 5: Rodar e ver falhar:** `npx vitest run app/javascript/dashboard/store/modules/specs/leads app/javascript/dashboard/routes/dashboard/ramon/components/kanban`
- [ ] **Step 6: Implementar.** Com fila ativa, `allLeads` = `leads/getLeads` na ordem recebida (sem achatar por etapa). Botões na faixa de quadros. Contadores buscados ao montar, ao trocar de fila e depois de validar ou resgatar. A janela e os textos do resgate vêm de `RadarPrescricao.vue`, com as chaves `RAMON.RADAR.CAMPAIGN_*`.
- [ ] **Step 7: Rodar de novo.** Esperado: PASS. **Commit** `feat(funil): botões das filas com contador e lista na ordem de urgência`

### Task 4: Selo no cartão e fila de validação dentro do funil

**Files:**
- Create: `.../ramon/components/kanban/FilaValidacao.vue` (corpo atual de `pages/ValidacaoApto.vue`, sem `PaginaIntranet`), `.../kanban/SeloValidacao.vue`
- Modify: `helpers/cartaoLead.js`, `LeadCard.vue`, `LeadListView.vue`, `KanbanBoard.vue`, `components/lead/LeadApto.vue`, `i18n/locale/{pt_BR,en}/ramon.json`
- Test: `helpers/specs/cartaoLead.spec.js`, `kanban/specs/{FilaValidacao,LeadCard,KanbanBoard}.spec.js`, `lead/specs/LeadApto.spec.js`

**Interfaces:**
- Consumes: `apto_situacao`, `apto_dias_restantes`, `devolvido_motivo` (Tarefa 1); `LeadAptosAPI`.
- Produces: `seloValidacao(lead) -> { chave, count, tom, titulo } | null`; `FilaValidacao` emite `mudou`.

- [ ] **Step 1: Testes do selo**

```js
const selo = (dias, extra = {}) =>
  seloValidacao({ apto_situacao: 'aguardando', apto_dias_restantes: dias, ...extra });
expect(selo(3)).toMatchObject({ chave: 'FALTAM', count: 3, tom: 'slate' });
expect(selo(0)).toMatchObject({ chave: 'HOJE', tom: 'amber' });
expect(selo(-2)).toMatchObject({ chave: 'ATRASADO', count: 2, tom: 'ruby' });
expect(
  seloValidacao({ apto_situacao: 'devolvido', devolvido_motivo: 'Falta o laudo' })
).toMatchObject({ chave: 'DEVOLVIDO', tom: 'amber', titulo: 'Falta o laudo' });
expect(seloValidacao({ apto_situacao: 'apto' })).toBeNull();
expect(seloValidacao({})).toBeNull();
```

  Textos pt_BR em `RAMON.APTO.SELO`: `Validar · falta {count} dia` / `Validar · faltam {count} dias`, `Validar · vence hoje`, `Validar · atrasado há {count} dia` / `dias`, `Devolvido`.
- [ ] **Step 2: Testes da fila:** levar para `FilaValidacao.spec.js` os casos de `ValidacaoApto.spec.js` (lote, pulados, devolver com motivo, designar); caso sem assinatura mostra prazo e caixa desabilitada; atrasado mostra "atrasado há 2 dias úteis"; validar emite `mudou`. No quadro, `fila === 'para_validar'` mostra `FilaValidacao` no lugar da lista.
- [ ] **Step 3: Teste de `LeadApto`:** o prazo diz `validar até 23/11/2026`; nenhum texto fala em "apto sozinho" ou "por prazo", salvo a situação antiga.
- [ ] **Step 4: Rodar e ver falhar:** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon/components app/javascript/dashboard/routes/dashboard/ramon/helpers`
- [ ] **Step 5: Implementar.** Textos trocados nos dois idiomas:
  - `APTO.PRAZO`: `validar até {data}`
  - `APTO.SEM_ASSINATURA`: `Assinatura não conferida no ZapSign. Confira o contrato antes de validar.`
  - `VALIDACAO_APTO.SUBTITLE`: `Contratos que esperam a sua validação. Nenhum fica apto sozinho.`
- [ ] **Step 6: Rodar de novo.** Esperado: PASS. **Commit** `feat(funil): selo de prazo da validação e fila "Para eu validar"`

### Task 5: Tirar as três abas, redirecionar e documentar

**Files:**
- Modify: `helpers/navIntranet.js`, `ramon.routes.js`, `docs/FORK-PONTOS-DE-REGISTRO.md`, `GLOSSARY.md` (se citar as telas)
- Delete: `pages/{RadarPrescricao,PosVenda,ValidacaoApto}.vue`, os três specs, `pages/ExtratoRadarPosVenda.story.vue` (manter a história do Extrato em `Extrato.story.vue`), `api/ramonPosVenda.js`, chaves de i18n sem uso
- Test: `helpers/specs/navIntranet.spec.js`, `components/specs/PaginaIntranet.spec.js`, `composables/specs/useComandosDaIntranet.spec.js`, novo `specs/redirecionamentos.spec.js`

- [ ] **Step 1: Testes:** grupo `funil` = `['ramon_funil']`; `clientes` sem `ramon_validacao_apto`; cada rota antiga, com `accountId` preservado, vai para `ramon_funil` com a query:

```js
[
  ['ramon_radar', 'prescrevendo'],
  ['ramon_pos_venda', 'falta_documento'],
  ['ramon_validacao_apto', 'para_validar'],
]
```
- [ ] **Step 2: Rodar e ver falhar:** `npx vitest run app/javascript/dashboard/routes/dashboard/ramon`
- [ ] **Step 3: Implementar** com `redirect: to => ({ name: 'ramon_funil', params: to.params, query: { fila } })`, como `ramon_conteudo`. `ramonPrescriptionRadar.js` fica só com `resgate()`.
- [ ] **Step 4: Conferir sobras:** `git grep -nE "RadarPrescricao|PosVenda\.vue|ValidacaoApto|ramonPosVenda"` só pode achar documentação histórica.
- [ ] **Step 5: Suíte inteira do front e lint:** `npx vitest run` e `npx eslint app/javascript/dashboard/routes/dashboard/ramon app/javascript/dashboard/store/modules/leads.js`. Falha que já existe na `ramon` (formato pt-BR de número no Windows) é anotada, não corrigida aqui.
- [ ] **Step 6: Commit** `refactor(intranet): radar, pós-venda e validação saem do menu e viram filas do funil`

### Fechamento do pacote

- [ ] Revisão com `mattpocock-skills:code-review` contra `origin/ramon`; corrigir o que for real.
- [ ] Prints claro e escuro do Funil: sem fila, cada fila, selo nos quatro estados.
- [ ] PR com a skill `mattpocock-skills:pr` e a seção "Regras de design"; CI com pelo menos 20 checagens, `Run Chatwoot CE spec` verde.
- [ ] Antes do deploy, contar na produção (só leitura) os casos `aguardando` já vencidos: cada um passa a gerar aviso diário.
- [ ] Sem migração. Voltar atrás = imagem anterior por `sha-<7>`.
- [ ] Roteiro de smoke novo em `sistemas\hub-docs\testes\`.
- [ ] Rascunhos para o Eduardo aprovar, fora deste repositório: `comercial\operacao\05-playbook-operacional.md` §13 e entrada nova em `comercial\decisoes.md` que revoga, na de 09/11, só a frase do apto sozinho.
