// Kit visual das telas da frente LiderHub e do painel do lead (padrão único,
// 03/10/2026). Botão = components-next Button; o resto (cartão, campo, aba,
// chip, escala de texto, raios, sombras) vem daqui — nunca classe à mão.
// Regras de design (checklist conferido em cada tela): docs/regras-de-design.md

// Cartão: um estilo só. Dentro de cartão não há cartão — vira SECAO.
// 16px de espaço interno (regra de design). Exceção: cartão do funil fica
// !p-3 (coluna de 240px, 2 botões compactos por linha).
export const CARTAO = 'rounded-xl border border-n-weak bg-n-solid-1 p-4';
// Cartão de status: CARTAO + filete colorido à esquerda (somar a cor da borda).
export const CARTAO_STATUS = `${CARTAO} border-l-4`;
export const FILETE = {
  blue: 'border-l-n-blue-9',
  teal: 'border-l-n-teal-9',
  amber: 'border-l-n-amber-9',
  ruby: 'border-l-n-ruby-9',
};
export const SECAO = 'border-t border-n-weak pt-3';
// Sobrescrito de seção ("ANDAMENTO", "CASO"...); SOBRESCRITO = sem a cor.
export const SOBRESCRITO =
  'text-[11px] leading-4 font-semibold uppercase tracking-[0.06em]';
export const TITULO = `${SOBRESCRITO} text-n-slate-10`;

// Campos nativos (input/select/textarea): mesma pele do Input do components-next.
// reset-base tira o input do CSS global (_base.scss: h-10 + mb-4); mb-0 vence
// o seletor de elemento do select/textarea (margem local: !mb-3).
// color-scheme escuro no tema escuro: ícone de calendário/relógio dos campos
// de data visível (o nativo vem preto).
export const CAMPO =
  'reset-base block w-full mb-0 h-8 rounded-lg border-0 bg-n-alpha-black2 px-3 text-sm text-n-slate-12 outline outline-1 -outline-offset-1 outline-n-weak hover:outline-n-slate-6 focus:outline-n-brand placeholder:text-n-slate-10 disabled:cursor-not-allowed disabled:opacity-50 dark:[color-scheme:dark]';
// select: a seta do CSS global fica à direita, dentro do padding; py-0 anula o
// py-2 global (senão o texto corta no h-8).
export const SELECT = `${CAMPO} py-0 pr-8`;
export const TEXTAREA = `${CAMPO} h-auto py-2`;
export const ARQUIVO = `${CAMPO} h-auto py-1.5 text-xs file:me-2 file:rounded-md file:border-0 file:bg-n-alpha-2 file:px-2 file:py-0.5 file:text-n-slate-12`;
// Campo largo dos campos rotulados do Resumo (Etapa, Valor, Caso...): a
// mesma pele do CAMPO, mais alto.
export const CAMPO_GRANDE = `${CAMPO} !h-10`;
// Rótulo de campo (um só, 7.4): 12/500 em slate-11, 6 acima do controle. Nunca a cor do
// placeholder (slate-10): o rótulo é o nome do campo, o placeholder é só exemplo.
export const ROTULO =
  'flex flex-col gap-1.5 text-xs font-medium text-n-slate-11';

// Aba (uma só, 7.4): a da página da Intranet, em toda tela, sublinhado slate-12. 7.1 (Padrões Astryx): a ativa
// se marca por cor e trilho, sem mudar o peso (o 500 fica na base), e a aba não alarga ao clicar.
// ABA_PAGINA (base) fica mais abaixo, depois do FOCO_ANEL.
export const ABA_PAGINA_ATIVA = 'border-n-slate-12 text-n-slate-12';
export const ABA_PAGINA_INATIVA =
  'border-transparent text-n-slate-11 hover:text-n-slate-12';

