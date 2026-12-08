import { ref } from 'vue';
import { shallowMount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { useAlert } from 'dashboard/composables';
import LeadConversationPanel from '../LeadConversationPanel.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', async importOriginal => ({
  ...(await importOriginal()),
  useAlert: vi.fn(),
}));

const lead = { id: 5, conversation_id: 42, name: 'Zé' };
const build = (ensureSpy, thesesGetSpy = vi.fn(), leadGetter = () => lead) =>
  createStore({
    modules: {
      leads: {
        namespaced: true,
        getters: { getLeadByConversationId: () => leadGetter },
        actions: { ensureForConversation: ensureSpy },
      },
      theses: {
        namespaced: true,
        getters: { getTheses: () => [] },
        actions: { get: thesesGetSpy },
      },
    },
  });
const mountPanel = (
  ensureSpy = vi.fn().mockResolvedValue(lead),
  thesesGetSpy = vi.fn(),
  leadGetter = () => lead
) =>
  shallowMount(LeadConversationPanel, {
    props: { conversationId: 42 },
    global: {
      plugins: [build(ensureSpy, thesesGetSpy, leadGetter)],
      mocks: { $t: k => k },
      stubs: {
        LeadPanelBody: {
          name: 'LeadPanelBody',
          props: ['lead', 'context', 'conversationId'],
          template: '<div><slot name="fechar" /></div>',
        },
      },
    },
  });

