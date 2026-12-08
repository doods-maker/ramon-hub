# Teses do conteúdo: a régua da varredura no hub — desenho

**07/12/2026** · Base: `2026-12-07-planner-opcoes-acervo-design.md` (3 opções por horário, no ar).

## Por quê

O Eduardo achou as pautas aleatórias e pouco relevantes. Hoje a varredura:
- começa pela notícia de qualquer tema do INSS;
- pesa 40% "afeta muita gente" e só 30% "combina com as teses-foco".

Daí entram MEI, professor de escola privada e auxílio-reclusão com o mesmo peso de auxílio-acidente.

**O que o Eduardo disse (07/12):**
- Pauta boa "tem vínculo com as teses do hub que oferecemos e que buscamos, principalmente as previdenciárias, e tem foco com as teses que estão no BI": as mais ajuizadas e com melhor resultado. Ou seja, aposentadorias, aposentadoria PcD e auxílios por incapacidade.
- Também vendem os temas de regime próprio para professoras.

**Decisões dele no formulário:**
- quer uma tela no hub para pôr e tirar temas;
- a mistura segue o BI;
- trabalhista só entra junto do auxílio-acidente;
- as 110 opções de janeiro a março serão refeitas com a régua nova.

**BI de 2026 (ações novas):** auxílio-acidente 249 · auxílio-doença 106 · aposentadoria por tempo de contribuição 96 · revisão 26 · especial 13 · invalidez 12 · IR 9 · por idade 8 · BPC 5.

## Como roda hoje (resposta à pergunta dele)

A varredura não roda dentro do hub. É uma **rotina do Claude na nuvem** que dispara toda quinta às 9h e começa a gerar a partir de 07/01. Ela:
1. lê o Calendário do hub pela API (com token);
2. pesquisa e escreve as pautas;
3. manda as peças de volta para o hub como rascunho.

A arte é montada pelo worker da VPS só depois que ele aprova. Por isso a régua pode morar no hub: a rotina passa a ler a lista de teses junto com o Calendário em cada rodada.

## Metas e limites

- **Metas:**
  - uma tela "Teses do conteúdo" em Marketing › Temas para pôr, tirar, ativar e pesar teses;
  - a API do Calendário entrega essa lista;
  - toda pauta sai ligada a uma tese ativa da lista e respeita os pesos ao longo da janela.
- **Fora:** peso recalculado sozinho pelo BI, porque o BI é uma planilha no PC; isso fica para um projeto futuro.
- **Não pode:**
  - pauta sem tese, ou com tese desligada;
  - notícia solta, sem ligação com uma tese da lista;
  - trabalhista fora do gancho de acidente ou doença do trabalho.

## Abordagens

1. **Tela no hub e a varredura lê pela API (escolhida pelo Eduardo).** Ele ajusta sozinho. Pede um PR no hub e outro no motor.
2. **Arquivo no motor.** Mais rápido, mas o Eduardo depende de mim para mudar. Recusada porque ele quer mexer sozinho.
3. **Automático pelo BI.** Não há fonte viva no hub. Adiada.

## Como funciona

**Hub:**
- **Modelo novo `ConteudoTese`** (conta, `nome`, `foco` com texto curto para a varredura, `peso` inteiro de 0 a 100, `ativa`, `position`). A tabela é própria, separada das `theses` do atendimento: lá é roteiro de lead, aqui é pilar de conteúdo, e as aposentadorias nem estão como tese de atendimento.
- **Tela em Marketing › Temas, seção "Teses do conteúdo":**
  - lista com nome, foco, peso e chave de ativa;
  - adicionar, editar e remover;
  - mostra a soma dos pesos ativos, que deve dar 100. O hub avisa quando não dá, mas não bloqueia.
  - Só admin edita; advogada vê.
- **Lista inicial** (o Eduardo ajusta na tela):

| Tese | Peso | Foco para a varredura |
|---|---|---|
| Auxílio-acidente | 40 | sequela, B36/B94, acidente fora do trabalho; trabalhista só como gancho de acidente ou doença do trabalho |
| Incapacidade (auxílio-doença e invalidez) | 25 | B31/B32, perícia, alta, prorrogação, 25% |
| Aposentadorias do INSS | 20 | tempo de contribuição, idade/híbrida, especial, PcD, regras de transição |
| Regime próprio — professoras e servidores | 5 | aposentadoria de professora e servidor municipal/estadual |
| Isenção de IR por doença grave | 5 | aposentado e pensionista com doença grave |
| BPC/LOAS | 5 | idoso e PcD de baixa renda |

- **API do Calendário:** `GET conteudo/calendario` passa a trazer `teses: [{nome, foco, peso}]`, só as ativas, em ordem.
- **Peças:** `tese` já existe em `Peca`. A rodada grava ali o nome da tese da lista.

**Motor (PR à parte, junto com as "3 opções por horário"):** `skills/scan.md` passa a:
- ler `teses` do Calendário;
- dar a cada opção uma tese ativa;
- distribuir as teses pelos horários da janela na proporção dos pesos;
- usar notícia só como ângulo de uma tese;
- mandar as 3 opções do horário com ângulos diferentes da mesma tese, ou de teses diferentes quando a cota permitir;
- parar, avisando no resumo, se `teses` vier vazio. A régua velha (40/30/20/10) sai.

**Opções de janeiro a março:** refeitas com a régua nova.
- A opção de tese fora da lista vira **reprovada**, com a nota "Trocada pela régua de teses (07/12)", e não é apagada.
- Entra uma substituta do acervo que bata com a tese da cota.
- Os roteiros dos Reels seguem a mesma regra.

## Decisões minhas para conferir

- Tabela própria `ConteudoTese`, sem reaproveitar as teses do atendimento: aposentadorias e regime próprio não são tese de atendimento hoje.
- Pesos que não somam 100 só geram aviso; a rodada usa a proporção entre os pesos.
- Lista inicial semeada pela tabela acima (BI + regime próprio). O Eduardo ajusta na tela.
