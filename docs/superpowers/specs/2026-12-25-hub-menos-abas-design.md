# Hub com menos abas: funil, gravação de reunião e ficha do cliente

> Desenho de 25/12/2026, **aprovado pelo Eduardo em 25/12/2026**. Repositório público: nenhum dado de cliente aqui.

## Por quê

A Intranet tem abas que repetem o que o funil e o painel do lead já mostram, ou que abrem vazias. O Eduardo quer
menos abas, e a informação onde a pessoa já está trabalhando. A recepção precisa de uma tela simples de clientes.

Retrato da produção em 25/12: 27 leads, nenhum com DCB; 61 contatos, 1 com nascimento e nenhum com CPF; 4 reuniões
gravadas, nenhuma ligada a um lead; 3 clientes no painel; fila de validação vazia.

## O que muda para quem usa

| Sai do menu | Passa a morar em |
|---|---|
| Radar de prescrição | Funil, filtro "Prescrevendo" |
| Pós-venda | Funil, filtro "Falta documento" |
| Validação do jurídico | Funil, selo no cartão e filtro "Para eu validar" |
| Reuniões (gravações) | Conversa, painel do lead e ficha do cliente |
| Linha da vida e Painel do cliente | Clientes (lista) e ficha do cliente |

Menu: **Funil** (uma tela), **Agenda** (uma tela), **Clientes** (Clientes · Conferência de fases · Cálculos · Protocolos).

## Objetivos

1. Tirar cinco abas e juntar duas em uma, sem perder nenhuma ação que existe hoje.
2. Contrato só fica apto por decisão de uma pessoa, com prazo visível e aviso de atraso.
3. Toda gravação nasce ligada a um cliente.
4. A recepção acha ou traz qualquer cliente do ADVBOX sem digitar de novo.

## Fora do escopo

- Criar cliente no ADVBOX pela tela nova e enviar documento ao ADVBOX (a API não aceita envio; ADR 0002).
- Mudar a regra de pagamento da comissão (valores, protocolo, trimestre): é outra frente.
- Copiar toda a base do ADVBOX para o hub. Mexer em Conferência de fases, Cálculos ou Protocolos.
- Mudar o que o cliente vê no Painel do Cliente.

**Seria um fracasso se:** a advogada deixasse de ver um caso para validar, um link antigo quebrasse, ou a recepção
tivesse de cadastrar duas vezes.

## Restrições

- Cota do ADVBOX: 500 consultas por dia para o hub inteiro. Nada de consulta por linha da lista.
- `docs/regras-de-design.md` (com os Padrões Astryx), textos em pt_BR e en, ponto do fork registrado.
- Trazer do ADVBOX: quem já pode buscar lá (`RamonCalculosPolicy`). Ligar conta do painel a um contato: `gerir_acesso?`.
- Permissões atuais continuam: `LeadPolicy`, `PortalClientePolicy`, `ReuniaoPolicy`, `RamonChegadaPolicy`.
- Nenhuma mensagem sai para cliente por causa desta mudança.

## Parte 1: funil e validação

### Regra da validação (decisão do Eduardo, 25/12)

- `apto_por_prazo` deixa de ser criado. O caso espera até o advogado (ou administrador) validar ou devolver.
  O valor antigo continua legível no histórico.
- Prazo = meta de 5 dias úteis, com a conta atual (feriados, fim do 5º dia). Vale também para contrato **sem
  assinatura conferida**, que hoje não tem prazo. Esse continua fora do lote e pede confirmação.
- Avisos no sino, em dia útil:

| Momento | Quem recebe |
|---|---|
| Entrou na fila ou foi reenviado | validadores do caso (já existe) |
| Falta 1 dia útil | validadores |
| Venceu | validadores e administradores |
| Cada dia útil depois de vencido | validadores e administradores, até validar ou devolver |

- Um aviso por caso, momento e pessoa, mesmo que o job horário rode de novo. Quem é validador e administrador recebe um só.
- Devolvido para o relógio e os avisos; reenviado começa outro prazo.
- **Comissão:** o apto vale no dia em que a pessoa valida (`apto_em`, como hoje em `validar!`). Se o jurídico atrasar, a
  comissão pode cair no mês seguinte, e contrato cancelado antes da validação não gera comissão. Não usamos a data do prazo
  porque isso mexeria em mês já apurado.

