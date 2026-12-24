import { withFullI18n } from 'test-i18n';
import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import RamonInteligenciaAPI from 'dashboard/api/ramonInteligencia';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';
import CaptainToolRunsAPI from 'dashboard/api/captainToolRuns';
import VisaoGeral from '../VisaoGeral.vue';

withFullI18n();

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({ name, params, query }),
  }),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: ref(true) }),
}));
vi.mock(
  'dashboard/routes/dashboard/ramon/composables/usePainelAgentes',
  () => ({ usePainelAgentes: () => ({ url: ref('') }) })
);
vi.mock('dashboard/api/ramonInteligencia', () => ({
  default: { visao: vi.fn() },
}));
vi.mock('dashboard/api/captain/assistenteDaBanca', () => ({
  default: { stats: vi.fn() },
}));
vi.mock('dashboard/api/captainToolRuns', () => ({
  default: { list: vi.fn() },
}));
vi.mock('../VigiaBloco.vue', () => ({ default: { template: '<div />' } }));
vi.mock('../RascunhosIa.vue', () => ({
  default: {
    props: ['desfecho', 'periodo'],
    template:
      '<div data-testid="lista-rascunhos" :data-desfecho="desfecho" :data-periodo="periodo" />',
  },
}));

const VISAO = {
  periodo: '30d',
  rascunhos: { igual: 31, editado: 6, descartado: 3, pendente: 2 },
  primeira_resposta: { com_ia: { conversas: 40, mediana_min: 2.5 } },
  transferencias: { total: 4, conversas: [] },
  aprovacoes: { sugestoes: 0, sugestoes_por_tipo: {} },
  agente: { hoje: 1, teto: 30, problemas_hoje: 0, ultima_em: null },
  caderno: [],
  anterior: {
    inicio: '2026-10-11T03:00:00Z',
    fim: '2026-11-09T18:00:00Z',
    rascunhos: { igual: 23, editado: 9, descartado: 3 },
    primeira_resposta: { com_ia: { conversas: 30, mediana_min: 3 } },
    transferencias: 6,
  },
};
const TOOLS = {
  resumo: { total: 12, erros: 1, por_tool: { mover_etapa: 12 }, tools: [] },
  catalogo: [],
  items: [],
};

const montar = async ({ tools = { data: TOOLS } } = {}) => {
  RamonInteligenciaAPI.visao.mockResolvedValue({ data: VISAO });
  AssistenteDaBancaAPI.stats.mockResolvedValue({ data: { payload: [] } });
  if (tools instanceof Error) CaptainToolRunsAPI.list.mockRejectedValue(tools);
  else CaptainToolRunsAPI.list.mockResolvedValue(tools);
  const wrapper = mount(VisaoGeral, {
    global: {
      stubs: {
        RouterLink: {
          props: ['to'],
          template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
        },
      },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('Visão geral da IA: período e aproveitamento (IA-09)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('abre em 30 dias e mostra o aproveitamento grande, com a variação contra o período anterior', async () => {
    const wrapper = await montar();
    expect(RamonInteligenciaAPI.visao).toHaveBeenCalledWith({ periodo: '30d' });
    expect(CaptainToolRunsAPI.list).toHaveBeenCalledWith({ periodo: '30d' });
    expect(wrapper.get('[data-testid="vg-aproveitamento"]').text()).toBe('78%');
    // 31/40 = 78% contra 23/35 = 66% → ▲ 12 pontos
    expect(
      wrapper
        .get('[data-testid="vg-rascunhos"] [data-testid="variacao"]')
        .attributes('data-seta')
    ).toBe('sobe');
  });

  it('trocar o período pede tudo de novo com o período escolhido', async () => {
    const wrapper = await montar();
    const botao = wrapper.get('[data-testid="vg-periodo-7d"]');
    await botao.trigger('click');
    await flushPromises();
    expect(RamonInteligenciaAPI.visao).toHaveBeenLastCalledWith({
      periodo: '7d',
    });
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({ periodo: '7d' });
    expect(botao.attributes('aria-pressed')).toBe('true');
  });

  // Astryx "Números": os chips de Ações da IA levam às Execuções no mesmo período (e só os erros).
  it('os chips Execuções e Erros levam à lista filtrada no mesmo período', async () => {
    const wrapper = await montar();
    const destino = id =>
      JSON.parse(wrapper.get(`[data-testid="${id}"]`).attributes('data-to'));
    expect(destino('vg-ferramentas-total')).toMatchObject({
      name: 'captain_execucoes_index',
      query: { periodo: '30d' },
    });
    expect(destino('vg-ferramentas-erros').query).toEqual({
      periodo: '30d',
      status: 'erro',
    });
  });

  it('as ações da IA falharem não derrubam a tela inteira', async () => {
    const wrapper = await montar({ tools: new Error('rede') });
    expect(wrapper.find('[data-testid="visao-geral-error"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="vg-rascunhos"]').exists()).toBe(true);
    expect(
      wrapper
        .find('[data-testid="vg-ferramentas"] [data-testid="aviso-falha"]')
        .exists()
    ).toBe(true);
  });
});

describe('Visão geral da IA: rascunhos editados e descartados (IA-08)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('o chip "editados" abre a lista desses rascunhos no período; clicar de novo fecha', async () => {
    const wrapper = await montar();
    expect(wrapper.find('[data-testid="lista-rascunhos"]').exists()).toBe(
      false
    );
    const chip = wrapper.get('[data-testid="vg-desfecho-editado"]');
    await chip.trigger('click');
    const lista = wrapper.get('[data-testid="lista-rascunhos"]');
    expect(lista.attributes('data-desfecho')).toBe('editado');
    expect(lista.attributes('data-periodo')).toBe('30d');
    expect(chip.attributes('aria-expanded')).toBe('true');
    await chip.trigger('click');
    expect(wrapper.find('[data-testid="lista-rascunhos"]').exists()).toBe(
      false
    );
  });

  it('só editados e descartados viram link; os outros desfechos seguem texto', async () => {
    const wrapper = await montar();
    expect(
      wrapper.find('[data-testid="vg-desfecho-descartado"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-testid="vg-desfecho-igual"]').exists()).toBe(
      false
    );
  });
});
