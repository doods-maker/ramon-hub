# Planner mais amigável (Semana, Mês, gaveta com opções lado a lado)

Aprovado pelo Eduardo em 08/12/2026 a partir do mockup `2026-12-08-planner-amigavel-mockup/index.html`
(prints reais do hoje × proposta, claro/escuro): "ficou bem melhor o mockup, gostei muito mais".

## Escopo

Só front (Vue), sem endpoint novo, usando o que o período do Planner já devolve. Mesmas cores e fundo do hub
(claro branco, escuro #121212, azul de destaque, selos com fundo translúcido, `TOM_FORMATO`).

### Semana (`VisaoSemana.vue`)
- Cabeçalho do dia: número grande + dia da semana pequeno em caixa alta ("4 SEG").
- Carrossel/estático com peça (rascunho ou em andamento): **capa prevista** 4:5 — o gancho da peça (opção 1)
  desenhado como card do feed (fundo escuro em gradiente por formato, kicker com a tese quando houver, marca
  "RAMON ANTONIO ADVOGADOS" pequena embaixo, ícone de carrossel/estático no canto). Se a peça já tem capa real
  (`capa`), usar a imagem. Embaixo: chip do formato com ícone + hora (fonte de número) + selo de ação:
  "N opções para escolher" (âmbar) | status da peça (aprovada/montando/agendada…) com o tom de `tomStatus`.
- Reel/trial sem peça: cartão tracejado roxo com chip "Reel" + hora, o tema (`TituloSlot`) e o selo do roteiro.
  **Sem "quem grava"** (decisão de 03/12: slot de Reel não tem responsável).
- Horário vazio: quadrado tracejado com ícone "+" e o texto do buraco (o que já existe hoje, com visual novo).
- Story vira uma linha compacta teal com ícone; Trial Reel, linha tracejada âmbar com ícone.
- Painel "Sem data" vazio: ícone + frase que explica o que fazer (em vez de "Sem data 0").
- Notas, arrastar do "Sem data" para o buraco, clique abrindo a gaveta: **tudo continua funcionando** como hoje.

### Mês (`VisaoMes.vue`)
- Cada horário vira uma linha "mini": miniatura 30×37 (capa prevista reduzida ou capa real; Reel = gradiente roxo
  com ícone), título em uma linha com reticências, e status como **bolinha colorida + texto curto**
  (âmbar = opções para escolher, roxo = roteiro a aprovar, verde = aprovada/agendada/publicada; demais pelo tom do
  status). Legenda das bolinhas embaixo do calendário.
- **Story sai do Mês** (continua na Semana e na Lista). Trial Reel continua (linha compacta).
- Mantém: grid 2fr/1fr com piso de 3.5rem nos fins de semana, notas, arrastar, `TituloSlot` no Reel.

### Gaveta (`GavetaPeca.vue`/`PecaPainel.vue`, parte de opções)
- As opções do horário viram **cartões lado a lado** com miniatura (capa prevista) + "Opção N" + gancho em até
  2 linhas, o selecionado com borda azul; troca de opção como hoje.
- Botão principal azul **"Aprovar esta opção"** (mesma ação de hoje) e o aviso discreto "Aprovar esta reprova as
  outras N" quando houver irmãs.
- O resto da gaveta (prévia card a card, legenda, notas, versões, blog) segue como está.

## Fora (decidido)
- Editor de legenda com prévia: aguarda decisão do Eduardo.
- Fecho padrão: não escolhido.
- Avatar da advogada no Reel: não existe o dado (decisão 03/12).

## Regras de implementação
- Um componente pequeno reutilizável para a capa prevista (ex.: `CapaPrevista.vue`, props: gancho, formato,
  tese, capa, tamanho) usado em Semana, Mês e gaveta. Classes Tailwind literais (o Tailwind só gera o que lê).
- i18n en + pt_BR para todo texto novo; sem `@` solto.
- Specs existentes do Planner continuam verdes (ajustar só o que mudou de propósito); novos specs para a capa
  prevista, a bolinha de status do Mês, o Story fora do Mês e as opções lado a lado.
