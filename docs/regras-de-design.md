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
- [ ] Significado fixo: ruby = perigo/risco, amber = atenção, teal = ganho. Botão de excluir é vermelho; "manter" é neutro. **Hub:** verde do WhatsApp (`TOM.verde`) só no que imita o WhatsApp: bolha enviada, contador de não lidas e o botão "Nova conversa" da Equipe (09/11/2026).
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
- [ ] Pessoa = círculo; IA e integração = quadrado 25%. Iniciais pastel por nome: `AvatarIniciais` (nunca os pares fixos do `Avatar.vue`). Ícones Lucide com traço 1,75.

## Celular
**Hub:** a equipe usa o hub no PC. No celular só entram as telas escolhidas
(dashboard, Centro de Comando e aceites do painel dos agentes); estas regras valem para elas.
- [ ] Área de toque de pelo menos 44×44px.
- [ ] Ação principal embaixo, onde o polegar alcança.
- [ ] Campo de texto com 16px (abaixo disso o iPhone dá zoom).
- [ ] Teclado certo por campo (`type="tel"`, `inputmode="numeric"`, `type="email"`).
- [ ] Nenhuma ação que só aparece no hover.
- [ ] Janela que sobe de baixo (bottom sheet), não janela no meio.

## Decisões do visual LiderHub (D1–D24)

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

As decisões não viram chave de configuração; rever uma ★ é decisão nova, com print.
