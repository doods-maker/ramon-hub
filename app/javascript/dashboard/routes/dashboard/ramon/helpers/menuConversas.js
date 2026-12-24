import { h } from 'vue';
import { MONOGRAMA_LATERAL } from './ui';

// Menu "Conversas" enxuto para quem atende (decisão Eduardo 06/10). Admin vê
// tudo. SDR, Closer e atendentes ficam sem "Participando" (repete o Minhas)
// e sem Times; Pastas só se existir alguma; Etiquetas sem as automáticas
// fase-*/tese-* (seguem no filtro e no card), e a seção some se ficar vazia.
const AUTOMATICA = /^(fase|tese)-/;
const FORA = ['Participating', 'Teams'];

const enxugar = itens =>
  itens
    .filter(item => !FORA.includes(item.name))
    .map(item =>
      item.name === 'Labels'
        ? {
            ...item,
            children: item.children.filter(c => !AUTOMATICA.test(c.label)),
          }
        : item
    )
    .filter(
      item => !['Folders', 'Labels'].includes(item.name) || item.children.length
    );

export const enxugarMenuConversas = (menu, { isAdmin }) =>
  isAdmin
    ? menu
    : menu.map(item =>
        item.name === 'Conversation'
          ? { ...item, children: enxugar(item.children) }
          : item
      );

// Configurações no menu de Conversas (GL-17, decisão 12): o admin tem um item só, que leva à
// Intranet → Configurações (as telas nativas abrem no mundo Intranet, settings.routes.js). Respostas
// prontas e Macros ficaram neste mundo porque o agente também usa: para o admin o item acende nelas,
// e quem não é admin segue com os dois atalhos de antes (as rotas nativas aceitam agente).
const TELAS_DO_AGENTE = [
  'canned_list',
  'macros_wrapper',
  'macros_new',
  'macros_edit',
];
export const itemConfiguracoes = ({ isAdmin, rota, t }) => {
  const item = {
    name: 'Settings',
    label: t('SIDEBAR.SETTINGS'),
    icon: 'i-lucide-bolt',
  };
  if (isAdmin) {
    return {
      ...item,
      to: rota('ramon_configuracoes'),
      activeOn: ['ramon_configuracoes', ...TELAS_DO_AGENTE],
    };
  }
  return {
    ...item,
    children: [
      {
        name: 'Settings Canned Responses',
        label: t('SIDEBAR.CANNED_RESPONSES'),
        icon: 'i-lucide-message-square-quote',
        to: rota('canned_list'),
      },
      {
        name: 'Settings Macros',
        label: t('SIDEBAR.MACROS'),
        icon: 'i-lucide-toy-brick',
        to: rota('macros_wrapper'),
      },
    ],
  };
};

// Ícone do canal no menu: Equipe = pessoas, Instagram = logo, o resto = balão.
export const iconeDoCanal = inbox => {
  if (inbox.equipe) return 'i-lucide-users';
  if (inbox.channel_type === 'Channel::Instagram') return 'i-lucide-instagram';
  return 'i-lucide-message-circle';
};

// Monograma dos times: 1 letra; quem divide a inicial ganha uma 2ª letra
// diferente. Maior nome primeiro (empate: alfabética) para não depender da
// ordem de entrada: Controladoria = "Co", Comercial = "Cm".
export const monogramasDosTimes = nomes => {
  const inicial = nome => nome.charAt(0).toUpperCase();
  const colide = nome =>
    nomes.some(outro => outro !== nome && inicial(outro) === inicial(nome));
  const usados = new Set();
  const ordem = [...nomes].sort(
    (a, b) => b.length - a.length || a.localeCompare(b)
  );
  return Object.fromEntries(
    ordem.map(nome => {
      if (!colide(nome)) return [nome, inicial(nome)];
      const letra = [...nome.slice(1)].find(
        l => /\p{L}/u.test(l) && !usados.has(inicial(nome) + l.toLowerCase())
      );
      const mono = inicial(nome) + (letra || '').toLowerCase();
      usados.add(mono);
      return [nome, mono];
    })
  );
};

// D24: com o painel do lead aberto numa conversa (desktop), o botão da lista
// recolhe o menu de Conversas; a preferência é por usuário.
export const estadoMenuConversas = ({
  uiSettings,
  temConversa,
  larguraJanela,
}) => {
  const mostrarBotao =
    temConversa &&
    uiSettings.is_contact_sidebar_open === true &&
    larguraJanela >= 768;
  return {
    mostrarBotao,
    recolhido:
      mostrarBotao && uiSettings.ramon_menu_conversas_recolhido === true,
  };
};

