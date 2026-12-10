import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { ref } from 'vue';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import { createStore } from 'vuex';
import leadsModule, { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import CommandCenter from '../CommandCenter.vue';
import { oferecerDesfazer } from '../../components/AvisoDesfazer.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const routerPush = vi.fn();
let routeQuery = {};
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => ({ query: routeQuery }),
}));

const dispatchSpy = vi.fn();
const dataRef = ref(null);
const flagsRef = ref({ isFetching: false, hasError: false });
const userRef = ref({ name: 'Eduardo Schlata' });
const roleRef = ref('administrator');
const teamsRef = ref([]);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy }),
  useStoreGetters: () => ({
    'ramonDashboard/getData': dataRef,
    'ramonDashboard/getUIFlags': flagsRef,
    getCurrentUser: userRef,
    getCurrentRole: roleRef,
    'teams/getMyTeams': teamsRef,
  }),
}));

vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));

// Captura o mapa de atalhos pra disparar as ações direto nos testes.
let keyHandlers = {};
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: events => {
    keyHandlers = events;
  },
}));

vi.mock('dashboard/api/ramonEsteira', () => ({
  default: { get: vi.fn(), done: vi.fn(), desfazer: vi.fn() },
}));
vi.mock('../../components/AvisoDesfazer.vue', () => ({
  default: {},
  oferecerDesfazer: vi.fn(),
}));

vi.mock('dashboard/api/ramonCopilot', () => ({
  default: { generate: vi.fn() },
}));

// A fila do Centro é a fila da Esteira: mesma ordem, mesmos itens.
const esteira = () => ({
  items: [
    {
      lead_id: 1,
      name: 'Maria de Lourdes',
      stage_name: 'Novo',
      value: 16900,
      conversation_id: null,
      task_id: 7,
      reasons: [
        { key: 'PRESCRIPTION_BLEEDING', params: { monthly: 1412 } },
        { key: 'TASK_OVERDUE', params: { title: 'Ligar após perícia' } },
      ],
    },
    {
      lead_id: 2,
      name: 'Sebastião Ramos',
      stage_name: 'Qualificado',
      value: null,
      conversation_id: 9,
      task_id: null,
      reasons: [{ key: 'STALLED', params: { days: 14 } }],
    },
  ],
  board: { total: 2, value_sum: 16900, done_today: 5 },
});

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

// NightCopilot tem store/specs próprios — aqui entra como stub.
// Store real dos leads por trás do spy: o teste vê o dock de verdade (HJ-02).
const comDockReal = () => {
  const store = createStore({
    modules: {
      leads: { ...leadsModule, state: () => ({ ...leadsModule.state }) },
    },
  });
  dispatchSpy.mockImplementation((action, dados) =>
    action.startsWith('leads/') ? store.dispatch(action, dados) : undefined
  );
  return store;
};

