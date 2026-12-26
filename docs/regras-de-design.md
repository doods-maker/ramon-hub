# Regras de design do hub

Checklist conferido em **cada tela** antes do print de aprovação (claro e escuro).
Fonte: cheat sheets "Do's and Don'ts" (perspecto.io), adotadas em 07/11/2026.
O kit que aplica isso fica em `app/javascript/dashboard/routes/dashboard/ramon/helpers/ui.js`
e os tokens de cor em `app/javascript/dashboard/assets/scss/_ramon-brand.scss`.

**Tokens LiderHub (07/12/2026):** `_ramon-brand.scss` (variáveis `--ramon-*`), `theme/colors.js` (`n-canvas`, `n-sunken`, `n-selected`, `n-ia`, `n-whats`) e constantes do `ui.js`; fonte da lei: spec `docs/superpowers/specs/2026-12-07-visual-liderhub-design.md`. Vitrine para conferir: story `Ramon/Kit LiderHub`.

Decisões nossas que vencem a regra genérica estão marcadas com **Hub:**.

## Números e painéis
- [ ] O número que mais importa vem grande; os outros, menores.
- [ ] Todo número tem período e variação ("Outubro · ▲ 8% vs setembro").
- [ ] Gráfico de barras começa no zero.
- [ ] Mais de 3 partes: barras ordenadas, nunca pizza.
- [ ] Números em tabela alinhados à direita, com `font-mono` (algarismos da mesma largura).
- [ ] Gráfico com várias linhas: uma em cor, as outras cinza.

## Cor
- [ ] Uma cor de destaque só (azul `n-blue-9`) para ação; o resto neutro.
- [ ] Erro nunca só pela cor: borda vermelha **e** texto dizendo o que corrigir.
- [ ] Significado fixo: ruby = perigo/risco, amber = atenção, teal = ganho; violeta (`TOM.violeta`) = espera a decisão de quem lê (fila "Para eu validar"). Botão de excluir é vermelho; "manter" é neutro. **Hub:** verde do WhatsApp (`TOM.verde`) só no que imita o WhatsApp: bolha enviada, contador de não lidas e o botão "Nova conversa" da Equipe (09/11/2026).
- [ ] Texto sobre botão colorido com 4,5:1 (azul + branco = 5,2:1).
- [ ] Área grande com tom suave; cor forte só em detalhe. **Hub:** fundo colorido sempre translúcido (`TOM`, `AVISO`).
- [ ] Link com cor **e** sublinhado.
- [ ] Exceção (**Hub**): link de ação dentro de aviso sublinha no hover, como o mockup ("Tentar de novo" do aviso de falha da lista, `EstadoDaLista`).
- [ ] Automações: cor por tipo de passo só no ícone do bloco (`--ramon-no-*`); o nó é neutro; IA = `n-ia`.

- [ ] Status com texto escurecido do mesmo matiz (`TOM`: 4,5:1 sobre a tinta).
- [ ] Etiqueta ou etapa com cor do banco: `.ramon-stage-pill` (fundo 12%, bolinha pura, texto 50% preto; escuro 20% e 55% branco).
- [ ] Azul nunca como decoração (barra de progresso usa a cor da etapa; a IA é petróleo, `n-ia`, só na identidade dela).

