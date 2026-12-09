import { createStore } from 'vuex';
import LeadsAPI from 'dashboard/api/leads';
import leadsModule, { EMPTY_FILTERS } from '../../leads';

// Pacote 11 (Funil que obedece): o quadro mostra a resposta do último pedido,
// sabe o total sem filtro e ordena a coluna sozinho.
vi.mock('dashboard/api/leads', () => ({
  default: { get: vi.fn() },
}));

const montar = (records = [], etapas = []) =>
  createStore({
    modules: {
      leads: {
        ...leadsModule,
        state: {
          ...leadsModule.state,
          records,
          filters: { ...EMPTY_FILTERS },
        },
      },
      leadConfig: { namespaced: true, getters: { getStages: () => etapas } },
    },
  });

// Promessa que o teste resolve na hora que quiser (rede lenta).
const adiada = () => {
  let resolver;
  const promessa = new Promise(r => {
    resolver = r;
  });
  return { promessa, resolver };
};

describe('leads: quadro do Funil', () => {
  beforeEach(() => LeadsAPI.get.mockReset());

  it('resposta velha da busca não sobrescreve a nova (FU-17)', async () => {
    const store = montar();
    const maria = adiada();
    const joao = adiada();
    LeadsAPI.get
      .mockReturnValueOnce(joao.promessa)
      .mockReturnValueOnce(maria.promessa);
    const primeira = store.dispatch('leads/setFilters', { q: 'João' });
    const segunda = store.dispatch('leads/setFilters', { q: 'Maria' });
    maria.resolver({ data: { payload: [{ id: 2, name: 'Maria' }] } });
    await segunda;
    expect(store.getters['leads/getUIFlags'].isFetching).toBe(false);
    joao.resolver({ data: { payload: [{ id: 1, name: 'João' }] } });
    await primeira;
    expect(store.getters['leads/getLeads'].map(l => l.name)).toEqual(['Maria']);
  });

  it('enquanto o último pedido não volta, a resposta velha não desliga o carregando', async () => {
    const store = montar();
    const velha = adiada();
    const nova = adiada();
    LeadsAPI.get
      .mockReturnValueOnce(velha.promessa)
      .mockReturnValueOnce(nova.promessa);
    const primeira = store.dispatch('leads/get');
    store.dispatch('leads/get');
    velha.resolver({ data: { payload: [] } });
    await primeira;
    expect(store.getters['leads/getUIFlags'].isFetching).toBe(true);
    nova.resolver({ data: { payload: [] } });
  });

  it('guarda o total do quadro sem filtro que o servidor manda (N de M, FU-03)', async () => {
    const store = montar();
    LeadsAPI.get.mockResolvedValue({
      data: { payload: [{ id: 1 }], meta: { total_quadro: 22 } },
    });
    await store.dispatch('leads/get');
    expect(store.getters['leads/getTotalQuadro']).toBe(22);
  });

  it('sem total na resposta, o total fica desconhecido', async () => {
    const store = montar();
    LeadsAPI.get.mockResolvedValue({ data: { payload: [] } });
    await store.dispatch('leads/get');
    expect(store.getters['leads/getTotalQuadro']).toBeNull();
  });

  it('a coluna se ordena por tempo na etapa, sem olhar a posição (FU-02)', () => {
    const store = montar([
      {
        id: 1,
        lead_stage_id: 3,
        position: 0,
        stage_entered_at: '2026-12-08T10:00:00Z',
      },
      { id: 2, lead_stage_id: 3, position: 5, stage_entered_at: null },
      {
        id: 3,
        lead_stage_id: 3,
        position: 9,
        stage_entered_at: '2026-11-20T10:00:00Z',
      },
      {
        id: 4,
        lead_stage_id: 4,
        position: 0,
        stage_entered_at: '2026-10-01T10:00:00Z',
      },
    ]);
    const ids = store.getters['leads/getLeadsByStage'](3).map(l => l.id);
    expect(ids).toEqual([3, 1, 2]);
  });

  it('na coluna de ganho, quem acabou de fechar vem primeiro', () => {
    const store = montar(
      [
        { id: 1, lead_stage_id: 7, stage_entered_at: '2026-11-01T10:00:00Z' },
        { id: 2, lead_stage_id: 7, stage_entered_at: '2026-12-01T10:00:00Z' },
      ],
      [{ id: 7, is_won: true }]
    );
    const ids = store.getters['leads/getLeadsByStage'](7).map(l => l.id);
    expect(ids).toEqual([2, 1]);
  });
});