// O menu do mundo Conversas a partir do menu do Chatwoot (`menuItems` do Sidebar.vue). Só passam estes grupos: Caixa de
// Entrada virou o sino do trilho; IA, relatórios, campanhas e configurações moram na Intranet; a
// Central de ajuda (Portals) não é usada. Grupo novo do Chatwoot
// fica de fora até entrar nesta lista.
const GRUPOS = ['Conversation', 'Contacts', 'Companies'];
const ICONES = {
  Participating: 'i-lucide-users-round',
  Unattended: 'i-lucide-message-circle-dashed',
};

// Acha a caixa ou a etiqueta do filho pelo nome que o Chatwoot monta: `${rotulo}-${id}`.
const porNome = (lista, rotulo) =>
  Object.fromEntries(lista.map(x => [`${x[rotulo]}-${x.id}`, x]));

// Aparência de cada filho, por seção.
const filhosDaSecao = ({ inboxes, labels, naoLidasDaEquipe }) => {
  const caixas = porNome(inboxes, 'name');
  const etiquetas = porNome(labels, 'title');
  return {
    Folders: filhos =>
      filhos.map(filho => ({ ...filho, icon: 'i-lucide-folder' })),
    Teams: filhos => {
      const monos = monogramasDosTimes(filhos.map(filho => filho.label));
      return filhos.map(filho => ({
        ...filho,
        icon: h('span', { class: MONOGRAMA_LATERAL }, monos[filho.label]),
      }));
    },
    Channels: filhos =>
      filhos.map(filho => {
        const caixa = caixas[filho.name] ?? {};
        return {
          ...filho,
          icon: iconeDoCanal(caixa),
          // a Equipe conta por pessoa (ADR 0011)
          ...(caixa.equipe && { badgeCount: naoLidasDaEquipe }),
        };
      }),
    Labels: filhos =>
      filhos.map(filho => ({
        ...filho,
        icon: h('span', {
          class: '!size-1.5 rounded-full',
          style: { backgroundColor: etiquetas[filho.name]?.color },
        }),
      })),
  };
};

// Sem o recurso de contagem o número some; com ele, o zero aparece.
const semContagem = item =>
  'badgeCount' in item ? { ...item, badgeCount: null } : item;

// Estes contam por outro recurso; com ele desligado o Chatwoot manda 0 e o selo mentiria.
const CONTAM_POR_FILTRO = [
  'Mentions',
  'Participating',
  'Unattended',
  'Folders',
];

// O nosso submenu não tem a linha de árvore: a prop solta viraria atributo no HTML.
const semLinhaDeArvore = ({ showTreeLine, ...item }) => item;

const itemKanban = ({ rota, t }) => ({
  name: 'KanbanBoard',
  label: t('SIDEBAR.KANBAN_BOARD'),
  icon: 'i-lucide-columns-3',
  to: rota('kanban_board'),
  activeOn: ['kanban_board'],
});

export const menuDoEscritorio = (menu, contexto) => {
  const { temContagem, temContagemDeFiltros, isAdmin, rota, t } = contexto;
  const vestir = filhosDaSecao(contexto);

  const conversas = secoes =>
    secoes.map(secao => {
      const conta = CONTAM_POR_FILTRO.includes(secao.name)
        ? temContagemDeFiltros
        : temContagem;
      const contar = conta ? filho => filho : semContagem;
      const item = contar(secao);
      if (ICONES[item.name]) return { ...item, icon: ICONES[item.name] };
      if (!vestir[item.name]) return item;
      return {
        ...item,
        children: vestir[item.name](item.children.map(contar)),
      };
    });

  const grupos = menu
    .filter(grupo => GRUPOS.includes(grupo.name))
    .flatMap(grupo => {
      const children = grupo.children.map(semLinhaDeArvore);
      return grupo.name === 'Conversation'
        ? [{ ...grupo, children: conversas(children) }, itemKanban({ rota, t })]
        : [{ ...grupo, children }];
    });

  return enxugarMenuConversas(
    [...grupos, itemConfiguracoes({ isAdmin, rota, t })],
    { isAdmin }
  );
};