### Selo no cartão

`Validar · faltam 3 dias` (neutro) · `Validar · vence hoje` (amarelo) · `Validar · atrasado há 2 dias` (vermelho) ·
`Devolvido` (amarelo, motivo ao passar o mouse). Todos que veem o cartão veem o selo; os botões só para quem pode.

### Filtros

Três botões com contador no topo do funil. Contador zero deixa o botão apagado, não some. Os três abrem na visão de lista
que o funil já tem.

- **Prescrevendo:** mesma seleção do radar atual, com perdidos e com ganhos ainda sem documentos completos, na mesma
  ordem (maior valor perdido primeiro). Só administrador vê "Preparar campanha de resgate", com a janela de confirmação
  atual; continua só etiquetando.
- **Falta documento:** mesma seleção de pendentes do Pós-venda. "Cobrar pendentes" continua no painel do lead, só como
  rascunho. Ganho sem tese entra aqui com o selo "Sem tese".
- **Para eu validar:** a fila atual (`ContratoApto.fila`), aguardando e devolvidos. Aparece para administrador, time
  `advogados` e qualquer pessoa designada para validar um caso ou uma tese. Abre em lista, do prazo mais curto ao mais longo, com contrato, pasta do Drive, seleção múltipla,
  "Validar marcados", devolver com motivo e designar advogado (administrador).

A lista de concluídos do Pós-venda não ganha tela própria: são os cartões da coluna Jurídico e os ganhos do funil.

## Parte 2: gravação de reunião

- Botão de microfone no cabeçalho da conversa e no painel do lead. Na Agenda, no detalhe da reunião que tem lead.
- Clicou, abre a barra de gravação no rodapé do hub: tempo, pausar, encerrar, descartar. Ela **continua ao trocar de tela
  dentro do hub**; uma gravação por vez; fechar o navegador pede confirmação, como hoje.
- Ao trocar de tela gravando, abre uma janela no meio: "A gravação continua. Quer seguir gravando?", com **Continuar
  gravando** e **Encerrar e salvar**. O áudio não para enquanto a pergunta está aberta. Pergunta uma vez por gravação;
  depois disso a barra do rodapé basta (decisão do Eduardo, 25/12; "uma vez" é escolha do autor).
- A gravação guarda o contato e, se houver, o lead. Reunião passa a ter `contact_id`; as que têm lead herdam o contato dele.
- Conversa sem lead também grava: fica no contato.
- Lead sem contato: antes de gravar, o hub pede para ligar ou criar o contato. Gravação nova sempre tem contato.
- A anonimização (LGPD) passa a alcançar também a gravação ligada só ao contato.
- Áudio, transcrição e ata aparecem no painel do lead (aba Atividade) e na ficha do cliente (Reuniões).
- As 4 gravações antigas sem cliente aparecem para administrador num aviso no topo de Clientes, com "ligar a um cliente".
  O aviso some quando não houver nenhuma.

## Parte 3: Clientes

### Lista

```
[ Buscar nome, CPF ou telefone ]                [Trazer do ADVBOX]  [Chegou cliente]
Todos · Falta CPF · Falta documento · Com painel

Nome        Dados        Caso                Painel do cliente
Cliente A   falta CPF    Documentos 3/7      sem acesso
Cliente B   completos    Jurídico            entrou em 20/12
```

- Abre com quem tem caso no funil, conta no painel ou veio do ADVBOX, do mais recente ao mais antigo, com páginas. A busca
  alcança todos os contatos do hub.
- "Chegou cliente" abre a janela que já existe, com as mesmas permissões.

### Trazer do ADVBOX (caminho A, escolhido)

