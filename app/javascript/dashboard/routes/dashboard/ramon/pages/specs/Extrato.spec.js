import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import Extrato from '../Extrato.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));

const api = vi.hoisted(() => ({
  get: vi.fn(),
  salvarMeta: vi.fn(() => Promise.resolve({})),
  programas: vi.fn(() => Promise.resolve({ data: [] })),
  salvarPrograma: vi.fn(() => Promise.resolve({ data: {} })),
}));
vi.mock('dashboard/api/ramonExtrato', () => ({ default: api }));

const sdr = {
  user: { id: 1, name: 'Sara' },
  papel: 'sdr',
  meta: 50,
  fator: 0.8,
  fator_base: {
    manual: false,
    tipo: 'comparecimento',
    numerador: 10,
    denominador: 16,
    taxa: 0.625,
    realizadas_ia: 2,
    faltas_ia: 1,
  },
  faltam_meta: 48,
  reunioes_ia: 3,
  contagem: 2,
  variavel: 12.8,
  dsr: 3.9,
  bonus: [],
  total: 16.7,
  unidades: [
    {
      data: '2026-11-10T15:00:00Z',
      lead_id: 9,
      lead_nome: 'Maria',
      evento: 'reuniao_qualificada',
      valor: 8,
    },
  ],
};
const hibrido = {
  user: { id: 2, name: 'Caio' },
  papel: 'hibrido',
  meta: null,
  fator: 1,
  contagem: 41,
  variavel: 1025,
  dsr: 197.12,
  bonus: [
    { tipo: 'faixa', valor: 450 },
    { tipo: 'gas', valor: 25 },
  ],
  sem_valor: 1,
  proxima_faixa: { min: 45, valor: 500, faltam: 4 },
  constancia: {
    min_mes: 25,
    meses: [
      { mes: '2026-12', contagem: 41, ok: true },
      { mes: '2027-01', contagem: 20, ok: false },
    ],
    max_problemas: 0.05,
    taxa: 0.02,
  },
  total: 1697.12,
  unidades: [],
};

const montar = (role = 'administrator') =>
  mount(Extrato, {
    global: {
      plugins: [createStore({ getters: { getCurrentRole: () => role } })],
      mocks: { $t: k => k },
    },
  });

const configurar = async wrapper => {
  await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
  await wrapper.find('[data-testid="extrato-configurar"]').trigger('click');
};

