import {
  enxugarMenuConversas,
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
