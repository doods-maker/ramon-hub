import {
  enxugarMenuConversas,
  itemConfiguracoes,
  menuDoEscritorio,
  estadoMenuConversas,
  iconeDoCanal,
  monogramasDosTimes,
} from '../menuConversas';

const menu = (labels, pastas = []) => [
  { name: 'Inbox' },
  {
    name: 'Conversation',
    children: [
      { name: 'All' },
      { name: 'Mentions' },
      { name: 'Participating' },
      { name: 'Unattended' },
      { name: 'Folders', children: pastas },
      { name: 'Teams', children: [{ label: 'sdr' }] },
      { name: 'Channels', children: [{ label: 'WhatsApp' }] },
      { name: 'Labels', children: labels.map(label => ({ label })) },
    ],
  },
];

const conversas = lista => lista.find(i => i.name === 'Conversation').children;
const nomes = lista => conversas(lista).map(i => i.name);

describe('enxugarMenuConversas', () => {
  it('admin vê o menu inteiro', () => {
    const original = menu(['fase-qualificacao']);
    expect(enxugarMenuConversas(original, { isAdmin: true })).toBe(original);
  });

  it('atendente: sem Participando, Times, pasta vazia e etiquetas só automáticas', () => {
    const enxuto = enxugarMenuConversas(
      menu(['fase-qualificacao', 'tese-auxilio-acidente']),
      { isAdmin: false }
    );
    expect(nomes(enxuto)).toEqual([
      'All',
      'Mentions',
      'Unattended',
      'Channels',
    ]);
    expect(enxuto[0]).toEqual({ name: 'Inbox' });
  });

  it('atendente vê pastas existentes e etiquetas manuais, sem fase-*/tese-*', () => {
    const enxuto = enxugarMenuConversas(
      menu(['fase-negociacao', 'vip', 'tese-bpc'], [{ label: 'Minha' }]),
      { isAdmin: false }
    );
    expect(nomes(enxuto)).toEqual([
      'All',
      'Mentions',
      'Unattended',
      'Folders',
      'Channels',
      'Labels',
    ]);
    expect(conversas(enxuto).at(-1).children).toEqual([{ label: 'vip' }]);
  });
});

describe('iconeDoCanal', () => {
  it.each([
    [{ equipe: true, channel_type: 'Channel::Api' }, 'i-lucide-users'],
    [{ channel_type: 'Channel::Instagram' }, 'i-lucide-instagram'],
    [{ channel_type: 'Channel::Whatsapp' }, 'i-lucide-message-circle'],
    [{ channel_type: 'Channel::Email' }, 'i-lucide-message-circle'],
  ])('%o → %s', (inbox, icone) => expect(iconeDoCanal(inbox)).toBe(icone));
});

describe('monogramasDosTimes', () => {
  it('os times do escritório: R, Co, A, Cm (os dois com C ficam diferentes)', () => {
    expect(
      monogramasDosTimes([
        'Recepção',
        'Controladoria',
        'Advogados',
        'Comercial',
      ])
    ).toEqual({
      Recepção: 'R',
      Controladoria: 'Co',
      Advogados: 'A',
      Comercial: 'Cm',
    });
  });
  it('a ordem de entrada não muda o resultado', () => {
    expect(monogramasDosTimes(['Comercial', 'Controladoria'])).toEqual({
      Controladoria: 'Co',
      Comercial: 'Cm',
    });
  });
  it('sem colisão fica uma letra', () => {
    expect(monogramasDosTimes(['comercial'])).toEqual({ comercial: 'C' });
  });
});

describe('estadoMenuConversas (botão que recolhe o menu, D24)', () => {
  const base = {
    uiSettings: {
      is_contact_sidebar_open: true,
      ramon_menu_conversas_recolhido: true,
    },
    temConversa: true,
    larguraJanela: 1440,
  };
  it('painel aberto numa conversa: mostra o botão e recolhe pela preferência', () => {
    expect(estadoMenuConversas(base)).toEqual({
      mostrarBotao: true,
      recolhido: true,
    });
  });
  it('painel fechado: sem botão e o menu volta', () => {
    expect(
      estadoMenuConversas({
        ...base,
        uiSettings: { ...base.uiSettings, is_contact_sidebar_open: false },
      })
    ).toEqual({ mostrarBotao: false, recolhido: false });
  });
  it('fora de uma conversa: sem botão', () => {
    expect(estadoMenuConversas({ ...base, temConversa: false })).toEqual({
      mostrarBotao: false,
      recolhido: false,
    });
  });
  it('abaixo de 768 (gaveta): sem botão', () => {
    expect(estadoMenuConversas({ ...base, larguraJanela: 767 })).toEqual({
      mostrarBotao: false,
      recolhido: false,
    });
  });
  it('sem preferência gravada: abre igual a hoje', () => {
    expect(
      estadoMenuConversas({
        ...base,
        uiSettings: { is_contact_sidebar_open: true },
      })
    ).toEqual({ mostrarBotao: true, recolhido: false });
  });
});

