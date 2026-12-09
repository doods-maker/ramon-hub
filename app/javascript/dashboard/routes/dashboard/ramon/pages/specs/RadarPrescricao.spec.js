import { mount, flushPromises } from '@vue/test-utils';
import RadarPrescricao from '../RadarPrescricao.vue';
import RamonPrescriptionRadarAPI from 'dashboard/api/ramonPrescriptionRadar';

// t com params visíveis no texto pra testar contagens interpoladas.
const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));

const routerPush = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }));

const dispatchSpy = vi.fn();
const getters = { getCurrentRole: 'administrator' };
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy, getters }),
}));

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({ useAlert: msg => alertSpy(msg) }));

vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));

vi.mock('dashboard/api/ramonPrescriptionRadar', () => ({
  default: { get: vi.fn(), resgate: vi.fn() },
}));

const payload = () => ({
  summary: {
    bleeding_monthly: 11240,
    bleeding_count: 8,
    at_risk_90d_monthly: 23700,
    at_risk_90d_count: 5,
    total_count: 140,
    rescue_count: 97,
  },
  items: [
    {
      lead_id: 1,
      name: 'Maria de Lourdes Souza',
      thesis_name: 'B31',
      dcb_em: '2021-03-03',
      stage_name: 'Qualificado',
      is_lost: false,
      monthly_value: 1412,
      lost_installments: 4,
      months_to_cliff: 0,
      pct_consumed: 1,
      consent_marketing: true,
    },
    {
      lead_id: 2,
      name: 'Osmar Vieira da Cunha',
      thesis_name: 'B32',
      dcb_em: '2020-11-10',
      stage_name: 'Perdido',
      is_lost: true,
      monthly_value: 2106,
      lost_installments: 9,
      months_to_cliff: 0,
      pct_consumed: 1,
      consent_marketing: true,
    },
    {
      lead_id: 3,
      name: 'João Batista Ferreira',
      thesis_name: 'B94',
      dcb_em: '2021-09-15',
      stage_name: 'Novo',
      is_lost: false,
      monthly_value: 1830,
      lost_installments: 0,
      months_to_cliff: 2,
      pct_consumed: 0.966,
      consent_marketing: false,
    },
  ],
});

const mountPage = async (response = { data: payload() }) => {
  RamonPrescriptionRadarAPI.get.mockResolvedValue(response);
  const wrapper = mount(RadarPrescricao, {
    global: { mocks: { $t: t } },
  });
  await flushPromises();
  return wrapper;
};

