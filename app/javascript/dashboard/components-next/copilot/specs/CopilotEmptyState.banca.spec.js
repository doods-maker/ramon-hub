import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import CopilotEmptyState from '../CopilotEmptyState.vue';

withFullI18n();

vi.mock('dashboard/composables/store', async () => {
  const { ref } = await import('vue');
  return { useMapGetter: () => ref({ id: 1 }) };
});
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { accountId: 2 } }),
}));
const papel = vi.hoisted(() => ({ admin: true }));
vi.mock('dashboard/composables/useAdmin', async () => {
  const { computed } = await import('vue');
  return { useAdmin: () => ({ isAdmin: computed(() => papel.admin) }) };
});

const montar = props =>
  mount(CopilotEmptyState, {
    props: { hasAssistants: true, ...props },
    global: { stubs: { RouterLink: true } },
  });

const rotulos = wrapper => wrapper.findAll('button').map(b => b.text());

describe('atalhos do painel do Copiloto', () => {
  it('equipe com conversa aberta: os 3 atalhos do caso; o clique manda o pedido', async () => {
    const wrapper = montar({ equipe: true, naConversa: true });

    expect(rotulos(wrapper).slice(0, 3)).toEqual([
      "This client's case status",
      'Missing documents',
      'Prepare the meeting',
    ]);
    expect(wrapper.text()).toContain('Ask about the open case');
    expect(wrapper.text()).toContain('Nothing goes to the client.');

    await wrapper.findAll('button')[0].trigger('click');
    expect(wrapper.emitted('useSuggestion')[0][0]).toContain('AdvBox');
  });

  it('equipe fora de conversa: agenda, funil e prazos, sem falar de caso aberto', () => {
    const wrapper = montar({ equipe: true, naConversa: false });

    expect(rotulos(wrapper).slice(0, 3)).toEqual([
      "Today's agenda",
      'Funnel today',
      "This week's AdvBox deadlines",
    ]);
    expect(wrapper.text()).toContain('Ask about the schedule, the funnel');
    expect(wrapper.text()).not.toContain('open case');
  });

  it('assistente de leads: só os comandos do Chatwoot', () => {
    const daBanca = ["This client's case status", "Today's agenda"];
    [true, false].forEach(naConversa => {
      const lista = rotulos(montar({ equipe: false, naConversa }));
      expect(lista.length).toBeGreaterThan(0);
      expect(lista.some(rotulo => daBanca.includes(rotulo))).toBe(false);
    });
  });
});

// Criar assistente é tela de admin (IA-03): quem não é admin não ganha link para ela.
describe('sem assistente', () => {
  afterEach(() => {
    papel.admin = true;
  });

  it('admin vê o link para criar', () => {
    const wrapper = montar({ hasAssistants: false });
    expect(wrapper.find('router-link-stub').exists()).toBe(true);
  });

  it('quem não é admin lê que precisa pedir a um administrador, sem link', () => {
    papel.admin = false;
    const wrapper = montar({ hasAssistants: false });
    expect(wrapper.find('router-link-stub').exists()).toBe(false);
    expect(wrapper.text()).toContain(
      'Ask an administrator to create the assistant'
    );
  });
});