describe('itemConfiguracoes (GL-17)', () => {
  const rota = name => ({ name });
  const t = k => k;

  it('admin: um item só, que leva à Intranet → Configurações e acende nas telas que ficaram aqui', () => {
    const item = itemConfiguracoes({ isAdmin: true, rota, t });
    expect(item).toMatchObject({
      label: 'SIDEBAR.SETTINGS',
      to: { name: 'ramon_configuracoes' },
    });
    expect(item.children).toBeUndefined();
    expect(item.activeOn).toEqual(
      expect.arrayContaining(['canned_list', 'macros_wrapper', 'macros_edit'])
    );
  });

  it('agente não perde Respostas prontas nem Macros (rotas nativas que aceitam agente)', () => {
    const item = itemConfiguracoes({ isAdmin: false, rota, t });
    expect(item.to).toBeUndefined();
    expect(item.children.map(c => c.to.name)).toEqual([
      'canned_list',
      'macros_wrapper',
    ]);
    expect(item.children.map(c => c.label)).toEqual([
      'SIDEBAR.CANNED_RESPONSES',
      'SIDEBAR.MACROS',
    ]);
  });
});

describe('menuDoEscritorio (a partir do menu do Chatwoot)', () => {
  const secao = (name, children) => ({
    name,
    showTreeLine: true,
    ...(children && { children }),
  });
  const doChatwoot = [
    { name: 'Inbox' },
    {
      name: 'Conversation',
      children: [
        { name: 'All', icon: 'oficial', badgeCount: 0 },
        { name: 'Participating', icon: 'oficial', badgeCount: 0 },
        secao('Folders', [{ name: 'Minha-6', label: 'Minha', badgeCount: 0 }]),
        secao('Teams', [
          { name: 'comercial-1', label: 'comercial', badgeCount: 2 },
          { name: 'controladoria-2', label: 'controladoria', badgeCount: 0 },
        ]),
        secao('Channels', [
          { name: 'WhatsApp-1', label: 'WhatsApp', badgeCount: 5 },
          { name: 'Equipe-2', label: 'Equipe', badgeCount: 0 },
        ]),
        secao('Labels', [{ name: 'vip-1', label: 'vip', badgeCount: 1 }]),
      ],
    },
    { name: 'Captain', children: [] },
    { name: 'Contacts', children: [secao('Segments', [])] },
    { name: 'Calls' },
    { name: 'Settings', children: [{ name: 'Settings Sla' }] },
  ];
  const contexto = {
    temContagem: true,
    temContagemDeFiltros: true,
    isAdmin: true,
    inboxes: [
      { id: 1, name: 'WhatsApp', channel_type: 'Channel::Whatsapp' },
      { id: 2, name: 'Equipe', equipe: true },
    ],
    labels: [{ id: 1, title: 'vip', color: '#ff0000' }],
    naoLidasDaEquipe: 7,
    rota: name => ({ name }),
    t: k => k,
  };
  const montar = extra =>
    menuDoEscritorio(doChatwoot, { ...contexto, ...extra });
  const item = (menuPronto, name) =>
    conversas(menuPronto).find(i => i.name === name);

  it('só os nossos grupos, com o Kanban depois de Conversas; grupo novo do Chatwoot fica de fora', () => {
    expect(montar().map(i => i.name)).toEqual([
      'Conversation',
      'KanbanBoard',
      'Contacts',
      'Settings',
    ]);
    expect(montar().at(-1).to).toEqual({ name: 'ramon_configuracoes' });
  });

  it('troca os ícones e mantém o resto do item', () => {
    const pronto = montar();
    expect(item(pronto, 'All')).toEqual({
      name: 'All',
      icon: 'oficial',
      badgeCount: 0,
    });
    expect(item(pronto, 'Participating').icon).toBe('i-lucide-users-round');
    expect(item(pronto, 'Folders').children[0].icon).toBe('i-lucide-folder');
    expect(item(pronto, 'Teams').children.map(c => c.icon.children)).toEqual([
      'Cm',
      'Co',
    ]);
    expect(item(pronto, 'Labels').children[0].icon.props.style).toEqual({
      backgroundColor: '#ff0000',
    });
  });

  it('a Equipe conta por pessoa, mesmo com a contagem da conta desligada', () => {
    const numeros = m =>
      item(m, 'Channels').children.map(caixa => caixa.badgeCount);
    expect(numeros(montar())).toEqual([5, 7]);
    expect(numeros(montar({ temContagem: false }))).toEqual([null, 7]);
    expect(item(montar({ temContagem: false }), 'All').badgeCount).toBeNull();
  });

  it('contagem dos filtros desligada: some o número deles e fica o dos outros', () => {
    const m = montar({ temContagemDeFiltros: false });
    expect(item(m, 'Participating').badgeCount).toBeNull();
    expect(item(m, 'Folders').children[0].badgeCount).toBeNull();
    expect(item(m, 'All').badgeCount).toBe(0);
  });

  it('caixa recém-criada que ainda não está na lista não derruba o menu', () => {
    expect(() => montar({ inboxes: [], labels: [] })).not.toThrow();
  });

  it('não deixa a linha de árvore do Chatwoot no item', () => {
    expect(JSON.stringify(montar())).not.toContain('showTreeLine');
  });
});