// Chip/etiqueta: fundo SEMPRE translúcido. Etapa usa .ramon-stage-pill.
export const CHIP =
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium';
// Texto do status com 4,5:1 sobre a tinta (prompt 5.4: teal #0F766E, amber
// #92400E, ruby #B4232F; escuro #2DD4BF/#FBBF24/#FF8A8F).
export const TOM = {
  slate: 'bg-n-slate-9/10 text-n-slate-11',
  blue: 'bg-n-blue-9/10 dark:bg-n-blue-9/[0.16] text-n-blue-11',
  teal: 'bg-n-teal-9/15 text-[rgb(var(--ramon-sucesso-texto))]',
  amber: 'bg-n-amber-9/15 text-[rgb(var(--ramon-atencao-texto))]',
  ruby: 'bg-n-ruby-9/10 text-[rgb(var(--ramon-perigo-texto))]',
  iris: 'bg-n-iris-9/15 text-n-iris-11',
  // Roxo de "espera a sua decisão": o iris do tema é azulado e se confunde com o blue.
  violeta: 'bg-[#8B5CF6]/15 text-[#6D28D9] dark:text-[#C4B5FD]',
  // Verde do WhatsApp: só no que imita o WhatsApp (não lida, Nova conversa).
  verde:
    'bg-[rgb(var(--ramon-nao-lida)/0.16)] text-[rgb(var(--ramon-nao-lida-texto))]',
};
// O mesmo tom em outras peças (7.5, uma cor por motivo): bolinha de status (PONTO) e texto solto,
// como o número de um cartão (TEXTO_TOM, o texto escurecido do TOM). Classes literais (Tailwind).
export const PONTO = {
  slate: 'bg-n-slate-9',
  blue: 'bg-n-blue-9',
  teal: 'bg-n-teal-9',
  amber: 'bg-n-amber-9',
  ruby: 'bg-n-ruby-9',
};
export const TEXTO_TOM = {
  slate: 'text-n-slate-12',
  teal: 'text-[rgb(var(--ramon-sucesso-texto))]',
  amber: 'text-[rgb(var(--ramon-atencao-texto))]',
  ruby: 'text-[rgb(var(--ramon-perigo-texto))]',
};
// Item feito (tarefa concluída, compromisso passado): o cinza da escala, nunca opacity (7.5).
export const textoFeito = feito =>
  feito ? 'text-n-slate-10' : 'text-n-slate-12';
// Aviso em bloco (dentro ou fora de cartão): fundo translúcido, sem borda.
export const AVISO = 'rounded-lg px-3 py-2 text-xs';

// Linha clicável de lista (documento, opção de menu).
// Linha que não é clicável (compromisso do Google, tarefa feita na Agenda): o desenho da LINHA, sem hover.
// Foco por teclado (7.6, Padrões Astryx): contorno de 2 px afastado 2 px, azul 9 no claro e
// azul 11 no escuro (--ramon-foco). É o mesmo da regra global do _ramon-brand.scss; aqui por
// extenso para valer também em div/span com tabindex e vencer o outline-transparent do Button.
export const FOCO_ANEL =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ramon-foco))]';
// O mesmo anel por dentro: peça encostada na borda de um contêiner que rola (aba da página,
// linha da lista, segmento), onde o afastamento para fora seria cortado.
export const FOCO_ANEL_DENTRO = `${FOCO_ANEL} focus-visible:!outline-offset-[-2px]`;
// Celular (7.9): abaixo da largura de tablet, alvo de toque de 44 px (seção Celular das regras).
export const TOQUE_CELULAR = 'max-md:min-h-11 max-md:min-w-11';

export const LINHA_FIXA = 'w-full rounded-lg px-2 py-1.5 text-left text-sm';
export const LINHA = `${LINHA_FIXA} hover:bg-n-alpha-2 disabled:cursor-not-allowed disabled:opacity-60 ${FOCO_ANEL_DENTRO}`;

// Botão xs compacto (ações rápidas do card do funil): cabe 2 por linha na
// célula das raias (240px) como cabia antes.
export const BOTAO_COMPACTO = '!gap-1 !px-1.5';

// Tecla de atalho dentro de botão (Esteira, fila do Centro): herda a cor do
// botão, então serve no primário e no secundário.
export const ATALHO =
  'rounded border border-current px-1 font-mono text-[11px] leading-4';

// Janela (modal): casca única. JANELA é a caixa, largura-base w-80 (form
// maior: !w-96). Janela nova = componente `components/Janela.vue` (<dialog>
// nativo: Esc só na camada de cima, clicar fora não fecha) ou `ConfirmModal`.
// FUNDO_JANELA (div escura, clique = cancelar) fica só nas janelas antigas.
export const FUNDO_JANELA =
  'fixed inset-0 z-50 flex items-center justify-center bg-modal-backdrop-light dark:bg-modal-backdrop-dark';
export const JANELA =
  'w-80 max-w-[92vw] max-h-[90vh] overflow-y-auto rounded-xl border border-n-weak bg-n-solid-2 p-5 shadow-xl';
export const TITULO_JANELA = 'mb-3 text-base font-medium text-n-slate-12';
// Rodapé da janela: secundário à esquerda do primário, alinhados à direita.
export const RODAPE_JANELA = 'mt-4 flex justify-end gap-2';
// Botão destrutivo da janela (GL-19): o ruby-9 do Button dá 3,9:1 com o
// branco; o token do kit dá 5,4:1 (hover 6,5:1) nos dois temas.
export const BOTAO_PERIGO =
  '!bg-[rgb(var(--ramon-perigo-botao))] hover:enabled:!bg-[rgb(var(--ramon-perigo-botao-hover))] focus-visible:!bg-[rgb(var(--ramon-perigo-botao-hover))]';

