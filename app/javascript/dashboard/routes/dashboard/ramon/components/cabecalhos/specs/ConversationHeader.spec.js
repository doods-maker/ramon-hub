import { ref } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ConversationHeader from '../ConversationHeader.vue';
import { CONVERSA_NO_DOCK } from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';

const h = vi.hoisted(() => ({ larguraFalsa: null, painel: null }));
const estado = {
  status: 'pending',
  foto: '',
  whats: true,
  inbox: { id: 7, name: 'Comercial' },
  copiar: vi.fn(),
};

vi.mock('@vueuse/core', async orig => {
  const { ref: r } = await import('vue');
  h.larguraFalsa = r(1000);
  return {
    ...(await orig()),
    useElementSize: () => ({ width: h.larguraFalsa }),
  };
});
vi.mock('dashboard/composables/useUISettings', async () => {
  const { ref: r } = await import('vue');
  h.painel = r({ is_contact_sidebar_open: false });
  return { useUISettings: () => ({ uiSettings: h.painel }) };
});
vi.mock('vuex', async original => ({
  ...(await original()),
  useStore: () => ({
    getters: {
      get getSelectedChat() {
        return { id: 212, status: estado.status, snoozed_until: null };
      },
      getCurrentAccountId: 2,
      getCurrentUserID: 1,
      'contacts/getContact': () => ({
        name: 'Valdir Rosa',
        thumbnail: estado.foto,
      }),
      get 'inboxes/getInbox'() {
        return () => estado.inbox;
      },
      'inboxes/getInboxes': [{}, {}],
      'conversationTypingStatus/getUserList': () => [],
    },
  }),
}));
vi.mock('vue-router', async original => ({
  ...(await original()),
  useRoute: () => ({ params: {}, name: 'inbox_conversation' }),
}));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));
vi.mock('dashboard/composables/useInbox', () => ({
  useInbox: () => ({
    isAWebWidgetInbox: ref(false),
    isAWhatsAppChannel: ref(estado.whats),
  }),
}));
vi.mock('shared/helpers/clipboard', () => ({
  copyTextToClipboard: (...a) => estado.copiar(...a),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const stub = (name, props) => ({
  name,
  props,
  template: `<i data-stub="${name}" />`,
});
const STUBS = {
  EtapaNoCabecalho: stub('EtapaNoCabecalho', ['conversationId', 'compacta']),
  IaDaConversa: stub('IaDaConversa', ['soIcone', 'escritorio']),
  PilulaStatus: stub('PilulaStatus', [
    'status',
    'snoozedUntil',
    'escritorio',
    'soIcone',
    'semMotivo',
  ]),
  BotaoMacros: stub('BotaoMacros', ['conversationId', 'soIcone']),
  MoreActions: stub('MoreActions', ['conversationId', 'degraus']),
  LeadPanelToggle: stub('LeadPanelToggle', ['escritorio']),
  LeadFollowUpBanner: stub('LeadFollowUpBanner', ['compacto']),
  Avatar: stub('Avatar', {
    name: String,
    src: String,
    size: Number,
    roundedFull: Boolean,
  }),
  AvatarIniciais: stub('AvatarIniciais', ['nome', 'tamanho', 'tipo']),
  SeloWhats: stub('SeloWhats', ['tamanho']),
  BackButton: true,
  InboxName: true,
  SLACardLabel: stub('SLACardLabel', [
    'chat',
    'showExtendedInfo',
    'parentWidth',
  ]),
  ConversationCallButton: stub('ConversationCallButton', ['inbox', 'chat']),
  FluentIcon: true,
};

const chat = {
  id: 212,
  inbox_id: 7,
  meta: { sender: { id: 5 } },
};
const montar = ({ showBackButton = false, provide = {}, sla = false } = {}) =>
  mount(ConversationHeader, {
    props: {
      chat: sla ? { ...chat, applied_sla: { id: 3 } } : chat,
      showBackButton,
    },
    global: {
      provide,
      stubs: STUBS,
      mocks: { $t: k => k },
      directives: { tooltip: {} },
    },
  });
const achar = (w, name) => w.findComponent({ name });
const ESC = { id: 9, name: 'Escritório', portaria_enabled: true };

describe('ConversationHeader (P05)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    Object.assign(estado, {
      status: 'pending',
      foto: '',
      whats: true,
      inbox: { id: 7, name: 'Comercial' },
    });
    h.larguraFalsa.value = 1000;
    h.painel.value = { is_contact_sidebar_open: false };
    estado.copiar.mockReset();
    estado.copiar.mockResolvedValue();
  });

  it('comercial: 48 de altura, etapa, chip, pílula, Macros, ⋯; sem etapa no escritório', () => {
    const w = montar();
    expect(w.classes()).toContain('h-12');
    expect(w.classes()).not.toContain('h-24');
    expect(achar(w, 'EtapaNoCabecalho').props('conversationId')).toBe(212);
    ['IaDaConversa', 'PilulaStatus', 'BotaoMacros', 'MoreActions'].forEach(n =>
      expect(achar(w, n).exists()).toBe(true)
    );
    estado.inbox = ESC;
    expect(achar(montar(), 'EtapaNoCabecalho').exists()).toBe(false);
  });

  it('escritório: chip com escritorio, pílula com escritorio e sem seletor de etapa', () => {
    estado.inbox = ESC;
    const w = montar();
    expect(achar(w, 'IaDaConversa').props('escritorio')).toBe(true);
    expect(achar(w, 'PilulaStatus').props('escritorio')).toBe(true);
    expect(achar(w, 'LeadPanelToggle').props('escritorio')).toBe(true);
    expect(achar(w, 'EtapaNoCabecalho').exists()).toBe(false);
  });

  it('painel aberto: sem subtítulo e sem o botão do painel; fechado: "#212 · Comercial" e o botão', () => {
    h.painel.value = { is_contact_sidebar_open: true };
    let w = montar();
    expect(w.text()).not.toContain('#212');
    h.painel.value = { is_contact_sidebar_open: false };
    w = montar();
    expect(w.text()).toContain('#212');
    expect(w.text()).toContain('Comercial');
    expect(achar(w, 'LeadPanelToggle').exists()).toBe(true);
  });

  it('escritório, painel fechado, 700 e Pendente: subtítulo "Conferir andamento · #318" e pílula semMotivo', () => {
    estado.inbox = ESC;
    h.larguraFalsa.value = 700;
    const w = montar();
    expect(w.text()).toContain('RAMON.CABECALHO.STATUS.MOTIVO_ESCRITORIO');
    expect(w.text()).toContain('#212');
    expect(achar(w, 'PilulaStatus').props('semMotivo')).toBe(true);
  });

  it('escritório, painel aberto, 702 e Pendente: sem subtítulo e o motivo fica na pílula', () => {
    estado.inbox = ESC;
    h.painel.value = { is_contact_sidebar_open: true };
    h.larguraFalsa.value = 702;
    const w = montar();
    expect(w.text()).not.toContain('MOTIVO_ESCRITORIO');
    expect(achar(w, 'PilulaStatus').props('semMotivo')).toBe(false);
  });

  it('lead parado a 842 e 792 com o painel fechado: banner compacto (⋯ e painel cabem); a 1000 com texto', () => {
    [842, 792].forEach(l => {
      h.larguraFalsa.value = l;
      expect(achar(montar(), 'LeadFollowUpBanner').props('compacto')).toBe(
        true
      );
    });
    h.larguraFalsa.value = 1000;
    expect(achar(montar(), 'LeadFollowUpBanner').props('compacto')).toBe(false);
  });

  it('a 502 repassa os degraus: IaDaConversa soIcone, PilulaStatus soIcone, BotaoMacros soIcone, MoreActions degraus', () => {
    h.larguraFalsa.value = 502;
    const w = montar();
    expect(achar(w, 'IaDaConversa').props('soIcone')).toBe(true);
    expect(achar(w, 'PilulaStatus').props('soIcone')).toBe(true);
    expect(achar(w, 'BotaoMacros').props('soIcone')).toBe(true);
    expect(achar(w, 'LeadFollowUpBanner').props('compacto')).toBe(true);
    // só os degraus: status e escritório o ⋯ lê da store
    const degraus = achar(w, 'MoreActions').props('degraus');
    expect(degraus).toMatchObject({ resolverSoIcone: true });
    expect(degraus).not.toHaveProperty('escritorio');
    expect(degraus).not.toHaveProperty('snoozedUntil');
  });

  it('a 342: EtapaNoCabecalho compacta, ⋯ presente, pílula e Macros fora da barra, MoreActions com resolverNoMais', () => {
    h.larguraFalsa.value = 342;
    const w = montar();
    expect(achar(w, 'EtapaNoCabecalho').props('compacta')).toBe(true);
    expect(achar(w, 'PilulaStatus').exists()).toBe(false);
    expect(achar(w, 'BotaoMacros').exists()).toBe(false);
    expect(achar(w, 'MoreActions').props('degraus')).toMatchObject({
      resolverNoMais: true,
      pilulaEMacrosNoMais: true,
    });
  });

  // Eduardo 10/12 (print do Funil) + revisão do #463.
  it('no dock (438): sem "Anterior", etapa compacta; a barra tem só o que cabe e o resto vai ao ⋯', () => {
    h.larguraFalsa.value = 438;
    const w = montar({
      showBackButton: true,
      sla: true,
      provide: {
        [CONVERSA_NO_DOCK]: { compacto: true, abrirFicha: ref(null) },
      },
    });
    expect(achar(w, 'BackButton').exists()).toBe(false);
    expect(achar(w, 'EtapaNoCabecalho').props('compacta')).toBe(true);
    const naBarra = [
      'EtapaNoCabecalho',
      'SLACardLabel',
      'LeadFollowUpBanner',
      'ConversationCallButton',
      'IaDaConversa',
      'PilulaStatus',
      'BotaoMacros',
      'MoreActions',
      'LeadPanelToggle',
    ].filter(n => achar(w, n).exists());
    expect(naBarra).toEqual([
      'EtapaNoCabecalho',
      'SLACardLabel',
      'LeadFollowUpBanner',
      'IaDaConversa',
      'MoreActions',
    ]);
    // SLA só o ícone e o prazo; banner e IA só ícone
    expect(achar(w, 'SLACardLabel').props('showExtendedInfo')).toBe(false);
    expect(achar(w, 'LeadFollowUpBanner').props('compacto')).toBe(true);
    expect(achar(w, 'IaDaConversa').props('soIcone')).toBe(true);
    expect(achar(w, 'MoreActions').props('degraus')).toMatchObject({
      resolverNoMais: true,
      resolverSemMenu: true,
      pilulaEMacrosNoMais: true,
    });
  });

  it('fora do dock (tela cheia, 1000): "Anterior", SLA com texto, ligação, pílula, Macros e painel na barra (como hoje)', () => {
    const w = montar({ showBackButton: true, sla: true });
    expect(achar(w, 'BackButton').exists()).toBe(true);
    [
      'ConversationCallButton',
      'PilulaStatus',
      'BotaoMacros',
      'LeadPanelToggle',
    ].forEach(n => expect(achar(w, n).exists()).toBe(true));
    expect(achar(w, 'SLACardLabel').props('showExtendedInfo')).toBe(true);
    expect(achar(w, 'EtapaNoCabecalho').props('compacta')).toBe(false);
    expect(achar(w, 'MoreActions').props('degraus')).toMatchObject({
      resolverNoMais: false,
      pilulaEMacrosNoMais: false,
    });
  });

  it('nome longo: span do nome com truncate e min-w-[72px]', () => {
    const w = montar();
    const nome = w.findAll('span').find(s => s.text() === 'Valdir Rosa');
    expect(nome.classes()).toContain('truncate');
    expect(nome.element.parentElement.parentElement.className).toContain(
      'min-w-[72px]'
    );
  });

  it('avatar 36 redondo com o selo do WhatsApp em caixa WhatsApp; some abaixo de 560', () => {
    estado.foto = 'v.png';
    let w = montar();
    expect(achar(w, 'Avatar').props()).toMatchObject({
      size: 36,
      roundedFull: true,
    });
    expect(achar(w, 'SeloWhats').exists()).toBe(true);
    estado.foto = '';
    w = montar();
    expect(achar(w, 'AvatarIniciais').props()).toMatchObject({
      tamanho: 36,
      tipo: 'pessoa',
    });
    estado.whats = false;
    expect(achar(montar(), 'SeloWhats').exists()).toBe(false);
    h.larguraFalsa.value = 559;
    w = montar();
    expect(achar(w, 'Avatar').exists()).toBe(false);
    expect(achar(w, 'AvatarIniciais').exists()).toBe(false);
  });

  it('clicar no "#212" copia o id (comportamento de hoje)', async () => {
    const w = montar();
    await w
      .findAll('button')
      .find(b => b.text() === '#212')
      .trigger('click');
    expect(estado.copiar).toHaveBeenCalledWith('212');
  });
});
