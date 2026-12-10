import { mount, flushPromises } from '@vue/test-utils';
import PainelTime from '../PainelTime.vue';
import RamonPainelTimeAPI from 'dashboard/api/ramonPainelTime';

const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));

let role = 'administrator';
const dispatch = vi.fn();
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ getters: { getCurrentRole: role }, dispatch }),
}));
const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/store/modules/leads', () => ({
  EMPTY_FILTERS: { agentId: null, stalled: false },
}));
vi.mock('dashboard/api/ramonPainelTime', () => ({ default: { get: vi.fn() } }));

const METAS = {
  primeira_resposta: { alvo: 5, sentido: 'max', unidade: 'min' },
  sem_resposta: { alvo: 0, sentido: 'max', unidade: 'n' },
  registro_completo: { alvo: 100, sentido: 'min', unidade: '%' },
  qualificado_agendada: { alvo: 70, sentido: 'min', unidade: '%' },
  show: { alvo: 75, sentido: 'min', unidade: '%' },
  nao_qualificada: { alvo: 15, sentido: 'max', unidade: '%' },
};
const kpi = (valor, num, den) => ({ valor, num, den });
const linha = (id, name, show) => ({
  user: id ? { id, name } : null,
  meta_mes: { meta: 25, realizado: 18, dias_uteis_restantes: 6 },
  kpis: {
    primeira_resposta: kpi(3, 40, null),
    sem_resposta: kpi(2, 2, 5),
    registro_completo: kpi(null, 0, 0),
    qualificado_agendada: kpi(80, 16, 20),
    show: kpi(show, 22, 31),
    nao_qualificada: kpi(11, 2, 18),
  },
  volume: { total: 96, serie: [{ inicio: '2026-10-01', n: 4 }] },
});
const resposta = (extra = {}) => ({
  data: {
    papel: 'sdr',
    periodo: 'mes',
    metas: METAS,
    time: linha(null, null, 71),
    pessoas: [linha(11, 'Ana', 71), linha(12, 'Bia', 90)],
    ...extra,
  },
});

const montar = async (dados = resposta()) => {
  RamonPainelTimeAPI.get.mockResolvedValue(dados);
  const wrapper = mount(PainelTime);
  await flushPromises();
  return wrapper;
};
const status = (wrapper, chave) =>
  wrapper.find(`[data-testid="painel-kpi-${chave}"]`).attributes('data-status');