// ===== LiderHub (07/12/2026, prompt 5.7–5.9) =====
// Escala de texto (tamanho/entrelinha). Peso (medium/semibold) quem usa escolhe,
// menos TEXTO_TITULO e TEXTO_DESTAQUE, que já vêm em 600 (16 e 24 só existem em 600); 700 não se usa. Número = font-mono tabular-nums.
export const TEXTO_META = 'text-xs leading-4';
export const TEXTO_UI = 'text-[13px] leading-5';
export const TEXTO_NOME = 'text-sm leading-5';
export const TEXTO_CORPO = 'text-sm leading-[22px]'; // corpo da bolha
export const TEXTO_TITULO = 'text-base leading-6 font-semibold';
export const TEXTO_DESTAQUE =
  'text-2xl leading-8 font-semibold tracking-[-0.01em]';
// Número principal de um Stat (Padrões Astryx, "Números"): 24, algarismos da
// mesma largura; o rótulo vai embaixo, em TEXTO_UI cinza.
export const NUMERO_DESTAQUE = `${TEXTO_DESTAQUE} font-mono tabular-nums`;
// "O que sai" dentro da janela de confirmação (texto da macro, resposta do
// comentário, resumo do ZapSign): filete à esquerda, 13/20, quebra como digitado.
export const CITACAO = `m-0 whitespace-pre-line border-s-2 border-n-weak ps-3 text-n-slate-12 ${TEXTO_UI}`;
// Título de cartão do painel do lead (Resumo da IA, Documentos): 13/20 600.
export const TITULO_CARTAO = `${TEXTO_UI} font-semibold text-n-slate-12`;

// Raios fora do Tailwind padrão (6 rounded-md, 8 rounded-lg, 12 rounded-xl,
// 16 rounded-2xl, pílula rounded-full são direto).
export const RAIO_MEDIO = 'rounded-[10px]';
export const RAIO_BOLHA = 'rounded-[20px]';

// Bolhas do fio (D1/D9): enviada no verde do WhatsApp; recebida branca com borda (fora da Equipe).
export const BOLHA_ENVIADA = 'bg-[rgb(var(--ramon-enviada))] text-n-slate-12';
export const BOLHA_RECEBIDA =
  'bg-[rgb(var(--ramon-recebida))] border border-[rgb(var(--ramon-recebida-borda))] text-n-slate-12';

// Pílula do separador de dia do fio e da "não lidas" (a cor do texto vai junto, por quem usa).
export const PILULA_DIA =
  'inline-flex items-center h-6 px-2.5 rounded-full bg-n-sunken text-xs font-medium';

// Primeira linha do rastro da IA no fio (RamonEvent); o P17 estende com os tipos de tool.
export const EVENTO_IA =
  'inline-flex min-h-5 max-w-full items-center justify-center gap-1.5 text-center text-xs leading-4 text-n-slate-11';

// Rastro da IA (P17): a linha soma mt-3 ao EVENTO_IA (só o rastro; o container da atividade já tem mb-3).
// mb-0: o `p {}` global do _base.scss põe margin-bottom 8 e empurrava o cartão para 24.
export const RASTRO_LINHA = `${EVENTO_IA} mt-3 mb-0`;
export const RASTRO_CHECK =
  'i-lucide-check size-3 shrink-0 text-[rgb(var(--ramon-ia-check))]';
export const RASTRO_SPINNER =
  'size-3 shrink-0 rounded-full border-2 border-solid border-n-sunken border-t-n-brand animate-spin [animation-duration:var(--ramon-spin)]';
// O CartaoProcesso do fio já põe w-full max-w-[440px] mx-auto; aqui só a margem vertical.
export const RASTRO_CARTAO = 'mt-4 mb-1';

// Entrada do fio e da bolha recém-nascida (@keyframes ramon-fade em _ramon-brand.scss); parado em reduced motion.
export const FADE_ENTRADA =
  'motion-safe:animate-[ramon-fade_var(--ramon-dur-xs)_var(--ramon-ease-out)]';

// Anel de foco do item ativo (cartão do j/k, busca da lista). O azul e o halo vêm do token
// --ramon-foco (azul 9 no claro, azul 11 no escuro), não de rgba escrito à mão.
export const ANEL =
  'ring-[1.5px] ring-[rgb(var(--ramon-foco))] shadow-[0_0_0_4px_rgb(var(--ramon-foco)/0.18)] dark:shadow-[0_0_0_4px_rgb(var(--ramon-foco)/0.25)]';
// O mesmo anel (mesmos valores) quando o foco está DENTRO do campo (busca da lista). Escrito por extenso:
// o Tailwind só gera classe que aparece literal no código.
export const ANEL_DENTRO =
  'focus-within:ring-[1.5px] focus-within:ring-[rgb(var(--ramon-foco))] focus-within:shadow-[0_0_0_4px_rgb(var(--ramon-foco)/0.18)] dark:focus-within:shadow-[0_0_0_4px_rgb(var(--ramon-foco)/0.25)]';
