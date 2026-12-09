import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import LeadFollowUpBanner from '../LeadFollowUpBanner.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const updateSpy = vi.fn();
const settings = {};
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: { value: settings },
    updateUISettings: (...a) => updateSpy(...a),
  }),
}));

const baseLead = {
  id: 1,
  conversation_id: 42,
  stalled: false,
  follow_up_count: 0,
  stage_entered_at: '2026-07-10T12:00:00Z',
};

const mountBanner = ({
  lead,
  chatId = 42,
  chat = { id: chatId },
  inbox = {},
  props = {},
} = {}) => {
  const ensure = vi.fn().mockResolvedValue(lead);
  const store = createStore({
    getters: {
      getSelectedChat: () => chat,
      'inboxes/getInbox': () => () => inbox,
    },
    modules: {
      leads: {
        namespaced: true,
        getters: {
          getLeadByConversationId: () => id =>
            lead && lead.conversation_id === id ? lead : undefined,
        },
        actions: { peekForConversation: ensure },
      },
    },
  });
  const wrapper = mount(LeadFollowUpBanner, {
    props,
    global: { plugins: [store], mocks: { $t: k => k } },
  });
  return { wrapper, ensure };
};

describe('LeadFollowUpBanner.vue', () => {
  beforeEach(() => {
    updateSpy.mockClear();
    settings.is_contact_sidebar_open = false;
  });

  it('shows the stalled pill with the days count', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, stalled: true }),
    });
    await flushPromises();
    const pill = wrapper.find('[data-testid="lead-follow-up-banner"]');
    expect(pill.exists()).toBe(true);
    expect(pill.text()).toContain('RAMON.FOLLOW_UP.BANNER_STALLED');
  });

  it('shows the retries part when follow_up_count > 0 (without stalled)', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, follow_up_count: 3 }),
    });
    await flushPromises();
    const pill = wrapper.find('[data-testid="lead-follow-up-banner"]');
    expect(pill.text()).toContain('RAMON.FOLLOW_UP.BANNER_RETRIES');
    expect(pill.text()).not.toContain('RAMON.FOLLOW_UP.BANNER_STALLED');
  });

  it('compacto: só o ícone, com o rótulo no aria-label e no title', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, stalled: true }),
      props: { compacto: true },
    });
    await flushPromises();
    const botao = wrapper.find('[data-testid="lead-follow-up-banner"]');
    expect(botao.text()).toBe('');
    expect(botao.attributes('aria-label')).toContain(
      'RAMON.FOLLOW_UP.BANNER_STALLED'
    );
    expect(botao.attributes('title')).toContain(
      'RAMON.FOLLOW_UP.BANNER_STALLED'
    );
  });

  it('renders nothing when the lead is neither stalled nor followed up', async () => {
    const { wrapper } = mountBanner({ lead: structuredClone(baseLead) });
    await flushPromises();
    expect(wrapper.find('[data-testid="lead-follow-up-banner"]').exists()).toBe(
      false
    );
  });

  it('opens the lead panel on click (same effect as the toggle)', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, stalled: true }),
    });
    await flushPromises();
    await wrapper
      .find('[data-testid="lead-follow-up-banner"]')
      .trigger('click');
    expect(updateSpy).toHaveBeenCalledWith({
      is_contact_sidebar_open: true,
      is_copilot_panel_open: false,
    });
  });

  // Eduardo 08/12: clicar de novo na retomada fecha o painel.
  it('closes the lead panel on click when it is already open', async () => {
    settings.is_contact_sidebar_open = true;
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, follow_up_count: 1 }),
    });
    await flushPromises();
    await wrapper
      .find('[data-testid="lead-follow-up-banner"]')
      .trigger('click');
    expect(updateSpy).toHaveBeenCalledWith({
      is_contact_sidebar_open: false,
      is_copilot_panel_open: false,
    });
  });

  it('uses the same header button style as the others (amber only on the icon)', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({ ...baseLead, follow_up_count: 1 }),
    });
    await flushPromises();
    const b = wrapper.find('[data-testid="lead-follow-up-banner"]');
    expect(b.element.tagName).toBe('BUTTON');
    expect(b.classes()).toEqual(
      expect.arrayContaining(['border-n-weak', 'bg-n-surface-1', 'h-8'])
    );
  });

  it('dispatches peekForConversation when the lead is not in the store', async () => {
    const { wrapper, ensure } = mountBanner({ lead: null });
    await flushPromises();
    expect(ensure).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
    });
    expect(wrapper.find('[data-testid="lead-follow-up-banner"]').exists()).toBe(
      false
    );
  });

  it('shows the banner from the peek result when the getter misses (contact fallback)', async () => {
    // lead achado por contato: conversation_id aponta pra OUTRA conversa
    const fallbackLead = structuredClone({
      ...baseLead,
      conversation_id: 7,
      stalled: true,
    });
    const ensure = vi.fn().mockResolvedValue(fallbackLead);
    const store = createStore({
      getters: {
        getSelectedChat: () => ({ id: 42 }),
        'inboxes/getInbox': () => () => ({}),
      },
      modules: {
        leads: {
          namespaced: true,
          getters: { getLeadByConversationId: () => () => undefined },
          actions: { peekForConversation: ensure },
        },
      },
    });
    const wrapper = mount(LeadFollowUpBanner, {
      global: { plugins: [store], mocks: { $t: k => k } },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="lead-follow-up-banner"]').exists()).toBe(
      true
    );
  });

  it('does not dispatch when the lead is already in the store', async () => {
    const { ensure } = mountBanner({
      lead: structuredClone({ ...baseLead, stalled: true }),
    });
    await flushPromises();
    expect(ensure).not.toHaveBeenCalled();
  });

  // CV-04: a mesma regra e o mesmo relógio do selo da lista (só aberta, até 24 h, o tempo anda).
  describe('prazo da 1ª resposta (igual à lista)', () => {
    const AGORA = new Date('2026-12-09T13:00:00Z').getTime();
    const comercial = { auto_create_lead: true, first_response_sla_minutes: 5 };
    const conversa = (extra = {}) => ({
      id: 42,
      status: 'open',
      created_at: AGORA / 1000 - 120, // chegou há 2 min
      ...extra,
    });
    const mountComPrazo = async (chat, inbox = comercial) => {
      const { wrapper } = mountBanner({
        lead: structuredClone(baseLead),
        chat,
        inbox,
      });
      await flushPromises();
      return wrapper;
    };

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(AGORA);
    });
    afterEach(() => vi.useRealTimers());

    it('aberta sem resposta: o selo conta e anda a cada segundo', async () => {
      const wrapper = await mountComPrazo(conversa());
      const selo = () => wrapper.find('[data-testid="selo-prazo"]');
      expect(selo().text()).toBe('3:00');

      await vi.advanceTimersByTimeAsync(1000);
      expect(selo().text()).toBe('2:59');
    });

    it.each([
      ['pendente (fila da IA)', conversa({ status: 'pending' })],
      ['já respondida', conversa({ first_reply_created_at: AGORA / 1000 })],
      ['chegou há 3 semanas', conversa({ created_at: AGORA / 1000 - 1814400 })],
    ])('%s: sem selo', async (_, chat) => {
      const wrapper = await mountComPrazo(chat);
      expect(wrapper.find('[data-testid="selo-prazo"]').exists()).toBe(false);
    });

    it('o corte de 24 h anda com o relógio: o selo sai quando passa de 24 h', async () => {
      // prazo (5 min) venceu há 24 h menos 1 s
      const wrapper = await mountComPrazo(
        conversa({ created_at: AGORA / 1000 - 300 - 86400 + 1 })
      );
      expect(wrapper.find('[data-testid="selo-prazo"]').exists()).toBe(true);

      await vi.advanceTimersByTimeAsync(2000);
      expect(wrapper.find('[data-testid="selo-prazo"]').exists()).toBe(false);
    });

    it('caixa sem funil de leads: sem selo', async () => {
      const wrapper = await mountComPrazo(conversa(), {});
      expect(wrapper.find('[data-testid="selo-prazo"]').exists()).toBe(false);
    });

    it('não mostra mais o chip verde "SLA 1º contato" do lead', async () => {
      const { wrapper } = mountBanner({
        lead: structuredClone({
          ...baseLead,
          sla: {
            due_at: '2026-08-15T12:15:00Z',
            replied_at: '2026-08-15T12:05:00Z',
            minutes: 15,
          },
        }),
      });
      await flushPromises();
      expect(wrapper.find('[data-testid="lead-sla-chip"]').exists()).toBe(
        false
      );
    });
  });
});
