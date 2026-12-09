import * as MutationHelpers from 'shared/helpers/vuex/mutationHelpers';
import types from '../mutation-types';
import LeadsAPI from '../../api/leads';
import ContactAPI from '../../api/contacts';
import BulkActionsAPI from '../../api/bulkActions';

const FILTERS_KEY = 'ramon_lead_filters';
// ensureForConversation em curso, por conversa (ver a action).
const ensureEmCurso = new Map();

export const toParams = (filters = {}) => {
  const map = {
    priority: filters.priority,
    agent_id: filters.agentId,
    source: filters.source,
    channel: filters.channel,
    q: filters.q,
    lead_stage_id: filters.leadStageId,
    created_after: filters.createdAfter,
    created_before: filters.createdBefore,
    // booleanos só entram na query quando true, para não sujar a URL.
    stalled: filters.stalled || undefined,
    no_open_task: filters.noOpenTask || undefined,
    // atalhos dos KPIs do Centro de Comando
    overdue_task: filters.overdueTask || undefined,
    task_due_today: filters.taskDueToday || undefined,
    won_since: filters.wonSince,
    new_from_lp: filters.newFromLp || undefined,
    // ganhos/perdidos de todas as datas (padrão do server: últimos 90 dias)
    closed_all: filters.closedAll || undefined,
  };
  return Object.fromEntries(
    Object.entries(map).filter(
      ([, v]) => v !== null && v !== undefined && v !== '' && v !== false
    )
  );
};

// Funil sem filtro nenhum: base do "Limpar" e dos atalhos do Centro (que
// zeram os filtros persistidos e ligam só o do KPI clicado).
export const EMPTY_FILTERS = {
  priority: null,
  agentId: null,
  source: '',
  channel: '',
  q: '',
  leadStageId: null,
  createdAfter: null,
  createdBefore: null,
  stalled: false,
  noOpenTask: false,
  overdueTask: false,
  taskDueToday: false,
  wonSince: null,
  newFromLp: false,
  closedAll: false,
};

// Há filtro ativo? Todas as chaves do EMPTY_FILTERS.
export const temFiltro = filters =>
  Object.keys(EMPTY_FILTERS).some(k => Boolean(filters?.[k]));

const noQuadro = (moduleState, id) =>
  moduleState.records.some(record => record.id === id);

export const state = {
  records: [],
  selectedId: null,
  // Lead aberto na gaveta que não está no quadro carregado (ganho antigo,
  // perdido do Radar, fora do filtro salvo): fica à parte, fora de `records`.
  selectedAvulso: null,
  // Seleção em lote (checkboxes dos cards / linhas da lista).
  selectedIds: [],
  dockConversationId: null,
  // Pedido de ganho vindo de fora do board (Ctrl K): o board abre o modal de
  // valor, o mesmo do arrastar. { id, leadStageId } | null.
  wonRequest: null,
  filters: { ...EMPTY_FILTERS },
  uiFlags: {
    isFetching: false,
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  },
};

export const getters = {
  getLeads(_state) {
    return _state.records;
  },
  getLeadsByStage: _state => stageId =>
    _state.records
      .filter(lead => lead.lead_stage_id === stageId)
      .sort((a, b) => a.position - b.position),
  getUIFlags(_state) {
    return _state.uiFlags;
  },
  getSelectedLead(_state) {
    const avulso = _state.selectedAvulso;
    return (
      _state.records.find(lead => lead.id === _state.selectedId) ||
      (avulso?.id === _state.selectedId ? avulso : null)
    );
  },
  getSelectedId(_state) {
    return _state.selectedId;
  },
  getLeadByConversationId: _state => conversationId =>
    _state.records.find(lead => lead.conversation_id === conversationId),
  getDockConversationId(_state) {
    return _state.dockConversationId;
  },
  getFilters(_state) {
    return _state.filters;
  },
  getSelectedIds(_state) {
    return _state.selectedIds;
  },
  getWonRequest(_state) {
    return _state.wonRequest;
  },
};

