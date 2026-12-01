# Menu + Andamento pela IA na caixa do escritório — desenho

Data: 2026-12-01 · Decisões: Eduardo (grill de 01/12, todas fechadas) · Abordagem escolhida: **3 (misto)**.
Revê em parte o ADR 0004 (02/10: "sai o menu, a Recepção faz a triagem"): a triagem continua da Recepção, mas o
cliente volta a ter um menu e a IA passa a responder **só andamento de processo**.

## 1. Por quê

A pergunta mais repetida no WhatsApp do escritório é "como está meu processo?". Hoje toda conversa cai na Recepção
(Gabriela) e ela precisa abrir o ADVBOX, achar o cliente, traduzir a fase e responder. O Eduardo quer:

- que o cliente que só quer saber do processo seja atendido **na hora, a qualquer hora**, pela IA;
- que a Gabriela, quando já está na conversa, tenha **um botão** que busca o andamento e escreve o texto para ela
  conferir e mandar;
- sem que a IA invente data, prometa prazo ou dê resultado de decisão, e sem cliente ficar no vácuo.

Sucesso = a maior parte das perguntas de andamento respondidas sem a Gabriela digitar, e nenhuma resposta errada
de data/fase/perícia.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**
1. Menu em toda conversa nova da caixa do escritório: **Recepção** / **Meu processo**.
2. IA responde "Meu processo" direto ao cliente (fase, último acontecimento, o que esperar, perícia, link do Painel).
3. Lista "Conferir andamento" para a Recepção revisar o que a IA respondeu.
4. Botão **Andamento** no campo de escrever da caixa do escritório, que põe o texto pronto no editor.

**Não-objetivos**
- IA respondendo qualquer outro assunto nessa caixa (documento, financeiro, agendamento, dúvida jurídica).
- Aviso ativo de perícia/audiência (continua da Thais, POP da Controladoria).
- Local/endereço/perito da perícia (o hub não tem esse dado; fica "a equipe confirma o local").
- Botão "Financeiro" no menu.
- Ligar no número real do escritório (depende da aprovação do App Review da Meta; ver §9).

**Anti-objetivos** (falha mesmo que "funcione")
- IA dizer prazo ("deve sair em 60 dias"), valor, data de pagamento ou se ganhou/perdeu.
- IA citar data/fase que não veio do ADVBOX.
- Mostrar a um cliente o nome ou o processo de outro (telefone compartilhado, CPF errado).
- Conversa respondida pela IA sumir da vista da Recepção sem ninguém conferir.
- IA responder numa conversa em que uma pessoa já está atendendo.

## 3. Restrições

- Fork do Chatwoot (`ramon-hub`), branch `ramon`; CI não roda `spec/enterprise` (código em `enterprise/` só tem prova
  por leitura e smoke — ver plano mestre).
- Caixa do escritório = `inboxes.portaria_enabled` (nome mantido do ADR 0003). Hoje: sem assistente, lead readonly,
  Recepção (Gabriela) e Thais membros; advogadas veem só o atribuído (ADR 0004).
- **Assistente por caixa liga a IA para toda conversa nova** (`Inbox#active_bot?` → conversa nasce `pending`;
  `HookExecutionService#should_process_captain_response?` exige `pending` + assistente). Por isso a IA **não** pode ser
  simplesmente anexada à caixa: precisa entrar só depois da escolha (ver §5.3).
- WhatsApp: botão de resposta com até 20 caracteres; até 3 botões. O núcleo já envia `input_select` como botões
  (`whatsapp_cloud_service.rb`, `base_service.rb`) e já lê a resposta em `content_attributes[:interactive_reply_id]`
  (`incoming_message_base_service.rb:202-204`).
- ADVBOX: cota de 500 chamadas/dia por rota, dividida com a Conferência de fases da noite. A consulta ao vivo já gasta
  2 chamadas por processo (andamentos + tarefas).
- Regra da casa: sem promessa de resultado nem prazo do INSS (CLAUDE.md do comercial). OAB conservador.
- Meta (desde 15/01/2026): proibido assistente de IA de uso geral no WhatsApp; o nosso é específico e com humano.
- Todas as IAs do hub = Anthropic (declaração do App Review). Atendimento usa Claude Haiku 4.5.
- Repo público: nada de dado pessoal em código, spec, log ou push do ntfy.

## 4. Abordagens consideradas

1. **IA faz tudo** — a ferramenta de andamento ampliada e a IA consulta e redige. Mais rápido; o risco de inventar
   data/prazo só é contido por instrução.
2. **Texto montado pelo hub, sem IA** — modelo fixo preenchido com o ADVBOX. Zero invenção, grátis; robotizado, e não
   atende o pedido de entender texto/áudio (Q3/Q25) nem a pergunta seguinte.
