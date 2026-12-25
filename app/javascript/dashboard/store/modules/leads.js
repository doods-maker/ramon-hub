import * as MutationHelpers from 'shared/helpers/vuex/mutationHelpers';
import types from '../mutation-types';
import LeadsAPI from '../../api/leads';
import ContactAPI from '../../api/contacts';
import BulkActionsAPI from '../../api/bulkActions';
import {
  ordemNaColuna,
  someNaJanela,
} from '../../routes/dashboard/ramon/helpers/stage';
import { useUltimoPedido } from '../../routes/dashboard/ramon/composables/useUltimoPedido';

const FILTERS_KEY = 'ramon_lead_filters';
// ensureForConversation em curso, por conversa (ver a action).
const ensureEmCurso = new Map();
// Busca e filtros seguidos: só a resposta do último pedido do quadro vale (FU-17).
const pedidosDoQuadro = useUltimoPedido();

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
    // atalhos dos KPIs do Painel do time (RS-29): quem o cartão soma, pelo papel em foco
    sdr_ids: filters.sdrIds,
    closer_ids: filters.closerIds,
    sem_resposta: filters.semResposta || undefined,
    vou_pensar_sem_retorno: filters.vouPensarSemRetorno,
    // ganhos/perdidos de todas as datas (padrão do server: últimos 90 dias)
    closed_all: filters.closedAll || undefined,
    // fila do Funil (Ramon::FilasDoFunil): quem está nela e a ordem são do servidor
    fila: filters.fila,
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
  sdrIds: '',
  closerIds: '',
  semResposta: false,
  vouPensarSemRetorno: null,
  closedAll: false,
  fila: '',
};

// Há filtro ativo? Todas as chaves do EMPTY_FILTERS.
export const temFiltro = filters =>
  Object.keys(EMPTY_FILTERS).some(k => Boolean(filters?.[k]));

const noQuadro = (moduleState, id) =>
  moduleState.records.some(record => record.id === id);
const foraDe = moduleState => moduleState.foraDoQuadro || [];
const achaFora = (moduleState, id) =>
  foraDe(moduleState).find(lead => lead.id === id);

// Único dono da regra "o lead cabe no quadro?". Quem já está nele fica (o
// server o pôs ali). Lead de fora só entra sem filtro (quem filtra é o server)
// e, se não for criado agora, só se não for ganho/perdido: sem filtro, o
// índice ainda esconde os fechados há mais de 90 dias.
const cabeNoQuadro = (
  { state: moduleState, rootGetters },
  lead,
  { criado = false } = {}
) => {
  if (noQuadro(moduleState, lead.id)) return true;
  if (temFiltro(moduleState.filters)) return false;
  if (criado) return true;
  const etapas = rootGetters?.['leadConfig/getStages'] || [];
  return !someNaJanela(etapas.find(e => e.id === lead.lead_stage_id));
};

// Guarda no quadro quem cabe; o resto fica à parte (gaveta e conversa acham).
const guardar = (ctx, lead, opcoes) =>
  ctx.commit(
    cabeNoQuadro(ctx, lead, opcoes) ? types.MERGE_LEAD : types.MERGE_LEAD_FORA,
    lead
  );

// Ao vivo: lead desconhecido que não cabe no quadro é ignorado.
const aoVivo = (ctx, lead, opcoes) => {
  // Caso de cálculo (tela Cálculos ← AdvBox) não entra no board: o index já
  // filtra no server, mas o broadcast re-injetaria o card aqui.
  if (lead.source === 'calculo-advbox') return;
  if (!cabeNoQuadro(ctx, lead, opcoes) && !achaFora(ctx.state, lead.id)) return;
  guardar(ctx, lead, opcoes);
};

