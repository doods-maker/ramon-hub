import { mount, flushPromises } from '@vue/test-utils';
import Sla from '../Sla.vue';
import RamonSlaAPI from 'dashboard/api/ramonSla';

const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
const dispatch = vi.fn();
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
}));
vi.mock('dashboard/api/ramonSla', () => ({ default: { get: vi.fn() } }));

const RouterLink = {
  props: ['to'],
  template: '<a :data-conversa="to.params.conversation_id"><slot /></a>',
};

const resposta = () => ({
  data: {
    periodo: 'mes',
    anterior: {
      inicio: '2026-11-01T00:00:00-03:00',
      fim: '2026-11-09T12:00:00-03:00',
    },
    primeiro: { no_prazo: 9, total: 10, pct: 90.0, anterior: { pct: 80.0 } },
    proxima: { no_prazo: 3, total: 4, pct: 75.0, anterior: { pct: 75.0 } },
    estourados: [
      {
        tipo: 'proxima',
        conversa: 41,
        lead: 'Maria Fictícia',
        caixa: 'Comercial',
        passou: 45,
        quem: 'Ana',
        esperando: true,
      },
      {
        tipo: 'primeiro',
        conversa: 42,
        lead: 'João Fictício',
        caixa: 'Comercial',
        passou: 15,
        quem: null,
        esperando: false,
      },
    ],
    caixas: [{ id: 7, nome: 'Comercial', primeiro: null, proxima: 45 }],
    padrao: { primeiro: 5, proxima: 30 },
  },
});

const montar = async (dados = resposta()) => {
  RamonSlaAPI.get.mockResolvedValue(dados);
  const wrapper = mount(Sla, { global: { stubs: { RouterLink } } });
  await flushPromises();
  return wrapper;
};
const linhas = wrapper => wrapper.findAll('[data-testid="sla-estourado"]');

describe('Sla.vue', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pede o mês e mostra o % de cada SLA, com a conta por baixo', async () => {
    const wrapper = await montar();

    expect(RamonSlaAPI.get).toHaveBeenCalledWith({ periodo: 'mes' });
    const primeiro = wrapper.find('[data-testid="sla-cartao-primeiro"]');
    expect(primeiro.text()).toContain('90%');
    expect(primeiro.text()).toContain('RAMON.SLA.DE 9 10');
  });

  it('cada estourado abre a conversa dele', async () => {
    const wrapper = await montar();

    expect(linhas(wrapper)).toHaveLength(2);
    expect(linhas(wrapper)[0].find('a').attributes('data-conversa')).toBe('41');
    expect(linhas(wrapper)[0].text()).toContain('Maria Fictícia');
  });

  it('o cartão filtra a lista pelo tipo e o filtro sai pela etiqueta', async () => {
    const wrapper = await montar();

    await wrapper.find('[data-testid="sla-cartao-primeiro"]').trigger('click');
    expect(linhas(wrapper)).toHaveLength(1);
    expect(linhas(wrapper)[0].text()).toContain('João Fictício');

    await wrapper.find('[data-testid="sla-filtro-limpar"]').trigger('click');
    expect(linhas(wrapper)).toHaveLength(2);
  });

  it('salva só a caixa que mudou; campo vazio volta ao padrão', async () => {
    const wrapper = await montar();

    await wrapper.find('[data-testid="sla-minutos-7-proxima"]').setValue('');
    await wrapper.find('[data-testid="sla-minutos-7-primeiro"]').setValue('10');
    await wrapper.find('[data-testid="sla-salvar"]').trigger('click');
    await flushPromises();

    expect(dispatch).toHaveBeenCalledWith('inboxes/updateInbox', {
      id: 7,
      formData: false,
      first_response_sla_minutes: 10,
      next_response_sla_minutes: null,
    });
  });

  it('minuto inválido não salva e diz o que corrigir', async () => {
    const wrapper = await montar();

    await wrapper.find('[data-testid="sla-minutos-7-primeiro"]').setValue('0');

    expect(
      wrapper.find('[data-testid="sla-salvar"]').attributes('disabled')
    ).toBeDefined();
    expect(wrapper.text()).toContain('RAMON.SLA.MINUTOS_INVALIDOS');
  });

  it('falha ao carregar mostra o aviso com "Tentar de novo", nunca o vazio', async () => {
    RamonSlaAPI.get.mockRejectedValue(new Error('x'));
    const wrapper = mount(Sla, { global: { stubs: { RouterLink } } });
    await flushPromises();

    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sla-vazio"]').exists()).toBe(false);
  });
});