3. **Misto (escolhida)** — o hub monta, de forma determinística e testável, o **pacote de fatos** do andamento; a IA só
   **redige** a partir dele e conduz a conversa. O botão da Gabriela usa o mesmo pacote e a mesma redação (outra voz).
   Escolhida porque cumpre "nunca prazo, nunca inventar" sem perder o tom humano e o entendimento de texto/áudio.

## 5. O desenho

### 5.1 Fluxo do cliente

```
cliente escreve (conversa NOVA, sem responsável)
   └─ hub manda o MENU  ─┬─ toca "Recepção" ──► triagem da Recepção (fora do horário: mensagem de ausência)
                         ├─ toca "Meu processo" ──► IA de andamento (§5.3)
                         └─ escreve/manda áudio ──► IA de andamento decide: é processo/andamento/perícia?
                                                     sim → responde (§5.3) · não/dúvida → Recepção
```

- **Menu**: só na primeira mensagem de conversa nova (inclui a primeira depois de uma resolvida); nunca em conversa
  aberta. Texto (aprovado, sem emoji): *"Olá! Aqui é o Ramon Antonio Advogados. Pra te atender mais rápido, toque na
  opção do seu assunto:"* + botões **Recepção** e **Meu processo** (ids estáveis, ex.: `recepcao`, `meu_processo`).
- **Resposta digitada** casa com o rótulo ou o número ("1"/"2") antes de ir para a IA.
- **Fora do horário**: o menu sai sempre. A ausência **só** sai depois de "Recepção" (desligar a ausência nativa do
  Chatwoot nessa caixa e mandá-la pelo próprio roteamento). "Meu processo" funciona 24h. Quando a **IA** passa para a
  Recepção fora do horário, sai a mesma ausência (Q29).
- **"Recepção" dentro do horário** (Q28): confirmação aprovada — *"Certo! Já te passei para a nossa Recepção. Em
  instantes alguém te responde por aqui."*
- Conversa com **responsável** (pessoa atendendo): sem menu e sem IA, nunca.

### 5.2 O pacote de fatos — módulo `Ramon::Andamento`

Módulo profundo, a única peça que fala com o ADVBOX para andamento. Interface pequena:

```ruby
Ramon::Andamento.consultar(account, telefone: nil, cpf: nil, customer_id: nil) # => Ramon::Andamento::Resultado
```

`Resultado` (só dados, sem texto para o cliente):
- `situacao`: `:ok` | `:nao_identificado` | `:varios_clientes` | `:sem_processo` | `:advbox_fora` | `:limite`
- `cliente`: `{ id, primeiro_nome }` (só quando `:ok`)
- `processos`: lista de `{ assunto, fase, fase_desde, delicado, ultimo_marco: { titulo, data }, o_que_esperar,
  pericia: { quando, formato } | nil }` — `delicado` = a fase atual é delicada no V2 (Q27)
- `painel_url` (só se o cliente tem acesso ao Painel)

Regras dentro dele (reusam o que já existe, nada novo de tradução):
- **Identificação**: por telefone (`/customers?phone=`), normalizando as grafias BR (com/sem 55, com/sem o 9) e
  conferindo **igualdade exata** do número no cadastro (o filtro pode casar parcial, como o CPF). Mais de um cliente
  com o número → `:varios_clientes` (nunca devolve nomes). Por CPF: mesma conferência exata da
  `ConsultaAndamentoTool`. `customer_id`: para o botão, quando a Gabriela escolhe na lista.
- **Fase e "o que esperar"**: `Ramon::PortalTexto.etapa_real` + textos **V2** (`config/ramon/portal_etapas_v2.yml`) — os
  mesmos do Painel do Cliente.
- **Último acontecimento**: `PortalTexto.marcos` (perícia, audiência, pedido entregue, decisão) com data; senão a fase
  atual "desde <data do achado>". Marco de decisão aparece só como "saiu uma decisão em <data>", nunca o resultado;
  quem decide se a IA passa para a Recepção é o `delicado` da fase atual (Q27).
- **Perícia**: `PortalSyncService.agenda` (tarefa "PERICIA AGENDADA" aberta e futura) → data, hora, formato.
- **Limites**: a trava de 3 falhas/hora por conversa da consulta atual vale aqui; CPF não é gravado em lugar nenhum.
- **Adapter**: `Ramon::AdvboxClient` (real) e um fake em memória nos testes. É o único seam que varia.

A `Captain::Tools::ConsultaAndamentoTool` passa a usar `Ramon::Andamento` por dentro (deixa de ter a própria
busca), para que caixas comerciais e escritório respondam com o mesmo conteúdo. *(Decisão do Claude, revisão do
desenho:)* as caixas comerciais **continuam só com o CPF** (ADR 0008 não é revisto aqui); a identificação pelo telefone
vale só na caixa do escritório, onde o cliente escreve do próprio número.

