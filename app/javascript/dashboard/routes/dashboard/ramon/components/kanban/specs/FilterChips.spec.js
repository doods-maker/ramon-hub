import { mount } from '@vue/test-utils';
import FilterChips from '../FilterChips.vue';

const translate = (key, vars) =>
  vars ? `${key} ${JSON.stringify(vars)}` : key;

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: translate }),
}));

const stubStore = {
  getters: {
    'leadConfig/getChannels': [{ key: 'whatsapp', label: 'WhatsApp' }],
    'leadConfig/getStages': [
      { id: 1, name: 'Novo', probability: 50 },
      { id: 2, name: 'Assinatura', probability: 80 },
      { id: 3, name: 'Ganho', probability: 100, is_won: true },
      { id: 4, name: 'Perdido', probability: 0, is_lost: true },
    ],
    'agents/getAgents': [{ id: 3, name: 'Eduardo' }],
    'leads/getLeads': [
      { id: 10, lead_stage_id: 1, value: 100 },
      { id: 11, lead_stage_id: 2, value: 40 },
      { id: 12, lead_stage_id: 3, value: 900 },
      { id: 13, lead_stage_id: 4, value: 700 },
    ],
  },
  dispatch: vi.fn(),
};

const emptyFilters = {
  q: '',
  priority: null,
  agentId: null,
  source: '',
  channel: '',
  leadStageId: null,
  createdAfter: null,
  createdBefore: null,
  stalled: false,
  noOpenTask: false,
  overdueTask: false,
  taskDueToday: false,
  wonSince: null,
  newFromLp: false,
  closedAll: false,
};

const mountChips = (filters = {}, quadro = null) =>
  mount(FilterChips, {
    props: { filters: { ...emptyFilters, ...filters }, quadro },
    global: {
      mocks: { $t: translate },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = stubStore;
          },
        },
      ],
    },
  });

