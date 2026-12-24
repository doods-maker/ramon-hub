import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import Execucao from '../Execucao.vue';

withFullI18n();

const push = vi.fn();
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { fluxoId: '1', execId: '412' } }),
  useRouter: () => ({ push }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
}));
vi.mock('dashboard/api/ramonFluxos', () => ({
  default: { show: vi.fn(), execucao: vi.fn() },
}));

const GRAFO = {
  nos: [
    {
      id: 'n1',
      tipo: 'gatilho',
      config: { tipo: 'manual' },
      posicao: { x: 0, y: 0 },
    },
    {
      id: 'n2',
      tipo: 'nota_privada',
      config: { texto: 'oi', rotulo: 'Aviso' },
      posicao: { x: 0, y: 140 },
    },
  ],
  setas: [{ de: 'n1', saida: 's', para: 'n2' }],
};

describe('Execução de fluxo', () => {
  afterEach(() => vi.useRealTimers());
  beforeEach(() => {
    RamonFluxosAPI.show.mockResolvedValue({
      data: { id: 1, nome: 'Pós-contrato' },
    });
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        id: 412,
        versao: 3,
        status: 'concluida',
        ensaio: true,
        alvo_type: 'Lead',
        alvo_id: 231,
        alvo_nome: 'Maria da Silva',
        lead_id: 231,
        conversation_display_id: 1802,
        created_at: '2026-10-02T17:31:00Z',
        updated_at: '2026-10-04T17:32:00Z',
        trilha: [
          {
            no: 'n1',
            tipo: 'gatilho',
            em: '2026-10-02T17:31:00Z',
            saida: 's',
            resumo: 'manual',
            erro: false,
          },
          {
            no: 'n2',
            tipo: 'nota_privada',
            em: '2026-10-02T17:31:02Z',
            saida: 's',
            resumo: 'faria: nota "oi"',
            erro: false,
          },
        ],
        grafo: GRAFO,
      },
    });
  });

  it('mostra alvo, a trilha com o nome do passo e o resumo', async () => {
    const wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(wrapper.text()).toContain('Maria da Silva');
    expect(wrapper.findAll('[data-testid="trilha-item"]')).toHaveLength(2);
    expect(wrapper.text()).toContain('Aviso');
    expect(wrapper.text()).toContain('faria: nota "oi"');
    expect(wrapper.text()).toContain('dry run');
    // gatilho: o título já traz o gatilho traduzido; a chave crua não aparece
    const [gatilho] = wrapper.findAll('[data-testid="trilha-item"]');
    expect(gatilho.find('b').text()).not.toBe('manual');
    expect(gatilho.find('p').exists()).toBe(false);
  });

  it('"Voltar a editar" abre o editor do fluxo', async () => {
    const wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    await wrapper.find('[data-testid="voltar-editar"]').trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_editor',
      params: { fluxoId: 1 },
    });
  });

  it('execução andando (na fila ou rodando) se atualiza a cada 3 s e para ao concluir (IA-22)', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-06T12:00:00Z'));
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        status: 'esperando',
        no_atual: 'n1',
        retomar_em: '2026-10-06T12:00:00Z',
      },
    });
    const wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    RamonFluxosAPI.execucao.mockClear();
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: { ...base, status: 'concluida' },
    });
    vi.advanceTimersByTime(3000);
    await flushPromises();
    expect(RamonFluxosAPI.execucao).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).not.toContain('Waiting until');

    vi.advanceTimersByTime(9000);
    await flushPromises();
    expect(RamonFluxosAPI.execucao).toHaveBeenCalledTimes(1);
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('esperando já vencida há mais de 1 min: para de recarregar e avisa com Tentar de novo', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-06T12:00:00Z'));
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        status: 'esperando',
        no_atual: 'n1',
        retomar_em: '2026-10-06T12:00:00Z',
      },
    });
    const wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(false);
    RamonFluxosAPI.execucao.mockClear();
    await vi.advanceTimersByTimeAsync(3000 * 30);
    await flushPromises();
    const chamadas = RamonFluxosAPI.execucao.mock.calls.length;
    expect(chamadas).toBeGreaterThan(15);
    expect(chamadas).toBeLessThanOrEqual(21);
    expect(wrapper.find('[data-testid="aviso-falha"]').text()).toContain(
      'still'
    );

    RamonFluxosAPI.execucao.mockClear();
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: { ...base, status: 'concluida' },
    });
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(RamonFluxosAPI.execucao).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(false);
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('esperando por um prazo longo (dias) não fica recarregando', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-06T12:00:00Z'));
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        status: 'esperando',
        no_atual: 'n2',
        retomar_em: '2026-10-09T12:00:00Z',
      },
    });
    const wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    RamonFluxosAPI.execucao.mockClear();
    vi.advanceTimersByTime(9000);
    await flushPromises();
    expect(RamonFluxosAPI.execucao).not.toHaveBeenCalled();
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('esperando mostra "Esperando até" e falhou mostra o erro', async () => {
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        status: 'esperando',
        no_atual: 'n2',
        retomar_em: '2026-10-06T12:00:00Z',
      },
    });
    let wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(wrapper.text()).toContain('Waiting until');
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: { ...base, status: 'falhou', erro: 'boom' },
    });
    wrapper = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(wrapper.text()).toContain('Error: boom');
  });

  it('cabeçalho: "‹ Automações" volta à lista; Execução #id, vN, intervalo com segundos e Só leitura', async () => {
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    ['Run #412', 'v3', '02/10 17:31:00 → 04/10 17:32:00', 'Read only'].forEach(
      txt => expect(w.text()).toContain(txt)
    );
    await w.get('[data-testid="voltar-lista"]').trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_index',
      params: {},
    });
  });

  it('falhou no meio: trilha termina em "Fim · Não chegou aqui." e vem o aviso de que o motor não desfaz', async () => {
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        ensaio: false,
        status: 'falhou',
        erro: 'n2: boom',
        trilha: [
          base.trilha[0],
          { ...base.trilha[1], erro: true, resumo: 'erro: boom' },
        ],
      },
    });
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    const fim = w.get('[data-testid="trilha-fim"]');
    expect(fim.text()).toContain('End');
    expect(fim.text()).toContain('Did not get here.');
    expect(w.text()).toContain(
      'What ran before the error still stands: the engine does not undo earlier steps.'
    );
    expect(w.text()).not.toContain('Error: n2: boom');
  });

  it('ensaio que falhou não mostra o aviso do motor (nada rodou de verdade)', async () => {
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: { ...base, status: 'falhou', erro: 'boom' },
    });
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(w.text()).not.toContain('the engine does not undo');
  });

  it('o quadro recebe as horas de cada passo e as setas percorridas', async () => {
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    const q = w.findComponent({ name: 'Quadro' });
    expect(q.props('horas').get('n1')).toEqual({
      em: '2026-10-02T17:31:00Z',
      falhou: false,
    });
    expect(q.props('edges').find(e => e.id === 'n1:s')).toMatchObject({
      data: { seguido: true },
    });
  });

  it('seta fora da trilha recebe data.apagado (e só ela)', async () => {
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        grafo: {
          nos: [
            ...GRAFO.nos,
            { id: 'n3', tipo: 'parar', config: {}, posicao: { x: 0, y: 280 } },
          ],
          setas: [...GRAFO.setas, { de: 'n2', saida: 's', para: 'n3' }],
        },
      },
    });
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    const edges = w.findComponent({ name: 'Quadro' }).props('edges');
    expect(edges.find(e => e.id === 'n2:s').data).toEqual({ apagado: true });
    expect(edges.find(e => e.id === 'n1:s').data.apagado).toBeUndefined();
  });

  it('falhou com trilha vazia: a trilha mostra só o "Fim"', async () => {
    const base = (await RamonFluxosAPI.execucao()).data;
    RamonFluxosAPI.execucao.mockResolvedValue({
      data: {
        ...base,
        ensaio: false,
        status: 'falhou',
        erro: 'boom',
        trilha: [],
      },
    });
    const w = mount(Execucao, { global: { stubs: { Quadro: true } } });
    await flushPromises();
    expect(w.findAll('[data-testid="trilha-item"]')).toHaveLength(0);
    expect(w.find('[data-testid="trilha-fim"]').exists()).toBe(true);
  });
});