### 5.3 A IA de andamento (cliente)

- Um **assistente "Andamento do escritório"** (Captain, Claude Haiku 4.5), ferramentas: consulta de andamento
  (que devolve o `Resultado` serializado) e passar para humano. Sem FAQ, sem funil, sem agenda.
- **Entra só depois da escolha**: o roteamento do menu marca a conversa (atributo/etiqueta `meu_processo`) e a põe em
  `pending`. `Captain::AssistenteDaConversa.para` (seam que já existe) devolve esse assistente **só** para conversa da
  caixa do escritório marcada e sem responsável. A caixa em si continua sem assistente (nenhuma conversa nasce
  `pending` sozinha).
- **Primeira consulta pelo telefone do contato** (sem pedir nada). `:nao_identificado`/`:varios_clientes` → pede o CPF;
  falha 2× → passa para a Recepção.
- **Regras da redação** (instruções do assistente; o pacote é a única fonte de fatos):
  - apresenta-se como "assistente virtual do Ramon Antonio Advogados" na primeira resposta; fecha com "se quiser falar
    com a Recepção, é só me dizer";
  - um bloco curto por processo, pelo assunto; emojis com moderação; tom "médico de confiança";
  - **nunca prazo**: para "vai demorar?", explica do que o próximo passo depende (INSS, perito, juiz) e que o escritório
    avisa a cada avanço;
  - **resultado segue o Painel (Q27)**: fase atual com `delicada: true` no V2 (IMPROCEDENTE / MONTAR INICIAL, DECISAO
    PROFERIDA, DECISAO DO RECURSO PROFERIDA, SENTENCA PROFERIDA, RECURSO JULGADO, ANALISADO E NAO DISTRIBUIDO, ARQUIVADO
    POR DETERMINACAO JUDICIAL) → "saiu uma decisão no seu processo, a advogada vai te explicar" + passa para a Recepção
    com nota; fase não delicada → repete o texto do Painel, inclusive "seu benefício foi aprovado" (BENEFICIO CONCEDIDO);
    pergunta de pagamento depois disso → Recepção. **Vale só a fase atual**: marco de decisão antigo de um processo que já
    avançou não dispara nada. No `Resultado` isso vira `delicado` por processo (da fase atual), e `decisao_recente` sai;
  - perícia → data, hora, formato e "a equipe confirma o local com você";
  - pergunta de valor, data de pagamento, "quando recebo", documento ou qualquer coisa fora do andamento → passa para a
    Recepção com nota-resumo do que já respondeu;
  - áudio vale pelo texto transcrito (já existe).
- **Pessoa atendendo** *(decisão do Claude, derivada do Q23)* = conversa com responsável **ou** com qualquer mensagem
  enviada por uma pessoa (não pela IA) depois da escolha. A partir daí a IA para **de vez** naquela conversa, a etiqueta
  "Andamento (IA)" sai e a conversa segue o fluxo normal (`open`).
- **A IA precisa responder direto, 24h** (pontos que hoje impedem, achados na revisão): o `Ramon::PerfilIa` transforma
  em rascunho a resposta em conversa sem lead/lead fechado — o assistente de andamento da caixa do escritório tem de
  sair direto; e `perform_handoff unless inbox.captain_active?` devolveria a conversa à equipe porque a caixa não tem
  assistente — o gate do §5.3 tem de valer também ali.
- **Passar para a Recepção** = conversa `open`, sem responsável, sem a etiqueta "Andamento (IA)", com nota privada
  curta (o que o cliente perguntou e o que a IA já disse). Cai na triagem normal.
- Exemplo aprovado (Q22):

  > Oi, João! Sou o assistente virtual do Ramon Antonio Advogados. 😊
  > **Auxílio-acidente:** seu pedido está no INSS, na fase de perícia. O último passo foi o pedido entregue ao INSS, em 12/11.
  > 📅 Sua perícia está marcada para 15/12 às 14h, presencial. A equipe confirma o local com você.
  > O que esperar: depois da perícia, o INSS analisa o laudo e dá a decisão. O tempo depende do INSS, e a gente te avisa a cada avanço.
  > Você acompanha tudo pelo Painel do Cliente: [link]
  > Se quiser falar com a Recepção, é só me dizer.

### 5.4 Lista "Conferir andamento" (Recepção)

