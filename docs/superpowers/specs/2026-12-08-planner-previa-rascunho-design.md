# Planner: prévia legível do rascunho, Esc fecha a gaveta, título no horário — desenho curto

**08/12/2026** · Achados do smoke OP do Claude, que o Eduardo pediu para corrigir ("sim, quero sim", e no item 3 "colocar um título ali pra saber do que se trata").

## O que muda

### 1. Prévia legível do rascunho na gaveta (`PecaPainel`)

Hoje a gaveta lista os campos crus de `conteudo.fields` (`l_nota`, `v_base`…) na ordem do objeto, o que impede comparar as 3 opções. Passa a mostrar a peça card a card, na ordem em que ela vai sair.

- **Helper puro novo** `cardsDoRascunho(conteudo)` em `app/javascript/dashboard/routes/dashboard/ramon/helpers/previaRascunho.js` → `[{ tipo, linhas: [{ papel, valor }] }]`.
- **Prefixo de cada campo → card:**
  - `capa_` → capa;
  - `t_` → texto;
  - `l_` → lista;
  - `m_` e `v_` → contraste;
  - `d_` → números;
  - `fim_` → fechamento;
  - `est_` → estático;
  - qualquer outro prefixo → outros.
- **Ordem dos cards:**
  - carrossel: capa, depois os 3 do meio na ordem de `conteudo.cards`, depois fechamento. Sem `cards`: texto, lista e então contraste (se houver `m_`/`v_`) ou números (se houver `d_`);
  - estático: um card só;
  - outros: no fim, se houver.
- **Papel de cada linha, pelo sufixo:**
  - kicker: `kicker`, `rotulo`, `categoria`;
  - título: `titulo`;
  - texto: `sub`, `corpo`, `texto`, `callout`;
  - item: `item1`…`itemN`, na ordem numérica;
  - nota: `nota`, `num`, `num_label`, `base`.
  - Ordem dentro do card: kicker → título → texto → item → nota; o contraste mantém o bloco `m_` inteiro antes do bloco `v_`.
- **Campos que não aparecem:** os `*_marca` (palavra destacada, só para a arte) e os campos vazios.
- **Tela:**
  - título de cada card "Card {n} · {tipo}" (i18n);
  - título da peça em negrito, kicker pequeno em caixa alta, itens em lista;
  - a legenda segue embaixo, como hoje.

### 2. Esc fecha a gaveta

`PecaPainel` e `SlotPainel`: a tecla Esc emite `close`, exceto quando um `ConfirmModal` está aberto. Pode usar `useKeyboardEvents`, como no `KanbanBoard`, ou um listener com remoção ao desmontar.

### 3. Título no horário sem peça (Mês, Semana, Lista)

- **Helper** em `helpers/planner.js`: `tituloDoSlot(slot)` devolve o `tema` quando ele existe e não é "Pauta livre", senão `null`.
- **Helper** `estadoRoteiro(slot)` devolve:
  - `'gravado'` quando `gravado`;
  - `'aprovado'` quando `roteiro_aprovado`;
  - `'a_aprovar'` quando há `roteiro` sem aprovação;
  - `null` quando não há roteiro.
- **No cartão do horário sem peça:**
  - com título: mostra o título (até 2 linhas, `line-clamp-2`) e um selo do estado do roteiro, quando houver ("Roteiro a aprovar", "Roteiro aprovado", "Gravado");
  - sem título nem roteiro: segue "vazio · 12:00".
- O tracejado de "buraco" continua igual, porque o horário segue sem peça.

### 4. Data da gaveta do horário (`SlotPainel`)

Sai a classe `capitalize` (que deixava "Segunda-Feira, 11 De Janeiro De 2027"). A data fica no formato pt-BR natural, só com a 1ª letra maiúscula: "Segunda-feira, 11 de janeiro de 2027 às 12:00".

## Fora

Prévia em imagem, que só existe depois de montar. Mexer no fluxo de aprovar.

## Testes (Vitest)

- `previaRascunho.spec.js`:
  - ordem capa → `cards` → fechamento;
  - contraste junta `m_` + `v_`;
  - estático vira 1 card;
  - `*_marca` e vazios saem;
  - itens em ordem numérica;
  - prefixo desconhecido vai para outros.
- `PecaPainel.spec`: rascunho mostra "Card 1 · Capa" e não mostra a chave crua (`capa_titulo`). Esc emite `close`.
- `SlotPainel.spec`: Esc emite `close`.
- `planner.spec`: `tituloDoSlot` e `estadoRoteiro`.
- `VisaoMes.spec` ou `Planner.spec`: horário de Reel com tema e roteiro não aprovado mostra o tema e o selo "Roteiro a aprovar", e não mostra "vazio".
- Data sem `capitalize`, com 1ª letra maiúscula.