describe('LeadConversationPanel', () => {
  beforeEach(() => localStorage.clear());

  it('ensures the lead on mount', async () => {
    const ensure = vi.fn().mockResolvedValue(lead);
    mountPanel(ensure);
    await flushPromises();
    expect(ensure).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
    });
  });

  it('renders the shared LeadPanelBody with the conversation context', async () => {
    const wrapper = mountPanel();
    await flushPromises();
    const body = wrapper.findComponent({ name: 'LeadPanelBody' });
    expect(body.exists()).toBe(true);
    expect(body.props('lead')).toEqual(lead);
    expect(body.props('context')).toBe('conversation');
  });

  it('forwards discarded from the body', async () => {
    const wrapper = mountPanel();
    await flushPromises();
    wrapper.findComponent({ name: 'LeadPanelBody' }).vm.$emit('discarded');
    expect(wrapper.emitted('discarded')).toBeTruthy();
  });

  it('emits close when clicking the close button', async () => {
    const wrapper = mountPanel();
    await flushPromises();
    await wrapper.find('[data-testid="lead-panel-close"]').trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('shows the retry state when ensure fails and no lead is cached', async () => {
    const ensure = vi.fn().mockRejectedValue(new Error('boom'));
    const wrapper = mountPanel(ensure, vi.fn(), () => null);
    await flushPromises();
    expect(wrapper.find('[data-testid="lead-panel-retry"]').exists()).toBe(
      true
    );
    await wrapper.find('[data-testid="lead-panel-retry"]').trigger('click');
    expect(ensure).toHaveBeenCalledTimes(2);
  });

  it('dispatches theses/get on mount when no theses are loaded yet', async () => {
    const thesesGet = vi.fn();
    mountPanel(vi.fn().mockResolvedValue(lead), thesesGet);
    await flushPromises();
    expect(thesesGet).toHaveBeenCalled();
  });

  describe('estados sem lead: barra de 48 com o X', () => {
    it.each([
      ['carregando', vi.fn(() => new Promise(() => {}))],
      ['erro', vi.fn().mockRejectedValue(new Error('x'))],
      ['sem lead', vi.fn().mockResolvedValue(null)],
    ])('no estado %s a barra de 48 tem o X', async (_, ensure) => {
      const w = mountPanel(ensure, vi.fn(), () => null);
      await flushPromises();
      expect(w.find('[data-testid="lead-panel-barra"]').classes()).toContain(
        'h-12'
      );
      const x = w.find('[data-testid="lead-panel-close"]');
      expect(x.exists()).toBe(true);
      await x.trigger('click');
      expect(w.emitted('close')).toBeTruthy();
    });

    it('carregando mostra o esqueleto (sem spinner)', async () => {
      const w = mountPanel(
        vi.fn(() => new Promise(() => {})),
        vi.fn(),
        () => null
      );
      await flushPromises();
      expect(
        w.find('[data-testid="lead-panel-esqueleto"]').attributes('aria-busy')
      ).toBe('true');
      expect(w.findComponent({ name: 'Spinner' }).exists()).toBe(false);
    });

    it('erro: aviso e Tentar de novo', async () => {
      const w = mountPanel(
        vi.fn().mockRejectedValue(new Error('x')),
        vi.fn(),
        () => null
      );
      await flushPromises();
      expect(w.text()).toContain('RAMON.LEAD_PANEL.LOAD_ERROR');
      expect(w.find('[data-testid="lead-panel-retry"]').exists()).toBe(true);
    });

    it('com lead não há segunda barra: só o X do slot', async () => {
      const w = mountPanel();
      await flushPromises();
      expect(w.find('[data-testid="lead-panel-barra"]').exists()).toBe(false);
      expect(w.findAll('[data-testid="lead-panel-close"]')).toHaveLength(1);
    });

    it('devolve o foco ao X quando o lead carrega', async () => {
      let resolve;
      const lead$ = ref(null);
      const w = shallowMount(LeadConversationPanel, {
        attachTo: document.body,
        props: { conversationId: 42 },
        global: {
          plugins: [
            build(
              vi.fn(
                () =>
                  new Promise(r => {
                    resolve = r;
                  })
              ),
              vi.fn(),
              () => lead$.value
            ),
          ],
          mocks: { $t: k => k },
          stubs: {
            Button: { template: '<button />' },
            LeadPanelBody: { template: '<div><slot name="fechar" /></div>' },
          },
        },
      });
      w.find('[data-testid="lead-panel-close"]').element.focus();
      lead$.value = lead;
      resolve(lead);
      await flushPromises();
      expect(document.activeElement?.dataset.testid).toBe('lead-panel-close');
      w.unmount();
    });

    it('não renderiza mais a faixa de quem atende nem o título Lead', async () => {
      const w = mountPanel();
      await flushPromises();
      expect(w.findComponent({ name: 'FaixaQuemAtende' }).exists()).toBe(false);
      expect(w.text()).not.toContain('RAMON.LEAD_PANEL.TITLE');
    });
  });

  describe('caixa do escritório (ensure devolve null)', () => {
    const mountSemLead = (meta = {}, encaminharSpy = vi.fn()) =>
      shallowMount(LeadConversationPanel, {
        props: { conversationId: 42 },
        global: {
          plugins: [
            createStore({
              getters: {
                getSelectedChat: () => ({
                  id: 42,
                  meta,
                }),
              },
              modules: {
                leads: {
                  namespaced: true,
                  getters: { getLeadByConversationId: () => () => null },
                  actions: {
                    ensureForConversation: vi.fn().mockResolvedValue(null),
                    encaminharComercial: encaminharSpy,
                  },
                },
                theses: {
                  namespaced: true,
                  getters: { getTheses: () => [] },
                  actions: { get: vi.fn() },
                },
              },
            }),
          ],
          mocks: { $t: k => k },
          stubs: {
            LeadPanelBody: {
              name: 'LeadPanelBody',
              props: ['lead', 'context', 'conversationId'],
              template: '<div><slot name="fechar" /></div>',
            },
          },
        },
      });

    it('mostra o aviso e o botão de encaminhar na triagem da Recepção', async () => {
      const wrapper = mountSemLead();
      await flushPromises();
      expect(wrapper.text()).toContain('RAMON.LEAD_PANEL.SEM_LEAD');
      expect(
        wrapper.find('[data-testid="lead-panel-encaminhar-comercial"]').exists()
      ).toBe(true);
    });

    it.each([
      ['atribuída a um advogado', { assignee: { id: 7 } }],
      ['no time da Controladoria', { team: { name: 'controladoria' } }],
    ])('esconde o botão quando a conversa está %s', async (_, meta) => {
      const wrapper = mountSemLead(meta);
      await flushPromises();
      expect(wrapper.text()).toContain('RAMON.LEAD_PANEL.SEM_LEAD');
      expect(
        wrapper.find('[data-testid="lead-panel-encaminhar-comercial"]').exists()
      ).toBe(false);
    });

    it('clicar em encaminhar dispara a action com a conversa', async () => {
      const encaminhar = vi.fn().mockResolvedValue(lead);
      const wrapper = mountSemLead({}, encaminhar);
      await flushPromises();
      await wrapper
        .find('[data-testid="lead-panel-encaminhar-comercial"]')
        .trigger('click');
      expect(encaminhar).toHaveBeenCalledWith(expect.anything(), {
        conversationId: 42,
      });
    });

    it('fora do Escritório, encaminhar que falha rejeita em silêncio (sem useAlert)', async () => {
      useAlert.mockReset();
      const encaminhar = vi.fn().mockRejectedValue(new Error('x'));
      const wrapper = mountSemLead({}, encaminhar);
      await flushPromises();
      await wrapper
        .find('[data-testid="lead-panel-encaminhar-comercial"]')
        .trigger('click');
      await flushPromises();
      expect(encaminhar).toHaveBeenCalled();
      expect(useAlert).not.toHaveBeenCalled();
    });
  });

  describe('caixa do escritório com portaria_enabled', () => {
    const INBOX_ESCRITORIO = { id: 9, portaria_enabled: true };
    const CHAT_ESCRITORIO = { id: 42, inbox_id: 9, meta: {} };
    const montar = ({
      ensure = vi.fn().mockResolvedValue(null),
      encaminhar = vi.fn().mockResolvedValue(lead),
      leadGetter = () => null,
      inbox = INBOX_ESCRITORIO,
      attachTo,
    } = {}) =>
      shallowMount(LeadConversationPanel, {
        attachTo,
        props: { conversationId: 42 },
        global: {
          plugins: [
            createStore({
              getters: { getSelectedChat: () => CHAT_ESCRITORIO },
              modules: {
                inboxes: {
                  namespaced: true,
                  getters: { getInbox: () => () => inbox },
                },
                leads: {
                  namespaced: true,
                  getters: { getLeadByConversationId: () => leadGetter },
                  actions: {
                    ensureForConversation: ensure,
                    encaminharComercial: encaminhar,
                  },
                },
                theses: {
                  namespaced: true,
                  getters: { getTheses: () => [] },
                  actions: { get: vi.fn() },
                },
              },
            }),
          ],
          mocks: { $t: k => k },
          stubs: {
            Button: {
              props: ['label'],
              template: '<button>{{ label }}</button>',
            },
            LeadPanelBody: {
              name: 'LeadPanelBody',
              props: ['lead', 'context', 'conversationId'],
              template: '<div><slot name="fechar" /></div>',
            },
            ClientePanel: {
              name: 'ClientePanel',
              props: ['conversationId', 'encaminhando'],
              emits: ['close', 'encaminhar'],
              template: '<div><slot name="fechar" /></div>',
            },
          },
        },
      });
    const clientePanel = w => w.findComponent({ name: 'ClientePanel' });

    beforeEach(() => useAlert.mockReset());

    it('sem lead monta o ClientePanel no lugar da frase', async () => {
      const w = montar();
      await flushPromises();
      expect(clientePanel(w).exists()).toBe(true);
      expect(clientePanel(w).props('conversationId')).toBe(42);
      expect(w.text()).not.toContain('RAMON.LEAD_PANEL.SEM_LEAD');
      expect(w.find('[data-testid="lead-panel-barra"]').exists()).toBe(false);
    });

    it('com lead (encaminhada) segue no LeadPanelBody', async () => {
      const w = montar({
        ensure: vi.fn().mockResolvedValue(lead),
        leadGetter: () => lead,
      });
      await flushPromises();
      expect(w.findComponent({ name: 'LeadPanelBody' }).exists()).toBe(true);
      expect(clientePanel(w).exists()).toBe(false);
    });

    it('falha no ensure também monta o ClientePanel, sem o erro do lead', async () => {
      const w = montar({ ensure: vi.fn().mockRejectedValue(new Error('x')) });
      await flushPromises();
      expect(clientePanel(w).exists()).toBe(true);
      expect(w.find('[data-testid="lead-panel-retry"]').exists()).toBe(false);
      expect(w.text()).not.toContain('RAMON.LEAD_PANEL.LOAD_ERROR');
    });

    it('encaminhar do ClientePanel dispara leads/encaminharComercial com a conversa', async () => {
      let resolver;
      const lead$ = ref(null);
      const encaminhar = vi.fn(
        () =>
          new Promise(r => {
            resolver = r;
          })
      );
      const w = montar({ encaminhar, leadGetter: () => lead$.value });
      await flushPromises();
      clientePanel(w).vm.$emit('encaminhar');
      await flushPromises();
      expect(encaminhar).toHaveBeenCalledWith(expect.anything(), {
        conversationId: 42,
      });
      expect(clientePanel(w).props('encaminhando')).toBe(true);
      // a action grava o lead na store (MERGE_LEAD): o LeadPanelBody assume
      lead$.value = lead;
      resolver(lead);
      await flushPromises();
      expect(clientePanel(w).exists()).toBe(false);
      expect(w.findComponent({ name: 'LeadPanelBody' }).exists()).toBe(true);
      expect(useAlert).not.toHaveBeenCalled();
    });

    it('encaminhar que falha avisa, e o ClientePanel continua', async () => {
      const w = montar({
        encaminhar: vi.fn().mockRejectedValue(new Error('x')),
      });
      await flushPromises();
      clientePanel(w).vm.$emit('encaminhar');
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith(
        'RAMON.CLIENTE_PANEL.ERRO_ENCAMINHAR'
      );
      expect(clientePanel(w).exists()).toBe(true);
      expect(clientePanel(w).props('encaminhando')).toBe(false);
    });

    it('close do ClientePanel repassa close', async () => {
      const w = montar();
      await flushPromises();
      const x = clientePanel(w).find('[data-testid="lead-panel-close"]');
      expect(x.exists()).toBe(true);
      await x.trigger('click');
      expect(w.emitted('close')).toBeTruthy();
    });

    it('devolve o foco ao X quando o ClientePanel entra', async () => {
      let resolver;
      const w = montar({
        ensure: vi.fn(
          () =>
            new Promise(r => {
              resolver = r;
            })
        ),
        attachTo: document.body,
      });
      w.find('[data-testid="lead-panel-close"]').element.focus();
      resolver(null);
      await flushPromises();
      expect(clientePanel(w).exists()).toBe(true);
      expect(document.activeElement?.dataset.testid).toBe('lead-panel-close');
      w.unmount();
    });

    it('fora do escritório (portaria_enabled false), sem lead, mantém a frase de hoje', async () => {
      const w = montar({ inbox: { id: 9, portaria_enabled: false } });
      await flushPromises();
      expect(w.text()).toContain('RAMON.LEAD_PANEL.SEM_LEAD');
      expect(clientePanel(w).exists()).toBe(false);
    });
  });
});