describe('FilterChips', () => {
  it('não renderiza chips sem filtro ativo (o resumo foi para o cabeçalho do board)', () => {
    const wrapper = mountChips();
    expect(wrapper.findAll('[data-testid^="filter-chip-"]')).toHaveLength(0);
    expect(wrapper.find('[data-testid="pipeline-summary"]').exists()).toBe(
      false
    );
  });

  it('mostra um chip por filtro ativo com o nome resolvido', () => {
    const wrapper = mountChips({
      agentId: 3,
      channel: 'whatsapp',
      stalled: true,
    });
    expect(
      wrapper.find('[data-testid="filter-chip-agentId"]').text()
    ).toContain('Eduardo');
    expect(
      wrapper.find('[data-testid="filter-chip-channel"]').text()
    ).toContain('WhatsApp');
    expect(wrapper.find('[data-testid="filter-chip-stalled"]').exists()).toBe(
      true
    );
  });

  it('a fila aberta aparece pelo nome, e o ✕ sai só dela', async () => {
    const wrapper = mountChips({ fila: 'para_validar' });
    expect(wrapper.find('[data-testid="filter-chip-fila"]').text()).toContain(
      'RAMON.FUNIL.FILAS.PARA_VALIDAR'
    );
    await wrapper
      .find('[data-testid="filter-chip-remove-fila"]')
      .trigger('click');
    expect(wrapper.emitted('update')).toEqual([[{ fila: '' }]]);
  });

  it('o ✕ do chip tem o hover e o anel de foco do kit', () => {
    const x = mountChips({ agentId: 3 }).find(
      '[data-testid="filter-chip-remove-agentId"]'
    );
    expect(x.classes()).toContain('hover:bg-n-hover');
    expect(x.classes()).toContain('focus-visible:outline-2');
  });

  it('o ✕ do chip emite update zerando SÓ aquele filtro', async () => {
    const wrapper = mountChips({ agentId: 3, channel: 'whatsapp' });
    await wrapper
      .find('[data-testid="filter-chip-remove-agentId"]')
      .trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({ agentId: null });
  });

  it('mostra chip removível pros atalhos do Painel do time (RS-29)', async () => {
    const wrapper = mountChips({
      sdrIds: '3',
      semResposta: true,
      vouPensarSemRetorno: '2026-12-01..2027-01-01',
    });
    expect(wrapper.find('[data-testid="filter-chip-sdrIds"]').text()).toContain(
      'Eduardo'
    );
    expect(
      wrapper.find('[data-testid="filter-chip-semResposta"]').exists()
    ).toBe(true);
    // fim exclusivo: o último dia é 31/12
    expect(
      wrapper.find('[data-testid="filter-chip-vouPensarSemRetorno"]').text()
    ).toContain('01/12–31/12');
    await wrapper
      .find('[data-testid="filter-chip-remove-vouPensarSemRetorno"]')
      .trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({
      vouPensarSemRetorno: null,
    });
    // período malformado não vira chip (o backend o ignora)
    expect(
      mountChips({ vouPensarSemRetorno: '2026-12-01' })
        .find('[data-testid="filter-chip-vouPensarSemRetorno"]')
        .exists()
    ).toBe(false);
  });

  it('mostra chip removível pros atalhos dos KPIs do Centro', async () => {
    const wrapper = mountChips({
      overdueTask: true,
      taskDueToday: true,
      wonSince: '2026-10-05',
      newFromLp: true,
    });
    expect(
      wrapper.find('[data-testid="filter-chip-wonSince"]').text()
    ).toContain('05/10');
    ['overdueTask', 'taskDueToday', 'newFromLp'].forEach(key => {
      expect(wrapper.find(`[data-testid="filter-chip-${key}"]`).exists()).toBe(
        true
      );
    });
    await wrapper
      .find('[data-testid="filter-chip-remove-wonSince"]')
      .trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({ wonSince: null });
  });

  it('chip de ganhos/perdidos de todas as datas volta aos 90 dias no ✕', async () => {
    const wrapper = mountChips({ closedAll: true });
    await wrapper
      .find('[data-testid="filter-chip-remove-closedAll"]')
      .trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({ closedAll: false });
  });

  it('chip de prioridade com o rótulo e o ✕ que limpa só ele', async () => {
    const wrapper = mountChips({ priority: 'urgent' });
    expect(
      wrapper.find('[data-testid="filter-chip-priority"]').text()
    ).toContain('CONVERSATION.PRIORITY.OPTIONS.URGENT');
    await wrapper
      .find('[data-testid="filter-chip-remove-priority"]')
      .trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({ priority: null });
  });

  it('chip neutro: rótulo separado do valor, sem o azul de antes', () => {
    const chip = mountChips({ agentId: 3 }).find(
      '[data-testid="filter-chip-agentId"]'
    );
    expect(chip.classes()).toContain('bg-n-sunken');
    expect(chip.classes().join(' ')).not.toContain('blue');
    expect(chip.text()).toBe('RAMON.FUNIL.FILTERS.AGENT: Eduardo');
    expect(chip.find('.font-medium.text-n-slate-12').text()).toBe('Eduardo');
  });

  it('o chip do quadro vem primeiro e o × emite removerQuadro', async () => {
    const wrapper = mountChips({ agentId: 3 }, { id: 1, name: 'Trabalhista' });
    const chaves = wrapper
      .findAll('[data-testid^="filter-chip-"]')
      .map(c => c.attributes('data-testid'))
      .filter(id => !id.includes('remove'));
    expect(chaves).toEqual(['filter-chip-quadro', 'filter-chip-agentId']);
    await wrapper
      .find('[data-testid="filter-chip-remove-quadro"]')
      .trigger('click');
    expect(wrapper.emitted().removerQuadro).toHaveLength(1);
    expect(wrapper.emitted().update).toBeUndefined();
  });

  it('busca vira chip com o texto entre aspas e aria-label próprio', () => {
    const wrapper = mountChips({ q: 'Kowalski' });
    expect(wrapper.find('[data-testid="filter-chip-q"]').text()).toContain(
      'RAMON.FUNIL.CHIPS.BUSCA_VALOR'
    );
    expect(
      wrapper
        .find('[data-testid="filter-chip-remove-q"]')
        .attributes('aria-label')
    ).toBe('RAMON.FUNIL.CHIPS.LIMPAR_BUSCA');
  });
});