- Conversa que a IA respondeu fica **sem responsável**, com a etiqueta **"Andamento (IA)"**, no status **Pendente**
  (que no Chatwoot já significa "a IA está cuidando"). *(Decisão do Claude, revisão do desenho:)* a lista nativa não
  sabe excluir etiqueta, e a triagem da Recepção é a lista nativa de abertas sem responsável — então "Conferir
  andamento" = **conversas Pendentes da caixa do escritório** (filtro de status que já existe; visão salva por pessoa
  para Gabriela e Thais). A triagem não muda nada: Pendente já não aparece em "Abertas". Passagem para a Recepção =
  status volta a `open` e cai na triagem.
- A Gabriela lê, confere se ficou algo sem resposta e **Resolve**. Nada se encerra sozinho.
- **24h sem conferir** → aviso no sino para os membros da caixa.
- Cliente volta a escrever: andamento/perícia → a IA segue e a etiqueta fica; outro assunto → sai da etiqueta e vai
  para a triagem (regra do §5.3).

### 5.5 Botão "Andamento" (quem atende)

- Botão na barra do campo de escrever, **só em conversa da caixa do escritório**, para quem atende (Gabriela, Thais,
  advogada atribuída; admin também).
- Ao apertar: `Ramon::Andamento.consultar` pelo telefone do contato → mesma redação da IA, **na voz do escritório**
  (sem "assistente virtual", sem assinatura, com o primeiro nome do cliente) → texto inserido no editor
  (`BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR`). Ela confere e envia; nada sai sozinho.
- Telefone não acha / acha vários → abre um campo **"CPF ou nome do cliente"**; ela busca, escolhe na lista (nome +
  cidade do ADVBOX, visível só a ela) e o texto entra no editor.
- Situações sem resposta (`:sem_processo`, `:advbox_fora`) → aviso curto no lugar do texto, nada no editor.

## 6. O que fica com quem constrói

- Nome exato de classes, rotas, chaves de i18n, migração (se precisar de coluna para a marca `meu_processo`, ou usar
  `custom_attributes`/etiqueta).
- Como o roteamento do menu é ligado (listener no `AsyncDispatcher`, como o antigo `RamonPortariaListener` — ver
  `git show a5c0616^:app/listeners/ramon_portaria_listener.rb`).
- O job do aviso de 24h (frequência, como evitar aviso repetido).
- Como a redação do botão chama o modelo (reusar o caminho do `Ramon::ConversationCopilotService` ou o mesmo
  assistente em modo rascunho).
- Calibragem do formato do telefone no `/customers?phone=` do ADVBOX (descobrir com chamadas reais de leitura).
- Seed do assistente "Andamento do escritório" no padrão `seed[2]`.

## 7. Entrega em 3 PRs (cada um: `mattpocock-skills:tdd`, `:codebase-design`, `:code-review`, `:pr`)

1. **Menu e roteamento** — menu em conversa nova, leitura de botão/texto/"1"/"2", Recepção (com ausência só após a
  escolha), marca `meu_processo`. O PR 1 NÃO põe `pending`: ele vem no PR 2, junto com o gate do `AssistenteDaConversa`.
  Sem IA ainda: "Meu processo" cai na Recepção com etiqueta, para testar
  o caminho.
2. **Pacote de fatos + IA de andamento + lista Conferir** — `Ramon::Andamento` (com o fake do ADVBOX nos testes),
  `ConsultaAndamentoTool` por dentro dele, gate no `AssistenteDaConversa`, assistente + seed, etiqueta e visão
  "Conferir andamento", aviso de 24h.
3. **Botão "Andamento"** — rota que devolve o texto, botão no ReplyBox só na caixa do escritório, busca por CPF/nome.

Antes de ligar (gate do Eduardo): **aprovar a lista dos textos V2** de "o que esperar" (página com fase → texto); com
o aprovado, `PORTAL_TEXTOS_V2=on` vale para o Painel do Cliente também.

## 8. Testes e smoke

- Unidade (CI): `Ramon::Andamento` com fake do ADVBOX — identificação (exato, parcial rejeitado, vários, CPF 2×),
  fase/o que esperar V2, marco delicado, perícia, cliente sem Painel, ADVBOX fora, limite.
- Roteamento: conversa nova recebe menu; aberta não; com responsável não; botão/rótulo/número; texto livre vai à IA;
  ausência só após "Recepção" fora do horário.
- Gate: `AssistenteDaConversa.para` só devolve o assistente na conversa marcada, sem responsável, da caixa do escritório.
- Smoke na caixa de teste **#6 "Escritório (teste)"** (canal API, cliente simulado pela public API; menu aparece como
  mensagem com opções e o "cliente" responde digitando) e depois no número real. Seção nova no consolidado.

## 9. Ligar

- Número real do escritório: só depois da aprovação do App Review (pendente desde 20/11) e da coexistência.
- No dia: virada do manual (RCP-05 menciona o menu e a IA de andamento), entrada no `decision-log.md` (revisão do
  ADR 0004) e ADR novo (ou adendo ao 0004) com estas decisões.
