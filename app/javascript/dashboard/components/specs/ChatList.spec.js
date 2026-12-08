import { shallowMount } from '@vue/test-utils';
import { computed, ref } from 'vue';
import ChatList from '../ChatList.vue';

// FORK(ramon): só o que o fork mudou na lista (estado de falha, chip da caixa); o resto é do core.
const dispatch = vi.fn(() => Promise.resolve());
const HOJE = Date.UTC(2026, 11, 7, 17, 10); // 14:10 em São Paulo
const linha = { id: 1, inbox_id: 1, meta: {}, messages: [] };
const G = {};
const reiniciar = () =>
  Object.assign(G, {
    getCurrentUser: {
      id: 1,
      accounts: [
        { id: 1, role: 'administrator', permissions: ['administrator'] },
      ],
    },
    getFilteredConversations: [linha],
    getMineChats: () => [linha],
    getAllStatusChats: () => [linha],
    getUnAssignedChats: () => [],
    getParticipatingChats: () => [],
    getChatListLoadingStatus: false,
    getChatListLoadError: { falhou: true, ultimaCargaEm: HOJE - 4 * 60000 },
    getSelectedInbox: 1,
    'conversationStats/getStats': {},
    getAppliedConversationFiltersV2: [],
    'customViews/getConversationCustomViews': [],
    'customViews/getActiveFolderContactId': null,
    'contacts/getContact': () => ({}),
    'agents/getAgents': [],
    'teams/getTeams': [],
    'teams/getTeam': () => ({}),
    'inboxes/getInboxes': [],
    'campaigns/getAllCampaigns': [],
    'labels/getLabels': [],
    getCurrentAccountId: 1,
    getConversationById: () => null,
  });
const caixa = ref({ id: 1, name: 'Comercial' });
const POR_FUNCAO = {
  'inboxes/getInbox': () => caixa.value,
  'conversationPage/getCurrentPageFilter': () => 1,
  'conversationPage/getHasEndReached': () => false,
  'attributes/getAttributesByModel': () => [],
};

vi.mock('vuex', async original => ({
  ...(await original()),
  useStore: () => ({ dispatch, getters: {} }),
}));
vi.mock('dashboard/composables/store.js', () => ({
  useMapGetter: nome => computed(() => G[nome]),
  useFunctionGetter: nome => computed(() => POR_FUNCAO[nome]()),
  useStore: () => ({ dispatch, getters: {} }),
}));
vi.mock('vue-router', async original => ({
  ...(await original()),
  useRoute: () => ({ name: 'inbox_dashboard', params: {} }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ uiSettings: ref({}), updateUISettings: vi.fn() }),
}));
vi.mock('dashboard/composables/chatlist/useBulkActions', () => ({
  useBulkActions: () => ({
    selectedConversations: ref([]),
    selectedInboxes: ref([]),
    resetBulkActions: vi.fn(),
    isConversationSelected: () => false,
  }),
}));
vi.mock('dashboard/composables/useConversationRequiredAttributes', () => ({
  useConversationRequiredAttributes: () => ({
    checkMissingAttributes: vi.fn(),
  }),
}));
vi.mock('dashboard/composables', () => ({
  useAlert: vi.fn(),
  useTrack: vi.fn(),
}));

const montar = (props = { conversationInbox: 1 }) => {
  const w = shallowMount(ChatList, { props });
  dispatch.mockClear();
  return w;
};
const aviso = w =>
  w
    .findAllComponents({ name: 'EstadoDaLista' })
    .find(c => c.props('estado') === 'aviso');
const acoes = () => dispatch.mock.calls.map(([nome]) => nome);

beforeEach(() => {
  vi.useFakeTimers({ now: HOJE });
  reiniciar();
  caixa.value = { id: 1, name: 'Comercial' };
});
afterEach(() => vi.useRealTimers());

describe('ChatList (fork)', () => {
  it('"Tentar de novo" com filtro aplicado busca de novo sem esvaziar nem limpar o filtro', async () => {
    G.getAppliedConversationFiltersV2 = [
      { attributeKey: 'status', filterOperator: 'equal_to', values: ['open'] },
    ];
    const w = montar();
    await aviso(w).vm.$emit('tentar');
    expect(acoes()).toContain('fetchFilteredConversations');
    expect(acoes()).not.toContain('emptyAllConversations');
    expect(acoes()).not.toContain('clearConversationFilters');
    expect(acoes()).not.toContain('conversationPage/reset');
    expect(
      w.findComponent({ name: 'ConversationList' }).props('conversationList')
    ).toHaveLength(1);
  });

  it('"Tentar de novo" sem filtro refaz a busca da lista sem esvaziar', async () => {
    const w = montar();
    await aviso(w).vm.$emit('tentar');
    expect(acoes()).toContain('fetchAllConversations');
    expect(acoes()).not.toContain('emptyAllConversations');
  });

  it('aviso mostra a hora da última carga boa: hoje HH:mm, antes dd/MM HH:mm', () => {
    expect(aviso(montar()).props('horaUltima')).toBe('14:06');
    G.getChatListLoadError = {
      falhou: true,
      ultimaCargaEm: HOJE - 86400000,
    };
    expect(aviso(montar()).props('horaUltima')).toBe('06/12 14:10');
  });

  it('chip da caixa só na rota de caixa', () => {
    const cab = w => w.findComponent({ name: 'ChatListHeader' });
    expect(cab(montar()).props('nomeDaCaixa')).toBe('Comercial');
    caixa.value = {};
    expect(cab(montar({ label: 'acompanhar' })).props('nomeDaCaixa')).toBe('');
  });
});
