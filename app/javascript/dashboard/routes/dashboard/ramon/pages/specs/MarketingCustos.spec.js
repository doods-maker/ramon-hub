import { mount, flushPromises } from '@vue/test-utils';
import MarketingCustos from '../MarketingCustos.vue';
import RamonMarketingAPI from 'dashboard/api/ramonMarketing';

const t = (key, args) => (args ? `${key} ${JSON.stringify(args)}` : key);
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/ramonMarketing', () => ({
  default: {
    get: vi.fn(),
    criarCusto: vi.fn(),
    removerCusto: vi.fn(),
    importarGasto: vi.fn(),
    importarMetas: vi.fn(),
  },
}));

const resposta = (extra = {}) => ({
  data: {
    status: {
      gasto: false,
      capi: false,
      insights_ig: false,
      conta_anuncios: false,
      painel_trafego: true,
      ultimo_gasto: { data: '2026-10-14', origem: 'csv' },
    },
    metas: { de: null, ate: null, ativas: false, linhas: [] },
    custos: [
      {
        id: 1,
        data: '2026-11-01',
        valor: '1908.0',
        categoria: 'equipe',
        thesis_name: null,
        observacao: 'SDR',
      },
    ],
    categorias: ['impulsionamento', 'equipe'],
    teses: [{ id: 3, name: 'Auxílio-acidente' }],
    ...extra,
  },
});

const montar = async () => {
  const w = mount(MarketingCustos, { global: { mocks: { $t: t } } });
  await flushPromises();
  return w;
};

describe('MarketingCustos', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mostra a Meta desligada, o último gasto pelo CSV e os custos lançados', async () => {
    RamonMarketingAPI.get.mockResolvedValue(resposta());
    const w = await montar();
    expect(w.text()).toContain('RAMON.MARKETING.STATUS.NAO_LIGADO');
    expect(w.text()).toContain('"origem":"CSV"');
    expect(w.text()).toContain('RAMON.MARKETING.CATEGORIAS.EQUIPE');
    expect(w.text()).toContain('RAMON.MARKETING.CUSTO.GERAL');
  });

  it('lança custo com valor em pt-BR e recarrega', async () => {
    RamonMarketingAPI.get.mockResolvedValue(resposta());
    RamonMarketingAPI.criarCusto.mockResolvedValue({ data: {} });
    const w = await montar();
    await w.find('input[inputmode="decimal"]').setValue('1.234,56');
    await w.findAll('select')[0].setValue('impulsionamento');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(RamonMarketingAPI.criarCusto).toHaveBeenCalledWith(
      expect.objectContaining({
        valor: 1234.56,
        categoria: 'impulsionamento',
        thesis_id: null,
      })
    );
    expect(RamonMarketingAPI.get).toHaveBeenCalledTimes(2);
  });

  it('à noite, "1.500" grava mil e quinhentos com a data de hoje em SP', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 22h30 de 30/11 em São Paulo = 01h30 de 01/12 em UTC (RS-16 e RS-17).
    vi.setSystemTime(new Date('2026-12-01T01:30:00Z'));
    RamonMarketingAPI.get.mockResolvedValue(resposta());
    RamonMarketingAPI.criarCusto.mockResolvedValue({ data: {} });
    const w = await montar();
    vi.useRealTimers();
    const valor = w.find('input[inputmode="decimal"]');
    expect(valor.attributes('placeholder')).toBe('RAMON.VALOR_EXEMPLO');
    await valor.setValue('1.500');
    await w.findAll('select')[0].setValue('impulsionamento');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(RamonMarketingAPI.criarCusto).toHaveBeenCalledWith(
      expect.objectContaining({ valor: 1500, data: '2026-11-30' })
    );
  });

  it('sem valor não chama a API', async () => {
    RamonMarketingAPI.get.mockResolvedValue(resposta());
    const w = await montar();
    await w.find('form').trigger('submit');
    expect(RamonMarketingAPI.criarCusto).not.toHaveBeenCalled();
  });

  // RS-31 (7.2): carregando com esqueleto; erro no aviso do kit; sem custo, vazio do kit.
  it('carregando: esqueleto com a forma dos cartões', async () => {
    RamonMarketingAPI.get.mockReturnValue(new Promise(() => {}));
    const w = await montar();
    expect(w.find('[data-testid="custos-carregando"]').exists()).toBe(true);
  });

  it('erro: aviso do kit e Tentar de novo carrega', async () => {
    RamonMarketingAPI.get.mockRejectedValueOnce(new Error('x'));
    const w = await montar();
    RamonMarketingAPI.get.mockResolvedValue(resposta());
    await w.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="aviso-falha"]').exists()).toBe(false);
  });

  it('sem custo lançado: o porquê e "Lançar custo", que leva ao campo de valor', async () => {
    RamonMarketingAPI.get.mockResolvedValue(resposta({ custos: [] }));
    const w = await montar();
    const vazio = w.find('[data-testid="custos-vazio"]');
    expect(vazio.text()).toContain('RAMON.MARKETING.CUSTO.VAZIO_TEXTO');
    const foco = vi.spyOn(
      w.find('[data-testid="custo-valor"]').element,
      'focus'
    );
    await vazio.find('button').trigger('click');
    expect(foco).toHaveBeenCalled();
  });
});
