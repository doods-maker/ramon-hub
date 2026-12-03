import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ResolveAction from '../ResolveAction.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/emitter', () => ({ useEmitter: vi.fn() }));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: vi.fn(),
}));
vi.mock('dashboard/composables/useConversationRequiredAttributes', () => ({
  useConversationRequiredAttributes: () => ({
    checkMissingAttributes: () => ({ hasMissing: false, missing: [] }),
  }),
}));

const montar = (chat, inbox = {}) => {
  const toggleStatus = vi.fn(() => Promise.resolve());
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      'inboxes/getInbox': () => () => inbox,
    },
    actions: { toggleStatus: (_ctx, payload) => toggleStatus(payload) },
  });
  const wrapper = mount(ResolveAction, {
    global: {
      plugins: [store],
      stubs: { ConversationResolveAttributesModal: true },
      directives: { onClickaway: {} },
    },
  });
  return { wrapper, toggleStatus };
};

const rotulos = wrapper => wrapper.findAll('button').map(b => b.text());

describe('ResolveAction.vue', () => {
  it('caixa do escritório, Pendente (IA respondeu): Resolver direto, 1 clique', async () => {
    const { wrapper, toggleStatus } = montar(
      { id: 54, inbox_id: 6, status: 'pending' },
      { id: 6, portaria_enabled: true }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.RESOLVE_ACTION');
    expect(rotulos(wrapper)).not.toContain('CONVERSATION.HEADER.OPEN_ACTION');

    await wrapper.find('[data-testid="resolver-direto"]').trigger('click');
    expect(toggleStatus).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 54, status: 'resolved' })
    );
  });

  it('outras caixas, Pendente: continua Abrir', () => {
    const { wrapper } = montar(
      { id: 30, inbox_id: 1, status: 'pending' },
      { id: 1, portaria_enabled: false }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.OPEN_ACTION');
    expect(wrapper.find('[data-testid="resolver-direto"]').exists()).toBe(
      false
    );
  });

  it('caixa do escritório, aberta: Resolver de sempre (com o menu ao lado)', () => {
    const { wrapper } = montar(
      { id: 55, inbox_id: 6, status: 'open' },
      { id: 6, portaria_enabled: true }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.RESOLVE_ACTION');
    expect(wrapper.find('[data-testid="resolver-direto"]').exists()).toBe(
      false
    );
  });
});
