import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import LeadsAPI from 'dashboard/api/leads';
import { brlCompact } from '../../helpers/currency';
import { useComandosDeLead } from '../useComandosDeLead';

vi.mock('dashboard/composables/store');
vi.mock('dashboard/api/leads', () => ({ default: { get: vi.fn() } }));
vi.mock('vue-i18n');
vi.mock('vue-router');
vi.mock('dashboard/composables');

const STAGES = [
  { id: 2, name: 'Qualificado', position: 2 },
  { id: 1, name: 'Novo', position: 1 },
  { id: 3, name: 'Perdemos', position: 3, is_lost: true },
  { id: 4, name: 'Ganhamos', position: 4, is_won: true },
];

const LEADS = [
  {
    id: 10,
    name: 'Ana Souza',
    value: 5000,
    stage_name: 'Novo',
    thesis_name: 'B31',
    contact_phone: '+5548999990000',
  },
  { id: 11, name: 'Bia Lima', value: 50000 },
  // tarefa vencida → risco → topo da lista mesmo com valor baixo
  {
    id: 12,
    name: 'Caio Prado',
    value: 100,
    next_task_due_at: '2020-01-01T09:00:00.000Z',
  },
];

describe('useComandosDeLead (Ctrl+K)', () => {
  let store;
  let push;

  const montar = ({
    leads = LEADS,
    stages = STAGES,
    buscando = false,
  } = {}) => {
    store = {
      getters: {
        'leads/getLeads': leads,
        'leads/getUIFlags': { isFetching: buscando },
        'leadConfig/getStages': stages,
        getCurrentAccountId: 1,
      },
      dispatch: vi.fn().mockResolvedValue({}),
    };
    useStore.mockReturnValue(store);
    useMapGetter.mockImplementation(key => ({ value: store.getters[key] }));
    useI18n.mockReturnValue({ t: key => key });
    push = vi.fn();
    useRouter.mockReturnValue({ push });
    return useComandosDeLead();
  };
  const acao = (comandos, sufixo, id = 10, pagina = `ramon_lead_${id}`) =>
    comandos
      .comandosDeLead({ page: pagina })
      .find(c => c.id === `ramon_lead_${id}_${sufixo}`);
  const etapa = (comandos, stageId, id = 10) =>
    acao(comandos, `move_${stageId}`, id, `ramon_lead_${id}_move`);

  beforeEach(() => vi.clearAllMocks());

  it('sem lead carregado não oferece nada', () => {
    expect(montar({ leads: [] }).comandosDeLead({ page: null })).toEqual([]);
  });

  it('na raiz: um item por lead, com etapa, tese e valor, que abre a página dele', () => {
    const ana = montar()
      .comandosDeLead({ page: null })
      .find(c => c.id === 'ramon_lead_10');
    expect(ana).toMatchObject({
      section: 'RAMON.CMDK.SECTION',
      title: 'Ana Souza',
      subtitle: `Novo · B31 · ${brlCompact(5000)}`,
      keywords: '+5548999990000',
      page: true,
    });
  });

  it('em risco primeiro, depois maior valor, no máximo 15', () => {
    expect(
      montar()
        .comandosDeLead({ page: null })
        .map(c => c.id)
    ).toEqual(['ramon_lead_12', 'ramon_lead_11', 'ramon_lead_10']);
    const muitos = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      name: `Lead ${i + 1}`,
      value: i,
    }));
    expect(
      montar({ leads: muitos }).comandosDeLead({ page: null })
    ).toHaveLength(15);
  });

  it('a página do lead traz abrir, mover, tarefa, dossiê e cálculos', () => {
    const lista = montar().comandosDeLead({ page: 'ramon_lead_10' });
    expect(lista.map(c => c.id)).toEqual([
      'ramon_lead_10_abrir',
      'ramon_lead_10_move',
      'ramon_lead_10_task',
      'ramon_lead_10_dossie',
      'ramon_lead_10_sim',
    ]);
    lista.forEach(c => expect(c.parent).toBe('ramon_lead_10'));
  });

  it('página que não é de lead não recebe nada', () => {
    expect(montar().comandosDeLead({ page: 'snooze_conversation' })).toEqual(
      []
    );
  });

  it('"Abrir no funil" abre a gaveta do lead', () => {
    acao(montar(), 'abrir').run();
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: { accountId: 1 },
    });
    expect(store.dispatch).toHaveBeenCalledWith('leads/select', 10);
  });

  it('etapas em ordem e sem as de perda', () => {
    expect(
      montar()
        .comandosDeLead({ page: 'ramon_lead_10_move' })
        .map(c => c.title)
    ).toEqual(['Novo', 'Qualificado', 'Ganhamos']);
  });

  it('escolher a etapa move o lead', async () => {
    await etapa(montar(), 2).run();
    expect(store.dispatch).toHaveBeenCalledWith('leads/move', {
      id: 10,
      leadStageId: 2,
    });
    expect(useAlert).toHaveBeenCalledWith('RAMON.KANBAN.MOVE_DONE');
  });

  it('etapa de ganho passa pelo modal de valor do funil', async () => {
    await etapa(montar(), 4).run();
    expect(store.dispatch).toHaveBeenCalledWith('leads/requestWon', {
      id: 10,
      leadStageId: 4,
      lead: expect.objectContaining({ id: 10 }),
    });
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'leads/move',
      expect.anything()
    );
  });

  it('de ganho para ganho move direto, sem modal', async () => {
    const comandos = montar({
      leads: [{ id: 20, name: 'Davi Reis', lead_stage_id: 5 }],
      stages: [
        ...STAGES,
        { id: 5, name: 'Fechado', position: 5, is_won: true },
      ],
    });
    await etapa(comandos, 4, 20).run();
    expect(store.dispatch).toHaveBeenCalledWith('leads/move', {
      id: 20,
      leadStageId: 4,
    });
  });

  it('follow-up para amanhã às 9h; falha avisa', async () => {
    const comandos = montar();
    await acao(comandos, 'task').run();
    const [, payload] = store.dispatch.mock.calls.find(
      ([nome]) => nome === 'leadTasks/create'
    );
    expect(payload).toMatchObject({ leadId: 10, kind: 'follow_up' });
    expect(new Date(payload.dueAt).getTime()).toBeGreaterThan(Date.now());
    expect(new Date(payload.dueAt).getHours()).toBe(9);

    store.dispatch.mockRejectedValueOnce(new Error('boom'));
    await acao(comandos, 'task').run();
    expect(useAlert).toHaveBeenLastCalledWith('RAMON.TASKS.CREATE_ERROR');
  });

  it('dossiê e cálculos levam às telas do lead', () => {
    const comandos = montar();
    acao(comandos, 'dossie').run();
    expect(push).toHaveBeenLastCalledWith({
      name: 'ramon_lead_dossie',
      params: { accountId: 1, leadId: 10 },
    });
    acao(comandos, 'sim').run();
    expect(push).toHaveBeenLastCalledWith({
      name: 'ramon_calculos_lead',
      params: { accountId: 1, leadId: 10 },
    });
  });

  describe('busca no servidor (FU-07)', () => {
    const { signal } = new AbortController();

    it('procura em todos os leads, inclusive fechados, na ordem do servidor', async () => {
      LeadsAPI.get.mockResolvedValue({
        data: {
          payload: [
            { id: 2, name: 'Analia Lima', value: 1 },
            { id: 1, name: 'Ana Souza', value: 99999 },
          ],
        },
      });
      const itens = await montar().buscarLeads({ text: 'ana', signal });
      expect(LeadsAPI.get).toHaveBeenCalledWith(
        { q: 'ana', closed_all: true, limit: 20 },
        { signal }
      );
      expect(itens.map(c => c.id)).toEqual(['ramon_lead_2', 'ramon_lead_1']);
    });

    it('lead achado fora do quadro também tem página, e abre a gaveta', async () => {
      LeadsAPI.get.mockResolvedValue({
        data: { payload: [{ id: 90, name: 'Zélia Fictícia' }] },
      });
      const comandos = montar();
      await comandos.buscarLeads({ text: 'zéli', signal });
      acao(comandos, 'abrir', 90).run();
      expect(store.dispatch).toHaveBeenCalledWith(
        'leads/hydrateSelected',
        expect.objectContaining({ id: 90 })
      );
      expect(store.dispatch).toHaveBeenCalledWith('leads/select', 90);
    });

    it('busca cancelada ou com falha não quebra o palette', async () => {
      LeadsAPI.get.mockRejectedValue(new Error('canceled'));
      expect(await montar().buscarLeads({ text: 'ana', signal })).toEqual([]);
    });
  });

  describe('garantirLeads', () => {
    it('busca leads e etapas quando faltam', () => {
      montar({ leads: [], stages: [] }).garantirLeads();
      expect(store.dispatch).toHaveBeenCalledWith('leads/get');
      expect(store.dispatch).toHaveBeenCalledWith('leadConfig/get');
    });

    it('não busca de novo o que já tem ou já está vindo', () => {
      montar().garantirLeads();
      montar({ leads: [], buscando: true }).garantirLeads();
      expect(store.dispatch).not.toHaveBeenCalled();
    });
  });
});