// Item selecionado (cartão do lote no Funil), 7.4: fundo azul translúcido + anel de 2 px por
// dentro, a 50%. O anel mora num ::before (relative + inset-0): não briga com o outline do foco
// (FOCO_ANEL) nem com a sombra/filete/ANEL do cartão. O fundo vai NO LUGAR do fundo de repouso.
export const SELECIONADO =
  "relative bg-n-blue-9/[0.08] dark:bg-n-blue-9/[0.16] before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:shadow-[inset_0_0_0_2px_rgb(var(--ramon-foco)/0.5)] before:content-['']";
// O mesmo, na linha de tabela (<tr>): pseudo-elemento num <tr> vira célula anônima e desalinha a
// tabela (smoke 10/12), então o anel é box-shadow inset da própria linha. O foco da linha é
// outline e soma; o filete de risco da 1ª <td> recua (FILETE_CELULA_RECUADO). Sem o hover cinza.
export const SELECIONADO_LINHA =
  'bg-n-blue-9/[0.08] dark:bg-n-blue-9/[0.16] shadow-[inset_0_0_0_2px_rgb(var(--ramon-foco)/0.5)]';

// Link no meio do texto: cor e sublinhado (regra "Link com cor e sublinhado") + anel de foco. Depois de FOCO_ANEL.
export const LINK = `rounded-sm text-n-blue-11 underline underline-offset-2 ${FOCO_ANEL}`;
// Link de ação dentro de aviso ("Tentar de novo"): sublinha só no hover, como o mockup (exceção
// registrada em docs/regras-de-design.md). p-0: o _base.scss dá padding a todo <button>.
export const LINK_AVISO = `rounded-sm p-0 font-medium text-n-blue-11 hover:underline ${FOCO_ANEL}`;
// Cartão que é link (Padrões Astryx, "Números": o cartão leva à tela): CARTAO + hover + anel de foco. Depois de FOCO_ANEL.
export const CARTAO_LINK = `${CARTAO} flex h-full items-start gap-3 text-n-slate-12 hover:border-n-strong hover:bg-n-alpha-1 ${FOCO_ANEL}`;

// Aba da página da Intranet (declarada aqui por causa do FOCO_ANEL, acima). Duas peles, um
// desenho: ABA_PAGINA na faixa do topo (recuo de 10); ABA_PAGINA_ALINHADA sem recuo, numa fila
// com gap-5, para o texto da 1ª aba cair na linha do título (PaginaIntranet, Meus × Sistema das
// Automações, Execuções). Somar ABA_PAGINA_ATIVA ou ABA_PAGINA_INATIVA.
export const ABA_PAGINA_ALINHADA = `-mb-px flex min-h-9 items-center gap-1.5 self-stretch whitespace-nowrap border-b-2 border-solid text-[13px] font-medium leading-5 ${FOCO_ANEL_DENTRO}`;
export const ABA_PAGINA = `${ABA_PAGINA_ALINHADA} px-2.5`;
// Fila de abas dentro da tela (Meus × Sistema, Execuções, simulador, Skills, Playbooks): a
// ABA_PAGINA_ALINHADA (36 de altura mínima) com o trilho embaixo, o mesmo desenho das abas do
// cabeçalho da página. Uma aba só no hub (7.4); 2 a 5 modos da mesma lista = SEGMENTADO.
// overflow-y-hidden: só overflow-x-auto deixa o y em auto, e 1 px a mais de altura punha uma barra
// vertical ao lado da última aba (hotfix do #458). AbasIntranet usa esta fila no cabeçalho da página.
export const FILA_ABAS =
  'flex shrink-0 items-stretch gap-5 overflow-x-auto overflow-y-hidden border-b border-n-weak';

// Barra de ícones do painel do lead (48): aba 32, ativa rebaixada, "fora" apagada
// no lugar (aria-disabled, sem hover). Depois de FOCO_ANEL (template string).
export const NAV_ICONE = `relative grid size-8 shrink-0 place-items-center rounded-lg ${FOCO_ANEL}`;
export const NAV_ICONE_ATIVO = 'bg-n-sunken text-n-slate-12';
export const NAV_ICONE_INATIVO = 'text-n-slate-10 hover:bg-n-hover';
export const NAV_ICONE_FORA = 'cursor-default text-n-slate-10 opacity-40';

// Menu lateral (Conversas e Intranet): item, ícone, título de grupo, contador.
// Vêm DEPOIS de FOCO_ANEL (template string avalia na carga do módulo).
const CONTADOR_MENU =
  'font-mono text-xs font-medium leading-4 tabular-nums text-n-slate-10';
export const ITEM_LATERAL = `group flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-[13px] font-medium leading-5 ${FOCO_ANEL}`;
export const ITEM_LATERAL_INATIVO = 'text-n-slate-11 hover:bg-n-hover';
export const ITEM_LATERAL_ATIVO = 'active bg-n-alpha-2 text-n-slate-12';
export const ICONE_LATERAL =
  'grid size-4 shrink-0 place-content-center text-n-slate-10 group-[.active]:text-n-slate-12';
