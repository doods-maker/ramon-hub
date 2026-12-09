import types from '../mutation-types';
import LeadConfigAPI from '../../api/leadConfig';
import LeadStagesAPI from '../../api/leadStages';

export const state = {
  stages: [],
  sources: [],
  channels: [],
  lostReasons: [],
  // "Motivo — detalhe" e o "Outro" canônico vêm do servidor (LostReason::SEPARADOR/OUTRO)
  lostReasonFormato: { outro: '', separador: '' },
  // chave RAMON_ETAPA_DOCUMENTOS (Ramon::EtapaDeGanho.documentos_ligado?)
  etapaDocumentos: false,
  uiFlags: { isFetching: false },
};

export const getters = {
  // stages guarda o objeto inteiro do stage → probability e
  // stalled_after_days fazem pass-through sem tratamento extra.
  getStages: _state => _state.stages,
  getSources: _state => _state.sources,
  getChannels: _state => _state.channels,
  getLostReasons: _state => _state.lostReasons,
  getLostReasonFormato: _state => _state.lostReasonFormato,
  getEtapaDocumentos: _state => Boolean(_state.etapaDocumentos),
};

const bySortedPosition = (a, b) => a.position - b.position;

export const actions = {
  get: async ({ commit }) => {
    commit(types.SET_LEAD_UI_FLAG, { isFetching: true });
    try {
      const response = await LeadConfigAPI.get();
      commit(types.SET_LEAD_CONFIG, response.data);
    } finally {
      commit(types.SET_LEAD_UI_FLAG, { isFetching: false });
    }
  },

  createStage: async ({ commit }, payload) => {
    const { data } = await LeadStagesAPI.create(payload);
    commit(types.ADD_LEAD_STAGE, data);
    return data;
  },
  updateStage: async ({ commit }, { id, ...payload }) => {
    const { data } = await LeadStagesAPI.update(id, payload);
    commit(types.EDIT_LEAD_STAGE, data);
    return data;
  },
  deleteStage: async ({ commit }, { id, moveToStageId }) => {
    await LeadStagesAPI.delete(id, {
      params: { move_to_stage_id: moveToStageId },
    });
    commit(types.DELETE_LEAD_STAGE, id);
  },
  reorderStages: async ({ commit }, ids) => {
    const { data } = await LeadStagesAPI.reorder(ids);
    commit(types.SET_LEAD_STAGES, data);
  },
};

export const mutations = {
  [types.SET_LEAD_UI_FLAG](_state, data) {
    _state.uiFlags = { ..._state.uiFlags, ...data };
  },
  [types.SET_LEAD_CONFIG](_state, data) {
    _state.stages = data.stages || [];
    _state.sources = data.sources || [];
    _state.channels = data.channels || [];
    _state.lostReasons = data.lost_reasons || [];
    _state.lostReasonFormato = data.lost_reason_formato || {
      outro: '',
      separador: '',
    };
    _state.etapaDocumentos = Boolean(data.etapa_documentos);
  },

  [types.SET_LEAD_STAGES](_state, data) {
    _state.stages = [...data].sort(bySortedPosition);
  },
  [types.ADD_LEAD_STAGE](_state, data) {
    _state.stages = [..._state.stages, data].sort(bySortedPosition);
  },
  [types.EDIT_LEAD_STAGE](_state, data) {
    _state.stages = _state.stages
      .map(s => (s.id === data.id ? data : s))
      .sort(bySortedPosition);
  },
  [types.DELETE_LEAD_STAGE](_state, id) {
    _state.stages = _state.stages.filter(s => s.id !== id);
  },
};

export default { namespaced: true, state, getters, actions, mutations };