export const actions = {
  get: async ({ commit, state: moduleState = {} }) => {
    commit(types.SET_LEAD_UI_FLAG, { isFetching: true });
    try {
      const response = await LeadsAPI.get(toParams(moduleState.filters));
      commit(types.SET_LEADS, response.data.payload);
    } finally {
      commit(types.SET_LEAD_UI_FLAG, { isFetching: false });
    }
  },
  setFilters: async ({ commit, dispatch }, partial) => {
    commit(types.SET_LEAD_FILTERS, partial);
    // Filtro novo = outro universo de cards: seleção em lote antiga não vale.
    commit(types.SET_LEAD_SELECTION, []);
    try {
      const merged = JSON.parse(localStorage.getItem(FILTERS_KEY) || '{}');
      localStorage.setItem(
        FILTERS_KEY,
        JSON.stringify({ ...merged, ...partial })
      );
    } catch (e) {
      // localStorage indisponível: seguimos sem persistir
    }
    await dispatch('get');
  },
  loadFilters: async ({ commit, dispatch }) => {
    try {
      const saved = JSON.parse(localStorage.getItem(FILTERS_KEY) || '{}');
      if (Object.keys(saved).length) commit(types.SET_LEAD_FILTERS, saved);
    } catch (e) {
      // localStorage indisponível/corrompido: ignora
    }
    await dispatch('get');
  },
  create: async ({ commit }, payload) => {
    commit(types.SET_LEAD_UI_FLAG, { isCreating: true });
    try {
      const response = await LeadsAPI.create(payload);
      commit(types.ADD_LEAD, response.data);
      return response.data;
    } finally {
      commit(types.SET_LEAD_UI_FLAG, { isCreating: false });
    }
  },
  update: async ({ commit }, { id, ...payload }) => {
    const response = await LeadsAPI.update(id, payload);
    commit(types.EDIT_LEAD, response.data);
    return response.data;
  },
  // Registrar o resultado também conclui a tarefa da reunião: recarrega as
  // tarefas do lead (Próximo passo / Agenda).
  registrarReuniao: async (
    { commit, dispatch },
    { id, resultado, taskId, vouPensar }
  ) => {
    const response = await LeadsAPI.registrarReuniao(
      id,
      resultado,
      taskId,
      vouPensar
    );
    commit(types.EDIT_LEAD, response.data);
    await dispatch('leadTasks/fetchForLead', id, { root: true });
    return response.data;
  },
  // Contrato apto: o backend devolve o lead com a situação nova.
  apto: async ({ commit }, { id, ...dados }) => {
    const response = await LeadsAPI.apto(id, dados);
    commit(types.EDIT_LEAD, response.data);
    return response.data;
  },
  // Devolve o lead; a tarefa de reunião recarrega no painel.
  agendarReuniao: async (
    { commit, dispatch },
    { id, startsAt, title, force, forceOcupado, formato }
  ) => {
    const response = await LeadsAPI.agendarReuniao(id, {
      startsAt,
      title,
      force,
      forceOcupado,
      formato,
    });
    commit(types.EDIT_LEAD, response.data);
    await dispatch('leadTasks/fetchForLead', id, { root: true });
    return response.data;
  },
  move: async ({ commit }, { id, leadStageId, position, lostReason }) => {
    const response = await LeadsAPI.update(id, {
      lead_stage_id: leadStageId,
      position,
      ...(lostReason ? { lost_reason: lostReason } : {}),
    });
    commit(types.EDIT_LEAD, response.data);
  },
  // Desfazer só de modo/tarefa não mexe em coluna do lead (sem broadcast): aplica o lead devolvido.
  desfazerFunilAcao: async ({ commit }, { id, acaoId }) => {
    const response = await LeadsAPI.desfazerFunilAcao(id, acaoId);
    commit(types.EDIT_LEAD, response.data);
    return response.data;
  },
  upsert: ({ commit, state: moduleState }, lead) => {
    // Caso de cálculo (tela Cálculos ← AdvBox) não entra no board: o index já
    // filtra no server, mas o broadcast re-injetaria o card aqui.
    if (lead.source === 'calculo-advbox') return;
    const avulso = moduleState.selectedAvulso;
    if (avulso?.id === lead.id && !noQuadro(moduleState, lead.id)) {
      commit(types.SET_LEAD_AVULSO, { ...avulso, ...lead });
      return;
    }
    // Ao vivo só mexe em quem já está na lista; lead novo só entra sem filtro
    // (o server é quem sabe se ele bate com o filtro: os números do topo
    // ficariam errados até recarregar).
    if (!noQuadro(moduleState, lead.id) && temFiltro(moduleState.filters)) {
      return;
    }
    commit(types.MERGE_LEAD, lead);
  },
  // Lead completo buscado pela gaveta: funde no quadro se estiver nele; senão
  // guarda à parte, sem sujar o quadro filtrado.
  hydrateSelected: ({ commit, state: moduleState }, lead) => {
    commit(
      noQuadro(moduleState, lead.id) ? types.MERGE_LEAD : types.SET_LEAD_AVULSO,
      lead
    );
  },
  select: ({ commit }, id) => {
    commit(types.SET_SELECTED_LEAD, id);
  },
  toggleSelection: ({ commit, state: moduleState }, id) => {
    const next = moduleState.selectedIds.includes(id)
      ? moduleState.selectedIds.filter(item => item !== id)
      : [...moduleState.selectedIds, id];
    commit(types.SET_LEAD_SELECTION, next);
  },
  selectMany: ({ commit, state: moduleState }, ids) => {
    commit(types.SET_LEAD_SELECTION, [
      ...new Set([...moduleState.selectedIds, ...ids]),
    ]);
  },
  clearSelection: ({ commit }) => {
    commit(types.SET_LEAD_SELECTION, []);
  },
  // Enfileira o lote no backend (Ramon::LeadBulkActionJob). O board se atualiza
  // pelos broadcasts lead.updated de cada item — sem refetch aqui. ids: parte da
  // seleção (ganho que leva uns a Documentos e o resto à coluna escolhida).
  bulkAction: async (
    { commit, state: moduleState },
    { fields, task, ids } = {}
  ) => {
    await BulkActionsAPI.create({
      type: 'Lead',
      ids: ids || moduleState.selectedIds,
      ...(fields ? { fields } : {}),
      ...(task ? { task } : {}),
    });
    commit(types.SET_LEAD_SELECTION, []);
  },
  requestWon: ({ commit }, request) => {
    commit(types.SET_LEAD_WON_REQUEST, request);
  },
  openDock: ({ commit }, conversationId) => {
    commit(types.SET_DOCK_CONVERSATION, conversationId);
  },
  closeDock: ({ commit }) => {
    commit(types.SET_DOCK_CONVERSATION, null);
  },
  // Alterna: se o dock já mostra esta conversa, fecha; senão, abre.
  toggleDock: ({ commit, state: dockState }, conversationId) => {
    const isSame =
      Number(dockState.dockConversationId) === Number(conversationId);
    commit(types.SET_DOCK_CONVERSATION, isSame ? null : conversationId);
  },
  delete: async ({ commit }, id) => {
    await LeadsAPI.delete(id);
    commit(types.DELETE_LEAD, id);
  },
  ensureForConversation: ({ commit }, { conversationId }) => {
    // Uma promessa por conversa em curso: o índice leads.conversation_id não é
    // único e o painel e o cabeçalho pedem o lead juntos (2 POSTs = 2 leads).
    const chave = Number(conversationId);
    if (ensureEmCurso.has(chave)) return ensureEmCurso.get(chave);
    const promessa = (async () => {
      const response = await LeadsAPI.forConversation(conversationId);
      // 204 = caixa com Portaria: a conversa não está no funil, nada a mesclar
      const lead = response.status === 204 ? null : response.data;
      if (lead?.id) commit(types.MERGE_LEAD, lead);
      // Não seleciona: selectedId é da gaveta do Kanban — o painel da conversa
      // lê por getLeadByConversationId. Selecionar aqui fazia a gaveta abrir
      // sozinha ao entrar no Funil com o último lead visto na conversa.
      return lead;
    })().finally(() => ensureEmCurso.delete(chave));
    ensureEmCurso.set(chave, promessa);
    return promessa;
  },
  // Portaria: Recepção manda a conversa pro comercial (time + lead no funil).
  encaminharComercial: async ({ commit }, { conversationId }) => {
    const response = await LeadsAPI.encaminharComercial(conversationId);
    commit(types.MERGE_LEAD, response.data);
    return response.data;
  },
  // Só consulta (banner): nunca cria lead nem mexe na seleção.
  peekForConversation: async ({ commit }, { conversationId }) => {
    const response = await LeadsAPI.forConversation(conversationId, {
      readonly: true,
    });
    const lead = response.status === 204 ? null : response.data;
    if (lead?.id) commit(types.MERGE_LEAD, lead);
    return lead;
  },
  fetchActivities: async (_ctx, leadId) => {
    const response = await LeadsAPI.getActivities(leadId);
    return response.data.payload;
  },
  // Só dispara o job; o rascunho (nota + task) chega pelo broadcast do lead.
  followUpDraft: async (_ctx, leadId) => {
    await LeadsAPI.followUpDraft(leadId);
  },
  async updateContactFields(
    { commit, state: moduleState },
    { leadId, contactId, payload }
  ) {
    await ContactAPI.update(contactId, payload);
    const avulso = moduleState.selectedAvulso;
    const lead =
      moduleState.records.find(r => r.id === leadId) ||
      (avulso?.id === leadId ? avulso : null);
    if (!lead) return;
    commit(types.EDIT_LEAD, {
      ...lead,
      contact_cpf: payload.cpf !== undefined ? payload.cpf : lead.contact_cpf,
      contact_data_nascimento:
        payload.data_nascimento !== undefined
          ? payload.data_nascimento
          : lead.contact_data_nascimento,
      contact_sexo:
        payload.sexo !== undefined ? payload.sexo : lead.contact_sexo,
      contact_consent_marketing:
        payload.custom_attributes?.consent_marketing !== undefined
          ? payload.custom_attributes.consent_marketing
          : lead.contact_consent_marketing,
    });
  },
};

