# Visual LiderHub no hub — spec (documento-lei)

**07/12/2026** · Mockup e prompt aprovados **tela por tela** pelo Eduardo em 06 e 07/12. Este spec é a lei
que os planos `docs/superpowers/plans/2026-12-07-visual-pNN-visual-liderhub-pNN-*.md` implementam (índice: seção 13). Ele **consolida e
aponta**: a especificação fina de cada componente (medida, cor, microcopy, estados, aceite) está no
**prompt v7**, anexo deste spec.

| Peça | Onde | Papel |
|---|---|---|
| Mockup (código) | `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/` (`index.html` abre direto do disco, sem rede) | **Fonte da verdade visual** |
| Prints do mockup (1440×900, ~115) | `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\` (fora do repo; regeneráveis, seção 8.1) | Alvo de cada aceite visual |
| Prompt v7 (anexo, ~3000 linhas) | `docs/superpowers/specs/2026-12-07-visual-liderhub/prompt-v7.md` (cópia fiel do v7; o arquivo `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-prompt-liderhub-no-hub.md` agora é o prompt de partida v8) | Especificação fina por tela |
| Proposta das etapas (Desenho 2) | `C:\Users\dudsl\RAdvogados\comercial\docs\2026-12-06-proposta-etapas-funil.md` (fora do repo: tem contexto comercial) | Detalhe de E1–E3 (o essencial está no prompt §9) |
| Referência LiderHub (quadros do vídeo + relatórios) | `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-referencia\` | Só consulta; nunca alvo de aceite |
| Harness de prints do hub | `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/` (copiar para `tmp/design-harness/`) | Print "antes/depois" das stories |

**Precedência (vale em todo plano):** decisão = tabela da seção 5 deste spec. Detalhe visual = mockup; se o
mockup e o prompt divergirem num detalhe visual, **vale o mockup**; se `ia.html` divergir de `conversas.html`,
**vale `conversas.html`**. Divergência que muda **comportamento** = parar e perguntar ao Eduardo.

---

## 1. Objetivo

Dar ao hub a linguagem visual e os padrões de interação da LiderHub (calma, densa sem cansar, cor só onde
informa) **sem desfazer as decisões de design que o Eduardo já tomou**, para a equipe largar a LiderHub e
viver no hub (SDR + Closer entram em jan/2027). Resultado: cada tela do hub, posta ao lado do print do
mockup na mesma largura, no claro e no escuro, **é a mesma tela**, salvo o que este spec marca como
referência futura (seção 11).

## 2. O que fica igual (não negociável)

- **Navegação:** trilho WorldRail (78) + menu de Conversas (200) + menu da Intranet (200). O menu único da
  LiderHub foi reprovado no uso (03/10): não propor, não copiar, nem "para testar". Do menu dela vem só a
  **pele do item**.
- **Cores de fundo de hoje, claro e escuro** (D2, Eduardo 06/12: "isso não vai mudar"). Nenhum componente
  troca a classe de fundo (Sidebar, ChatList, ConversationBox, ConversationSidebar, IntranetSidebar,
  AbasIntranet, ReplyBox). Texto `slate-10/11/12` sem troca (118/102/17; escuro 136/170/237).
- **Estrutura das telas:** mesmas rotas, mesmas abas e a mesma ordem do painel do lead
  (Resumo · Docs · Scripts · Notas · Simular · Contrato · Atividade), mesmas caixas (Comercial e Escritório).
- **Sem marca da LiderHub:** nada de logo, nome, avatar 3D, degradês ou coreografia de vídeo (prompt §2, §7).
- **Sem backend inventado:** o que não existe no hub entra como referência (seção 11); o backend novo desta
  frente é só o da seção 10.
- **Princípio de aprovação:** a IA **rascunha**; quem envia é a pessoa. Texto que fala com cliente é gate do
  Eduardo (o código sobe, o texto só liga com o "aprovado").
- **"Painel do Cliente"** é o portal externo; o painel lateral da conversa é **painel do lead** (Comercial) ou
  **painel de cliente ADVBOX** (Escritório).

## 3. Como o mockup funciona (para conferir print)

- Tema e decisões são atributos na raiz (`data-theme`, `data-d-<chave>`); a query vence tudo
  (`<tela>.html?tema=dark&bolha=azul#sub`). Sub-tela = hash (`data-sub`). Mapa completo das chaves: prompt §1 e §4.1.
- `mock.DECISOES` (`mockup/mock.js`) é a fonte única dos códigos D1–D24; `decidida` marca a escolha explícita
  do Eduardo. `tokens.css` tem os `--rh-*` (nomes da seção 5 do prompt); `base.css` tem as peças comuns
  (catálogo no comentário do topo); `_componentes.html` é o catálogo.
- No `index.html`: abas por tela, faixa **Estados** (sub-rotas: menus abertos, vazio, carregando, erro…) e a
  gaveta **Decisões**. Cada tela traz uma etiqueta "Dados de exemplo": todos os nomes, telefones, CPFs e
  processos são fictícios (o único nome real é "Eduardo Schlata", autorizado).

---

## 4. Glossário

