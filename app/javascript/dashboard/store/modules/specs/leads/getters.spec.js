import { getters } from '../../leads';

describe('leads getters', () => {
  it('getLeadByConversationId encontra o lead pelo conversation_id', () => {
    const state = {
      records: [
        { id: 1, conversation_id: 5 },
        { id: 2, conversation_id: 9 },
      ],
    };
    expect(getters.getLeadByConversationId(state)(9)).toEqual({
      id: 2,
      conversation_id: 9,
    });
  });

  it('retorna undefined quando não encontra o lead', () => {
    const state = { records: [{ id: 1, conversation_id: 5 }] };
    expect(getters.getLeadByConversationId(state)(99)).toBeUndefined();
  });

  it('getSelectedLead cai no lead avulso quando ele não está no quadro', () => {
    const avulso = { id: 9, name: 'Fora do quadro' };
    const state = {
      records: [{ id: 1 }],
      selectedId: 9,
      selectedAvulso: avulso,
    };
    expect(getters.getSelectedLead(state)).toEqual(avulso);
    // avulso de outro lead não vale para a seleção atual
    expect(getters.getSelectedLead({ ...state, selectedId: 5 })).toBeNull();
    // no quadro, vence o registro do quadro
    const noQuadro = { records: [{ id: 9, name: 'Quadro' }], selectedId: 9 };
    expect(
      getters.getSelectedLead({ ...noQuadro, selectedAvulso: avulso })
    ).toEqual({ id: 9, name: 'Quadro' });
  });

  it('getSelectedId devolve o id selecionado', () => {
    expect(getters.getSelectedId({ selectedId: 4 })).toBe(4);
  });

  it('getDockConversationId returns the dock id', () => {
    expect(getters.getDockConversationId({ dockConversationId: 7 })).toBe(7);
  });
});