describe('RadarPrescricao.vue', () => {
  beforeEach(() => {
    routerPush.mockClear();
    dispatchSpy.mockClear();
    alertSpy.mockClear();
    getters.getCurrentRole = 'administrator';
  });

  it('renders the summary line with bleeding and at-risk numbers', async () => {
    const wrapper = await mountPage();
    const summaryText = wrapper.find('[data-testid="radar-summary"]').text();
    expect(summaryText).toContain('RAMON.RADAR.SUMMARY_BLEEDING 8');
    expect(summaryText).toContain('RAMON.RADAR.SUMMARY_RISK');
  });

  // FU-18: o número que importa salta aos olhos; a lista diz quando corta
  it('mostra os dois totais grandes (Stat), em mono, com o rótulo embaixo', async () => {
    const wrapper = await mountPage();
    const sangrando = wrapper.find('[data-testid="radar-stat-bleeding"]');
    const numero = sangrando.find('[data-testid="radar-stat-valor"]');
    expect(numero.classes()).toEqual(
      expect.arrayContaining(['text-2xl', 'font-mono', 'tabular-nums'])
    );
    expect(numero.text()).toContain('RAMON.RADAR.PER_MONTH');
    expect(sangrando.text()).toContain('RAMON.RADAR.SUMMARY_BLEEDING 8');
    expect(wrapper.find('[data-testid="radar-stat-risk"]').text()).toContain(
      'RAMON.RADAR.SUMMARY_RISK'
    );
  });

  it('avisa "Mostrando 3 de 140" quando a lista corta', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="radar-truncated"]').text()).toBe(
      'RAMON.RADAR.SHOWING 3 140'
    );
  });

  it('sem corte, sem aviso', async () => {
    const dados = payload();
    dados.summary.total_count = 3;
    const wrapper = await mountPage({ data: dados });
    expect(wrapper.find('[data-testid="radar-truncated"]').exists()).toBe(
      false
    );
  });

  it('a barra diz o que mede: progressbar com o % do prazo consumido', async () => {
    const wrapper = await mountPage();
    const barra = wrapper.findAll('[data-testid="radar-bar"]')[2];
    expect(barra.attributes('role')).toBe('progressbar');
    expect(barra.attributes('aria-valuenow')).toBe('97');
    expect(barra.attributes('title')).toBe('RAMON.RADAR.PRAZO_CONSUMIDO 97');
  });

  it('renders rows in the order the backend sent (bleeding first)', async () => {
    const wrapper = await mountPage();
    const names = wrapper
      .findAll('[data-testid="radar-row"]')
      .map(row => row.find('p').text());
    expect(names).toEqual([
      'Maria de Lourdes Souza',
      'Osmar Vieira da Cunha',
      'João Batista Ferreira',
    ]);
  });

  it('shows the amber lost chip only on lost leads', async () => {
    const wrapper = await mountPage();
    const rows = wrapper.findAll('[data-testid="radar-row"]');
    expect(rows[1].find('[data-testid="radar-lost-chip"]').exists()).toBe(true);
    expect(rows[0].find('[data-testid="radar-lost-chip"]').exists()).toBe(
      false
    );
  });

  it('marks won clients still collecting documents with the client chip', async () => {
    const data = payload();
    data.items[2].is_client = true;
    const wrapper = await mountPage({ data });
    const rows = wrapper.findAll('[data-testid="radar-row"]');
    expect(rows[2].find('[data-testid="radar-client-chip"]').exists()).toBe(
      true
    );
    expect(rows[0].find('[data-testid="radar-client-chip"]').exists()).toBe(
      false
    );
  });

  it('uses the lead panel prescription phrase on each row', async () => {
    const wrapper = await mountPage();
    const phrases = wrapper
      .findAll('[data-testid="radar-prescription"]')
      .map(chip => chip.text());
    expect(phrases[0]).toContain('RAMON.KANBAN.CARD.PRESCRIPTION_BLEEDING');
    expect(phrases[2]).toBe('RAMON.KANBAN.CARD.PRESCRIPTION_SOON 2');
  });

  it('counts the WhatsApp contacts of the whole radar in the campaign CTA', async () => {
    const wrapper = await mountPage();
    const cta = wrapper.find('[data-testid="radar-campaign-cta"]');
    expect(cta.text()).toBe('RAMON.RADAR.CAMPAIGN_CTA 97');
  });

  it('hides the campaign CTA from agents', async () => {
    getters.getCurrentRole = 'agent';
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="radar-campaign-cta"]').exists()).toBe(
      false
    );
  });

  it('opens the lead in the funil on row click', async () => {
    const wrapper = await mountPage();
    await wrapper.findAll('[data-testid="radar-row"]')[1].trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 2);
  });

  it('confirming labels the contacts on the server, toasts the count and opens campaigns', async () => {
    RamonPrescriptionRadarAPI.resgate.mockResolvedValue({
      data: { label: 'resgate-prescricao', count: 97 },
    });
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="radar-campaign-cta"]').trigger('click');
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();
    expect(RamonPrescriptionRadarAPI.resgate).toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.RADAR.CAMPAIGN_DONE 97');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'campaigns_whatsapp_index',
      params: undefined,
    });
  });

  it('shows error state with retry when the request fails', async () => {
    RamonPrescriptionRadarAPI.get.mockRejectedValue(new Error('boom'));
    const wrapper = mount(RadarPrescricao, {
      global: { mocks: { $t: t } },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="radar-error"]').exists()).toBe(true);
    RamonPrescriptionRadarAPI.get.mockResolvedValue({ data: payload() });
    await wrapper.find('[data-testid="radar-retry"]').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="radar-row"]')).toHaveLength(3);
  });

  it('shows the empty state when there is nothing at risk', async () => {
    const wrapper = await mountPage({
      data: {
        summary: {
          bleeding_monthly: 0,
          bleeding_count: 0,
          at_risk_90d_monthly: 0,
          at_risk_90d_count: 0,
        },
        items: [],
      },
    });
    expect(wrapper.find('[data-testid="radar-empty"]').exists()).toBe(true);
  });
});