Os termos abaixo foram fixados nesta frente e registrados em `CONTEXT.md` (seções "Funil" e "Atendimento
(conversa)"; a definição de Etapa ali dizia "exatamente uma etapa de ganho" e foi corrigida pelo ADR 0015).
Planos, i18n e nomes de código usam estes termos; o `_Evitar_` vale para texto de tela e de commit.

| Termo | Definição | _Evitar_ |
|---|---|---|
| **Etapa** | Fase do Funil que mostra o **estado da venda** (Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado · Documentos · Jurídico · Perdido). Achada no código pelo **label** (`lead_stages.label`) ou por `is_won`/`is_lost`, **nunca pelo nome**. Há várias etapas de ganho (ADR 0015) e uma de perda. | coluna, fase (na tela), estágio |
| **Etapa aberta / de ganho / de perda** | Aberta = nem `is_won` nem `is_lost`. Entrar numa etapa de ganho **vindo de etapa aberta** é ganho (pede valor; Fechado, Documentos e Jurídico, prompt §6.1.4 e §6.3). Andar entre etapas de ganho não é ganho novo. Perda pede motivo. | |
| **Responsável (do lead)** | Quem conduz o lead agora: IA, SDR ou Closer. Aparece como avatar no cartão do funil e na coluna "Responsável" da Lista. Quem atende **não é etapa**. | dono, coluna de reunião |
| **Atendente (da conversa)** | Quem responde a conversa: "IA atendendo" ou a pessoa atribuída. É a linha **Atendente** da seção ATENDIMENTO do painel (D17 = linha) e o chip da IA no cabeçalho. | faixa "quem atende" |
| **IA** | O assistente que atende. Sem nome próprio (resposta 1). Identidade visual única: quadrado `--rh-ia` (petróleo, D8). "IA do Comercial" / "IA de andamento" só como descritor da caixa (decisão menor i). | Sofia, bot, robô (na tela) |
| **IA de andamento** | A IA da caixa do Escritório que consulta o ADVBOX e rascunha o andamento do processo (#371). Tem o mesmo chip da IA no cabeçalho (resposta 11). | |
| **Pendente** | Status da conversa (`pending`). No Comercial = **a fila da IA** (a IA só atende Pendentes): chip e pílula **neutros**, botão "Abrir". No Escritório = espera conferência ("Pendente · Conferir andamento", âmbar), botão "Resolver" direto. | aguardando, alerta |
| **Prioridade** | **Um valor só** por lead/conversa (resposta 3): o mesmo no painel, no cartão do funil e na conversa. Hoje são dois campos (seção 10.2). | prioridade do lead × da conversa |
| **Reunião** | Um **compromisso** (tarefa `meeting` com lembretes e agenda), não uma etapa. Antes: próximo passo no cartão ("Reunião 10/12 14h · Bruno"). Depois de registrada: sinal `users`. | etapa de reunião, coluna de reunião |
| **Closer de apoio** | O Closer chamado para documentos ou senha do gov.br, **por atribuição** (vira o responsável): antes da assinatura o lead fica em Assinatura; depois, em Documentos. Sinal `user-round-check` (confirmado pelo Eduardo em 07/12). | etapa do Closer |
| **Rascunho para o cliente** | Texto que a IA, uma automação ou o Assistente escreve e **uma pessoa** revisa e envia. Nada sai sem clique humano. | mensagem automática |
| **Nota privada** | Mensagem interna da conversa (só a equipe vê), âmbar translúcida com rótulo "Nota privada", hora e **autor**; com menção (@). | comentário, observação |
| **Rastro da IA** | As linhas centrais, neutras, de 12 px no fio da conversa que mostram o que a IA fez ("leu", "consultou o ADVBOX", "guardou"), com check. Evolução do `RamonEvent`. | log, evento técnico |
| **Selo de prazo** | Cronômetro da 1ª resposta na linha da lista: SLA da caixa (5 min se vazio), âmbar com 2 min ou menos, vermelho vencido ("+3:19"); só sem 1ª resposta (resposta 9). | |
| **Chip de status** | Os 4 filtros do topo da lista (Abertas · Pendentes · Adiadas · Resolvidas) com ícone e **número** (D14); o ativo mostra o nome. | dropdown de status |
| **Segmentado** | Minhas · Não atribuídas · Todas, no topo da lista (resposta 4), contando **dentro** do chip ativo. | abas de atribuição |

---

## 5. Decisões finais

### 5.1 D1–D24

"Eduardo" = escolha explícita (com data). "★ mockup" = a recomendada, que o mockup mostra ao abrir e que o
Eduardo aprovou **ao aprovar o mockup tela por tela**; vale como lei igual. Rever uma ★ é decisão nova, com
print. O que cada opção troca: prompt §4.1 ("Como cada opção aparece"); o porquê: prompt §4.2.

| # | Decisão | Valor que vale | Origem |
|---|---|---|---|
| D1 | Bolha enviada | **verde** WhatsApp (#D9FDD3 / #005C4B) | ★ mockup |
| D2 | Cores de fundo | **as de hoje, claro e escuro** (sem variante) | Eduardo, 06/12 |
| D3 | Fonte | **Geist** (+ Geist Mono), carregada como **variável** `wght@100..900` | ★ mockup |
| D4 | Painel do lead | **híbrido**: ETAPA e VALOR grandes (40) lado a lado + linhas de 32 em ATENDIMENTO e CASO | ★ mockup |
| D5 | Ícone da etapa | **bolinha** na cor da etapa (chip neutro) | ★ mockup |
| D6 | Barra de progresso do cartão | **cor da etapa** | ★ mockup |
| D7 | Avatar | **redondo** = pessoa; quadrado-arredondado 25% = IA e integrações | ★ mockup |
| D8 | Cor única da IA | **petróleo** #0B5560 / #0E6B73, robô #5EEAD4; só na identidade da IA | ★ mockup |
| D9 | Bolha recebida | **branca com borda** (#FFF + #E8E8E8 / #222 + #2C2C2C) | ★ mockup |
| D10 | Forma da bolha | **LiderHub**: raio 20, sem rabicho, hora fora, seguidas a 4 px | ★ mockup |
| D11 | Números | **Geist Mono** só no número (horas, contadores, valores, identificadores), `tabular-nums` | ★ mockup |
| D12 | Selo de não lidas | **verde translúcido**, número #006B57 (claro) / #25D366 (escuro) | ★ mockup |
| D13 | Conversa selecionada | **fundo** `bg-n-alpha-2`, sem filete | ★ mockup |
| D14 | Status no topo da lista | **chips com número** (backend novo, seção 10.1) | Eduardo, 06/12 |
| D15 | Contador do menu | **número simples**; ativo em 600 | ★ mockup |
| D16 | Largura do painel | **340 fixo**, com e sem lead | ★ mockup |
| D17 | "Quem atende" | **linha** Atendente em ATENDIMENTO (sai a faixa) | ★ mockup |
| D18 | Etapa no cabeçalho | **com** seletor "Etapa ⌄" + "›" que respeita os gates | ★ mockup |
| D19 | Arrastar no funil | **levantar** (2° + `--rh-shadow-drag`, vaga de origem aberta) | ★ mockup |
| D20 | % da coluna | **conversão** da etapa; ponderado vai para o rodapé | ★ mockup |
| D21 | Avatar de iniciais | **pastel** por hash do nome (12 matizes, translúcido) | ★ mockup |
| D22 | Identidade do painel | **compacta**: avatar 40 à esquerda, nome 14/600 | Eduardo, 06/12 |
| D23 | Abas fora da fase | **desabilitadas** no lugar (opacidade .4, `aria-disabled`, tooltip) | Eduardo, 06/12 |
| D24 | Menu de Conversas com o painel aberto | **botão** ghost 28 `panel-left` que recolhe e reabre (lembrado por usuário) | Eduardo, 06/12 |

Regra do código: as decisões **não viram chave de configuração** no hub (o `data-d-*` é só do mockup). Cada
plano implementa o valor da tabela e nada mais (YAGNI). Ao concluir a frente, registrar D1–D24 em
`docs/regras-de-design.md` (pacote P01).

### 5.2 As 17 perguntas (prompt §10)

| # | Pergunta | Resposta do Eduardo | Data | Pacote |
|---|---|---|---|---|
| 1 | Nome da IA | Só "IA", sem nome próprio | 06/12 | todos |
| 2 | Etapas do funil | **Desenho 2** em 3 passos (E1–E3, seção 10.4): Novo · Qualificação · Proposta · Assinatura · Última chance · Fechado · Documentos · Jurídico · Perdido; quem atende = responsável; reunião = compromisso; Closer de apoio por atribuição | 07/12 | P12–P15 |
| 3 | Prioridade dupla | Unificar numa só (backend) | 06/12 | P08, P09, P12 |
| 4 | Minhas / Não atribuídas / Todas | **No topo da lista**, segmentado (a alternativa "no menu" fica só como registro: `#filtros-menu`, `p4-*`) | 07/12 | P04 |
| 5 | Gravação de ligação | Grava; aviso **falado** por quem atende, sem aviso escrito nem chip | 06/12 | P18 |
| 6 | Avaliação 👍/👎 | Todos da equipe avaliam; **só o Eduardo** aprova e publica regra nova | 06/12 | P18 |
| 7 | "Manter a IA atendendo" | Ícone (chave) **na caixa de resposta** | 06/12 | P07 |
| 8 | "Limite por dia" das automações | **No passo QUANDO** (alternativa no cabeçalho: só registro, `p8-*`) | 07/12 | P16 |
| 9 | Selo de prazo da 1ª resposta | 5 min, âmbar com ≤ 2 min, vermelho vencido | 06/12 | P04 |
| 10 | Sino de notificações | **No trilho**, acima do perfil (alternativa "faixa no topo": só registro, `p10-*`) | 07/12 | P02 |
| 11 | Chip da IA no Escritório | Fica | 06/12 | P05 |
| 12 | Contagem nos chips de status | Criar já (backend) | 06/12 | P03, P04 |
| 13 | Rótulo do trilho | Um tom mais escuro: `--rh-text-2` | 06/12 | P02 |
| 14 | Chip ativo "Pendentes" | Neutro, igual aos outros | 06/12 | P04 |
| 15 | Nome do contato inteiro | O chip da IA vira só ícone antes (degrau 900), para o nome não truncar | 06/12 | P05 |
| 16 | D23 | Abas apagadas no lugar | 06/12 | P09 |
| 17 | (**negócio**) Quem recebe como Closer quando não há reunião | O Closer **só** recebe com reunião (regra de hoje: `closer_id` só com reunião; fechamento pela IA/SDR sem reunião e o apoio do Closer não geram comissão de Closer). O E3 não muda extrato nem comissão | 07/12 | P15 |

### 5.3 Decisões menores (prompt §10, a–j)

Até o Eduardo dizer outra coisa, **vale o que o mockup mostra** (ele aprovou as telas com isso). O plano que
toca cada uma implementa a versão do mockup e lista a decisão no corpo do PR, para ele confirmar no print.

| # | Decisão | Vale (mockup) | Pacote |
|---|---|---|---|
| a | Contador do sino | vermelho cheio (como hoje) — **decidido 07/12** (5.5-4) | P02 |
| b | Histórico do Assistente | coluna de 260 | P18 (referência) |
| c | Links novos no menu do chip da IA | "Ver o que a IA anotou" e "Perfil da IA" entram | P05 |
| d | Ações no cartão do funil (hover) | Abrir conversa · Mover etapa · Atribuir · ⋯ (Mover/Atribuir para 1 lead reaproveitam o `BulkActionsBar`) | P13 |
| e | Vista Lista do funil | Responsável junta SDR e Closer; telefone sai da tabela | P13 |
| f | Automação desligada | frase "não reprocessa ao religar" e "Desligada desde <data>" **só se o hub já guarda a hora**; senão, sem a data (confirmar no código antes) | P16 |
| g | Execução que falhou | aviso "o motor não desfaz os passos anteriores" **só se o motor de fato não desfaz** (confirmar no código) | P16 |
| h | "Como chega na conversa" no painel do passo | prévia com "Descartar" / "Colocar na resposta" | P16 |
| i | "IA do Comercial" / "IA de andamento" | ficam como descritor da caixa | P05, P17 |
| j | Fonte da prioridade única | **decidida 07/12 (Eduardo): opção B, migrar para um campo só** — `leads.priority` com o enum da conversa (sai `lead_priorities`); a conversa mantém a coluna dela e o hub copia nos dois sentidos. Conflito (ligar conversa a lead e alinhamento): vale a do lead; lead sem prioridade herda a da conversa; desempate (conversa com 2+ leads de prioridades diferentes): o lead atualizado por último. Quadros salvos do funil com filtro de prioridade: convertidos automaticamente. Lista fixa de 4 + "Sem prioridade" | P08 (P08a, P08b, P08c) |

### 5.4 Correções de 07/12 (v7.1, já no mockup e nos prints)

- `ia.html#assistente`: o cartão de Qualificação é **Nilton Pires** (o Edson Pires fica só em Assinatura, `#dados`).
- Menus "Mover para" (`funil.html#hover`) e de etapa da conversa (`conversas.html#menu-etapa`): **Documentos e
  Jurídico** levam "pede valor" como Fechado.
- Lista do funil: Etapa 139, **Tese 121** a 1440.

### 5.5 Pendências que dependem do Eduardo

**Estado em 07/12:** 1, 2, 3 e 4 **decididas pelo Eduardo como recomendado** (1: #6366F1 junto do E2; 2: `user-round-check`; 3: o Closer só recebe com reunião, o E3 não mexe em comissão; 4: vermelho cheio). 5, 6 e 7 **decididas pelo Eduardo em 07/12** (5: opção B, migrar para um campo só, vale a do lead; 6: sim; 7: Proposta = `QualifiedLead`, Assinatura = `InitiateCheckout`). Nenhuma pendência desta tabela trava plano.

| # | O quê | Recomendação | Trava |
|---|---|---|---|
| 1 | **Cor de Reunião realizada entre o E2 e o E3**: com a Assinatura nova em #8B5CF6 (a cor de hoje da Reunião realizada), as duas ficariam iguais no quadro até o E3 tirar as etapas de reunião | **#6366F1 temporário** (a Reunião agendada já é #6366F1: as duas de reunião ficam índigo, ambas saem no E3). Troca pela tela, junto do E2 | P14 |
| 2 | Ícone **`user-round-check`** para o Closer de apoio (sinal no cartão do funil) | manter o do mockup | P12 |
| 3 | **Pergunta 17 (negócio):** o hub só preenche `closer_id` quando há reunião; lead fechado pela IA/SDR sem reunião não gera Closer, e o Closer recebe pelo contrato apto com o `closer_id` dele (`extrato_variavel.rb`). Regra de remuneração (`operacao-comercial`, números só via `modelo.mjs`), candidata ao `decision-log.md` | decidir antes do E3 | **P15 inteiro** |
| 4 | **Contador do sino:** vermelho cheio (★, única pílula cheia da casca, "ver de relance") × selo verde translúcido da D12 | vermelho cheio | P02 |
| 5 | Fonte da prioridade única (decisão menor j) | **decidida 07/12: opção B** (um campo só, com migração; vale a do lead, lead sem prioridade herda a da conversa) | P08 |
| 6 | E2: incluir a Assinatura parada no `FunilTempoJob` (Última chance) — código novo | **decidida 07/12: sim** | P14 T3 |
| 7 | E3: `MetaConversoes::LABEL_EVENTO` (Proposta = `QualifiedLead`, Assinatura = `InitiateCheckout`); Meta está desligada | **aprovada 07/12**, vale quando a Meta for religada; contrato assinado continua como a conversão | P15 T6 |

---

## 6. Mapa tela → mockup → prints → prompt

`M/` = `docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/` · `P/` =
`C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\` · `§` = seção do
`prompt-v7.md`. Rota no index = `#<tela>-<estado>`. Prints listados por prefixo: `-claro`/`-escuro`
existem para todos, salvo onde está "só claro".

| Tela / estado | Mockup | Prints (`P/`) | Especificação fina | Pacote |
|---|---|---|---|---|
| Casca: trilho, sino no trilho, menu de Conversas, menu da Intranet, abas da página | `M/conversas.html#comercial`, `M/funil.html` | todos (casca aparece em todos) | §6.0 itens 1–4, §6.1.1 | P02 |
| Painel do sino aberto | `M/conversas.html#notificacoes` | `notificacoes-*` | §6.0 item 4b | P02 |
| Conversas · Comercial (padrão) | `M/conversas.html#comercial` | `conversas-comercial-*`, `conversas-comercial-painel-fechado.png` (`?lateral=fechado&vista=abertas`), `conversas-alternativas-*` (só comparação) | §6.1 | P04–P09 |
| Lista: topo, cartão 88, chips, segmentado | idem | idem + `conversas-status-sem-numero.png` (reprovada, só registro) | §6.1.2, §6.1.3 | P04 |
| Lista vazia / carregando / erro | `#vazio` · `#carregando` · `#erro` | `conversas-vazio-*`, `conversas-carregando-*`, `conversas-erro-*` | §6.1.2 itens 6–7, §6.1.5, §6.1.6 | P04 (lista), P06 (bolha que falhou) |
| Cabeçalho + menus abertos | `#menu-etapa` · `#menu-ia` · `#menu-macros` · `#menu-resolver` · `#menu-mais` | `conversas-menu-etapa-*`, `-menu-ia-*`, `-menu-macros-*`, `-menu-resolver-*`, `-menu-mais-*` | §6.1.4 (regra de recolhimento e degraus) | P05 |
| Mensagens | `#comercial`, `#nota`, `#erro` | `conversas-comercial-*`, `conversas-nota-*`, `conversas-erro-*` | §6.1.5 | P06 |
| Caixa de resposta | `#manter-ia` · `#nota` | `conversas-manter-ia-*`, `conversas-nota-*` | §6.1.7 | P07 |
| Painel do lead (híbrido, 340) | `#comercial`, `?menu=botao&recolhido=1` | `conversas-comercial-*`, `conversas-menu-botao.png`, `d24-*` | §6.1.8 | P09 |
| Lead perdido (D23) | `#perdido` (`?abas=somem#perdido` = a de hoje, só comparação) | `conversas-perdido-*` (= `conversas-perdido-desabilitadas-*`) | §6.1.8 | P09 |
| Conversas · Escritório + painel de cliente ADVBOX | `#escritorio`, `?menucliente=aberto#escritorio` | `conversas-escritorio-*`, `conversas-escritorio-painel-fechado-escuro.png`, `conversas-escritorio-menu-cliente.png` | §6.2 | P05 (cabeçalho), P10–P11 |
| Alternativas reprovadas (só registro, **não implementar**) | `#filtros-menu` · `#filtros-menu-recolhido` · `#sino-faixa` · `#sino-faixa-aberto` · `M/automacoes.html#limite-cabecalho` · `?menu=auto` · `?menu=fixo` | `p4-*`, `p10-*`, `p8-cabecalho-claro.png`, `conversas-menu-auto.png`, `d24-fixo.png` (só claro) | §10 | — |
| Funil (quadro) | `M/funil.html` (`#solto` = depois de soltar) | `funil-claro.png`, `funil-escuro.png`, `funil-solto.png`, `index-funil.png`, `funil-*alternativas.png` (só comparação) | §6.3 | P12 |
| Funil · estados | `#recolhida` · `#vazio` · `#vazio-filtro` · `#carregando` | `funil-recolhida-*`, `funil-vazio-*`, `funil-vazio-filtro-*`, `funil-carregando-*` | §6.3 (aceite dos estados) | P12 |
| Funil · hover e Lista | `#hover` · `#lista` | `funil-hover-*`, `funil-lista-*` | §6.3 (ações), §6.3.1 | P13 |
| Automações (editor) | `M/automacoes.html` | `automacoes-claro.png`, `-escuro.png`, `-alternativas*` (só comparação) | §6.4 | P16 |
| Automações · lista e estados | `#lista` · `#erro` · `#desligada` · `#executada` · `#limite-quando` | `automacoes-lista-*`, `-erro-*`, `-desligada-*`, `-executada-*`, `p8-quando-claro.png` (só claro) | §6.4.0, §6.4, §6.4.1 | P16 |
| IA · agente na conversa (Escritório) | `M/ia.html#conversa` | `ia-conversa-*` | §6.5.1 | P17 |
| IA · aprendizado por feedback | `M/ia.html#aprendizado` | `ia-aprendizado-*` | §6.5.2 | P18 (referência) |
| IA · dados que a IA anota | `M/ia.html#dados` | `ia-dados-*`, `index-ia-dados.png` | §6.5.3 | P18 (referência; liga com A5) |
| IA · Assistente sobre o funil e página do Assistente | `M/ia.html#assistente` · `#assistente-inicio` · `#assistente-pensando` · `#assistente-rascunho` | `ia-assistente-*`, `ia-assistente-inicio-*`, `-pensando-*`, `-rascunho-*` | §6.5.4 | P18 (referência) |
| Ligação (3 estados) | `M/ligacao.html` (`#tocando` `#chamada` `#encerrada`) | `ligacao-*` | §6.6 | P18 (referência) |
| Catálogo de componentes | `M/_componentes.html` | `_componentes-claro-escuro.png`, `_componentes-alternativas.png` (1440×5000) | §6.0, §5 | P01 |
| Gaveta Decisões | `M/index.html#conversas-comercial!d` | `index-decisoes.png`, `index-decisoes-inteira.png` | §4 | — |

Larguras a 1440 para conferir (prompt §6.0 item 9): trilho 78 + menu 200 + lista 320 + painel 340 ⇒
conversa **502**; painel fechado ⇒ **842**; menu recolhido (D24) ⇒ **~702**. A 1366 (PCs da equipe): 428 e
768. Funil/Automações: área de **1162**.

---

## 7. Tokens (resumo; lei em prompt §5)

Cada `--rh-*` do mockup vira uma de três coisas (prompt §5, "Regras de leitura"):
**(a)** variável `--ramon-*` em `app/javascript/dashboard/assets/scss/_ramon-brand.scss` (canais RGB, par
`:root`/`.dark`); **(b)** variável do core sobrescrita no mesmo arquivo; **(c)** constante do kit em
`app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`. As cores de uso frequente ganham **uma**
entrada em `theme/colors.js` dentro de `n:` (`n-canvas`, `n-sunken`, `n-selected`, `n-ia`, `n-whats`).
Nunca editar `_next-colors.scss` nem as rampas do core.

| Grupo | O que muda de fato | Onde |
|---|---|---|
| Camadas, bordas, texto | **nada de valor** (D2): só apelidos (`n-canvas`, `n-sunken`, `n-selected`) | §5.1–5.3 |
| Status e etiquetas | contraste corrigido: `TOM.teal` → #0F766E, `TOM.amber` → #92400E, não lida #008069 → #006B57; regra `color-mix` 12% / bolinha / 50% black para cor vinda do banco; `.ramon-stage-pill` | §5.4 |
| Etapas | 9 cores (valores **no banco**, aplicados pela tela no E1/E2) + tokens `--rh-stage-*` só no mockup | §5.5 |
| Bolhas, IA, ligação | `--ramon-recebida`, `--ramon-recebida-borda`, `--ramon-ia`, `--ramon-whats`, recibo lido #0284C7, pontos do "digitando", flash; ligação só referência | §5.6 |
| Tipografia | Geist variável; escala 11/12/13/14/16/24/32 em constantes do kit (`SOBRESCRITO` 11, `TEXTO_META`, `TEXTO_UI`, `TEXTO_NOME`, `TEXTO_CORPO`, `TEXTO_TITULO`, `TEXTO_DESTAQUE`); Geist Mono só no número | §5.7 |
| Espaço, raios, sombras | escala 4·6·8·12·16·20·24·32; `RAIO_MEDIO` 10, `RAIO_BOLHA` 20; sombras em constantes (`--rh-shadow-*`), nunca soltas; `.ramon-drag-lift`, `.ramon-flash` | §5.8 |
| Tamanhos | linha da lista 88, linha de dado 32, cabeçalho e barra do painel 48, lista 320 (2xl 380), painel 340, coluna do funil 280 | §5.9 |
| Movimento | `--rh-dur-*`, `--rh-ease-*` e o bloco `prefers-reduced-motion` (o hub não tem hoje) | §5.10, §7 |
| Avatar de iniciais | helper `corDoNome` (hash → 12 matizes) + componente ramon de iniciais; não editar os pares fixos do `Avatar.vue` | §5.6 |

---

## 8. Regras de aceite visual

### 8.1 Prints do mockup (alvo)

Os prints ficam fora do repo (27 MB). Para regenerar um, com o Chrome fechado ou com perfil próprio:

```
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=<pasta-temp-propria> --window-size=1440,900 --virtual-time-budget=10000 --screenshot=<saida-ABSOLUTA.png> "file:///C:/Users/dudsl/RAdvogados/comercial/projetos/ramon-hub/docs/superpowers/specs/2026-12-07-visual-liderhub/mockup/<tela>.html?tema=light#<sub>"
```

`tema=dark` para o escuro; queries de alternativa na seção 6 do prompt. **Saída com caminho absoluto**
(caminho relativo grava no diretório do Chrome, não no seu). Abrir o PNG com a ferramenta Read para conferir.
O mockup do repo e o de `comercial\docs\mockups\…` são o mesmo código em 07/12; se um mudar, o outro é
copiado junto.

### 8.2 Prints do hub (antes / depois)

- **Harness:** copiar `docs/superpowers/specs/2026-12-07-visual-liderhub/harness/*` para `tmp/design-harness/`
  (pasta ignorada pelo git), rodar `npx vite --config tmp/design-harness/vite.config.mjs` da raiz (porta 6180)
  e fotografar `http://localhost:6180/?s=<NomeDaStory>&v=<TítuloDaVariant>[&tema=dark]` com o mesmo Chrome
  headless, **`--virtual-time-budget=20000`** (com menos a Geist cai na Courier). A harness roda o `init-state`
  da Variant (semeia a store) e monta só essa Variant. Conferido em 07/12 com `?s=Funil&v=Colunas`.
- **Story por tela:** cada pacote cria ou estende uma `*.story.vue` cujas Variants têm o **nome da sub-rota do
  mockup** (`comercial`, `menu-etapa`, `vazio`…), na **mesma largura** da região correspondente do mockup
  (ex.: lista 320, conversa 502, painel 340, quadro do funil 1162). Stories que já existem: `Funil.story.vue`,
  `LeadPanelBody.story.vue`, `IntranetMenu.story.vue`, `Automacoes.story.vue`.
- **"Antes"** = worktree destacada em `origin/ramon` (nunca `git checkout origin/ramon -- arquivos` com edição
  não commitada: já apagou trabalho).
- **`comparar.html`** por pacote de aprovação, em
  `C:\Users\dudsl\RAdvogados\comercial\docs\mockups\2026-12-06-liderhub-no-hub\prints\<pacote>\comparar.html`:
  uma linha por estado, três colunas **antes | depois | mockup** (o print do mockup recortado na mesma região
  e largura), primeiro claro, depois escuro.

### 8.3 Critério

- O "depois" bate com o mockup em: largura e altura de cada peça (diferença 0 px nas medidas que o prompt
  fixa: linha 88, cabeçalho 48 alinhado com a barra do painel, coluna 280, painel 340…), cor (token certo
  nos dois temas), tipografia (tamanho/peso/família; número em mono), ícone (Lucide, traço 1,75),
  microcopy (igual, via i18n) e estados. O bloco **"Aceite contra os prints"** da tela no prompt é a lista
  de conferência; o PR cola a lista marcada.
- Diferença aceita sem perguntar: dado fictício diferente, o logo PNG do hub no lugar do bloco "RA", e
  colunas de reunião no funil **enquanto o E3 não sai** (a interface nunca supõe 9 colunas).
- Contraste ≥ 4,5:1 em todo texto tocado (checador do DevTools, nos dois temas).
- **Aprovação por pacote** (seção 9): o Eduardo aprova o `comparar.html` do pacote; então **um deploy por
  pacote**, com o comando pronto para ele rodar com `!`.

---

## 9. Pacotes

Cada pacote = **um plano = um PR** que deixa software funcionando e testável sozinho. Pacotes de aprovação
(A–J) agrupam PRs cujos prints o Eduardo aprova juntos e que sobem num deploy só. Ordem recomendada:
A → B → C → D → E → F → H → G → H2 → I → J (a pergunta 17 foi respondida em 07/12; o H2 vem depois do G porque a
Variant `etapas-e3` usa o cartão do P12); P18 não tem PR agora.

| Pacote | Plano | Backend | Depende de | Aprovação |
|---|---|---|---|---|
| P01 | Tokens e kit | não | — | A · Fundação |
| P02 | Casca: trilho, menus, sino no trilho, painel de notificações, abas da Intranet | não | P01 | B · Casca |
| P03 | Contagem por status | **sim** | — | C · Lista |
| P04 | Lista de conversas | não | P01, P03 | C · Lista |
| P05 | Cabeçalho da conversa + `useTrocaEtapa` | não | P01 | D · Conversa |
| P06 | Mensagens | não | P01 | D · Conversa |
| P07 | Caixa de resposta | não | P01 | D · Conversa |
| P08 | Prioridade única (opção B: P08a backend + migração, P08b telas, P08c limpeza depois) | **sim** (migração) | decisão j (decidida 07/12) | E · Painel do lead (P08c depois) |
| P09 | Painel do lead | não | P01, P04, P05, P06, P08 | E · Painel do lead |
| P10 | Cliente ADVBOX (backend) | **sim** | — | F · Escritório |
| P11 | Painel de cliente ADVBOX + `CartaoProcesso` | não | P04, P09, P10 | F · Escritório |
| P12 | Funil: quadro, cartão, coluna e estados | não | P01, P02, P04, P08 (P05 se mergeado) | G · Funil |
| P13 | Funil: ações no hover e vista Lista | não | P12 (não usa o `useTrocaEtapa`) | G · Funil |
| P14 | Etapas passos 1 e 2 (Proposta e Assinatura) | **sim** | pendências 5.5-1 e 5.5-6 (decididas; a T3 entra) | H · Etapas |
| P15 | Etapas passo 3 (reunião como compromisso) | **sim** | P14, P12; pendência 5.5-7 (decidida 07/12, T6) | H2 · Etapas passo 3 |
| P16 | Automações | não | P01, P02 | I · Automações |
| P17 | IA: rastro na conversa | **sim** (tipos de evento) | P06, P11 | J · IA |
| P18 | IA e ligação: referência futura | — | recurso existir | sem prints agora |

O escopo de cada pacote (seções do prompt, rotas e prints, decisões, arquivos conferidos) está no plano dele.

## 10. Backend novo desta frente

### 10.1 Contagem por status (P03, D14)

`GET conversations/meta` e a lista (`index.json.jbuilder`) devolvem hoje só `mine_count`, `assigned_count`,
`unassigned_count`, `all_count` (`ConversationFinder#set_count_for_all_conversations`), porque `set_up`
aplica `filter_by_status` antes de contar. Entra: a contagem de `open`, `pending`, `snoozed` e `resolved` no
**mesmo recorte** da lista (caixas permitidas, time, etiquetas, busca, `PermissionFilterService`/ADR 0004),
**sem** o filtro de status e **sem** o de responsável (os chips contam em "Todas"), numa consulta só
(`COUNT(*) FILTER`, no padrão de hoje), devolvida junto das contagens atuais (que não mudam) e levada ao
`conversationStats`. Aceite: prompt §9 "PR 2b".

### 10.2 Prioridade única (P08, resposta 3)

Hoje: `conversations.priority` (enum low/medium/high/urgent; o Chatwoot ordena e filtra por ele) e
`leads.lead_priority_id` → `lead_priorities` (nome, peso, posição, por conta; funil, filtros, CSV,
histórico). Existe lead sem conversa e conversa sem lead. Entra: **um valor** que painel, cartão do funil e
conversa mostram e editam, com um caminho de escrita que mantém o outro igual (sem laço de callbacks).
**Decisão j (07/12): opção B.** O lead passa a guardar `leads.priority` com o mesmo enum da conversa; sai a
lista configurável `lead_priorities` (e com ela o mapa nome/peso). A conversa mantém a coluna dela (o
Chatwoot ordena, filtra e automatiza por ela, e a conversa do Escritório não tem lead); um módulo só copia o
valor nos dois sentidos. Conflito ao ligar conversa a lead e no alinhamento dos dados de hoje: vale a do lead;
lead sem prioridade herda a da conversa. Migração com `schema.rb` pela scratch DB, alinhamento por rake
(ensaio, depois aplicar, com leitura prévia só-leitura dos nomes e pesos reais) e remoção da coluna/tabela
antigas num PR posterior. Aceite: prompt §9 "PR 2c".

### 10.3 Cliente ADVBOX na conversa do Escritório (P10)

O painel de cliente ADVBOX não existe hoje (feito no #177/`ca84cb7`, revertido no #181). Entra um endpoint
fino que devolve cliente, atribuição e processos da conversa da caixa do escritório, reaproveitando
`Ramon::Andamento.consultar` (já identifica por telefone/CPF/id e monta processos) ou recuperando
`Ramon::ClienteDaConversa` + `Ramon::AdvboxCache` de `ca84cb7` — o plano escolhe pela menor interface.
Fora do expediente, devolve o dado em cache com aviso e **não chama o ADVBOX**. Aceite: prompt §9 "PR 6".

### 10.4 Etapas E1–E3 (P14, P15; Desenho 2)

- **E1 (sem código, pela tela, o Eduardo faz):** renomear Negociação → **Proposta** (o label
  `fase-negociacao` fica) e aplicar as cores da 5.5 do prompt. O histórico guarda o **nome**: o
  `bi_stage_transitions` e a coorte de qualificados do painel do SDR perdem a série antiga (time ainda não
  começou: efeito pequeno). Nome para o cliente (portal) é gate do Eduardo.
- **E2 (P14):** etapa **Assinatura** (label novo, #8B5CF6, logo depois de Proposta) por rake idempotente no
  padrão de `Ramon::EtapasPosVenda`; ZapSign criado passa a levar a Assinatura
  (`Ramon::FunilRegras.contrato_criado`); `FunilObservador::Aplicar::ETAPAS` inclui a Assinatura nas origens
  de Última chance; `Leads::SeedDefaultConfigService::STAGES` atualizado. Pendências 5.5-1 e 5.5-6.
- **E3 (P15, travado na pergunta 17):** tirar Reunião agendada e Reunião realizada e tudo que depende delas
  (tabela do prompt §9 "E3": `LeadStage::AUTOMATION_LABELS`, `ReuniaoAgendamento#advance_stage`,
  `LeadComercial#registrar_reuniao!` → Proposta, `Fluxos::Reunioes.com_etapa` (quebra sem a etapa), fluxos
  publicados no banco, `PerfilIa::PRONTOS` e perfis salvos, `LimitesDaEtapa.vue`, `MetaConversoes`, telas e
  fixtures). Os gates (`is_won`/`is_lost`/`fase-documentos`) e a comissão não mudam.
- **Antes de cada passo:** ler no banco da VPS (só leitura) nomes, ordem, cores e labels das etapas, fluxos
  publicados que usam etapa, perfis salvos em "Como a IA atende" e cartões do Metabase. Comando de leitura
  pronto para o Eduardo rodar com `!` (ssh de escrita é barrado ao Claude).

### 10.5 Tipos novos do rastro da IA (P17)

`Ramon::EventoInline.registrar(conversation, texto, tipo:, extra:)` já grava o evento; entram os tipos que o
rastro da 6.5.1 mostra (leu, consultou o ADVBOX, guardou) e o cartão do dado consultado. Nunca dado de saúde
nem dado pessoal no evento (ADR 0007). O P17 grava esses tipos por um `Ramon::RastroIa` **síncrono** (o
`EventoInline` é assíncrono e perde a ordem e a troca "no lugar"); o motivo está no plano.

## 11. Referência futura (desenhado, não implementar agora)

Desenhado no mockup porque o Eduardo quis ver, mas depende de recurso que **não existe**. Cada um vira plano
próprio quando o recurso existir; até lá, o P18 só registra as condições.

| O quê | Depende de | Mockup / prompt |
|---|---|---|
| Ligação (tocando, em chamada, encerrada; gravada, sem aviso escrito) | `channel_voice` (enterprise, desligado) + WhatsApp Cloud com chamada liberada pela Meta; nunca editar `components-next/call/*` nem `VoiceCall.vue` | `ligacao.html`, §6.6 |
| Aprendizado por feedback (fila 👍/👎, ajuste de regra, versões; só o Eduardo publica) | backend novo de avaliação e versões do assistente | `ia.html#aprendizado`, §6.5.2 |
| Dados que a IA anota (cartão no painel do lead) | Memória do contato (onda A5) ligada | `ia.html#dados`, §6.5.3 |
| Página do Assistente (início, pensando, rascunho) e Assistente sobre o funil | rota nova em Intranet → Inteligência com o Copiloto como motor | `ia.html#assistente*`, §6.5.4 |
| Previsão de fechamento | migração própria, se o Eduardo quiser | §9 "Fora" |

Também fora: menu único, trocar a navegação, foto de contato (a API não entrega), modo celular.

## 12. Regras do hub que valem em todo plano (base das Global Constraints)

- Fork do Chatwoot v4.15.1, branch `ramon`; **um worktree por PR**, a partir de `origin/ramon` (o checkout
  principal estava 3 commits atrás em 07/12). Worktree novo: `npx -y pnpm@10.2.0 install --frozen-lockfile
  --offline --ignore-scripts` + `npx husky install` (junção de `node_modules` quebra o vitest).
- Vue 3 `<script setup>`, componentes PascalCase, **eventos custom em camelCase**; bolhas em `components-next/`.
- **Só classes Tailwind**; cor nova em `theme/colors.js`/`tailwind.config.js`, nunca hex solto no template;
  constantes do kit em `ui.js`.
- **i18n:** nada de string solta; front em `app/javascript/dashboard/i18n/locale/en/ramon.json` **e**
  `pt_BR/ramon.json` (`RAMON.*`; decisão do Eduardo de 07/12, já no CLAUDE.md do hub), back em
  `config/locales/en.yml`.
- Testes: `npx vitest run <arquivo>` (o `pnpm test` roda tudo, com `TZ=UTC`); lint JS/Vue
  `npx eslint <arquivos>`; Ruby **sem ambiente local**: specs rodam no CI e o lint é `rubocop-vps <arquivos>`
  (linha ≤ 150). CI vermelho não mergeia.
- Migração → regenerar `db/schema.rb` via scratch DB na VPS (comando pronto para o Eduardo).
- Mudança em núcleo → conferir o par em `enterprise/` (ex.: `enterprise/app/finders/enterprise/conversation_finder.rb`).
- Arquivo do Chatwoot tocado → linha em `docs/FORK-PONTOS-DE-REGISTRO.md`.
- Conventional Commits (`feat(conversas): …`). Repo **público**: nenhum dado pessoal real (só o nome do Eduardo).
- **Skills do Matt em todo PR:** `mattpocock-skills:tdd` (teste antes do código), `mattpocock-skills:codebase-design`
  (módulo profundo, costura certa), `mattpocock-skills:code-review` antes do merge (nunca revisão genérica),
  `mattpocock-skills:pr` no corpo.
- Ritmo: merge contínuo com CI verde; prints aprovados **por pacote de aprovação**; um deploy por pacote.

## 13. Planos

Índice: [`docs/superpowers/plans/2026-12-07-visual-00-indice.md`](../plans/2026-12-07-visual-00-indice.md). Traz os 18
planos (P01–P18) com link, o grafo de dependências, a ordem dos pacotes e o deploy de cada um, a matriz de
cobertura (D1–D24, respostas, decisões menores, E1–E3, cada rota do seletor "Estados" e cada um dos 115 prints →
plano e task) e as decisões que ainda dependem do Eduardo, com o que cada uma trava. Execução:
`superpowers:subagent-driven-development`, um plano por vez, skills do Matt em todo PR.
