import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { useAlert } from 'dashboard/composables';
import MenuAdiarPendente from '../MenuAdiarPendente.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const ABERTA_COM_CLOSER = {
  id: 7,
  inbox_id: 1,
  status: 'open',
  meta: { assignee: { id: 3, name: 'Closer Fictício' } },
  custom_attributes: {},
};

const montar = ({ chat = ABERTA_COM_CLOSER, escritorio = false, falha }) => {
  const acoes = {
    toggleStatus: vi.fn(() => (falha ? Promise.reject(falha) : undefined)),
    assignAgent: vi.fn(),
    updateCustomAttributes: vi.fn(),
  };
  const store = createStore({
    getters: { getSelectedChat: () => chat },
    actions: {
      toggleStatus: (_c, p) => acoes.toggleStatus(p),
      assignAgent: (_c, p) => acoes.assignAgent(p),
      updateCustomAttributes: (_c, p) => acoes.updateCustomAttributes(p),
    },
  });
  const wrapper = mount(MenuAdiarPendente, {
    props: { prefixo: 'mais', escritorio, status: chat.status },
    global: { plugins: [store], stubs: { SubmenuAdiar: true } },
  });
  return { wrapper, acoes };
};
const item = w => w.find('[data-testid="mais-pendente"]');

describe('MenuAdiarPendente', () => {
  beforeEach(() => vi.clearAllMocks());

  it('escritório: "Marcar como pendente" emite pending (quem grava é o pai)', async () => {
    const { wrapper } = montar({ escritorio: true });
    expect(item(wrapper).text()).toBe('RAMON.CABECALHO.RESOLVER.PENDENTE');
    await item(wrapper).trigger('click');
    expect(wrapper.emitted('mudar')).toEqual([['pending']]);
  });

  it('comercial: "Devolver à IA" tira quem atende, põe Pendente, avisa e fecha o menu', async () => {
    const { wrapper, acoes } = montar({});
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
    expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_STATUS');
    expect(wrapper.emitted('mudar')).toBeUndefined();
    expect(wrapper.emitted('feito')).toHaveLength(1);
  });

  it('comercial com falha: avisa a falha e fecha o menu', async () => {
    const { wrapper } = montar({ falha: new Error('rede') });
    await item(wrapper).trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_STATUS_FAILED');
    expect(wrapper.emitted('feito')).toHaveLength(1);
  });

  it('comercial, conversa Resolvida: sem "Devolver à IA" (reabrir com a IA sozinha é arriscado)', () => {
    const { wrapper } = montar({
      chat: { ...ABERTA_COM_CLOSER, status: 'resolved' },
    });
    expect(item(wrapper).exists()).toBe(false);
    expect(wrapper.find('[data-testid="mais-adiar"]').exists()).toBe(true);
  });

  it('"Adiar até…" continua igual nos dois mundos', () => {
    const { wrapper } = montar({});
    expect(wrapper.find('[data-testid="mais-adiar"]').text()).toContain(
      'RAMON.CABECALHO.RESOLVER.ADIAR'
    );
  });
});
