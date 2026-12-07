# Planner: 3 opções por horário + acervo do Notion — desenho

**07/12/2026** · Base: `2026-12-06-planner-marketing-design.md` (Planner no ar desde 07/12).

## Por quê

O Eduardo abriu o Planner e o encontrou vazio, enquanto o Notion guarda 681 peças prontas que nunca foram usadas (rodadas de 23/06 a 04/12). Ele quer duas coisas:
- aproveitar esse acervo para já ter o que aprovar;
- que a varredura volte a trazer **mais de uma opção** para ele escolher. Era assim na rodada antiga, que entregava 10 peças para uns 3 posts. A rodada nova só reserva um tema por horário.

**Decisões do Eduardo (07/12, no formulário):**
- 3 opções por horário de carrossel e de estático;
- as opções aparecem dentro do próprio horário;
- os roteiros de vídeo entram nos Reels como roteiro não aprovado;
- preencher de janeiro a março de 2027.

## Metas e limites

- **Metas:**
  - cada horário de carrossel e de estático de janeiro a março traz até 3 opções em rascunho;
  - ele compara as opções na gaveta e aprova uma; as outras saem sozinhas;
  - os Reels do mesmo período ganham um roteiro não aprovado;
  - a varredura nova passa a mandar 3 opções por horário.
- **Fora:**
  - opção para Reel (Reel nasce do motor depois de gravado);
  - mexer no story e na trava do token do IG.
- **Não pode:**
  - aprovar nada sem o clique dele;
  - perder conteúdo (opção não escolhida fica reprovada, não é apagada);
  - espelhar no Notion (o PC ainda monta cartões `aprovado` do Notion, então espelhar montaria a peça em dobro).

## Abordagens

1. **Opções dentro do horário (escolhida).** As opções são rascunhos ligados ao mesmo horário (`slot_id`). O horário mostra "3 opções". A gaveta troca entre elas, e aprovar uma reprova as irmãs.
2. **Painel Sem data.** Não pede código novo, mas não diz qual opção é de qual horário e o painel mostra no máximo 50. Recusada.
3. **Tabela nova de "opções".** Seria mais um conceito no modelo, sendo que `Peca.slot_id` já permite várias peças no mesmo horário. Recusada.

## Como funciona

**Regra:** opção é uma peça em `rascunho` com `slot_id` preenchido. Um horário aceita até **3** opções (`Ramon::Planner::MAX_OPCOES`), desde que não tenha peça em outra etapa (aprovada para frente).

**Servidor (as regras ficam num lugar só):**
- **`Ramon::Planner`:**
  - no casamento, a peça ligada ao horário que estiver em outra etapa ganha das opções;
  - sem peça em outra etapa, entra a opção de menor id;
  - o horário passa a devolver `opcoes: [{id, gancho, status}]` quando tem 2 ou mais rascunhos ligados;
  - opções não caem no Sem data.
- **`aceita_opcao?(slot)`:** responde se o horário aceita mais uma opção. É usado:
  - pela ferramenta MCP `planner_criar_rascunho` (passa a aceitar até 3, com o erro "Horário já tem 3 opções.");
  - pela API pública de criação de peça (`POST conteudo/pecas` com `slot_id`).
- **`Peca#aprovar!`:** aprova e, na mesma transação, reprova as outras opções do horário com a nota "Outra opção deste horário foi escolhida". O botão "Aprovar pauta" do Quadro e da gaveta passa a chamar esse método.
- **Reprovar uma opção** reprova só ela; as outras continuam.
- **Arrastar** uma peça do Sem data para um horário com opções é recusado ("Horário já tem opções").
- **Quadro (`index`):** mostra só a primeira opção de cada horário, com o total `opcoes: n`, para a coluna Rascunho não ficar com mais de 100 cartões.
- **Detalhe da peça (gaveta):** devolve `opcoes` do horário quando são 2 ou mais.

**Tela:**
- Mês, Semana e Lista mostram um selo "3 opções" no horário.
- O cartão do Quadro mostra o mesmo selo.
- Na gaveta da peça (`PecaPainel`), uma faixa "Opções deste horário: 1 · 2 · 3" troca de peça sem fechar a gaveta. "Aprovar pauta" vira "Escolher esta e aprovar" quando há opções.
- Textos em i18n, en e pt_BR.

**Acervo (dados, depois do deploy):**
- Uma revisora escolhe no acervo as 3 opções de cada horário e o roteiro de cada Reel. Ela:
  - tira o que venceu em 2026;
  - tira o que depende de número que muda de um ano para o outro, ou o atualiza com fonte oficial;
  - confere o compliance da OAB.
- Um script de importação (rails runner) cria as opções com `Ramon::NovaPeca.criar` (`slug: acervo-<data>-<slug>`, sem `notion_page_id`).
- O mesmo script grava os roteiros com `CalendarioConteudo.gravar_roteiro`. Não troca tema reservado e não toca em Reel com roteiro aprovado ou já gravado.
- O que sobrar do acervo fica nas rodadas guardadas no git.

**Varredura (motor, PR à parte, depois do hub):**
- `skills/scan.md` e `lib/hub-pecas.mjs` passam a mandar 3 opções por horário de carrossel e de estático da janela, usando o `slot_id`.
- As opções de um horário cobrem ângulos diferentes, e uma delas pode vir do acervo.
- Antes de enviar, a rodada respeita `aceita_opcao?` lendo o horário.

## Decisões minhas para você conferir

- Opção não escolhida vira **reprovada**, não é apagada: continua no histórico e dá para recuperar.
- No Quadro aparece só a primeira opção de cada horário, com o selo. As outras ficam na faixa da gaveta.
- As peças do acervo **não** espelham no Notion, para não montar em dobro com a tarefa do PC.
- A importação só acontece depois do PR no ar, e você vê o resultado no Planner antes de qualquer aprovação.
