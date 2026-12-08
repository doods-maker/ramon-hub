import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import EmptyState from '../EmptyState/EmptyState.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';

vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: false }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedUrl: u => u }),
}));

const montar = (over = {}) => {
  const getters = {
    getSelectedChat: () => ({}),
    getAllConversations: () => [{ id: 1 }],
    'inboxes/getInboxes': () => [{ id: 1 }],
    'inboxes/getUIFlags': () => ({ isFetching: false }),
    getChatListLoadingStatus: () => false,
    ...over,
  };
  return mount(EmptyState, {
    global: {
      plugins: [createStore({ getters })],
      mocks: { $t: k => k },
      stubs: { 'woot-loading-state': true },
    },
  });
};

describe('EmptyState', () => {
  it('sem conversa aberta mostra "Selecione uma conversa" sem imagem', () => {
    const w = montar();
    const vazio = w.findComponent(EstadoVazio);
    expect(vazio.props('titulo')).toBe('RAMON.LISTA.SELECIONE.TITULO');
    expect(w.find('img').exists()).toBe(false);
  });

  it('lista sem conversas também mostra o mesmo vazio', () => {
    const w = montar({ getAllConversations: () => [] });
    expect(w.findComponent(EstadoVazio).props('titulo')).toBe(
      'RAMON.LISTA.SELECIONE.TITULO'
    );
  });

  it('carregando a lista não mostra spinner no meio', () => {
    const w = montar({ getChatListLoadingStatus: () => true });
    expect(w.find('woot-loading-state-stub').exists()).toBe(false);
  });
});
