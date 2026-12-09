import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import TvBoard from '../TvBoard.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const routerPush = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));

const dispatchSpy = vi.fn();
const subscribers = [];
const unsubscribeSpy = vi.fn();
const dataRef = ref(null);
const flagsRef = ref({ isFetching: false, hasError: false });
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({
    dispatch: dispatchSpy,
    subscribeAction: handler => {
      subscribers.push(handler);
      return unsubscribeSpy;
    },
  }),
  useStoreGetters: () => ({
    'ramonDashboard/getData': dataRef,
    'ramonDashboard/getUIFlags': flagsRef,
  }),
}));

const payload = () => ({
  tv: {
    funnel: [
      { name: 'Novo', count: 12 },
      { name: 'Contato', count: 8 },
    ],
    month: {
      aptos: 9,
      won_value: 312000,
      won_count: 8,
      goal: 400000,
      business_days_left: 6,
      today: {
        aptos: 2,
        won_count: 2,
        new_count: 9,
        avg_first_response_minutes: 18.4,
      },
      prev: {
        aptos: 6,
        won_value: 240000,
        won_count: 6,
        inicio: '2026-10-01T00:00:00-03:00',
        fim: '2026-10-18T14:00:00-03:00',
      },
    },
    by_thesis: [
      {
        thesis_id: 1,
        name: 'Restabelecimento B31',
        leads_count: 14,
        new_week: 5,
        won_month: 4,
        won_value_month: 146000,
        conversion_pct: 29,
        prescribing_count: 2,
        prescribing_monthly: 2824,
        stalled_count: 1,
      },
      {
        thesis_id: 2,
        name: 'Auxílio-acidente (B94)',
        leads_count: 6,
        new_week: 1,
        won_month: 3,
        won_value_month: 84000,
        conversion_pct: 50,
        prescribing_count: 0,
        prescribing_monthly: 0,
        stalled_count: 0,
      },
      {
        thesis_id: 3,
        name: 'Aposentadoria invalidez (B32)',
        leads_count: 5,
        new_week: 0,
        won_month: 1,
        won_value_month: 24000,
        conversion_pct: 20,
        prescribing_count: 0,
        prescribing_monthly: 0,
        stalled_count: 2,
      },
      {
        thesis_id: null,
        name: 'Sem tese',
        leads_count: 3,
        new_week: 0,
        won_month: 0,
        won_value_month: 0,
        conversion_pct: null,
        prescribing_count: 0,
        prescribing_monthly: 0,
        stalled_count: 0,
      },
    ],
    race: [
      { name: 'Camila', aptos: 4 },
      { name: 'Eduardo', aptos: 3 },
    ],
    prescribing_total_monthly: 11240,
    next_meeting: {
      at: '2026-07-23T18:00:00Z',
      lead_iniciais: 'A. N.',
      user_name: 'Camila',
    },
    last_won: {
      lead_iniciais: 'Z. L.',
      closer_name: 'Camila',
      benefit: 'Aposentadoria por invalidez',
      at: '2026-07-23T17:20:00Z',
    },
  },
});

const mountPage = async (data = payload()) => {
  dataRef.value = data;
  const wrapper = mount(TvBoard, { global: { mocks: { $t: k => k } } });
  await flushPromises();
  return wrapper;
};

