import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { ref } from 'vue';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import FunilEmNumeros from '../FunilEmNumeros.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const routerPush = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({ query: {} }),
}));

const dispatchSpy = vi.fn();
const dataRef = ref(null);
const flagsRef = ref({ hasError: false });
const roleRef = ref('administrator');
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy }),
  useStoreGetters: () => ({
    'ramonDashboard/getData': dataRef,
    'ramonDashboard/getUIFlags': flagsRef,
    getCurrentRole: roleRef,
  }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));

const payload = () => ({
  today: {
    tasks_overdue: {
      count: 1,
      items: [
        {
          id: 7,
          lead_id: 1,
          lead_name: 'Maria de Lourdes',
          title: 'Ligar após perícia',
          due_at: '2026-07-20T12:00:00Z',
          dcb_em: '2019-01-10',
          benefit_monthly_value: '1412.0',
        },
      ],
    },
    tasks_today: { count: 5, items: [] },
    stalled: {
      count: 1,
      items: [
        {
          id: 2,
          name: 'Sebastião Ramos',
          stage_name: 'Qualificado',
          days_in_stage: 14,
          conversation_id: 9,
          contact_phone: '+554899999999',
          dcb_em: null,
          benefit_monthly_value: null,
        },
      ],
    },
    no_next_action: { count: 0, items: [] },
    new_from_lp: { count: 6, items: [] },
  },
  funnel: [
    {
      stage_id: 1,
      name: 'Novo',
      color: '#c9a97c',
      count: 18,
      total_value: 132000,
      weighted_value: 66000,
      is_won: false,
      is_lost: false,
    },
    {
      stage_id: 5,
      name: 'Ganhamos',
      color: '#12a594',
      count: 3,
      total_value: 95000,
      weighted_value: 95000,
      is_won: true,
      is_lost: false,
    },
  ],
  week: {
    won: 5,
    won_since: '2026-07-20',
    won_prev: 2,
    won_prev_window: {
      inicio: '2026-07-13T00:00:00-03:00',
      fim: '2026-07-15T10:00:00-03:00',
    },
    nps: { media: 9.4, respostas: 3 },
  },
  history: [
    { date: '2026-07-22', leads_count: 30, value_sum: 590000 },
    { date: '2026-07-23', leads_count: 32, value_sum: 616000 },
  ],
  goal: { target: 12, done: 5 },
  forecast_total: 187000,
  conversion: [
    { stage_id: 1, name: 'Novo', entered: 18, advanced: 11, rate: 61 },
  ],
  team_week: [
    {
      user_id: 1,
      name: 'Eduardo',
      avatar_url: null,
      won_count: 3,
      won_value: 95000,
      activities_count: 28,
    },
  ],
  agenda_today: [
    {
      id: 11,
      lead_id: 4,
      lead_name: 'Antônio Carlos',
      title: 'Reunião de fechamento',
      due_at: '2026-07-23T18:00:00Z',
      user_name: 'Camila',
      source: 'Cal.com',
    },
  ],
  losses_by_thesis: {
    window_days: 90,
    theses: [
      {
        thesis_id: 1,
        name: 'Restabelecimento B31',
        total: 8,
        prev_total: 5,
        reasons: [
          { reason: 'Sem carência', count: 4 },
          { reason: 'Fechou c/ outro', count: 2 },
          { reason: 'Sem interesse', count: 2 },
        ],
      },
    ],
  },
  sla_today: { breached: 2, avg_first_response_minutes: 12.5 },
});

enableAutoUnmount(afterEach);
const mountPage = async (data = payload()) => {
  dataRef.value = data;
  const wrapper = mount(FunilEmNumeros, {
    global: { mocks: { $t: k => k } },
  });
  await flushPromises();
  return wrapper;
};