describe('PainelTime.vue', () => {
  beforeEach(() => {
    role = 'administrator';
    vi.clearAllMocks();
  });

  // Tema 7.10: número principal em 24, algarismos alinhados.
  it('número do cartão em 24 com font-mono e tabular-nums', async () => {
    const wrapper = await montar();
    const numero = wrapper.find(
      '[data-testid="painel-kpi-show"] [data-testid="painel-kpi-valor"]'
    );
    expect(numero.classes()).toEqual(
      expect.arrayContaining(['text-2xl', 'font-mono', 'tabular-nums'])
    );
  });

  // RS-29: o número leva à lista, no Funil, com a mesma regra da contagem.
  it('"sem resposta" abre o Funil filtrado (do time e, com a pessoa escolhida, dela)', async () => {
    const wrapper = await montar();
    const cartao = () =>
      wrapper.find('[data-testid="painel-kpi-sem_resposta"]');
    expect(cartao().element.tagName).toBe('BUTTON');
    expect(
      wrapper.find('[data-testid="painel-kpi-show"]').element.tagName
    ).toBe('DIV');

    await cartao().trigger('click');
    expect(push).toHaveBeenCalledWith({ name: 'ramon_funil' });
    // time: só os SDRs que o cartão soma, e só como SDR
    expect(dispatch).toHaveBeenCalledWith('leads/setFilters', {
      agentId: null,
      stalled: false,
      sdrIds: '11,12',
      semResposta: true,
    });

    await wrapper.find('[data-testid="painel-alvo"]').setValue('12');
    await cartao().trigger('click');
    expect(dispatch).toHaveBeenLastCalledWith('leads/setFilters', {
      agentId: null,
      stalled: false,
      sdrIds: '12',
      semResposta: true,
    });
  });

  it('Closer: "vou pensar" mostra a contagem da lista (taxa de apoio) e abre o Funil com os sem retorno do período', async () => {
    const closer = linha(null, null, 71);
    closer.kpis = { vou_pensar_48h: { ...kpi(50, 1, 2), sem_retorno: 3 } };
    const wrapper = await montar(
      resposta({
        papel: 'closer',
        time: closer,
        inicio: '2026-12-01T00:00:00-03:00',
        fim: '2027-01-01T00:00:00-03:00',
      })
    );
    await wrapper.find('[data-testid="painel-papel-closer"]').trigger('click');
    await flushPromises();
    const cartao = wrapper.find('[data-testid="painel-kpi-vou_pensar_48h"]');
    expect(cartao.find('[data-testid="painel-kpi-valor"]').text()).toBe('3');
    expect(cartao.text()).toContain('RAMON.PAINEL_TIME.TAXA_RETOMADA 50% 1 2');
    // tema 7.10: o período ao lado do rótulo
    expect(cartao.find('[data-testid="painel-kpi-periodo"]').text()).toContain(
      'dezembro'
    );
    await cartao.trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/setFilters', {
      agentId: null,
      stalled: false,
      closerIds: '11,12',
      vouPensarSemRetorno: '2026-12-01..2027-01-01',
    });
  });

  // RS-33: trocar SDR → Closer rápido não mostra os números do papel errado.
  it('resposta velha (SDR) que chega depois da nova (Closer) é descartada', async () => {
    const wrapper = await montar();
    const pendentes = {};
    RamonPainelTimeAPI.get.mockImplementation(
      ({ papel }) =>
        new Promise(r => {
          pendentes[papel] = r;
        })
    );
    await wrapper
      .find('[data-testid="painel-periodo-semana"]')
      .trigger('click');
    await wrapper.find('[data-testid="painel-papel-closer"]').trigger('click');
    const closer = linha(null, null, 71);
    closer.kpis = { vou_pensar_48h: kpi(50, 1, 2) };
    pendentes.closer(resposta({ papel: 'closer', time: closer }));
    await flushPromises();
    pendentes.sdr(resposta());
    await flushPromises();

    // os números na tela são os do Closer (1 de 2), não o vazio da resposta do SDR
    expect(
      wrapper.find('[data-testid="painel-kpi-vou_pensar_48h"]').text()
    ).toContain('RAMON.PAINEL_TIME.DE 1 2');
  });

  it('gestor: pede SDR do mês e pinta cada cartão pela meta', async () => {
    const wrapper = await montar();
    expect(RamonPainelTimeAPI.get).toHaveBeenCalledWith({
      papel: 'sdr',
      periodo: 'mes',
    });
    expect(status(wrapper, 'primeira_resposta')).toBe('ok');
    expect(status(wrapper, 'sem_resposta')).toBe('cobrar');
    expect(status(wrapper, 'show')).toBe('atencao');
    expect(status(wrapper, 'registro_completo')).toBe('sem_dado');
    expect(wrapper.find('[data-testid="painel-kpi-show"]').text()).toContain(
      'RAMON.PAINEL_TIME.DE 22 31'
    );
    expect(wrapper.find('[data-testid="painel-meta"]').text()).toContain('72%');
    expect(wrapper.findAll('[data-testid="painel-linha-pessoa"]')).toHaveLength(
      2
    );
  });

  it('cada cartão mostra a variação contra o período anterior', async () => {
    const time = linha(null, null, 71);
    time.anterior = {
      kpis: { primeira_resposta: kpi(4, 30, null), show: kpi(65, 20, 31) },
      volume_total: 80,
    };
    const wrapper = await montar(
      resposta({
        time,
        anterior: {
          inicio: '2026-10-01T00:00:00-03:00',
          fim: '2026-10-18T14:00:00-03:00',
        },
      })
    );
    const variacao = chave =>
      wrapper.find(
        `[data-testid="painel-kpi-${chave}"] [data-testid="variacao"]`
      );
    // 1ª resposta caiu de 4 para 3 min: melhor (sentido max)
    expect(variacao('primeira_resposta').attributes('data-seta')).toBe('desce');
    expect(variacao('primeira_resposta').text()).toContain('25');
    expect(variacao('show').text()).toContain('RAMON.VARIACAO.PONTOS 6');
    expect(variacao('show').text()).toContain(
      'RAMON.VARIACAO.VS_DIAS 01/10 18/10'
    );
    // sem anterior (contado agora / sem dado): sem variação
    expect(variacao('sem_resposta').exists()).toBe(false);
    expect(
      wrapper
        .find('[data-testid="painel-volume"] [data-testid="variacao"]')
        .text()
    ).toContain('RAMON.VARIACAO.PORCENTO 20');
  });

  it('gestor escolhe a pessoa: os cartões passam a ser dela', async () => {
    const wrapper = await montar();
    await wrapper.find('[data-testid="painel-alvo"]').setValue('12');
    expect(status(wrapper, 'show')).toBe('ok');
  });

  it('trocar papel e período pede de novo', async () => {
    const wrapper = await montar();
    await wrapper.find('[data-testid="painel-papel-closer"]').trigger('click');
    await wrapper
      .find('[data-testid="painel-periodo-mes_passado"]')
      .trigger('click');
    await flushPromises();
    expect(RamonPainelTimeAPI.get).toHaveBeenLastCalledWith({
      papel: 'closer',
      periodo: 'mes_passado',
    });
  });

  it('agente: só os próprios números, sem tabela nem seletor de pessoa', async () => {
    role = 'agent';
    const wrapper = await montar(
      resposta({ time: null, pessoas: [linha(11, 'Ana', 71)] })
    );
    expect(status(wrapper, 'show')).toBe('atencao');
    expect(wrapper.find('[data-testid="painel-tabela"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="painel-alvo"]').exists()).toBe(false);
  });

  it('agente fora do time SDR vai uma vez pro Closer', async () => {
    role = 'agent';
    await montar(resposta({ time: null, pessoas: [] }));
    await flushPromises();
    expect(RamonPainelTimeAPI.get).toHaveBeenCalledTimes(2);
    expect(RamonPainelTimeAPI.get).toHaveBeenLastCalledWith({
      papel: 'closer',
      periodo: 'mes',
    });
  });

  it('SDR: a média por dia útil não conta o dia de amanhã à noite (fuso SP)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 22h30 de quarta 09/12 em SP = 01h30 de quinta 10/12 em UTC (RS-18).
    vi.setSystemTime(new Date('2026-12-10T01:30:00Z'));
    const time = linha(null, null, 71);
    time.volume = {
      total: 10,
      serie: [
        { inicio: '2026-12-08', n: 4 },
        { inicio: '2026-12-09', n: 6 },
        { inicio: '2026-12-10', n: 0 },
      ],
    };
    const wrapper = await montar(resposta({ time }));
    vi.useRealTimers();
    // Só o dia útil já fechado (terça, 4) entra: hoje (6) e amanhã (0) ficam fora.
    expect(wrapper.text()).toContain('RAMON.PAINEL_TIME.VOLUME.MEDIA 4');
  });

  it('SDR: no 1º dia útil do período a média aparece como vazia, por extenso', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T15:00:00Z'));
    const time = linha(null, null, 71);
    time.volume = { total: 3, serie: [{ inicio: '2026-12-01', n: 3 }] };
    const wrapper = await montar(resposta({ time }));
    vi.useRealTimers();
    const texto = wrapper.find('[data-testid="painel-volume-total"]').text();
    expect(texto).toContain('RAMON.PAINEL_TIME.VOLUME.SEM_MEDIA');
    expect(texto).not.toContain('RAMON.PAINEL_TIME.VOLUME.MEDIA ');
  });

  it('SDR no período "Hoje": sem linha de média, nem a de vazio', async () => {
    const wrapper = await montar();
    await wrapper.find('[data-testid="painel-periodo-hoje"]').trigger('click');
    await flushPromises();
    const texto = wrapper.find('[data-testid="painel-volume-total"]').text();
    expect(texto).not.toContain('RAMON.PAINEL_TIME.VOLUME.MEDIA');
    expect(texto).not.toContain('RAMON.PAINEL_TIME.VOLUME.SEM_MEDIA');
  });

  it('SDR em período já encerrado: todos os dias úteis entram na média', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T15:00:00Z'));
    const time = linha(null, null, 71);
    time.volume = {
      total: 11,
      serie: [
        { inicio: '2026-11-27', n: 2 },
        { inicio: '2026-11-28', n: 5 },
        { inicio: '2026-11-30', n: 4 },
      ],
    };
    const wrapper = await montar(resposta({ periodo: 'mes_passado', time }));
    await wrapper
      .find('[data-testid="painel-periodo-mes_passado"]')
      .trigger('click');
    await flushPromises();
    vi.useRealTimers();
    // sexta (2) + segunda (4); o sábado fica fora.
    expect(wrapper.text()).toContain('RAMON.PAINEL_TIME.VOLUME.MEDIA 3');
  });

  it('RS-35: o gráfico de volume fala (role img com resumo), destaca hoje e mostra as datas', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T15:00:00Z'));
    const time = linha(null, null, 71);
    time.volume = {
      total: 10,
      serie: [
        { inicio: '2026-12-08', n: 4 },
        { inicio: '2026-12-09', n: 6 },
      ],
    };
    const wrapper = await montar(resposta({ time }));
    vi.useRealTimers();
    const grafico = wrapper.find('[data-testid="painel-volume-grafico"]');
    expect(grafico.attributes('role')).toBe('img');
    expect(grafico.attributes('aria-label')).toContain(
      'RAMON.PAINEL_TIME.VOLUME.TOTAL'
    );
    const barras = grafico.findAll('span');
    expect(barras[1].classes()).toContain('bg-n-blue-9');
    expect(barras[0].classes()).toContain('bg-n-blue-9/35');
    expect(wrapper.find('[data-testid="painel-volume-datas"]').text()).toMatch(
      /08\/12.*09\/12/s
    );
  });

  it('time vazio mostra o aviso', async () => {
    const wrapper = await montar(resposta({ pessoas: [] }));
    expect(wrapper.find('[data-testid="painel-vazio"]').exists()).toBe(true);
  });

  // 7.4/7.5 (achado da revisão do #459): papel e período são o seletor segmentado do kit; a
  // pessoa (N pessoas, não 2 a 5 modos) é um select com rótulo visível.
  it('papel e período: grupo com nome e o ligado com aria-pressed; pessoa: select rotulado', async () => {
    const wrapper = await montar();
    const pessoa = wrapper.find('[data-testid="painel-alvo"]');
    expect(pessoa.element.tagName).toBe('SELECT');
    expect(pessoa.element.closest('label').textContent).toContain(
      'RAMON.PAINEL_TIME.GRUPO.PESSOA'
    );
    expect(pessoa.findAll('option')).toHaveLength(3);
    ['painel-papel', 'painel-periodo'].forEach(id => {
      const grupo = wrapper.find(`[data-testid="${id}"]`);
      expect(grupo.attributes('role')).toBe('group');
      expect(grupo.attributes('aria-label')).toBeTruthy();
    });
    expect(
      wrapper
        .find('[data-testid="painel-papel-sdr"]')
        .attributes('aria-pressed')
    ).toBe('true');
    expect(
      wrapper
        .find('[data-testid="painel-papel-closer"]')
        .attributes('aria-pressed')
    ).toBe('false');
  });

  // RS-31 (7.2): vazio com o kit; erro no aviso do kit; carregando com a forma dos cartões.
  it('time vazio: o porquê e "Abrir Configurações" (gestor)', async () => {
    const wrapper = await montar(resposta({ pessoas: [] }));
    const vazio = wrapper.find('[data-testid="painel-vazio"]');
    expect(vazio.text()).toContain('RAMON.PAINEL_TIME.VAZIO_TEXTO');
    // a mesma peça do Extrato (BotaoAbrirConfiguracoes), com o texto no namespace comum
    expect(vazio.find('[data-testid="abrir-configuracoes"]').text()).toBe(
      'RAMON.PAGINA.ABRIR_CONFIG'
    );
    await vazio.find('button').trigger('click');
    expect(push).toHaveBeenCalledWith({ name: 'ramon_configuracoes' });
  });

  it('erro: aviso do kit, e Tentar de novo pede de novo', async () => {
    RamonPainelTimeAPI.get.mockRejectedValueOnce(new Error('x'));
    const wrapper = mount(PainelTime);
    await flushPromises();
    RamonPainelTimeAPI.get.mockResolvedValue(resposta());
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="painel-meta"]').exists()).toBe(true);
  });

  it('carregando: esqueleto com a forma dos cartões, sem animate-pulse', async () => {
    RamonPainelTimeAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = mount(PainelTime);
    await flushPromises();
    expect(wrapper.html()).not.toContain('animate-pulse');
    expect(
      wrapper
        .find('[data-testid="painel-carregando"]')
        .findAll('.animate-ramon-pulso').length
    ).toBeGreaterThan(3);
  });
});