const mountPage = async (data = payload(), queue = esteira()) => {
  dataRef.value = data;
  RamonEsteiraAPI.get.mockResolvedValue({ data: queue });
  const wrapper = mount(CommandCenter, {
    global: {
      mocks: { $t: k => k },
      stubs: { NightCopilot: true, AtendimentosHoje: true, MeuDiaAdvbox: true },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('CommandCenter.vue', () => {
  // Tela montada fica escutando a volta à aba: desmonta a de cada teste.
  enableAutoUnmount(afterEach);
  beforeEach(() => {
    routeQuery = {};
    vi.clearAllMocks();
    dispatchSpy.mockReset();
    dataRef.value = null;
    flagsRef.value = { isFetching: false, hasError: false };
    roleRef.value = 'administrator';
    teamsRef.value = [];
    keyHandlers = {};
  });

  it('"Atendimentos de hoje" (Chegou) só pra quem é do time recepção', async () => {
    const admin = await mountPage();
    expect(dispatchSpy).toHaveBeenCalledWith('teams/get');
    expect(admin.findComponent({ name: 'AtendimentosHoje' }).exists()).toBe(
      false
    );

    teamsRef.value = [{ id: 2, name: 'recepção', is_member: true }];
    const recepcao = await mountPage();
    expect(recepcao.findComponent({ name: 'AtendimentosHoje' }).exists()).toBe(
      true
    );
  });

  it('time advogados: Hoje = agenda do ADVBOX + esteira, sem o painel comercial', async () => {
    roleRef.value = 'agent';
    teamsRef.value = [{ id: 3, name: 'advogados', is_member: true }];
    const advogada = await mountPage();
    expect(
      advogada.findComponent({ name: 'MeuDiaAdvbox' }).props('comAgenda')
    ).toBe(true);
    ['kpi-strip', 'daily-goal', 'start-day'].forEach(id =>
      expect(advogada.find(`[data-testid="${id}"]`).exists()).toBe(false)
    );
  });

  it('fora do jurídico: painel comercial + só o bloco da esteira (sem agenda)', async () => {
    const admin = await mountPage();
    expect(
      admin.findComponent({ name: 'MeuDiaAdvbox' }).props('comAgenda')
    ).toBe(false);
    expect(admin.find('[data-testid="kpi-strip"]').exists()).toBe(true);

    teamsRef.value = [{ id: 3, name: 'advogados', is_member: true }];
    const adminAdvogado = await mountPage();
    expect(
      adminAdvogado.findComponent({ name: 'MeuDiaAdvbox' }).props('comAgenda')
    ).toBe(true);
    expect(adminAdvogado.find('[data-testid="kpi-strip"]').exists()).toBe(true);
  });

  it.each(['advogados', 'recepção'])(
    'time %s: sem fila de vendas nem painel comercial na tela (HJ-09)',
    async time => {
      roleRef.value = 'agent';
      teamsRef.value = [{ id: 3, name: time, is_member: true }];
      // o servidor manda só a agenda do dia para eles
      const tela = await mountPage({ painel: 'enxuto', agenda_today: [] });
      expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
      ['kpi-strip', 'daily-goal', 'start-day', 'queue-hero'].forEach(id =>
        expect(tela.find(`[data-testid="${id}"]`).exists()).toBe(false)
      );
      expect(tela.find('.animate-pulse').exists()).toBe(false);
    }
  );

  it('recepção: a agenda do dia volta, junto com os atendimentos (HJ-09)', async () => {
    roleRef.value = 'agent';
    const agenda = [
      { id: 5, lead_id: 1, title: 'Reunião', due_at: '2026-12-09T15:00:00Z' },
    ];
    teamsRef.value = [{ id: 2, name: 'recepção', is_member: true }];
    const recepcao = await mountPage({
      painel: 'enxuto',
      agenda_today: agenda,
    });
    expect(
      recepcao.findComponent({ name: 'AgendaToday' }).props('items')
    ).toEqual(agenda);
    teamsRef.value = [{ id: 3, name: 'advogados', is_member: true }];
    const advogada = await mountPage({ painel: 'enxuto', agenda_today: [] });
    expect(advogada.findComponent({ name: 'AgendaToday' }).exists()).toBe(
      false
    );
  });

  it('vendedor: painel e times saem juntos; a fila vem quando o time chega', async () => {
    roleRef.value = 'agent';
    teamsRef.value = [{ id: 4, name: 'sdr', is_member: true }];
    let timeChegou;
    dispatchSpy.mockImplementation(acao =>
      acao === 'teams/get'
        ? new Promise(r => {
            timeChegou = r;
          })
        : undefined
    );
    dataRef.value = payload();
    RamonEsteiraAPI.get.mockResolvedValue({ data: esteira() });
    const tela = mount(CommandCenter, {
      global: {
        mocks: { $t: k => k },
        stubs: {
          NightCopilot: true,
          AtendimentosHoje: true,
          MeuDiaAdvbox: true,
        },
      },
    });
    await flushPromises();
    expect(dispatchSpy).toHaveBeenCalledWith('teams/get');
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
    expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
    expect(tela.find('[data-testid="kpi-strip"]').exists()).toBe(false);

    timeChegou();
    await flushPromises();
    expect(RamonEsteiraAPI.get).toHaveBeenCalledTimes(1);
    expect(
      dispatchSpy.mock.calls.filter(([acao]) => acao === 'ramonDashboard/fetch')
    ).toHaveLength(1);
    expect(tela.find('[data-testid="kpi-strip"]').exists()).toBe(true);
  });

  it('não conseguiu carregar o time: fica sem painel comercial e oferece tentar de novo', async () => {
    roleRef.value = 'agent';
    teamsRef.value = [{ id: 4, name: 'sdr', is_member: true }];
    dispatchSpy.mockImplementation(acao =>
      acao === 'teams/get' ? Promise.reject(new Error('rede')) : undefined
    );
    const tela = await mountPage();
    ['kpi-strip', 'queue-hero', 'start-day'].forEach(id =>
      expect(tela.find(`[data-testid="${id}"]`).exists()).toBe(false)
    );
    expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
    const aviso = tela.find('[data-testid="times-erro"]');
    expect(aviso.text()).toContain('RAMON.COMMAND.TIMES_ERRO');

    dispatchSpy.mockImplementation(() => undefined);
    await aviso.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(tela.find('[data-testid="times-erro"]').exists()).toBe(false);
    expect(tela.find('[data-testid="kpi-strip"]').exists()).toBe(true);
    expect(RamonEsteiraAPI.get).toHaveBeenCalledTimes(1);
  });

  it('recarregando, a fila fica na tela esmaecida', async () => {
    const tela = await mountPage();
    let responder;
    RamonEsteiraAPI.get.mockReturnValue(
      new Promise(r => {
        responder = r;
      })
    );
    // Recarregar mora no "⋯" da página (7.1)
    await tela.find('[data-testid="pagina-mais-acoes"]').trigger('click');
    await tela.find('[data-testid="reload"]').trigger('click');
    expect(tela.find('[data-testid="queue-coluna"]').classes()).toContain(
      'opacity-50'
    );
    responder({ data: esteira() });
    await flushPromises();
    expect(tela.find('[data-testid="queue-coluna"]').classes()).not.toContain(
      'opacity-50'
    );
  });

  it('volta à aba depois de 2 minutos: atualiza painel e fila, mantendo o lead da frente (HJ-22)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let estado = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => estado,
    });
    const tela = await mountPage();
    await tela.find('[data-testid="queue-next-item"]').trigger('click');
    expect(tela.find('[data-testid="queue-hero"]').text()).toContain(
      'Sebastião'
    );
    dispatchSpy.mockClear();
    RamonEsteiraAPI.get.mockClear();
    estado = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(2 * 60 * 1000);
    estado = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await flushPromises();
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
    expect(RamonEsteiraAPI.get).toHaveBeenCalledTimes(1);
    expect(tela.find('[data-testid="queue-hero"]').text()).toContain(
      'Sebastião'
    );
    vi.useRealTimers();
  });

  it('"Enquanto você dormia" some para o jurídico e a recepção; o gestor continua vendo (HJ-04)', async () => {
    const copiloto = w => w.find('night-copilot-stub').exists();
    roleRef.value = 'agent';
    teamsRef.value = [{ id: 3, name: 'advogados', is_member: true }];
    expect(copiloto(await mountPage())).toBe(false);
    teamsRef.value = [{ id: 2, name: 'recepção', is_member: true }];
    expect(copiloto(await mountPage())).toBe(false);
    teamsRef.value = [{ id: 4, name: 'sdr', is_member: true }];
    expect(copiloto(await mountPage())).toBe(true);
    roleRef.value = 'administrator';
    teamsRef.value = [{ id: 2, name: 'recepção', is_member: true }];
    expect(copiloto(await mountPage())).toBe(true);
  });

  it('meta: o gestor vê a do escritório e a dele embaixo; o vendedor, só a própria (HJ-05)', async () => {
    const gestor = await mountPage({
      ...payload(),
      goal: { target: 12, done: 9 },
      goal_pessoal: { target: 12, done: 2 },
    });
    const metaGestor = gestor.find('[data-testid="daily-goal"]').text();
    expect(metaGestor).toContain('RAMON.COMMAND.GOAL_LABEL_TIME');
    expect(gestor.find('[data-testid="daily-goal-pessoal"]').text()).toContain(
      'RAMON.COMMAND.GOAL_PESSOAL'
    );

    roleRef.value = 'agent';
    teamsRef.value = [{ id: 4, name: 'sdr', is_member: true }];
    const sdr = await mountPage();
    const metaSdr = sdr.find('[data-testid="daily-goal"]').text();
    expect(metaSdr).toContain('RAMON.COMMAND.GOAL_LABEL');
    expect(metaSdr).not.toContain('GOAL_LABEL_TIME');
    expect(sdr.find('[data-testid="daily-goal-pessoal"]').exists()).toBe(false);
  });

  // smoke 10/12: o cabeçalho do Hoje tem a mesma altura nas duas abas (Centro e Esteira).
  it('a data vem abaixo do título, e a meta do gestor cabe em duas linhas', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T13:00:00Z'));
    const gestor = await mountPage({
      ...payload(),
      goal_pessoal: { target: 12, done: 2 },
    });
    vi.useRealTimers();
    const h1 = gestor.find('[data-testid="pagina-cabecalho"] h1').element;
    expect(h1.previousElementSibling).toBeNull();
    expect(h1.nextElementSibling.textContent.trim()).toBe(
      'quarta-feira, 9 de dezembro'
    );
    // rótulo + linha da barra (a meta pessoal vai nela): não fica mais alta que título + data
    expect(
      gestor.find('[data-testid="daily-goal"]').element.children
    ).toHaveLength(2);
  });

  // revisão do #461: em 1024 (≈ 664 px de miolo) o bloco da direita descia para baixo do título.
  // Compacto abaixo de xl (sem a barra, ~314 px + título ~234) ele cabe; não quebra por dentro.
  it('cabeçalho do Centro não quebra linha em larguras médias', async () => {
    const gestor = await mountPage({
      ...payload(),
      goal_pessoal: { target: 12, done: 2 },
    });
    const meta = gestor.find('[data-testid="daily-goal"]');
    expect(meta.element.parentElement.classList).toContain('flex-nowrap');
    expect(meta.find('[data-testid="daily-goal-barra"]').classes()).toEqual(
      expect.arrayContaining(['hidden', 'xl:block'])
    );
    expect(meta.element.children[1].classList).toContain('whitespace-nowrap');
  });

  it('renders the greeting, daily goal and start-day CTA', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('h1').text()).toContain('RAMON.COMMAND.GREETING');
    expect(wrapper.find('[data-testid="daily-goal"]').text()).toContain(
      'RAMON.COMMAND.GOAL_PROGRESS'
    );
    await wrapper.find('[data-testid="start-day"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_esteira',
      params: undefined,
    });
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

  it('shows the Esteira queue: hero = 1st item, list = the next ones', async () => {
    const wrapper = await mountPage();
    expect(RamonEsteiraAPI.get).toHaveBeenCalled();
    const hero = wrapper.find('[data-testid="queue-hero"]');
    expect(hero.text()).toContain('Maria de Lourdes');
    expect(hero.find('[data-testid="queue-hero-chips"]').text()).toContain(
      'RAMON.ESTEIRA.REASON.PRESCRIPTION_BLEEDING'
    );
    expect(hero.find('[data-testid="queue-hero-value"]').text()).toContain(
      '16.900'
    );
    const next = wrapper.findAll('[data-testid="queue-next-item"]');
    expect(next).toHaveLength(1);
    expect(next[0].text()).toContain('RAMON.ESTEIRA.REASON.STALLED');
  });

  it('skips to the next item with Space', async () => {
    const wrapper = await mountPage();
    const preventDefault = vi.fn();
    keyHandlers.Space.action({ preventDefault });
    await flushPromises();
    expect(preventDefault).toHaveBeenCalled();
    expect(wrapper.find('[data-testid="queue-hero"]').text()).toContain(
      'Sebastião Ramos'
    );
  });

  it('marks done with F through the Esteira and refetches the goal', async () => {
    RamonEsteiraAPI.done.mockResolvedValue({});
    const wrapper = await mountPage();
    keyHandlers.KeyF.action();
    await flushPromises();
    expect(RamonEsteiraAPI.done).toHaveBeenCalledWith(1);
    expect(dispatchSpy).not.toHaveBeenCalledWith(
      'leadTasks/complete',
      expect.anything()
    );
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
    expect(wrapper.find('[data-testid="queue-hero"]').text()).toContain(
      'Sebastião Ramos'
    );
  });

  it('Feito oferece Desfazer: o item volta ao topo e a meta é relida (HJ-12)', async () => {
    RamonEsteiraAPI.done.mockResolvedValue({ data: { atividade_id: 77 } });
    RamonEsteiraAPI.desfazer.mockResolvedValue({});
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="queue-done"]').trigger('click');
    await flushPromises();
    expect(oferecerDesfazer).toHaveBeenCalledTimes(1);
    dispatchSpy.mockClear();

    await oferecerDesfazer.mock.calls[0][1]();
    await flushPromises();
    expect(RamonEsteiraAPI.desfazer).toHaveBeenCalledWith(77);
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
    expect(wrapper.find('[data-testid="queue-hero"]').text()).toContain(
      'Maria de Lourdes'
    );
  });

  it('celular (HJ-16): botões com 44 px abaixo do tablet e sem dica de teclado', async () => {
    const wrapper = await mountPage();
    const botoes = [
      ...wrapper.findAll('header button'),
      ...wrapper.findAll('[data-testid="queue-hero"] button'),
    ];
    expect(botoes.length).toBeGreaterThan(2);
    botoes.forEach(b => expect(b.classes()).toContain('max-md:min-h-11'));
    expect(wrapper.find('[data-testid="queue-hint"]').classes()).toEqual(
      expect.arrayContaining(['hidden', 'md:inline'])
    );
  });

  it('o botão Feito mostra a tecla F (HJ-12)', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="queue-done"] kbd').text()).toBe(
      'RAMON.ESTEIRA.KEY.DONE'
    );
  });

  it('keeps the item and warns when Done fails', async () => {
    RamonEsteiraAPI.done.mockRejectedValue(new Error('boom'));
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="queue-done"]').trigger('click');
    await flushPromises();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.ESTEIRA.ACTION_ERROR');
    expect(wrapper.find('[data-testid="queue-hero"]').text()).toContain(
      'Maria de Lourdes'
    );
  });

  it('opens the conversation dock from the hero when there is one', async () => {
    const wrapper = await mountPage();
    keyHandlers.Space.action({ preventDefault: vi.fn() });
    await flushPromises();
    await wrapper
      .find('[data-testid="queue-open-conversation"]')
      .trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('leads/openDock', 9);
  });

  it('2º "Abrir conversa" e o Rascunho da IA mantêm o dock aberto (HJ-02)', async () => {
    RamonCopilotAPI.generate.mockResolvedValue({ data: { content: 'Oi' } });
    const store = comDockReal();
    const wrapper = await mountPage();
    keyHandlers.Space.action({ preventDefault: vi.fn() });
    await flushPromises();
    const abrir = wrapper.find('[data-testid="queue-open-conversation"]');
    await abrir.trigger('click');
    await abrir.trigger('click');
    expect(store.state.leads.dockConversationId).toBe(9);
    await wrapper.find('[data-testid="queue-ai-draft"]').trigger('click');
    await flushPromises();
    expect(store.state.leads.dockConversationId).toBe(9);
  });

  it('opens the lead panel when the item has no conversation', async () => {
    const wrapper = await mountPage();
    await wrapper
      .find('[data-testid="queue-open-conversation"]')
      .trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 1);
  });

  it('hides the AI draft when the item has no conversation', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="queue-ai-draft"]').exists()).toBe(false);
  });

  it('AI draft fills the reply draft BEFORE opening the dock', async () => {
    RamonCopilotAPI.generate.mockResolvedValue({
      data: { content: 'Oi, Sebastião!' },
    });
    const wrapper = await mountPage();
    keyHandlers.Space.action({ preventDefault: vi.fn() });
    await flushPromises();
    await wrapper.find('[data-testid="queue-ai-draft"]').trigger('click');
    await flushPromises();
    expect(RamonCopilotAPI.generate).toHaveBeenCalledWith(9, 'draft');
    const calls = dispatchSpy.mock.calls.map(([action]) => action);
    expect(dispatchSpy).toHaveBeenCalledWith('draftMessages/set', {
      key: 'draft-9-REPLY',
      message: 'Oi, Sebastião!',
    });
    expect(calls.indexOf('draftMessages/set')).toBeLessThan(
      calls.indexOf('leads/openDock')
    );
    expect(dispatchSpy).toHaveBeenCalledWith('leads/openDock', 9);
  });

  it('AI draft failure warns and does not open the conversation', async () => {
    RamonCopilotAPI.generate.mockRejectedValue(new Error('sem chave'));
    const wrapper = await mountPage();
    keyHandlers.Space.action({ preventDefault: vi.fn() });
    await flushPromises();
    await wrapper.find('[data-testid="queue-ai-draft"]').trigger('click');
    await flushPromises();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.COMMAND.QUEUE.AI_DRAFT_ERROR');
    expect(dispatchSpy).not.toHaveBeenCalledWith(
      'draftMessages/set',
      expect.anything()
    );
    expect(dispatchSpy).not.toHaveBeenCalledWith('leads/openDock', 9);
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

  it('opens the lead from the agenda and the week view from its footer', async () => {
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="agenda-item"]').trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 4);
    await wrapper.find('[data-testid="agenda-view-week"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_agenda',
      params: undefined,
    });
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

  it('shows the empty queue state when the Esteira is empty', async () => {
    const wrapper = await mountPage(payload(), { items: [], board: {} });
    expect(wrapper.find('[data-testid="queue-empty"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="queue-hero"]').exists()).toBe(false);
  });

  it('shows a queue error (not an empty queue) when the Esteira fails', async () => {
    dataRef.value = payload();
    RamonEsteiraAPI.get.mockRejectedValue(new Error('boom'));
    const wrapper = mount(CommandCenter, {
      global: { mocks: { $t: k => k }, stubs: { NightCopilot: true } },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="queue-error"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="queue-empty"]').exists()).toBe(false);
  });

  it('shows the error state with retry instead of pretending all is fine', async () => {
    flagsRef.value = { isFetching: false, hasError: true };
    const wrapper = await mountPage(null);
    expect(wrapper.find('[data-testid="command-error"]').exists()).toBe(true);
    dispatchSpy.mockClear();
    await wrapper
      .find('[data-testid="command-error"] [data-testid="aviso-falha-tentar"]')
      .trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
  });

  // 7.5: "parado" tem uma cor só (TOM_DO_MOTIVO.parado): o número do Centro sai da mesma tabela.
  it('o número de parados usa a cor de "parado" da tabela de motivos', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="kpi-stalled"] p').classes()).toContain(
      'text-[rgb(var(--ramon-atencao-texto))]'
    );
  });

  // HJ-13 (7.5): um botão principal por tela. "Abrir conversa" da fila é o único cheio;
  // "Começar o dia" vira o secundário do cabeçalho.
  it('um botão principal só: Abrir conversa da fila', async () => {
    const wrapper = await mountPage();
    const cheios = wrapper
      .findAll('button')
      .filter(b => b.classes().includes('text-white'));
    expect(cheios.map(b => b.attributes('data-testid'))).toEqual([
      'queue-open-conversation',
    ]);
    expect(wrapper.find('[data-testid="start-day"]').exists()).toBe(true);
  });

  it('fila vazia: "Começar o dia" volta a ser o principal (a tela não fica sem um)', async () => {
    const wrapper = await mountPage(payload(), {
      ...esteira(),
      items: [],
    });
    const cheios = wrapper
      .findAll('button')
      .filter(b => b.classes().includes('text-white'));
    expect(cheios.map(b => b.attributes('data-testid'))).toEqual(['start-day']);
  });

  it('"Feito" da fila é faded azul, como o da Esteira (HJ-13)', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="queue-done"]').classes()).toContain(
      'text-n-blue-11'
    );
  });

  // 7.2: carregando = esqueleto com a forma do conteúdo, sem pulsar o bloco inteiro.
  it('carregando: esqueleto com a forma dos números e da fila, sem animate-pulse', async () => {
    flagsRef.value = { isFetching: true, hasError: false };
    const wrapper = await mountPage(null);
    expect(wrapper.html()).not.toContain('animate-pulse');
    const esq = wrapper.find('[data-testid="command-skeleton"]');
    expect(esq.findAll('.animate-ramon-pulso').length).toBeGreaterThan(6);
  });

  it('passes ?sugestoes from the Visão geral to the night copilot block', async () => {
    routeQuery = { sugestoes: 'move_stage' };
    const wrapper = await mountPage();
    expect(wrapper.find('night-copilot-stub').attributes('foco')).toBe(
      'move_stage'
    );
  });
});