describe('FunilEmNumeros.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleRef.value = 'administrator';
    flagsRef.value = { hasError: false };
  });

  it('renders the six KPIs and the SLA subline', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="kpi-overdue"]').text()).toContain('1');
    expect(wrapper.find('[data-testid="kpi-today"]').text()).toContain('5');
    expect(wrapper.find('[data-testid="kpi-new_from_lp"]').text()).toContain(
      '6'
    );
    expect(wrapper.find('[data-testid="kpi-won_week"]').text()).toContain('5');
    // ganhos: diferença absoluta contra a semana passada até o mesmo momento
    expect(
      wrapper
        .find('[data-testid="kpi-won_week"] [data-testid="variacao"]')
        .text()
    ).toContain('▲ 3');
    // retrato de agora: sem variação
    expect(
      wrapper
        .find('[data-testid="kpi-overdue"] [data-testid="variacao"]')
        .exists()
    ).toBe(false);
    expect(wrapper.find('[data-testid="kpi-forecast"]').text()).toContain('R$');
    expect(wrapper.find('[data-testid="sla-line"]').text()).toContain(
      'RAMON.COMMAND.SLA.BREACHED'
    );
  });
  it('KPI click opens the Funil with ONLY that filter on', async () => {
    const wrapper = await mountPage();
    const cases = [
      ['overdue', { overdueTask: true }],
      ['today', { taskDueToday: true }],
      ['stalled', { stalled: true }],
      ['new_from_lp', { newFromLp: true }],
      ['won_week', { wonSince: '2026-07-20' }],
    ];
    await Promise.all(
      cases.map(([key]) =>
        wrapper.find(`[data-testid="kpi-${key}"]`).trigger('click')
      )
    );
    cases.forEach(([, filter]) => {
      expect(dispatchSpy).toHaveBeenCalledWith('leads/setFilters', {
        ...EMPTY_FILTERS,
        ...filter,
      });
    });
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
    // os demais filtros persistidos vão zerados, não herdados
    const [, sent] = dispatchSpy.mock.calls.find(
      ([action]) => action === 'leads/setFilters'
    );
    expect(sent).toMatchObject({ agentId: null, q: '', leadStageId: null });
  });

  it('forecast KPI is not clickable', async () => {
    const wrapper = await mountPage();
    const forecast = wrapper.find('[data-testid="kpi-forecast"]');
    expect(forecast.element.tagName).toBe('DIV');
    await forecast.trigger('click');
    expect(dispatchSpy).not.toHaveBeenCalledWith(
      'leads/setFilters',
      expect.anything()
    );
  });

  it('opens the funnel with ONLY that stage on, fetching once', async () => {
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="funnel-stage"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
    // zera o filtro salvo (o "Vencidas" de ontem não soma com a etapa)
    expect(dispatchSpy).toHaveBeenCalledWith('leads/setFilters', {
      ...EMPTY_FILTERS,
      leadStageId: '1',
    });
    // o setFilters já busca: nada de um segundo leads/get
    expect(dispatchSpy).not.toHaveBeenCalledWith('leads/get');
  });

  it('history shows weekly points back from the latest and the change', async () => {
    const data = payload();
    // 15 snapshots diários: 01/07 … 15/07 → pontos em 01/07, 08/07 e 15/07
    data.history = Array.from({ length: 15 }, (_, i) => ({
      date: `2026-07-${String(i + 1).padStart(2, '0')}`,
      leads_count: 20 + i,
      value_sum: 100000 + i * 1000,
    }));
    const wrapper = await mountPage(data);
    const points = wrapper.findAll('[data-testid="history-point"]');
    expect(points.map(p => p.text().slice(0, 5))).toEqual([
      '01/07',
      '08/07',
      '15/07',
    ]);
    const delta = wrapper.find('[data-testid="history-delta"]').text();
    expect(delta).toContain('+R$');
    expect(delta).toContain('14');
  });

  it('shows losses by thesis for admins only', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="losses-by-thesis"]').exists()).toBe(
      true
    );
    roleRef.value = 'agent';
    const agentWrapper = await mountPage();
    expect(agentWrapper.find('[data-testid="losses-by-thesis"]').exists()).toBe(
      false
    );
  });

  it('o número de parados usa a cor de "parado" da tabela de motivos', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="kpi-stalled"] p').classes()).toContain(
      'text-[rgb(var(--ramon-atencao-texto))]'
    );
  });

  // HJ-09: jurídico e recepção recebem o painel enxuto, sem estes números.
  it('sem acesso aos números: diz de quem são, sem zeros falsos', async () => {
    const wrapper = await mountPage({ painel: 'enxuto', agenda_today: [] });
    expect(wrapper.find('[data-testid="numeros-vazio"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="kpi-strip"]').exists()).toBe(false);
  });

  it('falhou: aviso com Tentar de novo, sem zeros falsos', async () => {
    flagsRef.value = { hasError: true };
    const wrapper = await mountPage(null);
    expect(wrapper.find('[data-testid="kpi-strip"]').exists()).toBe(false);
    dispatchSpy.mockClear();
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
  });
});