export const mutations = {
  [types.SET_LEAD_UI_FLAG](_state, data) {
    _state.uiFlags = { ..._state.uiFlags, ...data };
  },
  // O índice vem slim (sem custom_attributes) — um refetch do board não pode
  // descartar o jsonb já hidratado por show/broadcast (checklists da gaveta).
  [types.SET_LEADS](_state, records) {
    const prev = new Map(
      [..._state.records, _state.selectedAvulso]
        .filter(r => r && r.custom_attributes !== undefined)
        .map(r => [r.id, r.custom_attributes])
    );
    _state.records = records.map(r =>
      r.custom_attributes === undefined && prev.has(r.id)
        ? { ...r, custom_attributes: prev.get(r.id) }
        : r
    );
  },
  [types.ADD_LEAD]: MutationHelpers.create,
  [types.EDIT_LEAD](_state, data) {
    // Lead avulso editado na gaveta: atualiza a ficha, não entra no quadro.
    const avulso = _state.selectedAvulso;
    if (avulso?.id === data.id && !noQuadro(_state, data.id)) {
      _state.selectedAvulso = data;
      return;
    }
    MutationHelpers.setSingleRecord(_state, data);
  },
  [types.DELETE_LEAD](_state, id) {
    MutationHelpers.destroy(_state, id);
    // lead removido não pode sobrar na seleção em lote
    _state.selectedIds = _state.selectedIds.filter(item => item !== id);
    if (_state.selectedAvulso?.id === id) _state.selectedAvulso = null;
  },
  [types.MERGE_LEAD](_state, data) {
    const index = _state.records.findIndex(record => record.id === data.id);
    if (index > -1) {
      _state.records[index] = { ..._state.records[index], ...data };
    } else {
      _state.records.push(data);
    }
  },
  [types.SET_SELECTED_LEAD](_state, id) {
    _state.selectedId = id;
    if (_state.selectedAvulso?.id !== id) _state.selectedAvulso = null;
  },
  [types.SET_LEAD_AVULSO](_state, lead) {
    _state.selectedAvulso = lead;
  },
  [types.SET_LEAD_SELECTION](_state, ids) {
    _state.selectedIds = ids;
  },
  [types.SET_LEAD_WON_REQUEST](_state, request) {
    _state.wonRequest = request;
  },
  [types.SET_DOCK_CONVERSATION](_state, id) {
    _state.dockConversationId = id;
  },
  [types.SET_LEAD_FILTERS](_state, partial) {
    _state.filters = { ..._state.filters, ...partial };
  },
};

export default { namespaced: true, state, getters, actions, mutations };