describe('TvBoard.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    subscribers.length = 0;
    dataRef.value = null;
    window.innerWidth = 1280;
    window.innerHeight = 720;
  });

  it('fetches on mount and applies the viewport scale to the 1280×720 stage', async () => {
    window.innerWidth = 2560;
    window.innerHeight = 1440;
    const wrapper = await mountPage();
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');
    const stage = wrapper.find('[data-testid="tv-stage"]');
    expect(stage.attributes('style')).toContain('scale(2)');

    // letterbox: a menor razão vence (aqui a altura)
    window.innerWidth = 2560;
    window.innerHeight = 720;
    window.dispatchEvent(new Event('resize'));
    await flushPromises();
    expect(stage.attributes('style')).toContain('scale(1)');
  });

  it('renders hero, goal, today, theses, race, prescribing and next meeting', async () => {
    const wrapper = await mountPage();
    // RS-23: o número grande é contratos do mês (aptos); o R$ fica de apoio
    expect(wrapper.find('[data-testid="tv-hero-value"]').text()).toBe('9');
    expect(wrapper.find('[data-testid="tv-hero-reais"]').text()).toContain(
      'RAMON.TV.MONTH_WON_SUB'
    );
    // 9 × 6 aptos no mesmo ponto do mês passado: sobe 3
    const variacao = wrapper.find('[data-testid="tv-hero-variacao"]');
    expect(variacao.attributes('data-seta')).toBe('sobe');
    expect(variacao.text()).toContain('3');
    expect(variacao.text()).toContain('RAMON.VARIACAO.VS_DIAS');
    expect(wrapper.find('[data-testid="tv-goal"]').text()).toContain('78%');
    expect(wrapper.find('[data-testid="tv-today"]').text()).toContain('18min');
    expect(wrapper.findAll('[data-testid="tv-thesis-row"]')).toHaveLength(4);
    expect(wrapper.find('[data-testid="tv-funnel-line"]').text()).toContain(
      'RAMON.TV.FUNNEL_LINE'
    );
    const race = wrapper.findAll('[data-testid="tv-race-row"]');
    expect(race).toHaveLength(2);
    expect(race[0].text()).toContain('Camila');
    // RS-23: a corrida mostra contratos aptos, não R$
    expect(race[0].text()).toContain('4');
    expect(race[0].text()).not.toContain('R$');
    expect(wrapper.find('[data-testid="tv-prescribing"]').text()).toContain(
      'RAMON.TV.PRESCRIBING_MONTH'
    );
    expect(wrapper.find('[data-testid="tv-next-meeting"]').text()).toContain(
      'A. N.'
    );
    expect(wrapper.find('[data-testid="tv-ticker"]').text()).toContain(
      'RAMON.TV.TICKER'
    );
  });

  it('hides the goal block when there is no monthly goal', async () => {
    const data = payload();
    data.tv.month.goal = 0;
    const wrapper = await mountPage(data);
    expect(wrapper.find('[data-testid="tv-goal"]').exists()).toBe(false);
  });

  it('picks the thesis subnote by priority: prescribing > best > stalled > steady', async () => {
    const wrapper = await mountPage();
    const notes = wrapper
      .findAll('[data-testid="tv-thesis-note"]')
      .map(n => n.text());
    expect(notes[0]).toBe('RAMON.TV.NOTE_PRESCRIBING'); // prescreve mesmo com parado
    expect(notes[1]).toBe('RAMON.TV.NOTE_BEST'); // maior conversão com ganho
    expect(notes[2]).toBe('RAMON.TV.NOTE_STALLED');
    expect(notes[3]).toBe('RAMON.TV.NOTE_STABLE');
  });

  it('troca "ao vivo" por "desatualizado" após 3 min sem fetch bem-sucedido', async () => {
    vi.useFakeTimers();
    const wrapper = await mountPage();
    const selo = () => wrapper.find('[data-testid="tv-live"]').text();
    expect(selo()).toContain('RAMON.TV.LIVE');

    // fetch falhando: o objeto do store não muda
    vi.advanceTimersByTime(2 * 60 * 1000);
    await flushPromises();
    expect(selo()).toContain('RAMON.TV.LIVE');
    vi.advanceTimersByTime(60 * 1000);
    await flushPromises();
    expect(selo()).toContain('RAMON.TV.STALE');

    // fetch voltou: dado novo volta o selo pra "ao vivo"
    dataRef.value = payload();
    await flushPromises();
    expect(selo()).toContain('RAMON.TV.LIVE');
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('1ª carga falhou: o selo diz "Sem conexão com o hub" em âmbar, não "ao vivo" (RS-21)', async () => {
    flagsRef.value = { isFetching: false, hasError: true };
    const wrapper = await mountPage(null);
    const selo = wrapper.find('[data-testid="tv-live"]');
    expect(selo.text()).toContain('RAMON.TV.SEM_CONEXAO');
    expect(selo.text()).not.toContain('RAMON.TV.LIVE');
    expect(selo.classes()).toContain('text-n-amber-11');

    // nova tentativa em andamento não pisca "ao vivo"
    flagsRef.value = { isFetching: true, hasError: false };
    await flushPromises();
    expect(selo.text()).toContain('RAMON.TV.SEM_CONEXAO');

    dataRef.value = payload();
    await flushPromises();
    expect(selo.text()).toContain('RAMON.TV.LIVE');
    flagsRef.value = { isFetching: false, hasError: false };
  });

  it('hides the ticker when there is no win today', async () => {
    const data = payload();
    data.tv.last_won = null;
    const wrapper = await mountPage(data);
    expect(wrapper.find('[data-testid="tv-ticker"]').exists()).toBe(false);
  });

  it('re-fetches with a 5s debounce on every live lead event, even off the board', async () => {
    vi.useFakeTimers();
    const wrapper = await mountPage();
    dispatchSpy.mockClear();

    // o evento chega mesmo quando o lead não entra no quadro (filtro no estado)
    subscribers.forEach(fn => fn({ type: 'leads/upsert' }));
    subscribers.forEach(fn => fn({ type: 'leads/created' }));
    vi.advanceTimersByTime(4999);
    expect(dispatchSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith('ramonDashboard/fetch');

    // outra ação (ou type sem namespace) não agenda nada
    dispatchSpy.mockClear();
    subscribers.forEach(fn => fn({ type: 'leads/select' }));
    subscribers.forEach(fn => fn({ type: 'upsert' }));
    vi.advanceTimersByTime(5000);
    expect(dispatchSpy).not.toHaveBeenCalled();

    wrapper.unmount();
    expect(unsubscribeSpy).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('mostra os controles ao mexer o mouse e volta ao hub só pelo botão; o Esc não navega (RS-22)', async () => {
    const wrapper = await mountPage();
    const controles = wrapper.find('[data-testid="tv-controles"]');
    expect(controles.classes()).toContain('opacity-0');

    await wrapper.trigger('mousemove');
    expect(controles.classes()).toContain('opacity-100');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(routerPush).not.toHaveBeenCalled();

    await wrapper.find('[data-testid="tv-voltar"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({ name: 'ramon_index' });
    wrapper.unmount();
  });

  describe('pelo link só de leitura (/app/tv#t=<token>)', () => {
    let fetchSpy;
    beforeEach(() => {
      fetchSpy = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(payload()),
        })
      );
      vi.stubGlobal('fetch', fetchSpy);
      localStorage.clear();
      window.history.replaceState(null, '', '/app/tv');
    });
    afterEach(() => vi.unstubAllGlobals());

    const mountPublico = async () => {
      const wrapper = mount(TvBoard, {
        props: { publica: true },
        global: { mocks: { $t: k => k } },
      });
      await flushPromises();
      return wrapper;
    };
    const pediuCom = token =>
      expect(fetchSpy).toHaveBeenCalledWith('/ramon_tv', {
        credentials: 'omit',
        headers: { Accept: 'application/json', 'X-Tv-Token': token },
      });

    it('ao abrir, o #t= sai da barra e do histórico e o token vai para o localStorage', async () => {
      window.history.replaceState(
        { current: '/app/tv#t=abc-_123' },
        '',
        '/app/tv#t=abc-_123'
      );
      const wrapper = await mountPublico();
      expect(window.location.hash).toBe('');
      expect(window.location.href).not.toContain('abc-_123');
      expect(JSON.stringify(window.history.state)).not.toContain('abc-_123');
      expect(localStorage.getItem('ramon_tv_token')).toBe('abc-_123');
      pediuCom('abc-_123');
      wrapper.unmount();
    });

    it('F5 (ou TV religada) sem o #t=: usa o token guardado', async () => {
      localStorage.setItem('ramon_tv_token', 'guardado-1');
      const wrapper = await mountPublico();
      pediuCom('guardado-1');
      wrapper.unmount();
    });

    it('lê só o endpoint da TV, token no cabeçalho (nunca no caminho), sem cookie, sem o store e sem "Voltar ao hub"', async () => {
      localStorage.setItem('ramon_tv_token', 'abc-_123');
      const wrapper = await mountPublico();
      pediuCom('abc-_123');
      expect(dispatchSpy).not.toHaveBeenCalled();
      expect(subscribers).toHaveLength(0);
      expect(wrapper.findAll('[data-testid="tv-race-row"]')).toHaveLength(2);
      expect(wrapper.find('[data-testid="tv-ticker"]').text()).toContain(
        'RAMON.TV.TICKER'
      );
      await wrapper.trigger('mousemove');
      expect(wrapper.find('[data-testid="tv-voltar"]').exists()).toBe(false);
      wrapper.unmount();
    });

    it('sem #t= e sem token guardado: nem pede, e mostra "Sem conexão com o hub"', async () => {
      const wrapper = await mountPublico();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(wrapper.find('[data-testid="tv-live"]').text()).toContain(
        'RAMON.TV.SEM_CONEXAO'
      );
      wrapper.unmount();
    });

    it('link revogado (404): apaga o token guardado, some com os números e avisa para gerar outro', async () => {
      vi.useFakeTimers();
      localStorage.setItem('ramon_tv_token', 'velho');
      fetchSpy.mockImplementation(() =>
        Promise.resolve({ ok: false, status: 404 })
      );
      const wrapper = await mountPublico();
      const selo = wrapper.find('[data-testid="tv-live"]');
      expect(selo.text()).toContain('RAMON.TV.REVOGADO');
      expect(selo.classes()).toContain('text-n-amber-11');
      expect(localStorage.getItem('ramon_tv_token')).toBeNull();
      expect(wrapper.find('[data-testid="tv-hero-value"]').exists()).toBe(
        false
      );
      // não insiste com o token morto
      fetchSpy.mockClear();
      vi.advanceTimersByTime(60 * 1000);
      await flushPromises();
      expect(fetchSpy).not.toHaveBeenCalled();
      wrapper.unmount();
      vi.useRealTimers();
    });

    it('queda do servidor (500) não apaga o token: "Sem conexão com o hub"', async () => {
      localStorage.setItem('ramon_tv_token', 'bom');
      fetchSpy.mockImplementation(() =>
        Promise.resolve({ ok: false, status: 500 })
      );
      const wrapper = await mountPublico();
      expect(wrapper.find('[data-testid="tv-live"]').text()).toContain(
        'RAMON.TV.SEM_CONEXAO'
      );
      expect(localStorage.getItem('ramon_tv_token')).toBe('bom');
      wrapper.unmount();
    });
  });
});
