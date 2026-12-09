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

const mountBanner = ({ lead, chatId = 42, props = {} } = {}) => {
  const ensure = vi.fn().mockResolvedValue(lead);
  const store = createStore({
    getters: { getSelectedChat: () => ({ id: chatId }) },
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

  it('compacto: só o ícone, com o rótulo no aria-label e no title (e o chip de SLA só com o ícone)', async () => {
    const { wrapper } = mountBanner({
      lead: structuredClone({
        ...baseLead,
        stalled: true,
        sla: { due_at: '2099-01-01T00:00:00Z', replied_at: null, minutes: 15 },
      }),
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
    const chip = wrapper.find('[data-testid="lead-sla-chip"]');
    expect(chip.text()).toBe('');
    expect(chip.attributes('title')).toContain('RAMON.SLA.CHIP_PENDING');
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
      getters: { getSelectedChat: () => ({ id: 42 }) },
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

  describe('chip de SLA', () => {
    const mountWithSla = async sla => {
      const { wrapper } = mountBanner({
        lead: structuredClone({ ...baseLead, sla }),
      });
      await flushPromises();
      return wrapper;
    };

    it('respondido dentro do prazo → chip ok com minutos gastos', async () => {
      const due = new Date('2026-08-15T12:15:00Z');
      const wrapper = await mountWithSla({
        due_at: due.toISOString(),
        replied_at: '2026-08-15T12:05:00Z',
        minutes: 15,
      });
      const chip = wrapper.find('[data-testid="lead-sla-chip"]');
      expect(chip.exists()).toBe(true);
      expect(chip.classes().join(' ')).toContain('n-teal');
    });

    it('pendente e dentro do prazo → chip âmbar', async () => {
      const wrapper = await mountWithSla({
        due_at: '2099-01-01T00:00:00Z',
        replied_at: null,
        minutes: 15,
      });
      expect(
        wrapper.find('[data-testid="lead-sla-chip"]').classes().join(' ')
      ).toContain('n-amber');
    });

    it('pendente e vencido → chip estourado', async () => {
      const wrapper = await mountWithSla({
        due_at: '2020-01-01T00:00:00Z',
        replied_at: null,
        minutes: 15,
      });
      expect(
        wrapper.find('[data-testid="lead-sla-chip"]').classes().join(' ')
      ).toContain('n-ruby');
    });

    it('sem sla no payload → sem chip', async () => {
      const wrapper = await mountWithSla(null);
      expect(wrapper.find('[data-testid="lead-sla-chip"]').exists()).toBe(
        false
      );
    });
  });
});