describe('Extrato.vue (duas grades)', () => {
  beforeEach(() => {
    api.get.mockResolvedValue({ data: { pessoas: [sdr, hibrido] } });
    api.salvarMeta.mockClear();
    api.salvarPrograma.mockClear();
  });

  it('mostra DSR, bônus do Programa e a marca de tese sem comissão', async () => {
    const wrapper = montar();
    await flushPromises();

    const cartoes = wrapper.findAll('[data-testid="extrato-pessoa"]');
    expect(cartoes[0].find('[data-chave="dsr"]').text()).toContain('3,90');
    expect(
      cartoes[1].findAll('[data-chave="bonus"]').map(b => b.text())
    ).toEqual([
      expect.stringContaining('RAMON.EXTRATO.BONUS_TIPO.faixa'),
      expect.stringContaining('RAMON.EXTRATO.BONUS_TIPO.gas'),
    ]);
    expect(cartoes[1].find('[data-testid="extrato-sem-valor"]').exists()).toBe(
      true
    );
  });

  it('gestor salva papel, meta e fator (sem rampa)', async () => {
    const wrapper = montar();
    await flushPromises();
    await configurar(wrapper);
    const cartao = wrapper.findAll('[data-testid="extrato-pessoa"]')[0];

    await cartao.find('[data-testid="extrato-papel"]').setValue('closer');
    await cartao.find('[data-testid="extrato-fator"]').setValue('1.1');
    await cartao.find('[data-testid="extrato-salvar-meta"]').trigger('click');

    expect(api.salvarMeta).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 1,
        papel: 'closer',
        meta: 50,
        fator: 1.1,
      })
    );
    expect(api.salvarMeta.mock.calls[0][0]).not.toHaveProperty('rampa');
  });

  it('gestor lança o Programa de Metas do trimestre', async () => {
    const wrapper = montar();
    await flushPromises();

    expect(wrapper.find('[data-testid="extrato-programa"]').exists()).toBe(
      false
    );
    await configurar(wrapper);
    const form = wrapper.find('[data-testid="extrato-programa"]');
    await form.find('[data-testid="programa-inicio"]').setValue('2026-12-01');
    await form.find('[data-testid="programa-fim"]').setValue('2027-02-28');
    await form.find('[data-testid="programa-faixa1-min"]').setValue('25');
    await form.find('[data-testid="programa-faixa1-valor"]').setValue('300');
    await form.find('[data-testid="programa-salvar"]').trigger('click');

    expect(api.salvarPrograma).toHaveBeenCalledWith(
      expect.objectContaining({
        inicio: '2026-12-01',
        fim: '2027-02-28',
        regras: expect.objectContaining({
          faixas: [{ min: 25, valor: 300 }],
        }),
      })
    );
  });

  it('mostra quanto falta, a conta do fator, as reuniões da IA e a constância', async () => {
    const wrapper = montar();
    await flushPromises();
    const [cartaoSdr, cartaoHibrido] = wrapper.findAll(
      '[data-testid="extrato-pessoa"]'
    );

    expect(cartaoSdr.find('[data-testid="extrato-faltam"]').text()).toContain(
      '"count":48'
    );
    expect(
      cartaoSdr.find('[data-testid="extrato-fator-base"]').text()
    ).toContain('"num":10');
    expect(cartaoSdr.find('[data-testid="extrato-fator-ia"]').text()).toContain(
      '"realizadas":2'
    );
    expect(
      cartaoSdr.find('[data-testid="extrato-reunioes-ia"]').text()
    ).toContain('"count":3');
    expect(
      cartaoHibrido.find('[data-testid="extrato-proxima-faixa"]').text()
    ).toContain('"faltam":4');
    expect(
      cartaoHibrido.findAll('[data-testid="extrato-constancia-mes"]')
    ).toHaveLength(2);
    expect(
      cartaoHibrido.find('[data-testid="extrato-constancia-taxa"]').text()
    ).toContain('"taxa":2');
  });

  it('fator vazio salva vazio (vale o calculado)', async () => {
    const wrapper = montar();
    await flushPromises();
    await configurar(wrapper);
    const cartao = wrapper.findAll('[data-testid="extrato-pessoa"]')[0];

    await cartao.find('[data-testid="extrato-fator"]').setValue('');
    await cartao.find('[data-testid="extrato-salvar-meta"]').trigger('click');

    expect(api.salvarMeta).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: 1, fator: null })
    );
  });

  // RS-30: "Total do mês" grande com rótulo, "N de meta" com barra e a conta montada na ordem de leitura.
  it('total do mês em 24 com rótulo, contagem contra a meta com barra e a conta em ordem', async () => {
    const wrapper = montar();
    await flushPromises();
    const [cartaoSdr, cartaoHibrido] = wrapper.findAll(
      '[data-testid="extrato-pessoa"]'
    );

    expect(
      cartaoSdr.find('[data-testid="extrato-total-rotulo"]').text()
    ).toContain('RAMON.EXTRATO.TOTAL_MES');
    const total = cartaoSdr.find('[data-testid="extrato-total"]');
    expect(total.text()).toContain('16,70');
    expect(total.classes()).toEqual(
      expect.arrayContaining(['text-2xl', 'font-mono', 'tabular-nums'])
    );

    const progresso = cartaoSdr.find('[data-testid="extrato-progresso"]');
    expect(progresso.text()).toContain('"n":2');
    expect(progresso.text()).toContain('"meta":50');
    expect(
      progresso.find('[data-testid="extrato-barra"]').attributes('style')
    ).toContain('width: 4%');
    // sem meta (híbrido): a contagem aparece, sem barra
    expect(cartaoHibrido.find('[data-testid="extrato-barra"]').exists()).toBe(
      false
    );

    const linhas = cartaoSdr.findAll('[data-testid="extrato-conta-linha"]');
    expect(linhas.map(l => l.attributes('data-chave'))).toEqual([
      'soma',
      'fator',
      'variavel',
      'dsr',
      'bonus',
      'total',
    ]);
    expect(linhas[0].text()).toContain('8,00'); // soma das unidades
    expect(linhas[0].text()).toContain('1 × R$'); // a soma montada, como no mockup
    expect(linhas[1].text()).toContain('0,8');
    expect(linhas[2].text()).toContain('12,80');
    expect(linhas[5].text()).toContain('16,70');
    // cada bônus do Programa numa linha, antes do total
    expect(
      cartaoHibrido
        .findAll('[data-testid="extrato-conta-linha"]')
        .map(l => l.attributes('data-chave'))
    ).toEqual(['soma', 'fator', 'variavel', 'dsr', 'bonus', 'bonus', 'total']);
  });

  // RS-33: salvar a meta recarrega sem trocar os cartões por um bloco (a tela não pula para o topo).
  it('salvar meta recarrega com os cartões na tela, esmaecidos', async () => {
    const wrapper = montar();
    await flushPromises();
    await configurar(wrapper);
    let resolver;
    api.get.mockImplementationOnce(
      () =>
        new Promise(r => {
          resolver = r;
        })
    );
    await wrapper
      .findAll('[data-testid="extrato-pessoa"]')[0]
      .find('[data-testid="extrato-salvar-meta"]')
      .trigger('click');
    await flushPromises();

    expect(wrapper.findAll('[data-testid="extrato-pessoa"]')).toHaveLength(2);
    expect(
      wrapper.find('[data-testid="extrato-lista"]').attributes('aria-busy')
    ).toBe('true');
    resolver({ data: { pessoas: [sdr, hibrido] } });
    await flushPromises();
    expect(
      wrapper.find('[data-testid="extrato-lista"]').attributes('aria-busy')
    ).toBe('false');
  });

  // 7.2 (mockup): a falha ao atualizar não apaga a lista; aparece o aviso do kit em cima dela.
  it('falha ao recarregar: aviso com Tentar de novo e a lista fica na tela', async () => {
    const wrapper = montar();
    await flushPromises();
    await configurar(wrapper);
    api.get.mockRejectedValueOnce(new Error('x'));
    await wrapper
      .findAll('[data-testid="extrato-pessoa"]')[0]
      .find('[data-testid="extrato-salvar-meta"]')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="extrato-pessoa"]')).toHaveLength(2);
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(false);
  });

  // smoke 10/12: o porquê é "ninguém no time"; a ação certa é montar o time, não lançar meta
  // (com time, as pessoas aparecem e a meta se lança no cartão de cada uma).
  it('mês sem ninguém no time: vazio com o porquê e "Abrir Configurações"', async () => {
    api.get.mockResolvedValueOnce({ data: { pessoas: [] } });
    const wrapper = montar();
    await flushPromises();
    const vazio = wrapper.find('[data-testid="extrato-vazio"]');
    expect(vazio.text()).toContain('RAMON.EXTRATO.VAZIO_TITULO');
    expect(vazio.text()).toContain('RAMON.EXTRATO.VAZIO_GESTOR');
    expect(vazio.find('[data-testid="abrir-configuracoes"]').text()).toBe(
      'RAMON.PAGINA.ABRIR_CONFIG'
    );
    await vazio.find('button').trigger('click');
    expect(push).toHaveBeenCalledWith({ name: 'ramon_configuracoes' });
  });

  it('falha num mês novo: saem os cartões, o Exportar CSV e o "Fechado em" do mês anterior', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        pessoas: [
          { ...sdr, fechado_em: '2026-11-01T12:00:00Z' },
          { ...hibrido, fechado_em: '2026-11-01T12:00:00Z' },
        ],
      },
    });
    const wrapper = montar();
    await flushPromises();
    expect(wrapper.find('[data-testid="extrato-csv"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="extrato-fechado"]').exists()).toBe(true);
    api.get.mockRejectedValueOnce(new Error('x'));
    await wrapper.find('[data-testid="extrato-mes"]').setValue('2026-09');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="extrato-pessoa"]')).toHaveLength(0);
    expect(wrapper.find('[data-testid="extrato-csv"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="extrato-fechado"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="extrato-vazio"]').exists()).toBe(false);
  });

  it('meta em leitura: SDR vê o número, híbrido (sem meta) não vê a linha', async () => {
    const wrapper = montar();
    await flushPromises();
    const [doSdr, doHibrido] = wrapper.findAll(
      '[data-testid="extrato-pessoa"]'
    );
    const leitura = '[data-testid="extrato-meta-leitura"]';
    expect(doSdr.find(leitura).text()).toContain('50');
    expect(doHibrido.find(leitura).exists()).toBe(false);
  });

  it('mês fechado: "Configurar metas" leva ao Programa, no fim da página', async () => {
    const rolar = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = rolar;
    api.get.mockResolvedValueOnce({
      data: { pessoas: [{ ...sdr, fechado_em: '2026-11-01T12:00:00Z' }] },
    });
    const wrapper = montar();
    await flushPromises();
    await configurar(wrapper);
    await flushPromises();

    expect(wrapper.find('[data-testid="extrato-meta"]').exists()).toBe(false);
    expect(rolar).toHaveBeenCalledTimes(1);
    delete window.HTMLElement.prototype.scrollIntoView;
  });

  it('troca rápida de mês: a resposta do mês velho não sobrescreve a do novo', async () => {
    const wrapper = montar();
    await flushPromises();
    const pendentes = {};
    api.get.mockImplementation(
      mes =>
        new Promise(r => {
          pendentes[mes] = r;
        })
    );
    await wrapper.find('[data-testid="extrato-mes"]').setValue('2026-10');
    await wrapper.find('[data-testid="extrato-mes"]').setValue('2026-09');
    pendentes['2026-09']({ data: { pessoas: [hibrido] } });
    await flushPromises();
    pendentes['2026-10']({ data: { pessoas: [sdr, hibrido] } });
    await flushPromises();

    const nomes = wrapper
      .findAll('[data-testid="extrato-pessoa"]')
      .map(c => c.text());
    expect(nomes).toHaveLength(1);
    expect(nomes[0]).toContain('Caio');
  });

  it('agente não vê o Programa nem os campos de meta', async () => {
    api.get.mockResolvedValue({ data: { pessoas: [sdr] } });
    const wrapper = montar('agent');
    await flushPromises();

    expect(wrapper.find('[data-testid="extrato-programa"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="extrato-papel"]').exists()).toBe(false);
  });
});