1. A recepcionista cadastra e escaneia no ADVBOX, como hoje.
2. No hub, busca por nome ou CPF (a partir de 3 letras) e escolhe a pessoa.
3. O hub lê o cadastro dela uma vez e traz nome, CPF, nascimento, telefone e e-mail que existirem.
4. Para não duplicar, procura o contato nesta ordem: código do ADVBOX, CPF, telefone. Achou só pelo telefone: mostra o
   contato e pergunta "é a mesma pessoa?", porque família divide número. Se não for,
   cria o contato **sem o telefone** e mostra "telefone já usado por Fulano", porque o hub aceita um contato por número. O
   e-mail repetido segue a mesma regra.
5. Só preenche campo vazio. Dado diferente aparece lado a lado, e a pessoa escolhe.
6. Abre a ficha. O contato guarda o código do ADVBOX em campo próprio, único por conta.

Em "Chegou cliente", escolher alguém do ADVBOX faz o mesmo sem atrasar o aviso: se a importação falhar ou precisar de
escolha, o aviso sai igual e a janela mostra "completar cadastro". Não cria lead no funil.

### Ficha (evolução da página Linha da vida, mesma rota)

- **Dados:** CPF, nascimento, telefone, e-mail, editáveis ali; o que falta fica destacado.
- **Casos:** etapa, tese, documentos, links para conversa e dossiê. Respeita quem pode ver cada lead.
- **Linha da vida:** o que já houve (entrada, contrato, reuniões, idas ao balcão) e o que vem (marcos de idade, fim do
  benefício, prescrição). Assim ela não fica vazia por falta de nascimento.
- **Reuniões:** as gravações da Parte 2.
- **Painel do cliente:** convidar, nova senha, recado, assinatura, suspender e excluir, com as regras atuais. Sem código do
  ADVBOX, mostra "Trazer do ADVBOX" no lugar do convite.

As contas do painel que já existem são ligadas ao contato pelo CPF e, na falta, pelo código do ADVBOX. A que não casar
continua na lista, com "ligar a um contato". Os números gerais do painel ficam no filtro "Com painel".

## Erros

ADVBOX fora do ar: a lista e a ficha funcionam com o que o hub tem, e só o botão de trazer avisa. Envio de áudio que falha
mantém a gravação na barra, com "enviar de novo".

## Abordagens consideradas

- **Só esconder as abas:** rápido, mas perderia lote de validação, campanha de resgate e a lista da recepção.
- **Levar cada ação para onde a pessoa trabalha (escolhida):** mais trabalho, sem perda de função.
- **Uma tela "Central de pendências" com tudo:** seria mais uma aba, o contrário do pedido.
- **Balcão:** A, cadastrar no ADVBOX e o hub puxa (escolhida); B, cadastrar no hub, que deixaria a recepção em duas telas
  porque documento não entra pela API.

## Entrega

Três pacotes, nesta ordem, cada um testado e no ar antes do seguinte: 1 funil e validação; 2 gravação; 3 clientes.
A aba só sai no mesmo pacote que põe a função no lugar novo. Links antigos (`radar`, `pos-venda`, `validacao-apto`,
`reunioes`, `reunioes/:id`, `portal?cliente=`, `pessoa/:id`) levam ao destino equivalente; notificações antigas também.
`reunioes` leva a Clientes, e `reunioes/:id` à gravação na ficha (ou ao aviso, se não tiver cliente).

Testes obrigatórios: caso vencido continua aguardando; avisos não se repetem; caso sem assinatura tem prazo; filtros trazem
o mesmo conjunto das telas antigas; gravação sobrevive à troca de tela; importação não duplica nem sobrescreve; permissões.

Fora do código, em rascunho para o Eduardo: playbook operacional §13 e nova entrada em `decisoes.md` que revoga o apto sozinho.

## Escolhas do autor, aprovadas pelo Eduardo

- Aviso diário só em dia útil, e "você" = todos os administradores.
- Prazo também para contrato sem assinatura conferida.
- Quem hoje pode abrir gravações continua podendo.
- Trazer do ADVBOX não cria lead.
- Parente com o mesmo telefone entra sem o número.
- Ligar conta do painel a um contato: só administrador, Recepção e Controladoria.

## Livre para quem constrói

Nomes de componentes, forma de guardar os avisos já enviados, consultas, paginação e a divisão interna de cada pacote.
