import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import MenuAdiarPendente from '../MenuAdiarPendente.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const montar = ({ chat, portaria = false }) => {
  const acoes = {
    toggleStatus: vi.fn(),
    assignAgent: vi.fn(),
    updateCustomAttributes: vi.fn(),
  };
  const store = createStore({
    getters: {
      getSelectedChat: () => chat,
      'inboxes/getInbox': () => () => ({ portaria_enabled: portaria }),
    },
    actions: {
      toggleStatus: (_c, p) => acoes.toggleStatus(p),
      assignAgent: (_c, p) => acoes.assignAgent(p),
      updateCustomAttributes: (_c, p) => acoes.updateCustomAttributes(p),
    },
  });
  const wrapper = mount(MenuAdiarPendente, {
    props: { prefixo: 'mais' },
    global: { plugins: [store], stubs: { SubmenuAdiar: true } },
  });
  return { wrapper, acoes };
};
const item = w => w.find('[data-testid="mais-pendente"]');

describe('MenuAdiarPendente', () => {
  it('escritório: "Marcar como pendente" emite pending (quem grava é o pai)', async () => {
    const { wrapper } = montar({
      chat: { id: 5, inbox_id: 6, status: 'open', meta: {} },
      portaria: true,
    });
    expect(item(wrapper).text()).toBe('RAMON.CABECALHO.RESOLVER.PENDENTE');
    await item(wrapper).trigger('click');
    expect(wrapper.emitted('mudar')).toEqual([['pending']]);
  });

  it('comercial: o item diz "Devolver à IA" e devolve de verdade (tira quem atende e põe Pendente)', async () => {
    const { wrapper, acoes } = montar({
      chat: {
        id: 7,
        inbox_id: 1,
        status: 'open',
        meta: { assignee: { id: 3, name: 'Closer Fictício' } },
        custom_attributes: {},
      },
    });
    expect(item(wrapper).text()).toBe('RAMON.IA_CONVERSA.DEVOLVER');
    await item(wrapper).trigger('click');
    await flushPromises();
    expect(acoes.assignAgent).toHaveBeenCalledWith({
      conversationId: 7,
      agentId: 0,
    });
    expect(acoes.toggleStatus).toHaveBeenCalledWith({
      conversationId: 7,
      status: 'pending',
    });
    expect(wrapper.emitted('mudar')).toBeUndefined();
    expect(wrapper.emitted('feito')).toHaveLength(1);
  });

  it('"Adiar até…" continua igual nos dois mundos', () => {
    const { wrapper } = montar({
      chat: { id: 7, inbox_id: 1, status: 'open', meta: {} },
    });
    expect(wrapper.find('[data-testid="mais-adiar"]').text()).toContain(
      'RAMON.CABECALHO.RESOLVER.ADIAR'
    );
  });
});
