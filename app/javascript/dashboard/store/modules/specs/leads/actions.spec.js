import axios from 'axios';
import { actions } from '../../leads';
import types from '../../../mutation-types';

global.axios = axios;
vi.mock('axios');

describe('leads actions', () => {
  it('get faz commit de SET_LEADS', async () => {
    axios.get.mockResolvedValue({
      data: { payload: [{ id: 1, name: 'João' }] },
    });
    const commit = vi.fn();
    await actions.get({ commit });
    expect(commit).toHaveBeenCalledWith(types.SET_LEAD_UI_FLAG, {
      isFetching: true,
    });
    expect(commit).toHaveBeenCalledWith(types.SET_LEADS, [
      { id: 1, name: 'João' },
    ]);
  });

  it('move manda o lost_reason só quando vem (desfazer a saída do Perdido)', async () => {
    axios.patch.mockResolvedValue({ data: { id: 3 } });
    const commit = vi.fn();
    await actions.move(
      { commit },
      { id: 3, leadStageId: 9, position: 0, lostReason: 'Preço' }
    );
    expect(axios.patch).toHaveBeenLastCalledWith(expect.stringMatching(/3$/), {
      lead_stage_id: 9,
      position: 0,
      lost_reason: 'Preço',
    });
    await actions.move({ commit }, { id: 3, leadStageId: 2, position: 1 });
    expect(axios.patch).toHaveBeenLastCalledWith(expect.stringMatching(/3$/), {
      lead_stage_id: 2,
      position: 1,
    });
  });

  const quadro = (over = {}) => ({
    records: [{ id: 7 }],
    filters: { leadStageId: null, agentId: null },
    selectedAvulso: null,
    ...over,
  });

  it('upsert faz commit de MERGE_LEAD', () => {
    const commit = vi.fn();
    actions.upsert({ commit, state: quadro() }, { id: 7, name: 'Live' });
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, {
      id: 7,
      name: 'Live',
    });
  });

  it('upsert atualiza quem está na lista mesmo com filtro', () => {
    const commit = vi.fn();
    const state = quadro({ filters: { agentId: 3 } });
    actions.upsert({ commit, state }, { id: 7, name: 'Live' });
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, {
      id: 7,
      name: 'Live',
    });
  });

  it('upsert não injeta lead de fora no quadro filtrado (FU-04)', () => {
    const commit = vi.fn();
    const state = quadro({ filters: { agentId: 3 } });
    actions.upsert({ commit, state }, { id: 8, agent_id: 4 });
    expect(commit).not.toHaveBeenCalled();
  });

  it('upsert acrescenta lead novo quando não há filtro', () => {
    const commit = vi.fn();
    actions.upsert({ commit, state: quadro() }, { id: 8 });
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, { id: 8 });
  });

  it('upsert do lead avulso atualiza a ficha sem entrar no quadro', () => {
    const commit = vi.fn();
    const state = quadro({
      filters: { agentId: 3 },
      selectedAvulso: { id: 8, name: 'Antigo', notes: 'manter' },
    });
    actions.upsert({ commit, state }, { id: 8, name: 'Novo' });
    expect(commit).toHaveBeenCalledWith(types.SET_LEAD_AVULSO, {
      id: 8,
      name: 'Novo',
      notes: 'manter',
    });
    expect(commit).not.toHaveBeenCalledWith(
      types.MERGE_LEAD,
      expect.anything()
    );
  });

  it('hydrateSelected funde no quadro quando o lead está nele', () => {
    const commit = vi.fn();
    actions.hydrateSelected({ commit, state: quadro() }, { id: 7, x: 1 });
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, { id: 7, x: 1 });
  });

  it('hydrateSelected guarda à parte o lead fora do quadro (FU-01)', () => {
    const commit = vi.fn();
    actions.hydrateSelected({ commit, state: quadro() }, { id: 8 });
    expect(commit).toHaveBeenCalledWith(types.SET_LEAD_AVULSO, { id: 8 });
    expect(commit).not.toHaveBeenCalledWith(
      types.MERGE_LEAD,
      expect.anything()
    );
  });

  it('openDock com a mesma conversa já aberta mantém aberta (HJ-02)', () => {
    const commit = vi.fn();
    actions.openDock({ commit, state: { dockConversationId: 42 } }, 42);
    expect(commit).toHaveBeenCalledWith(types.SET_DOCK_CONVERSATION, 42);
  });

  it('upsert ignora caso de cálculo (broadcast não injeta o card no board)', () => {
    const commit = vi.fn();
    actions.upsert({ commit }, { id: 8, source: 'calculo-advbox' });
    expect(commit).not.toHaveBeenCalled();
  });

  it('select faz commit de SET_SELECTED_LEAD', () => {
    const commit = vi.fn();
    actions.select({ commit }, 42);
    expect(commit).toHaveBeenCalledWith(types.SET_SELECTED_LEAD, 42);
  });

  it('ensureForConversation posts to for_conversation, merges and does NOT select the lead', async () => {
    const lead = { id: 7, conversation_id: 99 };
    axios.post.mockResolvedValue({ data: lead });
    const commit = vi.fn();
    const result = await actions.ensureForConversation(
      { commit },
      { conversationId: 99 }
    );
    expect(result).toEqual(lead);
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, lead);
    expect(commit).not.toHaveBeenCalledWith(types.SET_SELECTED_LEAD, 7);
  });

  it('ensureForConversation devolve null e não mescla nada no 204 (caixa com Portaria)', async () => {
    axios.post.mockResolvedValue({ status: 204, data: '' });
    const commit = vi.fn();
    const result = await actions.ensureForConversation(
      { commit },
      { conversationId: 99 }
    );
    expect(result).toBeNull();
    expect(commit).not.toHaveBeenCalled();
  });

  it('ensureForConversation em curso: duas chamadas para a mesma conversa fazem um POST só', async () => {
    axios.post.mockClear();
    let solta;
    axios.post.mockReturnValue(
      new Promise(r => {
        solta = r;
      })
    );
    const commit = vi.fn();
    const a = actions.ensureForConversation({ commit }, { conversationId: 99 });
    const b = actions.ensureForConversation(
      { commit },
      { conversationId: '99' }
    );
    solta({ data: { id: 7, conversation_id: 99 } });
    expect(await a).toEqual(await b);
    expect(axios.post).toHaveBeenCalledTimes(1);
    axios.post.mockResolvedValue({ data: { id: 7, conversation_id: 99 } });
    await actions.ensureForConversation({ commit }, { conversationId: 99 });
    expect(axios.post).toHaveBeenCalledTimes(2); // terminada, a próxima busca de novo
  });

  it('encaminharComercial posta e mescla o lead devolvido', async () => {
    const lead = { id: 9, conversation_id: 99, channel: 'indicacao' };
    axios.post.mockResolvedValue({ data: lead });
    const commit = vi.fn();
    const result = await actions.encaminharComercial(
      { commit },
      { conversationId: 99 }
    );
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/leads/encaminhar_comercial'),
      { conversation_id: 99 }
    );
    expect(result).toEqual(lead);
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, lead);
  });

  it('peekForConversation merges the lead without selecting it', async () => {
    const lead = { id: 7, conversation_id: 99 };
    axios.post.mockResolvedValue({ status: 200, data: lead });
    const commit = vi.fn();
    const result = await actions.peekForConversation(
      { commit },
      { conversationId: 99 }
    );
    expect(result).toEqual(lead);
    expect(commit).toHaveBeenCalledWith(types.MERGE_LEAD, lead);
    expect(commit).not.toHaveBeenCalledWith(types.SET_SELECTED_LEAD, 7);
  });

  it('peekForConversation returns null on 204 without committing', async () => {
    axios.post.mockResolvedValue({ status: 204, data: '' });
    const commit = vi.fn();
    const result = await actions.peekForConversation(
      { commit },
      { conversationId: 99 }
    );
    expect(result).toBeNull();
    expect(commit).not.toHaveBeenCalled();
  });

  it('fetchActivities gets activities for a lead and returns the payload array', async () => {
    const activities = [{ id: 1, kind: 'created' }];
    axios.get.mockResolvedValue({ data: { payload: activities } });
    const result = await actions.fetchActivities({}, 7);
    expect(result).toEqual(activities);
  });

  it('agendarReuniao posts the meeting, edits the lead and reloads its tasks', async () => {
    const lead = { id: 5, lead_stage_id: 3 };
    axios.post.mockResolvedValue({ data: lead });
    const commit = vi.fn();
    const dispatch = vi.fn();
    await actions.agendarReuniao(
      { commit, dispatch },
      { id: 5, startsAt: '2026-10-06T17:00:00.000Z', title: 'Reunião' }
    );
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/5/reuniao_agendada'),
      { starts_at: '2026-10-06T17:00:00.000Z', title: 'Reunião' }
    );
    expect(commit).toHaveBeenCalledWith(types.EDIT_LEAD, lead);
    expect(dispatch).toHaveBeenCalledWith('leadTasks/fetchForLead', 5, {
      root: true,
    });
  });
});

describe('leads/openDock & closeDock', () => {
  it('openDock commits SET_DOCK_CONVERSATION with the id', () => {
    const commit = vi.fn();
    actions.openDock({ commit }, 42);
    expect(commit).toHaveBeenCalledWith(types.SET_DOCK_CONVERSATION, 42);
  });

  it('closeDock commits SET_DOCK_CONVERSATION with null', () => {
    const commit = vi.fn();
    actions.closeDock({ commit });
    expect(commit).toHaveBeenCalledWith(types.SET_DOCK_CONVERSATION, null);
  });

  it('toggleDock opens when a different conversation is shown', () => {
    const commit = vi.fn();
    actions.toggleDock({ commit, state: { dockConversationId: null } }, 42);
    expect(commit).toHaveBeenCalledWith(types.SET_DOCK_CONVERSATION, 42);
  });

  it('toggleDock closes when the same conversation is already shown', () => {
    const commit = vi.fn();
    actions.toggleDock({ commit, state: { dockConversationId: 42 } }, 42);
    expect(commit).toHaveBeenCalledWith(types.SET_DOCK_CONVERSATION, null);
  });
});