export const TITULO_GRUPO_LATERAL = `mt-4 mb-1 flex h-6 w-full min-w-0 items-center gap-1 rounded-md px-2 text-xs font-medium leading-4 text-n-slate-10 ${FOCO_ANEL_DENTRO}`;
// Chevron do título recolhível (gira -rotate-90 quando recolhido).
export const CHEVRON_GRUPO =
  'i-lucide-chevron-down size-3 shrink-0 transition-transform duration-100';
// Monograma do time no lugar do ícone (mockup .mi-mono: 16 de largura, 10/16 semibold).
export const MONOGRAMA_LATERAL =
  'w-4 text-center text-[10px] font-semibold leading-4 text-n-slate-10';
// Atalho só do celular (rail oculto): Conversas/Intranet/sino no topo do menu.
export const ATALHO_CELULAR = `md:hidden flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg text-n-slate-11 border border-n-weak hover:bg-n-hover ${FOCO_ANEL}`;
export const CONTADOR_LATERAL = `${CONTADOR_MENU} shrink-0 group-[.active]:font-semibold group-[.active]:text-n-slate-12`;

// Trilho de mundos (WorldRail): rótulo de grupo e botão de atalho/"+".
export const ROTULO_TRILHO =
  'mt-2 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em] text-n-slate-11';
export const BOTAO_TRILHO = `flex h-10 w-14 items-center justify-center rounded-xl text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12 ${FOCO_ANEL}`;

// Sombras: XS = cartão em repouso; POP = menu/popover; FLOAT = flutuante;
// COMPOSER = moldura da caixa de resposta (P07) e do Assistente (P18).
// Arraste: só na .ramon-drag-lift (vuedraggable recebe nome de classe).
export const SOMBRA_XS =
  'shadow-[0_1px_2px_rgba(16,24,40,.05)] dark:shadow-none';
export const SOMBRA_POP =
  'shadow-[0_8px_24px_rgba(16,24,40,.10),0_0_0_1px_rgba(0,0,0,.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,.50),0_0_0_1px_rgba(255,255,255,.06)]';
export const SOMBRA_FLOAT =
  'shadow-[0_16px_40px_rgba(16,24,40,.14)] dark:shadow-[0_16px_40px_rgba(0,0,0,.60),0_0_0_1px_rgba(255,255,255,.08)]';
export const SOMBRA_COMPOSER =
  'shadow-[0_2px_8px_rgba(16,24,40,.04)] dark:shadow-none';

// Automações (P16). Chip de 20 px (neutro = + bg-n-sunken text-n-slate-11).
export const CHIP_20 =
  'inline-flex h-5 shrink-0 items-center gap-[5px] whitespace-nowrap rounded-md px-1.5 text-xs font-medium';
// Chip neutro (bg-n-sunken): "vN", Rascunho, Só admin, Só leitura, caixas.
export const CHIP_NEUTRO = `${CHIP_20} bg-n-sunken text-n-slate-11`;
// Etiqueta com a cor do banco (--stage em style) + bolinha .ramon-stage-dot: o .tag do mockup (painel do lead).
export const CHIP_TAG = `ramon-stage-pill ${CHIP_20}`;
// Filtro ligado como etiqueta removível ("Quem: Ana ✕"): Funil (FilterChips) e listas com filtro em
// select (FiltrosAtivos).
export const ETIQUETA_FILTRO = `${CHIP_NEUTRO} !gap-1 !ps-1.5 !pe-0.5`;
// Item de menu (um só, 7.4), em todo menu suspenso e "⋯"; ITEM_PERIGO = o "Excluir". Canto 8
// (o menu é 12 com p-1). Indisponível (disabled ou aria-disabled, que segue focável para o
// teclado ler o motivo): cinza da escala, sem hover.
const ITEM_COMUM = `flex w-full gap-2 rounded-lg px-2 text-left ${TEXTO_UI} hover:bg-n-hover disabled:cursor-not-allowed disabled:text-n-slate-10 disabled:hover:bg-transparent aria-disabled:cursor-not-allowed aria-disabled:text-n-slate-10 aria-disabled:hover:bg-transparent ${FOCO_ANEL_DENTRO}`;
// min-h + py: o nome longo quebra a linha em vez de ser cortado (Testar com caso).
const ITEM_BASE = `${ITEM_COMUM} min-h-8 items-center py-1.5`;
export const ITEM_MENU = `${ITEM_BASE} text-n-slate-12`;
export const ITEM_PERIGO = `${ITEM_BASE} text-[rgb(var(--ramon-perigo-texto))]`;
// O mesmo item em duas linhas (título + explicação): menu da IA, macros, item com o motivo de estar indisponível.
export const ITEM_MENU_ALTO = `${ITEM_COMUM} min-h-11 items-start py-1.5 text-n-slate-12`;
// Linha alta do menu da IA sem as 3 opções (Assumir, Devolver, Perfil): centrada.
export const ITEM_MENU_ALTO_CENTRO = `${ITEM_COMUM} min-h-11 items-center py-1.5 text-n-slate-12`;
// Botão só de ícone de 28 numa linha de tabela (subir, descer, renomear, ⋯); quem usa põe aria-label e title.
export const BOTAO_ICONE = `grid size-7 place-items-center rounded-md text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12 disabled:cursor-not-allowed disabled:opacity-50 ${FOCO_ANEL}`;
// "+" redondo do quadro de automações (no meio do conector e no fim do passo).
export const BOTAO_MAIS = `grid size-6 place-items-center rounded-full border border-n-weak bg-n-surface-2 text-n-slate-11 hover:border-n-strong hover:text-n-slate-12 ${FOCO_ANEL}`;
// Campo com erro de validação: o contorno vira perigo.
export const ERRO_CAMPO = '!outline-[rgb(var(--ramon-perigo-texto))]';
// Texto que diz o que corrigir num campo com erro (vai junto da borda ERRO_CAMPO: erro nunca só pela cor).
export const TEXTO_ERRO =
  'm-0 text-xs leading-4 text-[rgb(var(--ramon-perigo-texto))]';
