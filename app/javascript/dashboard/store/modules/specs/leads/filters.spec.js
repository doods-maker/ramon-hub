import axios from 'axios';
import { actions, EMPTY_FILTERS, toParams } from '../../leads';
import types from '../../../mutation-types';

global.axios = axios;
vi.mock('axios');

describe('leads filters', () => {
  const commit = vi.fn();
  const dispatch = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('setFilters comita, persiste e re-busca', async () => {
    await actions.setFilters({ commit, dispatch }, { priority: 'high' });
    expect(commit).toHaveBeenCalledWith(types.SET_LEAD_FILTERS, {
      priority: 'high',
    });
    expect(JSON.parse(localStorage.getItem('ramon_lead_filters'))).toEqual({
      priority: 'high',
    });
    expect(dispatch).toHaveBeenCalledWith('get');
  });

  it('get envia os filtros como params snake_case, omitindo vazios', async () => {
    axios.get.mockResolvedValue({ data: { payload: [] } });
    const state = {
      filters: { priority: 'high', agentId: null, source: '', q: 'ana' },
    };
    await actions.get({ commit, state });
    expect(axios.get).toHaveBeenCalledWith(expect.any(String), {
      params: { priority: 'high', q: 'ana' },
    });
  });

  it('chave antiga (leadPriorityId, resto no localStorage) não vai à API', () => {
    expect(toParams({ leadPriorityId: 5, q: 'ana' })).toEqual({ q: 'ana' });
  });

  it('get envia os filtros de cadência, omitindo booleanos false', async () => {
    axios.get.mockResolvedValue({ data: { payload: [] } });
    const state = {
      filters: {
        leadStageId: 7,
        createdAfter: '2026-07-01',
        createdBefore: null,
        stalled: true,
        noOpenTask: false,
      },
    };
    await actions.get({ commit, state });
    expect(axios.get).toHaveBeenCalledWith(expect.any(String), {
      params: {
        lead_stage_id: 7,
        created_after: '2026-07-01',
        stalled: true,
      },
    });
  });

  it('get envia os atalhos dos KPIs do Centro como params do índice', async () => {
    axios.get.mockResolvedValue({ data: { payload: [] } });
    const state = {
      filters: {
        ...EMPTY_FILTERS,
        overdueTask: true,
        taskDueToday: true,
        wonSince: '2026-10-05',
        newFromLp: true,
      },
    };
    await actions.get({ commit, state });
    expect(axios.get).toHaveBeenCalledWith(expect.any(String), {
      params: {
        overdue_task: true,
        task_due_today: true,
        won_since: '2026-10-05',
        new_from_lp: true,
      },
    });
  });

  it('get envia os atalhos do Painel do time (RS-29)', async () => {
    axios.get.mockResolvedValue({ data: { payload: [] } });
    const state = {
      filters: {
        ...EMPTY_FILTERS,
        sdrIds: '11,12',
        semResposta: true,
        vouPensarSemRetorno: '2026-12-01..2027-01-01',
      },
    };
    await actions.get({ commit, state });
    expect(axios.get).toHaveBeenLastCalledWith(expect.any(String), {
      params: {
        sdr_ids: '11,12',
        sem_resposta: true,
        vou_pensar_sem_retorno: '2026-12-01..2027-01-01',
      },
    });
  });

  it('get pede ganhos/perdidos de todas as datas só com closedAll', async () => {
    axios.get.mockResolvedValue({ data: { payload: [] } });
    await actions.get({ commit, state: { filters: { ...EMPTY_FILTERS } } });
    expect(axios.get).toHaveBeenLastCalledWith(expect.any(String), {
      params: {},
    });
    await actions.get({
      commit,
      state: { filters: { ...EMPTY_FILTERS, closedAll: true } },
    });
    expect(axios.get).toHaveBeenLastCalledWith(expect.any(String), {
      params: { closed_all: true },
    });
  });

  it('loadFilters lê do localStorage e busca', async () => {
    localStorage.setItem('ramon_lead_filters', JSON.stringify({ q: 'x' }));
    await actions.loadFilters({ commit, dispatch });
    expect(commit).toHaveBeenCalledWith(types.SET_LEAD_FILTERS, { q: 'x' });
    expect(dispatch).toHaveBeenCalledWith('get');
  });

  // Fila do funil (Prescrevendo, Falta documento, Para eu validar): visão à parte.
  describe('fila', () => {
    const salvos = () => JSON.parse(localStorage.getItem('ramon_lead_filters'));

    it('vai à API como fila', () => {
      expect(toParams({ ...EMPTY_FILTERS, fila: 'prescrevendo' })).toEqual({
        fila: 'prescrevendo',
      });
      expect(toParams(EMPTY_FILTERS)).toEqual({});
    });

    it('setFilters com fila não grava nada: os filtros salvos ficam como estavam', async () => {
      localStorage.setItem('ramon_lead_filters', JSON.stringify({ q: 'x' }));
      const partial = { ...EMPTY_FILTERS, fila: 'prescrevendo' };
      await actions.setFilters({ commit, dispatch }, partial);
      expect(commit).toHaveBeenCalledWith(types.SET_LEAD_FILTERS, partial);
      expect(salvos()).toEqual({ q: 'x' });
      // busca dentro da fila também não
      const state = { filters: partial };
      await actions.setFilters({ commit, dispatch, state }, { q: 'ana' });
      expect(salvos()).toEqual({ q: 'x' });
    });

    it('zerar a fila junto com os filtros grava os filtros, sem a chave fila', async () => {
      await actions.setFilters({ commit, dispatch }, { ...EMPTY_FILTERS });
      expect(salvos()).toMatchObject({ q: '', stalled: false });
      expect(salvos()).not.toHaveProperty('fila');
    });

    it('loadFilters({ fila }) ignora os filtros salvos e não os apaga', async () => {
      localStorage.setItem('ramon_lead_filters', JSON.stringify({ q: 'x' }));
      await actions.loadFilters({ commit, dispatch }, { fila: 'para_validar' });
      expect(commit).toHaveBeenCalledWith(types.SET_LEAD_FILTERS, {
        ...EMPTY_FILTERS,
        fila: 'para_validar',
      });
      expect(commit).not.toHaveBeenCalledWith(types.SET_LEAD_FILTERS, {
        q: 'x',
      });
      expect(commit).toHaveBeenCalledWith(types.SET_LEAD_SELECTION, []);
      expect(salvos()).toEqual({ q: 'x' });
      expect(dispatch).toHaveBeenCalledWith('get');
    });

    it('loadFilters sem fila sai da que estava aberta e volta aos filtros salvos', async () => {
      localStorage.setItem('ramon_lead_filters', JSON.stringify({ q: 'x' }));
      const state = { filters: { ...EMPTY_FILTERS, fila: 'prescrevendo' } };
      await actions.loadFilters({ commit, dispatch, state });
      const filtros = commit.mock.calls
        .filter(([tipo]) => tipo === types.SET_LEAD_FILTERS)
        .map(([, partial]) => partial);
      expect(filtros).toEqual([{ ...EMPTY_FILTERS, fila: '' }, { q: 'x' }]);
    });
  });
});
