import { mutations } from '../../leads';
import types from '../../../mutation-types';

describe('leads mutations', () => {
  it('MERGE_LEAD funde sobre o registro existente sem dropar campos', () => {
    const state = { records: [{ id: 1, name: 'Ana', notes: 'manter' }] };
    mutations[types.MERGE_LEAD](state, {
      id: 1,
      name: 'Ana Maria',
      value: 100,
    });
    expect(state.records[0]).toEqual({
      id: 1,
      name: 'Ana Maria',
      notes: 'manter',
      value: 100,
    });
  });

  it('MERGE_LEAD insere quando o lead não existe', () => {
    const state = { records: [] };
    mutations[types.MERGE_LEAD](state, { id: 9, name: 'Novo' });
    expect(state.records).toHaveLength(1);
    expect(state.records[0].id).toBe(9);
  });

  it('EDIT_LEAD do lead avulso atualiza a ficha sem entrar no quadro', () => {
    const state = { records: [{ id: 1 }], selectedAvulso: { id: 9 } };
    mutations[types.EDIT_LEAD](state, { id: 9, lead_stage_id: 3 });
    expect(state.records).toEqual([{ id: 1 }]);
    expect(state.selectedAvulso).toEqual({ id: 9, lead_stage_id: 3 });
  });

  it('SET_LEADS guarda o custom_attributes do avulso que chegou no quadro', () => {
    const state = {
      records: [],
      selectedAvulso: { id: 9, custom_attributes: { a: 1 } },
    };
    mutations[types.SET_LEADS](state, [{ id: 9 }]);
    expect(state.records[0].custom_attributes).toEqual({ a: 1 });
  });

  it('DELETE_LEAD do lead avulso fecha a ficha', () => {
    const state = { records: [], selectedIds: [], selectedAvulso: { id: 9 } };
    mutations[types.DELETE_LEAD](state, 9);
    expect(state.selectedAvulso).toBeNull();
  });

  it('SET_SELECTED_LEAD descarta o avulso de outro lead', () => {
    const state = { selectedId: 9, selectedAvulso: { id: 9 } };
    mutations[types.SET_SELECTED_LEAD](state, 9);
    expect(state.selectedAvulso).toEqual({ id: 9 });
    mutations[types.SET_SELECTED_LEAD](state, 5);
    expect(state.selectedAvulso).toBeNull();
  });

  it('SET_SELECTED_LEAD guarda o id selecionado', () => {
    const state = { selectedId: null };
    mutations[types.SET_SELECTED_LEAD](state, 5);
    expect(state.selectedId).toBe(5);
  });

  it('SET_DOCK_CONVERSATION guarda o id da conversa no dock', () => {
    const state = { dockConversationId: null };
    mutations[types.SET_DOCK_CONVERSATION](state, 42);
    expect(state.dockConversationId).toBe(42);
  });

  it('SET_DOCK_CONVERSATION limpa o dock com null', () => {
    const state = { dockConversationId: 42 };
    mutations[types.SET_DOCK_CONVERSATION](state, null);
    expect(state.dockConversationId).toBeNull();
  });
});
