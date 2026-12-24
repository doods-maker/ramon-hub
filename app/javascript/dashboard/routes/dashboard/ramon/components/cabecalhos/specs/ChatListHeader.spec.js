import { mount } from '@vue/test-utils';
import ChatListHeader from '../ChatListHeader.vue';

const trocarStatus = vi.fn();
vi.mock(
  'dashboard/routes/dashboard/ramon/composables/useStatusDaLista',
  () => ({ useStatusDaLista: () => ({ trocarStatus }) })
);
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: { value: {} },
    updateUISettings: vi.fn(),
  }),
}));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const CHIPS = {
  name: 'ChipsStatus',
  props: ['ativo', 'contagens'],
  template: '<i />',
};

const montar = (props = {}) =>
  mount(ChatListHeader, {
    props: {
      hasAppliedFilters: false,
      hasActiveFolders: false,
      activeStatus: 'open',
      isOnExpandedLayout: false,
      conversationStats: { statusCounts: null },
      isListLoading: false,
      ...props,
    },
    global: {
      mocks: { $t: k => k },
      directives: { tooltip: {} },
      stubs: {
        BuscaDaLista: true,
        BotaoRecolherMenu: true,
        ConversationBasicFilter: true,
        ChipsStatus: CHIPS,
      },
    },
  });
const chipCaixa = w => w.find('[data-testid="lista-chip-caixa"]');
const linhaChips = w => w.find('[data-testid="lista-linha-chips"]');

describe('ChatListHeader (topo da lista)', () => {
  it('chip da caixa só quando há caixa', () => {
    expect(chipCaixa(montar()).exists()).toBe(false);
    const w = montar({ nomeDaCaixa: 'Comercial' });
    expect(chipCaixa(w).text()).toBe('Comercial');
    expect(w.find('h1').text()).toBe('CHAT_LIST.TAB_HEADING');
  });

  it('com filtro avançado o chip da caixa some', () => {
    const w = montar({ nomeDaCaixa: 'Comercial', hasAppliedFilters: true });
    expect(chipCaixa(w).exists()).toBe(false);
  });

  it('linha dos chips só sem filtro avançado e sem pasta', () => {
    expect(linhaChips(montar()).exists()).toBe(true);
    expect(linhaChips(montar({ hasAppliedFilters: true })).exists()).toBe(
      false
    );
    expect(linhaChips(montar({ hasActiveFolders: true })).exists()).toBe(false);
  });

  it('na caixa Equipe os chips de status somem', () => {
    const w = montar({ nomeDaCaixa: 'Equipe', equipe: true });
    expect(linhaChips(w).exists()).toBe(false);
    expect(w.findComponent(CHIPS).exists()).toBe(false);
  });

  it('chip de status troca o status e avisa a lista', () => {
    const w = montar();
    w.findComponent(CHIPS).vm.$emit('trocar', 'pending');
    expect(trocarStatus).toHaveBeenCalledWith('pending');
    expect(w.emitted('basicFilterChange')[0]).toEqual(['pending', 'status']);
  });
});
