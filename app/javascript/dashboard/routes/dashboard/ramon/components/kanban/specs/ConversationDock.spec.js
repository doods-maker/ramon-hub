import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { inject } from 'vue';
import ConversationDock from '../ConversationDock.vue';
import { CONVERSA_NO_DOCK } from '../../../helpers/cabecalho';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const abrirLead = vi.fn();
vi.mock('../../../composables/useAbrirNoFunil', () => ({
  useAbrirNoFunil: () => ({ abrirLead }),
}));

const chat = { id: 42, inbox_id: 3, meta: { sender: { name: 'Zé' } } };
const build = ({
  startWithChat = true,
  lead = null,
  leadDaConversa = null,
} = {}) => {
  let present = startWithChat;
  const getConversation = vi.fn().mockImplementation(() => {
    present = true;
  });
  const setActiveChat = vi.fn();
  const closeDock = vi.fn();
  const select = vi.fn();
  const openDock = vi.fn();
  const store = createStore({
    modules: {
      leads: {
        namespaced: true,
        getters: {
          getDockConversationId: () => 42,
          getSelectedLead: () => lead,
          getLeadByConversationId: () => id =>
            id === 42 ? leadDaConversa : undefined,
        },
        actions: { closeDock, select, openDock },
      },
      conversations: {
        // como no store real: o módulo conversations do Chatwoot não é namespaced
        getters: {
          getConversationById: () => () => (present ? chat : undefined),
          getSelectedChat: () => (present ? chat : {}),
        },
        actions: { getConversation, setActiveChat },
      },
    },
  });
  return {
    store,
    getConversation,
    setActiveChat,
    closeDock,
    select,
    openDock,
  };
};
const mountDock = (ctx, props = {}, ConversationBox = true) => {
  const { store, ...spies } = build(ctx);
  const wrapper = mount(ConversationDock, {
    props,
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: { ConversationBox },
    },
  });
  return { wrapper, ...spies };
};