// Ajuda sob o campo.
export const AJUDA_CAMPO = 'text-xs font-normal leading-4 text-n-slate-10';
// Nó com erro selecionado: o erro vence o azul.
export const ANEL_PERIGO =
  'shadow-[0_0_0_4px_rgba(229,72,77,.12)] dark:shadow-[0_0_0_4px_rgba(229,72,77,.18)]';

// Linha chave–valor: seções ATENDIMENTO/CASO do painel do lead e painel de
// cliente ADVBOX. Valor vazio por extenso em text-n-slate-10 (sem "—").
const LINHA_DADO_BASE =
  'mx-1 grid w-[calc(100%-8px)] grid-cols-[16px_88px_minmax(0,1fr)_auto] gap-x-2 rounded-md px-2 text-[13px] leading-5';
export const LINHA_DADO = `${LINHA_DADO_BASE} h-8 items-center`;
// Linha "alta" (Etiquetas): cresce com o valor, que quebra.
export const LINHA_DADO_ALTA = `${LINHA_DADO_BASE} h-auto min-h-8 items-start py-1.5`;
// Título recolhível de seção do painel do lead (ATENDIMENTO, CASO).
export const SECAO_TITULO = `${SOBRESCRITO} mt-6 flex h-7 w-full items-center gap-1 rounded-md px-3 text-n-slate-10 hover:text-n-slate-11 ${FOCO_ANEL_DENTRO}`;
export const ICONE_DADO = 'size-4 text-n-slate-10';
export const ROTULO_DADO = 'truncate text-n-slate-11';
const VALOR_BASE = 'flex min-w-0 items-center gap-1.5 overflow-hidden';
export const VALOR_DADO = `${VALOR_BASE} whitespace-nowrap`;
export const VALOR_DADO_ALTO = `${VALOR_BASE} flex-wrap gap-y-1 whitespace-normal`;
// Campo nativo (input/select) transparente dentro do valor de uma LinhaDado. Tira a pele global
// do _base.scss: reset-base (input), bg-none (seta do select), !outline-none (outline do field-base,
// que o :focus/:hover do select pintaria), [font-size:inherit] (text-sm do select); o anel é da linha
// (has-[:focus-visible]).
export const CONTROLE_NU =
  'reset-base min-w-0 flex-1 appearance-none truncate border-0 bg-transparent bg-none p-0 !m-0 !h-auto text-inherit [font-size:inherit] !outline-none';

// Controle de 40 de ETAPA/VALOR do painel do lead (D4). Sobrescrito do controle = TITULO + mb-1.5.
export const CONTROLE_40 = `flex h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-solid border-n-weak bg-n-alpha-black2 px-2.5 text-left text-[13px] font-medium text-n-slate-12 hover:border-n-strong ${FOCO_ANEL_DENTRO}`;

// Avatar da IA: forma e cor do quadrado; tamanho e robô (i-lucide-bot) por
// quem usa. Usado por AvatarIniciais tipo="ia", sino/notificações e Assistente.
export const AVATAR_IA =
  'rounded-[25%] bg-n-ia text-[rgb(var(--ramon-ia-robo))]';

// Selo de não lidas (D12): verde translúcido do WhatsApp.
export const SELO_NAO_LIDA = `${TOM.verde} inline-grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full px-[5px] font-mono text-[11px] font-semibold leading-none tabular-nums`;

// Segmentado (Minhas / Não atribuídas / Todas): trilho cinza com o ativo em
// superfície. O P12 (funil) importa daqui; na lista o botão ganha ainda
// `min-w-0 flex-auto justify-center gap-1.5 px-2`.
export const SEGMENTADO = 'flex h-8 gap-0.5 rounded-lg bg-n-sunken p-0.5';
export const SEGMENTADO_BOTAO =
  'inline-flex items-center rounded-md text-[13px] leading-5 font-medium text-n-slate-11 hover:text-n-slate-12';
