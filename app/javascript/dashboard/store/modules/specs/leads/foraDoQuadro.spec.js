import { createStore } from 'vuex';
import LeadsAPI from 'dashboard/api/leads';
import leadsModule, { EMPTY_FILTERS } from '../../leads';

// Cenários de ponta a ponta com o módulo real: o quadro (`records`) é o índice
// filtrado do server; lead conhecido que não cabe nele fica à parte.
vi.mock('dashboard/api/leads', () => ({
  default: { get: vi.fn(), show: vi.fn(), forConversation: vi.fn() },
}));

const ETAPAS = [
  { id: 1, is_won: false, is_lost: false, label: null },
  { id: 5, is_won: true, is_lost: false, label: null },
  { id: 6, is_won: true, is_lost: false, label: 'fase-documentos' },
  { id: 7, is_won: false, is_lost: true, label: null },
];

const A = { id: 1, name: 'No quadro', lead_stage_id: 1, conversation_id: 11 };
const X = { id: 2, name: 'De fora', lead_stage_id: 1, conversation_id: 77 };

const montar = ({ records = [A], filters = {} } = {}) =>
  createStore({
    modules: {
      leads: {
        ...leadsModule,
        state: {
          ...leadsModule.state,
          records,
          filters: { ...EMPTY_FILTERS, ...filters },
        },
      },
      leadConfig: {
        namespaced: true,
        getters: { getStages: () => ETAPAS },
      },
    },
  });

const idsDoQuadro = store => store.state.leads.records.map(l => l.id);

describe('leads: o quadro só tem quem cabe nele', () => {
  beforeEach(() => {
    localStorage.clear();
    LeadsAPI.forConversation.mockResolvedValue({ status: 200, data: X });
  });

  it('a ficha aberta continua quando o quadro recarrega sem ela (Pós-venda)', async () => {
    // X entrou no quadro pela conversa numa visita anterior, sem filtro
    const store = montar();
    await store.dispatch('leads/ensureForConversation', { conversationId: 77 });
    expect(idsDoQuadro(store)).toEqual([1, 2]);
    // "Abrir lead" no Pós-venda: a gaveta busca o lead completo
    await store.dispatch('leads/select', 2);
    await store.dispatch('leads/hydrateSelected', { ...X, notes: 'cheio' });
    // o Funil recarrega com o filtro salvo e X não vem
    LeadsAPI.get.mockResolvedValue({ data: { payload: [A] } });
    await store.dispatch('leads/setFilters', { agentId: 3 });
    expect(idsDoQuadro(store)).toEqual([1]);
    expect(store.getters['leads/getSelectedLead']).toMatchObject({
      id: 2,
      notes: 'cheio',
    });
  });

  it('abrir conversa com filtro não põe o lead no quadro e não duplica', async () => {
    const store = montar({ filters: { agentId: 3 } });
    await store.dispatch('leads/ensureForConversation', { conversationId: 77 });
    expect(idsDoQuadro(store)).toEqual([1]);
    // o cabeçalho e o dock acham o lead pela conversa (sem novo POST)
    expect(store.getters['leads/getLeadByConversationId'](77)).toEqual(X);
    // a gaveta do mesmo lead usa o mesmo registro
    await store.dispatch('leads/select', 2);
    expect(store.getters['leads/getSelectedLead']).toEqual(X);
  });

  it('sem filtro, abrir conversa de lead aberto continua pondo no quadro', async () => {
    const store = montar();
    await store.dispatch('leads/ensureForConversation', { conversationId: 77 });
    expect(idsDoQuadro(store)).toEqual([1, 2]);
  });

  it('sem filtro, update ao vivo de ganho ou perdido desconhecido não entra (janela de 90 dias)', async () => {
    const store = montar();
    await store.dispatch('leads/upsert', { id: 3, lead_stage_id: 5 });
    await store.dispatch('leads/upsert', { id: 4, lead_stage_id: 7 });
    expect(idsDoQuadro(store)).toEqual([1]);
    // ganho em andamento (Documentos) não some pela janela: entra
    await store.dispatch('leads/upsert', { id: 5, lead_stage_id: 6 });
    // lead aberto desconhecido: entra
    await store.dispatch('leads/upsert', { id: 6, lead_stage_id: 1 });
    // lead criado agora entra mesmo já ganho
    await store.dispatch('leads/created', { id: 7, lead_stage_id: 5 });
    expect(idsDoQuadro(store)).toEqual([1, 5, 6, 7]);
  });

  it('com filtro, nem lead criado entra; quem está no quadro atualiza', async () => {
    const store = montar({ filters: { agentId: 3 } });
    await store.dispatch('leads/created', { id: 7, lead_stage_id: 1 });
    await store.dispatch('leads/upsert', { id: 1, name: 'Atualizado' });
    expect(store.state.leads.records).toEqual([{ ...A, name: 'Atualizado' }]);
  });

  it('a ficha à parte acompanha o ao vivo e sai quando o lead entra no quadro', async () => {
    const store = montar({ filters: { agentId: 3 } });
    await store.dispatch('leads/ensureForConversation', { conversationId: 77 });
    await store.dispatch('leads/upsert', { id: 2, name: 'Novo nome' });
    expect(store.getters['leads/getLeadByConversationId'](77).name).toBe(
      'Novo nome'
    );
    // o filtro muda e o server traz X: a cópia à parte sai (sem dado velho)
    LeadsAPI.get.mockResolvedValue({
      data: { payload: [A, { ...X, name: 'Do índice' }] },
    });
    await store.dispatch('leads/setFilters', { agentId: null });
    expect(store.state.leads.foraDoQuadro).toEqual([]);
    expect(store.getters['leads/getLeadByConversationId'](77).name).toBe(
      'Do índice'
    );
  });

  it('a ficha à parte editada na gaveta não entra no quadro; excluída, some', async () => {
    const store = montar({ filters: { agentId: 3 } });
    await store.dispatch('leads/select', 2);
    await store.dispatch('leads/hydrateSelected', X);
    store.commit('leads/EDIT_LEAD', { ...X, lead_stage_id: 5 });
    expect(idsDoQuadro(store)).toEqual([1]);
    expect(store.getters['leads/getSelectedLead'].lead_stage_id).toBe(5);
    store.commit('leads/DELETE_LEAD', 2);
    expect(store.getters['leads/getSelectedLead']).toBeNull();
  });
});