describe('ConversationDock', () => {
  it('fetches the conversation when absent, then activates it', async () => {
    const { getConversation, setActiveChat } = mountDock({
      startWithChat: false,
    });
    await flushPromises();
    expect(getConversation).toHaveBeenCalledWith(expect.anything(), 42);
    expect(setActiveChat).toHaveBeenCalledWith(expect.anything(), {
      data: expect.any(Object),
    });
  });

  it('does not refetch when the conversation is already in the store', async () => {
    const { getConversation, setActiveChat } = mountDock({
      startWithChat: true,
    });
    await flushPromises();
    expect(getConversation).not.toHaveBeenCalled();
    expect(setActiveChat).toHaveBeenCalledWith(expect.anything(), {
      data: chat,
    });
  });

  it('closes via the X button', async () => {
    const { wrapper, closeDock } = mountDock({});
    await flushPromises();
    await wrapper.find('[data-testid="dock-close"]').trigger('click');
    expect(closeDock).toHaveBeenCalled();
  });

  it('anda para o lado quando quem monta diz que a ficha está aberta (comFicha)', async () => {
    const dock = w =>
      w.find('[data-testid="conversation-dock"]').classes().join(' ');
    const { wrapper: comFicha } = mountDock({}, { comFicha: true });
    await flushPromises();
    expect(dock(comFicha)).toContain('right-[25rem]');
    // lead selecionado no store não basta: fora do Funil não há ficha
    const { wrapper: semFicha } = mountDock({ lead: { id: 1 } });
    await flushPromises();
    expect(dock(semFicha)).not.toContain('right-[25rem]');
  });

  // Eduardo 10/12: no dock o cabeçalho quebrava; ele lê o modo compacto daqui.
  describe('cabeçalho compacto (provide CONVERSA_NO_DOCK)', () => {
    let noDock;
    const Caixa = {
      setup() {
        noDock = inject(CONVERSA_NO_DOCK, null);
        return {};
      },
      template: '<div />',
    };
    beforeEach(() => abrirLead.mockClear());

    it('Funil (abreFicha): compacto e o "Painel do lead" abre a ficha ali mesmo', async () => {
      const { select } = mountDock(
        { leadDaConversa: { id: 7 } },
        { abreFicha: true },
        Caixa
      );
      await flushPromises();
      expect(noDock.compacto).toBe(true);
      noDock.abrirFicha.value();
      expect(select).toHaveBeenCalledWith(expect.anything(), 7);
      expect(abrirLead).not.toHaveBeenCalled();
    });

    // Revisão do #463: Esteira e Agenda não têm ficha; o item leva ao lead no Funil e,
    // como a saída da tela fecha o dock (useDockNaTela), reabre a mesma conversa lá.
    it('Esteira/Agenda (sem abreFicha): abre o lead no Funil e a conversa continua no canto', async () => {
      let chegar;
      abrirLead.mockReturnValueOnce(
        new Promise(r => {
          chegar = r;
        })
      );
      const { select, openDock } = mountDock(
        { leadDaConversa: { id: 7 } },
        {},
        Caixa
      );
      await flushPromises();
      noDock.abrirFicha.value();
      expect(abrirLead).toHaveBeenCalledWith(7);
      expect(select).not.toHaveBeenCalled();
      await flushPromises();
      expect(openDock).not.toHaveBeenCalled(); // só depois de chegar ao Funil
      chegar();
      await flushPromises();
      expect(openDock).toHaveBeenCalledWith(expect.anything(), 42);
    });

    it('conversa sem lead: sem o item', async () => {
      mountDock({}, { abreFicha: true }, Caixa);
      await flushPromises();
      expect(noDock.abrirFicha.value).toBeNull();
    });
  });

  // Revisão do #463: Esc fecha só a camada de cima (Padrões Astryx).
  it('Esc com um menu aberto dentro do dock (⋯, IA, etapa) não fecha o dock; sem menu, fecha', async () => {
    const comMenu = { template: '<div role="menu" />' };
    const { closeDock: naoFecha } = mountDock({}, {}, comMenu);
    await flushPromises();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(naoFecha).not.toHaveBeenCalled();

    const { closeDock: fecha } = mountDock({}, {}, true);
    await flushPromises();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(fecha).toHaveBeenCalled();
  });

  it('shows a loading placeholder and no ConversationBox until the chat is active', async () => {
    const store = createStore({
      modules: {
        leads: {
          namespaced: true,
          getters: {
            getDockConversationId: () => 42,
            getSelectedLead: () => null,
          },
          actions: { closeDock: vi.fn() },
        },
        conversations: {
          // como no store real: o módulo conversations do Chatwoot não é namespaced
          getters: {
            getConversationById: () => () => undefined,
            getSelectedChat: () => ({}),
          },
          actions: {
            getConversation: vi.fn().mockReturnValue(new Promise(() => {})),
            setActiveChat: vi.fn(),
          },
        },
      },
    });
    const wrapper = mount(ConversationDock, {
      global: {
        plugins: [store],
        mocks: { $t: k => k },
        stubs: { ConversationBox: true },
      },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="dock-loading"]').exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'ConversationBox' }).exists()).toBe(
      false
    );
  });
  // Troca rápida de dock: o fetch atrasado de A não pode ativar A depois de B.
  const buildRace = () => {
    let resolveA;
    const chatB = { id: 7, meta: { sender: { name: 'B' } } };
    const loaded = { 7: chatB };
    const setActiveChat = vi.fn();
    const store = createStore({
      state: { dockId: 42 },
      mutations: {
        setDock: (s, id) => {
          s.dockId = id;
        },
      },
      modules: {
        leads: {
          namespaced: true,
          getters: {
            getDockConversationId: (_s, _g, root) => root.dockId,
            getSelectedLead: () => null,
          },
          actions: { closeDock: vi.fn() },
        },
        conversations: {
          // como no store real: o módulo conversations do Chatwoot não é namespaced
          getters: {
            getConversationById: () => id => loaded[id],
            getSelectedChat: () => ({}),
          },
          actions: {
            getConversation: () =>
              new Promise(r => {
                resolveA = () => {
                  loaded[42] = chat;
                  r();
                };
              }),
            setActiveChat,
          },
        },
      },
    });
    mount(ConversationDock, {
      global: {
        plugins: [store],
        mocks: { $t: k => k },
        stubs: { ConversationBox: true },
      },
    });
    return { store, setActiveChat, chatB, resolve: () => resolveA() };
  };

  it('ignores a late fetch when the dock switched to another conversation', async () => {
    const { store, setActiveChat, chatB, resolve } = buildRace();
    store.commit('setDock', 7);
    await flushPromises();
    resolve();
    await flushPromises();
    expect(setActiveChat).toHaveBeenCalledTimes(1);
    expect(setActiveChat).toHaveBeenCalledWith(expect.anything(), {
      data: chatB,
    });
  });

  it('ignores a late fetch when the dock was closed', async () => {
    const { store, setActiveChat, resolve } = buildRace();
    store.commit('setDock', null);
    await flushPromises();
    resolve();
    await flushPromises();
    expect(setActiveChat).not.toHaveBeenCalled();
  });

  // Eduardo 08/12: a conversa abria espremida no topo e o Copiloto cobria o Enviar.
  it('corpo em flex (a conversa ocupa a altura toda) e o dock fica acima do Copiloto', async () => {
    const { wrapper } = mountDock();
    await flushPromises();
    expect(wrapper.find('[data-testid="dock-corpo"]').classes()).toEqual(
      expect.arrayContaining(['flex', 'flex-1', 'min-h-0'])
    );
    expect(
      wrapper.find('[data-testid="conversation-dock"]').classes()
    ).toContain('md:bottom-20');
  });
});