export const SEGMENTADO_ATIVO =
  'bg-n-surface-1 dark:bg-n-alpha-2 font-semibold text-n-slate-12';
// Seletor segmentado novo = componente `components/Segmentado.vue` (role="group" + aria-pressed).
// Caixa de resposta (6.1.7, P07). Ghost 28 com NextButton ghost slate sm;
// botão de 28 com NextButton blue sm; ação com rótulo (ícone no slot #icon).
export const CAIXA_ICONE =
  '!size-7 !p-0 !text-n-slate-10 hover:enabled:!bg-n-hover hover:enabled:!text-n-slate-12';
export const CAIXA_ABERTO = '!bg-n-alpha-2 !text-n-slate-12';
export const CAIXA_BOTAO = '!h-7 !gap-1.5 !px-2.5 !text-xs !font-medium';
export const CAIXA_ACAO = `${CAIXA_BOTAO} !text-n-slate-11 hover:enabled:!bg-n-hover hover:enabled:!text-n-slate-12`;
export const CAIXA_NOTA_TRILHO = 'bg-[rgb(var(--ramon-atencao-texto)/0.10)]';
// Só o texto do TOM.amber (aqui não há o fundo).
export const AVISO_TEXTO = 'text-[rgb(var(--ramon-atencao-texto))]';
export const DICA_INVERTIDA = `rounded-lg bg-n-slate-12 px-2.5 py-1.5 text-xs font-medium text-n-background ${SOMBRA_POP}`;
export const POP_MENCAO = `w-[272px] rounded-xl bg-n-solid-2 p-1 ${SOMBRA_POP}`;

// P05 (cabeçalho da conversa): botões, menus e itens de popover. Valores do
// mockup (.btn-sec, .btn-div, .pop, .pop-item). Hover = n-hover (A1); foco por
// teclado = FOCO_ANEL (A2). border-solid: o _base.scss zera a borda do <button>.
const BOTAO_CABECALHO_BASE = `inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-solid border-n-weak bg-n-surface-1 font-medium text-n-slate-12 hover:border-n-strong hover:bg-n-alpha-black2 disabled:cursor-not-allowed disabled:opacity-50 ${TEXTO_UI} ${FOCO_ANEL}`;
export const BOTAO_CABECALHO = `${BOTAO_CABECALHO_BASE} px-3`;
// Botão secundário pequeno (um só, 7.4): a mesma pele, em 28 (cabeçalho do painel do lead).
export const BOTAO_SEC_28 = `${BOTAO_CABECALHO} !h-7`;
// Chip da IA (base.css .h-ia): 8 de lado; só ícone + bolinha = 44 (7 de lado).
export const BOTAO_CABECALHO_COMPACTO = `${BOTAO_CABECALHO_BASE} px-2`;
export const BOTAO_CABECALHO_COMPACTO_ICONE = `${BOTAO_CABECALHO_BASE} px-[7px]`;
// Botão dividido (etapa, Resolver): o fundo vai por uso (etapa bg-n-alpha-black2,
// Resolver bg-n-surface-1). Os segmentos de dentro usam SEGMENTO_DIVIDIDO: o
// overflow-hidden corta o halo de fora, então o anel vai por dentro.
export const BOTAO_DIVIDIDO =
  'inline-flex h-8 shrink-0 items-stretch overflow-hidden rounded-lg border border-solid border-n-weak';
export const SEGMENTO_DIVIDIDO = `inline-flex items-center hover:bg-n-hover ${FOCO_ANEL_DENTRO}`;
export const ICONE_CABECALHO = `inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12 ${FOCO_ANEL}`;
// Âncora com o menu aberto (.is-aberto).
export const ABERTO_SECUNDARIO = 'border-n-strong bg-n-alpha-black2';
export const ABERTO_DIVIDIDO = 'border-n-strong';
export const ABERTO_SEGMENTO = 'bg-n-hover';

// Menu suspenso (um só, 7.4: o do LiderHub), em todo dropdown e "⋯": sem borda, SOMBRA_POP (no escuro
// ela traz o fio claro), z-50. Itens = ITEM_MENU / ITEM_PERIGO / ITEM_MENU_ALTO.
export const MENU = `z-50 rounded-xl bg-n-solid-2 p-1 ${SOMBRA_POP}`;
export const DIVISOR_MENU = '-mx-1 my-1 h-px bg-n-weak';
export const TITULO_MENU = `px-2 pb-1 pt-2 ${TITULO}`;
// Campo de busca do menu (o <input>; a lupa de 16 fica absoluta ao lado, a 11).
// 11 e 34 vêm do mockup (base.css .busca: lupa left 11px, input padding 34px).
export const BUSCA_MENU = `reset-base !mb-0 block h-8 w-full rounded-lg border border-n-weak bg-n-alpha-black2 pl-[34px] pr-2.5 text-n-slate-12 placeholder:text-n-slate-11 hover:border-n-strong focus:!border-n-brand ${TEXTO_UI} ${FOCO_ANEL_DENTRO}`;
// Pílula de status da conversa (.pil-st); ícone e cor vêm de aparenciaDoStatus.
export const PILULA_STATUS = `inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-n-sunken pl-2 pr-2.5 font-medium text-n-slate-11 ${TEXTO_META}`;

