# Teses mais visual

Aprovado pelo Eduardo em 25/12/2026 (modelo "Hub mais leve", v5: telas 3 e 4).

## O que a tela faz

- **Galeria** (`/ramon/playbooks`): cartões por família (cor), com ícone, nome curto, resumo, número de perguntas e
  Ativa/Inativa. Busca por nome, descrição e palavra-chave. "Nova tese" pede só o nome.
- **Tese aberta** (`?tese=<id>`): o roteiro em fases (Começo, O que aconteceu, Com o INSS) e, ao lado, "Assim o cliente
  recebe". O voltar do navegador volta à galeria. `&aba=textos` e `&aba=dados` abrem os textos da equipe e os dados e
  honorários, pelo menu "⋯", que também tem FAQs, mover, desativar e excluir.
- **Marcas de cada pergunta:** Pode encerrar · Insiste uma vez (pede um exemplo antes de encerrar) · Pode ir para a
  equipe · Pergunta a mais.
- **"X% param aqui":** conversas com pelo menos uma resposta, há 3 dias paradas naquele passo, sem desfecho e com o lead
  aberto. Só aparece com 30 conversas ou mais na tese.

## Decisões

- As fases não mudam a ordem: os passos da tese são cortados uma vez, no ponto que melhor separa a história do que é com
  o INSS. A lista da tela é a ordem em que a IA pergunta. Tese sem pergunta de INSS fica sem a terceira fase.
- A prévia não inventa fala: só mostra bolha de pergunta quando a orientação tem a frase entre aspas; senão diz "A IA
  escreve na hora e pergunta: ...". O texto da saída aparece como base da resposta, não como fala.
- O que acontece com cada resposta sai do cadastro, com as mesmas regras do motor (`resultadoDa` em `helpers/roteiro.js`,
  espelho de `Ramon::Roteiro` e do `Registro`): mudou lá, muda aqui. A IA não roda (isso é a tela Testar).
- Pergunta comum editada pela tese avisa que vale para todas; pergunta nova pode nascer comum.
- Ativar e desativar ficam só no "⋯".
- Família, ícone e resumo ficam em tabela no código (`helpers/teses.js`), pelo nome da tese; tese desconhecida cai em
  "Outras teses" com a própria descrição.
- Fora: a tela de Cálculos (plano próprio) e a simulação com a IA de verdade.