export const state = {
  records: [],
  selectedId: null,
  // Leads conhecidos que não cabem no quadro (ganho antigo, perdido da fila Prescrevendo,
  // fora do filtro salvo): a gaveta e o painel da conversa os acham aqui, sem
  // sujar o quadro, os totais e o CSV.
  foraDoQuadro: [],
  // Seleção em lote (checkboxes dos cards / linhas da lista).
  selectedIds: [],
  dockConversationId: null,
  // Pedido de ganho vindo de fora do board (Ctrl K): o board abre o modal de
  // valor, o mesmo do arrastar. { id, leadStageId } | null.
  wonRequest: null,
  filters: { ...EMPTY_FILTERS },
  // Leads do quadro sem filtro nenhum, contados pelo servidor: o M do "N de M".
  totalQuadro: null,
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
  // Coluna ordenada sozinha (FU-02, decisão 6a): a regra mora em ordemNaColuna.
  getLeadsByStage: (_state, _getters, _rootState, rootGetters) => stageId => {
    const etapas = rootGetters?.['leadConfig/getStages'] || [];
    return _state.records
      .filter(lead => lead.lead_stage_id === stageId)
      .sort(ordemNaColuna(etapas.find(e => e.id === stageId)));
  },
  getUIFlags(_state) {
    return _state.uiFlags;
  },
  getSelectedLead(_state) {
    return (
      _state.records.find(lead => lead.id === _state.selectedId) ||
      achaFora(_state, _state.selectedId) ||
      null
    );
  },
  getSelectedId(_state) {
    return _state.selectedId;
  },
  getLeadByConversationId: _state => conversationId =>
    [..._state.records, ...foraDe(_state)].find(
      lead => lead.conversation_id === conversationId
    ),
  getDockConversationId(_state) {
    return _state.dockConversationId;
  },
  getFilters(_state) {
    return _state.filters;
  },
  getTotalQuadro(_state) {
    return _state.totalQuadro;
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
    const vale = pedidosDoQuadro.novo();
    commit(types.SET_LEAD_UI_FLAG, { isFetching: true });
    try {
      const response = await LeadsAPI.get(toParams(moduleState.filters));
      if (!vale()) return;
      commit(types.SET_LEADS, response.data.payload);
      commit(
        types.SET_LEAD_TOTAL_QUADRO,
        response.data.meta?.total_quadro ?? null
      );
    } finally {
      if (vale()) commit(types.SET_LEAD_UI_FLAG, { isFetching: false });
    }
  },
  // Com uma fila aberta nada é gravado: ela é uma visão à parte, e os filtros
  // que a pessoa tinha voltam quando ela sai (loadFilters).
  setFilters: async (
    { commit, dispatch, state: moduleState = {} },
    partial
  ) => {
    const { fila = moduleState.filters?.fila, ...paraGravar } = partial;
    commit(types.SET_LEAD_FILTERS, partial);
    // Filtro novo = outro universo de cards: seleção em lote antiga não vale.
    commit(types.SET_LEAD_SELECTION, []);
    if (!fila) {
      try {
        const merged = JSON.parse(localStorage.getItem(FILTERS_KEY) || '{}');
        localStorage.setItem(
          FILTERS_KEY,
          JSON.stringify({ ...merged, ...paraGravar })
        );
      } catch (e) {
        // localStorage indisponível: seguimos sem persistir
      }
    }
    await dispatch('get');
  },
  // Com `fila` (link ?fila=) abre a fila sem os filtros salvos, que esconderiam
  // caso dela; sem `fila`, sai da que estiver aberta e volta aos salvos.
  loadFilters: async (
    { commit, dispatch, state: moduleState = {} },
    { fila = '' } = {}
  ) => {
    if (fila || moduleState.filters?.fila) {
      commit(types.SET_LEAD_FILTERS, { ...EMPTY_FILTERS, fila });
      commit(types.SET_LEAD_SELECTION, []);
    }
    if (!fila) {
      try {
        const saved = JSON.parse(localStorage.getItem(FILTERS_KEY) || '{}');
        if (Object.keys(saved).length) commit(types.SET_LEAD_FILTERS, saved);
      } catch (e) {
        // localStorage indisponível/corrompido: ignora
      }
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
  move: async ({ commit }, { id, leadStageId, lostReason }) => {
    const response = await LeadsAPI.update(id, {
      lead_stage_id: leadStageId,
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
  // Broadcast lead.updated / lead.created (actionCable).
  upsert: (ctx, lead) => aoVivo(ctx, lead),
  created: (ctx, lead) => aoVivo(ctx, lead, { criado: true }),
  // Lead completo buscado pela gaveta (pode não estar no quadro: FU-01).
  hydrateSelected: (ctx, lead) => guardar(ctx, lead),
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
    // { aceitos, de_outro_vendedor, nao_encontrados }: o servidor conta quem ficou de fora (FU-06).
    const { data } = await BulkActionsAPI.create({
      type: 'Lead',
      ids: ids || moduleState.selectedIds,
      ...(fields ? { fields } : {}),
      ...(task ? { task } : {}),
    });
    commit(types.SET_LEAD_SELECTION, []);
    return data;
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
  ensureForConversation: (ctx, { conversationId }) => {
    // Uma promessa por conversa em curso: o índice leads.conversation_id não é
    // único e o painel e o cabeçalho pedem o lead juntos (2 POSTs = 2 leads).
    const chave = Number(conversationId);
    if (ensureEmCurso.has(chave)) return ensureEmCurso.get(chave);
    const promessa = (async () => {
      const response = await LeadsAPI.forConversation(conversationId);
      // 204 = caixa com Portaria: a conversa não está no funil, nada a mesclar
      const lead = response.status === 204 ? null : response.data;
      if (lead?.id) guardar(ctx, lead);
      // Não seleciona: selectedId é da gaveta do Kanban — o painel da conversa
      // lê por getLeadByConversationId. Selecionar aqui fazia a gaveta abrir
      // sozinha ao entrar no Funil com o último lead visto na conversa.
      return lead;
    })().finally(() => ensureEmCurso.delete(chave));
    ensureEmCurso.set(chave, promessa);
    return promessa;
  },
  // Portaria: Recepção manda a conversa pro comercial (time + lead no funil).
  encaminharComercial: async (ctx, { conversationId }) => {
    const response = await LeadsAPI.encaminharComercial(conversationId);
    guardar(ctx, response.data);
    return response.data;
  },
  // Só consulta (banner): nunca cria lead nem mexe na seleção.
  peekForConversation: async (ctx, { conversationId }) => {
    const response = await LeadsAPI.forConversation(conversationId, {
      readonly: true,
    });
    const lead = response.status === 204 ? null : response.data;
    if (lead?.id) guardar(ctx, lead);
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
    const lead =
      moduleState.records.find(r => r.id === leadId) ||
      achaFora(moduleState, leadId);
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
    const conhecidos = [..._state.records, ...foraDe(_state)];
    const prev = new Map(
      conhecidos
        .filter(r => r.custom_attributes !== undefined)
        .map(r => [r.id, r.custom_attributes])
    );
    // Quem sai do quadro na recarga continua conhecido, à parte: a gaveta
    // aberta e o painel da conversa seguem achando o lead. Quem entra no
    // quadro sai daqui (sem cópia velha).
    const novos = new Set(records.map(r => r.id));
    _state.foraDoQuadro = conhecidos.filter(r => !novos.has(r.id));
    _state.records = records.map(r =>
      r.custom_attributes === undefined && prev.has(r.id)
        ? { ...r, custom_attributes: prev.get(r.id) }
        : r
    );
  },
  [types.ADD_LEAD]: MutationHelpers.create,
  [types.EDIT_LEAD](_state, data) {
    // Lead de fora editado na gaveta: atualiza a ficha, não entra no quadro.
    const fora = foraDe(_state).findIndex(lead => lead.id === data.id);
    if (fora > -1 && !noQuadro(_state, data.id)) {
      _state.foraDoQuadro[fora] = data;
      return;
    }
    MutationHelpers.setSingleRecord(_state, data);
  },
  [types.DELETE_LEAD](_state, id) {
    MutationHelpers.destroy(_state, id);
    // lead removido não pode sobrar na seleção em lote
    _state.selectedIds = _state.selectedIds.filter(item => item !== id);
    _state.foraDoQuadro = foraDe(_state).filter(lead => lead.id !== id);
  },
  [types.MERGE_LEAD](_state, data) {
    const index = _state.records.findIndex(record => record.id === data.id);
    if (index > -1) {
      _state.records[index] = { ..._state.records[index], ...data };
    } else {
      // Entrou no quadro: a cópia de fora sai, sem voltar dado velho depois.
      _state.records.push({ ...achaFora(_state, data.id), ...data });
      _state.foraDoQuadro = foraDe(_state).filter(lead => lead.id !== data.id);
    }
  },
  [types.MERGE_LEAD_FORA](_state, data) {
    const index = _state.foraDoQuadro.findIndex(lead => lead.id === data.id);
    if (index > -1) {
      _state.foraDoQuadro[index] = { ..._state.foraDoQuadro[index], ...data };
    } else {
      _state.foraDoQuadro.push(data);
    }
  },
  [types.SET_SELECTED_LEAD](_state, id) {
    _state.selectedId = id;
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
  [types.SET_LEAD_TOTAL_QUADRO](_state, total) {
    _state.totalQuadro = total;
  },
  [types.SET_LEAD_FILTERS](_state, partial) {
    _state.filters = { ..._state.filters, ...partial };
  },
};

export default { namespaced: true, state, getters, actions, mutations };