// Filete de risco do cartão do Funil (P12): inset 3px à esquerda + a sombra xs
// já embutida. Vai NO LUGAR de SOMBRA_XS: duas shadow-[…] não se somam.
export const FILETE_RISCO = {
  perigo:
    'shadow-[inset_3px_0_0_rgb(var(--ramon-perigo-texto)),0_1px_2px_rgba(16,24,40,.05)] dark:shadow-[inset_3px_0_0_rgb(var(--ramon-perigo-texto))]',
  alerta:
    'shadow-[inset_3px_0_0_rgb(var(--ramon-atencao-texto)),0_1px_2px_rgba(16,24,40,.05)] dark:shadow-[inset_3px_0_0_rgb(var(--ramon-atencao-texto))]',
};

// Mesmo filete, só o inset 3px (sem a sombra xs): para a 1ª célula da Lista.
// Classes literais: o Tailwind só gera o que aparece escrito.
export const FILETE_CELULA = {
  perigo: 'shadow-[inset_3px_0_0_rgb(var(--ramon-perigo-texto))]',
  alerta: 'shadow-[inset_3px_0_0_rgb(var(--ramon-atencao-texto))]',
};
// O mesmo filete na linha marcada (SELECIONADO_LINHA): a sombra da <td> pinta por cima do anel
// da <tr>, então o filete vira fundo recuado 2 px (de 2 a 5) e deixa o anel aparecer na borda.
export const FILETE_CELULA_RECUADO = {
  perigo:
    'bg-[linear-gradient(to_right,transparent_2px,rgb(var(--ramon-perigo-texto))_2px,rgb(var(--ramon-perigo-texto))_5px,transparent_5px)]',
  alerta:
    'bg-[linear-gradient(to_right,transparent_2px,rgb(var(--ramon-atencao-texto))_2px,rgb(var(--ramon-atencao-texto))_5px,transparent_5px)]',
};

// Arrasto do cartão (D19): clone girado pelo CSS (.ramon-drag-lift), vaga invisível
// na origem, reflow de 340 ms. fallbackOnBody: sem ele o clone nasce dentro da
// coluna (overflow-hidden) e é cortado; fallbackTolerance: até 3 px de tremida
// no clique não vira arrasto (senão engole o "abrir lead").
// Segurar e arrastar um cartão não pode selecionar o texto dos outros (Eduardo
// 08/12): o forceFallback arrasta com eventos de mouse, e o navegador seguia
// estendendo a seleção. Do "pegar" (choose) ao "soltar" (unchoose) o body fica
// sem seleção.
export const semSelecaoNoArrasto = ligado => {
  document.body.style.userSelect = ligado ? 'none' : '';
  if (ligado) window.getSelection?.()?.removeAllRanges();
};

export const opcoesDeArrasto = reduzido => ({
  animation: reduzido ? 0 : 340,
  easing: 'cubic-bezier(.55,.05,.35,1)',
  forceFallback: true,
  fallbackOnBody: true,
  fallbackTolerance: 3,
  dragClass: 'ramon-drag-lift',
  ghostClass: 'ramon-drag-vaga',
  // O rodapé "Arraste um lead para cá" não é item arrastável.
  draggable: '.ramon-drag-item',
  onChoose: () => semSelecaoNoArrasto(true),
  onUnchoose: () => semSelecaoNoArrasto(false),
});

export const movimentoReduzido = () =>
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Barra de esqueleto (carregando): a altura vai por uso. Mesmo nome e valor do
// ESQUELETO do P09 (conflito de linha idêntica); pulso 1 -> .55 em 1,4 s.
export const ESQUELETO =
  'block rounded bg-n-sunken animate-ramon-pulso motion-reduce:animate-none';
// Lista que recarrega fica na tela, esmaecida (Padrões Astryx "Carregando, vazio e erro"; mockup 7.2).
export const RECARREGANDO = 'opacity-50';
// Tabela densa (Padrões Astryx "Densidade": muitos itens do mesmo formato = tabela, não pilha de cartões).
// Cabeçalho e célula vieram da Lista de Automações; número e hora à direita com font-mono tabular-nums.
export const TABELA = 'w-full border-separate border-spacing-0';
export const TABELA_TH =
  'h-9 whitespace-nowrap border-b border-n-weak px-3 text-left text-xs font-medium text-n-slate-11';
export const TABELA_TD =
  'h-10 border-b border-n-weak px-3 text-[13px] text-n-slate-11 group-last:border-b-0';
export const TABELA_NUMERO = 'text-right font-mono tabular-nums';