## Tema escuro
- [ ] Fundo cinza bem escuro, não preto puro. **Hub:** fundo #121212, cartão #1c1c1c, menu #222 (era preto puro até 07/11/2026).
- [ ] Texto quase branco (`slate-12` = #ededed); hierarquia por tom de cinza, não por branco puro.
- [ ] Cor da marca mais clara no escuro (texto azul = `blue-11` #60a5fa).
- [ ] Camada acima = cinza mais claro, não sombra (sombra some no escuro).
- [ ] Cinza de texto com 4,5:1 sobre o fundo **e** sobre o cartão.
- [ ] Imagem clara escurecida ou com versão escura.

## Texto
- [ ] Texto com 4,5:1 de contraste. **Hub:** `slate-10` (#767676 / #888) só sobre branco/surface/cartão/canvas; sobre `n-sunken`, `n-selected`, coluna do funil ou campo cinza, usar `slate-11`. `slate-9` não serve para texto.
- [ ] Tamanhos só da escala 11 · 12 · 13 · 14 · 16 · 24 (`SOBRESCRITO`, `TEXTO_META`, `TEXTO_UI`, `TEXTO_NOME`/`TEXTO_CORPO`, `TEXTO_TITULO`, `TEXTO_DESTAQUE`); hierarquia por peso 400/500/600 e cinza; nada de `text-[10.5px]`, `[12.5px]`, `[15px]`.
- [ ] Exceção: 10 px no contador do sino, no rótulo do trilho (`ROTULO_TRILHO`) e no monograma de time (`MONOGRAMA_LATERAL`), como o mockup.
- [ ] Exceção: a letra do avatar é % do lado (`AvatarIniciais`, ×0,36 pessoa / ×0,42 integração), fora da escala.
- [ ] Exceção: o placar da TV da recepção (`TvBoard`, lido de longe) e a capa prevista do post (`CapaPrevista`, miniatura da arte).
- [ ] O spec `escalaDeTexto.spec.js` (7.5) barra `text-[Npx]`, `[font-size:Npx]`, `fontSize` em `:style` e `text-lg`/`text-xl`/`text-3xl`+ fora da escala em `ramon/`, `captain/` e `components-next/message/` (comentário não conta); as exceções acima estão numa lista explícita dele (uma a mais quebra o spec). Tamanho de texto vem do kit (`TEXTO_UI`, `TEXTO_META`…), não de `text-[13px]`/`text-xs` soltos; item feito usa `textoFeito()`.
- [ ] Vazio escrito em cinza por extenso ("Sem valor", "Sem atendente"), nunca "—".
- [ ] Título claramente maior ou mais forte que o corpo.
- [ ] Espaço entre linhas de 1,4 a 1,6 no corpo.
- [ ] De 45 a 75 caracteres por linha em texto corrido (resumo da IA, notas).
- [ ] Caixa-alta só em rótulo curto (`SOBRESCRITO`), nunca em frase.
- [ ] No máximo duas fontes: Geist (texto) e Geist Mono (números, horários, valores). Variar pelo peso.
- [ ] Texto com mais de duas linhas alinhado à esquerda.
- [ ] Título grande com letras um pouco mais juntas.

## Botões e formulários
- [ ] Um botão primário por tela/janela; o resto secundário (`RODAPE_JANELA`: secundário à esquerda).
- [ ] O botão diz o que acontece ("Excluir lead", "Manter"), nunca "OK/Sim/Não". Nada de `window.confirm`.
- [ ] Rótulo fixo acima do campo; placeholder só como exemplo.
- [ ] Rótulo mais perto do próprio campo do que do campo de cima (`ROTULO`).

## Espaço
- [ ] Espaços da escala 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 (Tailwind 1 · 1.5 · 2 · 3 · 4 · 5 · 6 · 8). 6 só ícone→texto dentro de chip ou botão; 12 = padding de linha da lista, cartão do funil, cabeçalho e lateral do painel; 20 só em bolha de duas linhas e em janela. Nada de `p-[13px]`.
- [ ] Mais espaço entre grupos do que dentro do grupo.
- [ ] Tudo alinhado pela mesma margem esquerda.
- [ ] Cartão com 16px de espaço interno (`CARTAO` = `p-4`). **Hub:** o cartão do funil fica em 12px (coluna de 240px, 2 botões por linha).
- [ ] Canto de dentro = canto de fora − espaço interno (cartão `rounded-xl` 12px com `p-4` → elemento interno com canto pequeno, `rounded-md` ou menos).

- [ ] Raios: 6 chip/aba, 8 botão/campo/item de menu, 10 bloco de ícone (`RAIO_MEDIO`; o avatar quadrado de IA/integração é `rounded-[25%]`, D7), 12 cartão/coluna/popover, 16 cartão grande, 20 bolha (`RAIO_BOLHA`), pílula.
- [ ] Linha chave–valor = `LINHA_DADO` (ícone 16 + rótulo 13 cinza + valor 13, linha 32, sem divisor).

## Sombra e movimento
- [ ] Sombra só no que flutua (`SOMBRA_XS` em repouso; `SOMBRA_POP`/`SOMBRA_FLOAT` e `.ramon-drag-lift` só em flutuante; no escuro, camada mais clara + borda).
- [ ] Movimento pelos tokens `--ramon-dur-*`/`--ramon-ease-*`: número muda seco, entrada 100–220 ms com ease-out, reflow 340 ms, saída só opacidade, nada quica, nunca `transition-all` em linha de lista.
- [ ] `prefers-reduced-motion` respeitado (bloco do `_ramon-brand.scss`).
- [ ] Estado vazio: ícone num círculo de 40 + título 14/600 + uma frase 12–13.

## Avatar
- [ ] Pessoa = círculo; IA e integração = quadrado 25%. Iniciais pastel por nome: `AvatarIniciais` (nunca os pares fixos do `Avatar.vue`). Exceção aprovada em 25/12/2026: no cartão do Funil o avatar tem a cor cheia (`forte`). Ícones Lucide com traço 1,75.

## Celular
**Hub:** a equipe usa o hub no PC. No celular só entram as telas escolhidas
(Hoje, Funil em números e aceites do painel dos agentes); estas regras valem para elas.
- [ ] Área de toque de pelo menos 44×44px.
- [ ] Ação principal embaixo, onde o polegar alcança.
- [ ] Campo de texto com 16px (abaixo disso o iPhone dá zoom).
- [ ] Teclado certo por campo (`type="tel"`, `inputmode="numeric"`, `type="email"`).
- [ ] Nenhuma ação que só aparece no hover.
- [ ] Janela que sobe de baixo (bottom sheet), não janela no meio.

## Padrões Astryx (09/12/2026)

Aprovados pelo Eduardo em 09/12/2026 como prática fixa de qualquer PR que mexa em tela.
Origem: seção 7 da análise geral (`..\..\docs\2026-12-09-hub-analise-geral.md`, a partir da
pasta do repo). Antes × depois desenhado: `..\..\docs\mockups\2026-12-09-astryx-ui\index.html`.
As regras acima (texto, botões, vazio) continuam valendo; aqui só o que o Astryx acrescenta.

### Página e título
- [ ] Toda página da Intranet usa a moldura única: margens, largura máxima e cabeçalho iguais. Peça do kit: `PaginaIntranet` (`titulo`, `subtitulo`/`#subtitulo`, `sobrescrito`; `#acoes` = a ação principal, uma só; `#menu` = as secundárias no "⋯"; `#filtros` = período, busca e visão, que não são ação). `largura`: padrao, estreita (título com as ações e conteúdo em 4xl, à esquerda; miolo e faixa de abas na largura padrão, para o título não andar nem as abas mudarem de tamanho entre as abas), cheia, ou quadro (Funil, iframe, mestre-detalhe: cabeçalho de uma linha de 52 com título e abas juntos, miolo de borda a borda sem rolar a página, sem margem negativa). O spec `paginasDaIntranet.spec.js` quebra se uma rota nossa do menu não montar a peça.
- [ ] As abas do item moram num lugar só por item: no cabeçalho da página se todas as telas do item são nossas; na faixa do topo, em todas as telas do item, se alguma é nativa (marca `nativa` no `navIntranet`, decisão `abasNoCabecalho`).
- [ ] Um título por tela, sempre `TEXTO_DESTAQUE` (24). Trocar de aba no mesmo item não muda o título de tamanho nem de lugar.
- [ ] Ação principal à direita do título; secundárias no "⋯"; abas logo abaixo, alinhadas ao título.
- [ ] Aba ativa marcada por cor e trilho, sem mudar o peso da letra (a aba não muda de largura ao clicar).

### Carregando, vazio e erro
- [ ] Toda lista ou painel que busca dados tem os três estados: carregando, vazio e erro.
- [ ] Carregando = esqueleto com a forma do conteúdo, sem empurrar o layout e respeitando `prefers-reduced-motion`.
- [ ] "Nenhum…" só aparece **depois** da resposta. Erro nunca aparece como vazio.
- [ ] Vazio = título específico + o porquê + uma ação. Busca ou filtro sem resultado = ícone de lupa + "Limpar filtros".
- [ ] Erro = aviso com a frase do que falhou + "Tentar de novo".
- [ ] Recarregar mantém a lista na tela, esmaecida. Uma parte que falha não derruba a tela inteira.

### Confirmar ou desfazer
- [ ] Dá para voltar → faz na hora e mostra aviso com "Desfazer", que fica até a pessoa decidir. Peça do kit: `AvisoDesfazer` (`oferecerDesfazer(frase, volta)`; o servidor guarda o que foi apagado, ex.: `RamonLixeira`).
- [ ] Não dá para voltar, ou sai para o cliente ou o público → confirma antes, numa janela que mostra o que vai sair (texto, modelo, destinatário). O botão tem o verbo ("Enviar ao cliente"), o foco abre no "Cancelar".
- [ ] Muda a IA → só grava no botão ("Salvar", "Trocar modelo") e fica no Histórico da IA. Uma regra de salvar por tela; nada de select que grava ao mudar.
- [ ] Excluir e suspender moram no menu "⋯", em vermelho, não expostos em cada linha.
- [ ] Botão que manda algo fica desabilitado enquanto envia e não reenvia no segundo clique.

### Janela e ficha lateral
- [ ] Janela e ficha lateral se declaram janela (`role="dialog"`/`<dialog>`) e têm nome; o foco vai para o título ao abrir e volta ao botão de origem ao fechar.
- [ ] Esc fecha só a camada de cima. Enter nunca dispara a ação vermelha.
- [ ] Ficha de mestre-detalhe (ex.: ficha do lead no Funil) sem fundo escurecido; clicar em outro cartão troca o conteúdo da ficha aberta.
- [ ] Vermelho de botão com contraste de 4,5:1 nos dois temas.

### Uma peça por função
- [ ] Antes de criar chip, menu, item de menu, aba, rótulo, link ou esqueleto, usar a peça do kit (`ui.js`). Peça nova só se nenhuma serve, e aí ela entra no kit, não fica local. Uma de cada (7.4): chip `CHIP` (pílula) ou `CHIP_NEUTRO`/`CHIP_TAG` (20 px); menu `MENU` com `ITEM_MENU`/`ITEM_PERIGO`/`ITEM_MENU_ALTO`; rótulo `ROTULO`; aba `ABA_PAGINA_ALINHADA` numa `FILA_ABAS` (no cabeçalho, `AbasIntranet`); botão secundário `BOTAO_CABECALHO` (32) ou `BOTAO_SEC_28`; link `LINK` (`LINK_AVISO` só dentro de aviso); esqueleto `ESQUELETO` (lista que carrega = `components/EsqueletoLinhas.vue`, com `n`, `avatar`, `acao`, `apoio`); filtro ligado `FiltrosAtivos` (pele `ETIQUETA_FILTRO`). O spec `kitEnxuto.spec.js` barra a volta das peças apagadas e das cópias locais.
- [ ] 2 a 5 modos excludentes = seletor segmentado do kit (`components/Segmentado.vue`: `role="group"` com nome e `aria-pressed` dizendo qual está ligado). Aba é para trocar de conteúdo; segmentado, para ver a mesma coisa de outro jeito (período, visão, grupo, status).
- [ ] Filtro ligado aparece como etiqueta removível.
- [ ] Item selecionado (cartão, linha) muda de cara: fundo + anel. Cartão: `SELECIONADO` (o anel mora num `::before`, então aparece junto com o anel de foco). Linha de tabela: `SELECIONADO_LINHA` (anel em `box-shadow` inset da linha; pseudo-elemento num `<tr>` vira célula a mais e desalinha a tabela), com o filete de risco recuado (`FILETE_CELULA_RECUADO`) para não cobrir o anel. Item de menu indisponível segue focável (`aria-disabled`) e diz o motivo no próprio item, não só no `title`.

### Densidade e hierarquia
- [ ] Muitos itens do mesmo formato = tabela densa com linha que expande, não pilha de cartões idênticos.
- [ ] Detalhe de um item = propriedades em lista + o resto em seções recolhíveis. A mesma informação não aparece duas vezes na tela.
- [ ] Cor de status só para status; metadado não vira etiqueta colorida (no Dossiê, tese · canal · cidade numa linha de texto). O mesmo motivo tem a mesma cor em todo o hub: `TOM_DO_MOTIVO` (`helpers/esteira.js`) manda no número de parados do Funil em números e no Risco de esfriar do painel do lead (risco = lead parado = âmbar). **Exceção (Eduardo, 25/12):** no cartão do Funil, passar do limite de dias da etapa é ruby (dias, filete e pílula) e âmbar fica para o próximo passo vencido; o mesmo tom em outra peça sai de `TOM`/`FILETE`/`PONTO`/`TEXTO_TOM` do kit.
- [ ] Pessoa identificada por cor neutra ou iniciais, nunca com uma cor que já signifique status (ex.: vermelho de "vencida"). Agenda: `AvatarIniciais` de 16 e o primeiro nome em cinza.
- [ ] Um botão cheio por tela: no Hoje é o "Abrir conversa" (sem ninguém na fila, o "Abrir o Funil"); "Feito" e o lembrete são contorno cinza, "Chegou" e "Pôr na fila de hoje" são `faded` azul, "Aprovar todas" é `faded slate`.
- [ ] Tipo de trabalho do dia (Hoje) tem cor própria: `.ramon-grupo-responder` vermelho, `-retomar` amarelo, `-reuniao` azul, `-decisao` roxo (`-peca` verde-azulado na linha de peças). Bloco tingido (`.ramon-bloco`) e ícone de cor cheia (`IconeDoGrupo`) usam a mesma cor em todos os lugares da tela. Exceção aprovada pelo Eduardo em 25/12/2026 ("mais visual, mais cores"), assim como a lista "Depois" em cartões, com o ícone do tipo em cada um.
- [ ] Tipo de compromisso (Agenda): as mesmas cores do Hoje só no ícone do cartão (`TIPOS`, `helpers/agenda.js`): reunião azul, follow-up amarelo; Google e feito, cinza. O que venceu em outro dia vai para a faixa do topo, nunca para dentro de Hoje. Aprovado pelo Eduardo em 26/12/2026.
- [ ] Assunto sem tipo próprio: `IconeCheio` com `.ramon-cor-*`, cor só no ícone e sempre com o nome escrito ao lado. Configurações tem uma cor por grupo (atendimento azul, IA roxo, funil âmbar, equipe verde-azulado); Conexões, uma por sistema, cinza quando não ligada; Funil em números e Visão geral da IA, uma por quadro. Número zero fica apagado (`text-n-slate-10`). Aprovado pelo Eduardo em 26/12/2026.
- [ ] Família de tese (tela Teses) tem cor própria: `.ramon-tese-incapacidade` azul, `-familia` rosa, `-aposentadoria` roxo, `-trabalho` âmbar, `-outras` cinza; fase do roteiro também (`.ramon-fase-*`: começo roxo, o que aconteceu azul, com o INSS âmbar, qualificado verde-azulado). Exceção aprovada pelo Eduardo em 25/12/2026: cor de assunto, não de status, sempre com o nome escrito ao lado.
- [ ] Prévia "Assim o cliente recebe" (tela Teses): topo e fundo nas cores do WhatsApp (`.ramon-previa-*`), nos dois temas; as bolhas são as do kit. Exceção aprovada em 25/12/2026.
- [ ] Nada de texto esmaecido por transparência; usar o cinza da escala.

### Teclado, foco e leitor de tela
- [ ] Anel de foco visível (2 px com afastamento) em tudo que é clicável.
- [ ] O que abre com clique abre com Enter/Espaço (nada de `<div @click>` sem papel de botão).
- [ ] Botão só de ícone tem nome (`aria-label`) e dica no mouse **e** no foco.
- [ ] Abas se anunciam como abas; caixinha de seleção e campo têm nome visível (placeholder não é rótulo).
- [ ] Atalho de tela aparece: tecla impressa no botão e seção "Hub" na lista de atalhos. Atalho não age por trás de janela aberta.

### Ctrl+K, temas e celular
- [ ] Tela nova da Intranet entra no Ctrl+K pela lista de abas por papel.
- [ ] Superfícies em degraus: fundo → painel → cartão → janela, cada camada mais clara no escuro. Menu e abas ficam no fundo da página.
- [ ] Conteúdo embutido (Metabase, iframe) segue o tema do hub.
- [ ] No celular, nada de dica de teclado; alvo de toque grande (seção Celular).

### Números
- [ ] Todo número tem rótulo; o principal em 24 com algarismos alinhados (`font-mono`, `tabular-nums`).
- [ ] Número de resumo leva ao detalhe: o cartão é link para a lista já filtrada.
- [ ] Conta que a pessoa confere (Extrato) aparece montada na ordem de leitura (Soma → × Fator → … → Total).

## Decisões do visual LiderHub (D1–D24)

| # | Decisão | Valor que vale | Origem |
|---|---|---|---|
| D1 | Bolha enviada | **verde** WhatsApp (#D9FDD3 / #005C4B) | ★ mockup |
| D2 | Cores de fundo | **as de hoje, claro e escuro** (sem variante) | Eduardo, 06/12 |
| D3 | Fonte | **Geist** (+ Geist Mono), carregada como **variável** `wght@100..900` | ★ mockup |
| D4 | Painel do lead | **híbrido**: ETAPA e VALOR grandes (40) lado a lado + linhas de 32 em ATENDIMENTO e CASO | ★ mockup |
| D5 | Ícone da etapa | **bolinha** na cor da etapa (chip neutro) | ★ mockup |
| D6 | Barra de progresso do cartão | documentos recebidos, em **teal** | Eduardo, 25/12 |
| D7 | Avatar | **redondo** = pessoa; quadrado-arredondado 25% = IA e integrações | ★ mockup |
| D8 | Cor única da IA | **petróleo** #0B5560 / #0E6B73, robô #5EEAD4; só na identidade da IA | ★ mockup |
| D9 | Bolha recebida | **branca com borda** (#FFF + #E8E8E8 / #222 + #2C2C2C) | ★ mockup |
| D10 | Forma da bolha | **LiderHub**: raio 20, sem rabicho, hora fora, seguidas a 4 px | ★ mockup |
| D11 | Números | **Geist Mono** só no número (horas, contadores, valores, identificadores), `tabular-nums`; no Funil (cartão, topo da coluna e filas) e no Hoje, Geist com `tabular-nums` | ★ mockup · Eduardo, 25/12 |
| D12 | Selo de não lidas | **verde translúcido**, número #006B57 (claro) / #25D366 (escuro) | ★ mockup |
| D13 | Conversa selecionada | **fundo** `bg-n-alpha-2`, sem filete | ★ mockup |
| D14 | Status no topo da lista | **chips com número** (backend novo, seção 10.1) | Eduardo, 06/12 |
| D15 | Contador do menu | **número simples**; ativo em 600 | ★ mockup |
| D16 | Largura do painel | **340 fixo**, com e sem lead | ★ mockup |
| D17 | "Quem atende" | **linha** Atendente em ATENDIMENTO (sai a faixa) | ★ mockup |
| D18 | Etapa no cabeçalho | **com** seletor "Etapa ⌄" + "›" que respeita os gates | ★ mockup |
| D19 | Arrastar no funil | **levantar** (2° + `--rh-shadow-drag`, vaga de origem aberta) | ★ mockup |
| D20 | Topo da coluna | cor da etapa; quantidade, total em reais (Soma ou Ponderado) e **conversão** ("% avançam"); sem rodapé | Eduardo, 25/12 |
| D21 | Avatar de iniciais | **pastel** por hash do nome (12 matizes, translúcido); **cor cheia** no cartão do Funil | ★ mockup · Eduardo, 25/12 |
| D22 | Identidade do painel | **compacta**: avatar 40 à esquerda, nome 14/600 | Eduardo, 06/12 |
| D23 | Abas fora da fase | **desabilitadas** no lugar (opacidade .4, `aria-disabled`, tooltip) | Eduardo, 06/12 |
| D24 | Menu de Conversas com o painel aberto | **botão** ghost 28 `panel-left` que recolhe e reabre (lembrado por usuário) | Eduardo, 06/12 |

As decisões não viram chave de configuração; rever uma ★ é decisão nova, com print.
