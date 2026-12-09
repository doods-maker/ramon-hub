import { mount, flushPromises } from '@vue/test-utils';
import Sla from '../Sla.vue';
import RamonSlaAPI from 'dashboard/api/ramonSla';
import { useAlert } from 'dashboard/composables';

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
  template: '<a :data-conversa="to.params?.conversation_id"><slot /></a>',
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
    total_estourados: 2,
    caixas: [{ id: 7, nome: 'Comercial', primeiro: null, proxima: 45 }],
    padrao: { primeiro: 5, proxima: 30, teto: 240 },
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

  it.each(['0', '241'])(
    'minuto %s não salva e diz o que corrigir',
    async minutos => {
      const wrapper = await montar();

      await wrapper
        .find('[data-testid="sla-minutos-7-primeiro"]')
        .setValue(minutos);

      expect(
        wrapper.find('[data-testid="sla-salvar"]').attributes('disabled')
      ).toBeDefined();
      expect(wrapper.text()).toContain('RAMON.SLA.MINUTOS_INVALIDOS 240');
    }
  );

  it('caixa que falha ao salvar é nomeada no aviso e a tela recarrega', async () => {
    const dados = resposta();
    dados.data.caixas.push({ id: 8, nome: 'Bravo', primeiro: 5, proxima: 30 });
    const wrapper = await montar(dados);
    dispatch.mockImplementation((_, { id }) =>
      id === 8 ? Promise.reject(new Error('x')) : Promise.resolve()
    );

    await wrapper.find('[data-testid="sla-minutos-7-primeiro"]').setValue('10');
    await wrapper.find('[data-testid="sla-minutos-8-primeiro"]').setValue('20');
    await wrapper.find('[data-testid="sla-salvar"]').trigger('click');
    await flushPromises();

    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(useAlert).toHaveBeenCalledWith('RAMON.SLA.ERRO_SALVAR Bravo');
    expect(RamonSlaAPI.get).toHaveBeenCalledTimes(2);
  });

  it('com mais estourados que a lista mostra, diz "Mostrando N de total"', async () => {
    const dados = resposta();
    dados.data.total_estourados = 140;
    const wrapper = await montar(dados);

    expect(wrapper.find('[data-testid="sla-mostrando"]').text()).toBe(
      'RAMON.SLA.MOSTRANDO 2 140'
    );
  });

  it('filtro sem estouro diz de qual tipo, sem dizer que todo lead foi respondido', async () => {
    const dados = resposta();
    dados.data.estourados = dados.data.estourados.filter(
      e => e.tipo === 'primeiro'
    );
    const wrapper = await montar(dados);

    await wrapper.find('[data-testid="sla-cartao-proxima"]').trigger('click');

    const vazio = wrapper.find('[data-testid="sla-vazio"]');
    expect(vazio.text()).toContain(
      'RAMON.SLA.VAZIO_FILTRO RAMON.SLA.TIPO.proxima'
    );
    expect(vazio.text()).not.toContain('RAMON.SLA.VAZIO_TEXTO');
  });

  it('enquanto carrega mostra o esqueleto da tela', () => {
    RamonSlaAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = mount(Sla, { global: { stubs: { RouterLink } } });

    expect(wrapper.find('[data-testid="sla-carregando"]').exists()).toBe(true);
  });

  it('falha ao carregar mostra o aviso com "Tentar de novo", nunca o vazio', async () => {
    RamonSlaAPI.get.mockRejectedValue(new Error('x'));
    const wrapper = mount(Sla, { global: { stubs: { RouterLink } } });
    await flushPromises();

    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sla-vazio"]').exists()).toBe(false);
  });
});
