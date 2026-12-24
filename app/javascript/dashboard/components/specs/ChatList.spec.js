import { shallowMount } from '@vue/test-utils';
import { computed, ref } from 'vue';
import ChatList from '../ChatList.vue';
import { useBuscaDaLista } from 'dashboard/routes/dashboard/ramon/composables/useBuscaDaLista';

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
    getConversationSortOptions: ['last_activity_at_desc'],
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
  useRoute: () => ({ name: 'inbox_dashboard', params: {}, query: {} }),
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
  useBuscaDaLista().texto.value = '';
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

  it('caixa do escritório: o topo recebe escritorio (Pendentes vira "Conferir andamento", CV-14)', () => {
    const cab = w => w.findComponent({ name: 'ChatListHeader' });
    expect(cab(montar()).props('escritorio')).toBe(false);
    caixa.value = { id: 6, name: 'Escritório', portaria_enabled: true };
    expect(cab(montar()).props('escritorio')).toBe(true);
  });

  it('busca da lista filtra as conversas carregadas; sem resultado, o vazio fala da busca e "Limpar" apaga o texto (CV-16)', async () => {
    const maria = { ...linha, id: 2, meta: { sender: { name: 'Maria' } } };
    const joao = { ...linha, id: 3, meta: { sender: { name: 'João' } } };
    G.getMineChats = () => [maria, joao];
    G.getChatListLoadError = { falhou: false };
    const w = montar();
    const lista = () =>
      w.findComponent({ name: 'ConversationList' }).props('conversationList');
    expect(lista()).toHaveLength(2);
    useBuscaDaLista().texto.value = 'mar';
    await w.vm.$nextTick();
    expect(lista().map(c => c.id)).toEqual([2]);
    useBuscaDaLista().texto.value = 'zzz';
    await w.vm.$nextTick();
    const vazio = w
      .findAllComponents({ name: 'EstadoDaLista' })
      .find(c => c.props('estado') === 'vazio');
    expect(vazio.props('frase')).toBe('RAMON.LISTA.VAZIO.BUSCA');
    expect(vazio.props('podeLimpar')).toBe(true);
    await vazio.vm.$emit('limpar');
    expect(useBuscaDaLista().texto.value).toBe('');
  });

  it('com a busca da lista ligada, a lista não pede a próxima página a cada tecla (CV-16)', async () => {
    G.getChatListLoadError = { falhou: false };
    const w = montar();
    const lista = w.findComponent({ name: 'ConversationList' });
    useBuscaDaLista().texto.value = 'mar';
    await w.vm.$nextTick();
    await lista.vm.$emit('loadMore');
    expect(acoes()).not.toContain('fetchAllConversations');
    useBuscaDaLista().texto.value = '';
    await w.vm.$nextTick();
    await lista.vm.$emit('loadMore');
    expect(acoes()).toContain('fetchAllConversations');
  });

  it('trocar de caixa limpa a busca da lista (o texto não passa de uma caixa para outra)', async () => {
    const w = montar();
    useBuscaDaLista().texto.value = 'maria';
    await w.setProps({ conversationInbox: 2 });
    expect(useBuscaDaLista().texto.value).toBe('');
  });
});
