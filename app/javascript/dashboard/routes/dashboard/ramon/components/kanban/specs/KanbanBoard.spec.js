import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import KanbanBoard from '../KanbanBoard.vue';
import KanbanColumn from '../KanbanColumn.vue';
import RemoveStageModal from '../RemoveStageModal.vue';
import WonValueModal from '../WonValueModal.vue';
import LostReasonModal from '../LostReasonModal.vue';
import ConfirmModal from '../../ConfirmModal.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));

import { useAlert } from 'dashboard/composables';

vi.mock('dashboard/composables', () => ({
  useAlert: vi.fn(),
}));
vi.mock('dashboard/api/leads', () => ({
  default: {
    createNote: vi.fn(() => Promise.resolve({})),
    get: vi.fn(() => Promise.resolve({ data: { payload: [] } })),
  },
}));
import LeadsAPI from 'dashboard/api/leads';

const dispatch = vi.fn();
const STAGES = [
  { id: 1, name: 'Novo', color: '#000' },
  { id: 2, name: 'Qualificado', color: '#111' },
  { id: 9, name: 'Perdido', color: '#222', is_lost: true },
];
// Fechado e Documentos: duas etapas de ganho (ADR 0015).
const COM_GANHOS = [
  ...STAGES,
  { id: 7, name: 'Fechado', color: '#333', is_won: true },
  { id: 8, name: 'Documentos', color: '#444', is_won: true },
];
const buildStore = ({
  role = 'administrator',
  wonRequest = null,
  leads = [{ id: 10, lead_stage_id: 1, position: 0 }],
  stages = STAGES,
  etapaDocumentos = false,
  porEtapa = () => [],
} = {}) =>
  createStore({
    getters: { getCurrentRole: () => role },
    modules: {
      leads: {
        namespaced: true,
        getters: {
          getLeadsByStage: () => porEtapa,
          getLeads: () => leads,
          getSelectedIds: () => [],
          getDockConversationId: () => null,
          getWonRequest: () => wonRequest,
          getUIFlags: () => ({ isFetching: false }),
          getFilters: () => ({
            q: '',
            priority: null,
            agentId: null,
            source: '',
          }),
        },
      },
      leadConfig: {
        namespaced: true,
        getters: {
          getStages: () => stages,
          getEtapaDocumentos: () => etapaDocumentos,
          getLostReasons: () => [],
          getSources: () => [],
          getChannels: () => [],
        },
      },
      agents: {
        namespaced: true,
        getters: { getAgents: () => [] },
      },
    },
  });

const mountBoard = options => {
  const store = buildStore(options);
  store.dispatch = dispatch;
  return mount(KanbanBoard, {
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: {
        LeadDrawer: true,
        ConversationDock: true,
        SavedViews: true,
        // sem stub, o leave dos modais em <Transition> atrasa o unmount
        transition: true,
        // LostReasonModal linka pra Config do Funil; sem router no teste
        RouterLink: true,
      },
    },
  });
};

describe('KanbanBoard.vue', () => {
  beforeEach(() => dispatch.mockClear());

  it('toggles the dock (dispatch leads/toggleDock) when a column emits open-conversation', async () => {
    const wrapper = mountBoard();
    wrapper.findComponent(KanbanColumn).vm.$emit('openConversation', 55);
    await wrapper.vm.$nextTick();
    expect(dispatch).toHaveBeenCalledWith('leads/toggleDock', 55);
  });

  it('mounts the ConversationDock', () => {
    const wrapper = mountBoard();
    expect(wrapper.findComponent({ name: 'ConversationDock' }).exists()).toBe(
      true
    );
  });

  it('busca leadConfig, filtros de leads e agents no mount', () => {
    mountBoard();
    expect(dispatch).toHaveBeenCalledWith('leadConfig/get');
    expect(dispatch).toHaveBeenCalledWith('leads/loadFilters');
    expect(dispatch).toHaveBeenCalledWith('agents/get');
  });

  it('seleciona o lead ao receber open-lead de uma coluna', () => {
    const wrapper = mountBoard();
    wrapper.findComponent(KanbanColumn).vm.$emit('openLead', { id: 33 });
    expect(dispatch).toHaveBeenCalledWith('leads/select', 33);
  });

  it('renameStage dispara updateStage', () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('renameStage', { id: 1, name: 'X' });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/updateStage', {
      id: 1,
      name: 'X',
    });
  });

  it('recolorStage dispara updateStage', () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('recolorStage', { id: 1, color: '#fff' });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/updateStage', {
      id: 1,
      color: '#fff',
    });
  });

  it('setStageClientName salva o nome para o cliente', () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('setStageClientName', { id: 1, nomeCliente: 'Em análise' });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/updateStage', {
      id: 1,
      nome_cliente: 'Em análise',
    });
  });

  it('setStageType ganho avisa os efeitos (sem substituir a outra etapa de ganho) e recarrega as etapas', async () => {
    dispatch.mockResolvedValue({});
    const wrapper = mountBoard({ stages: COM_GANHOS });
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('setStageType', { id: 1, type: 'won' });
    await wrapper.vm.$nextTick();
    expect(dispatch).not.toHaveBeenCalledWith(
      'leadConfig/updateStage',
      expect.anything()
    );
    const modal = wrapper.findComponent(ConfirmModal);
    expect(modal.props('title')).toBe('RAMON.FUNIL.STAGE.CONFIRM_WON_TITLE');
    expect(modal.props('message')).toBe('RAMON.FUNIL.STAGE.CONFIRM_WON_EFFECT');
    expect(modal.props('confirmLabel')).toBe('RAMON.FUNIL.STAGE.TYPE_WON');
    expect(modal.props('confirmColor')).toBe('blue');
    dispatch.mockClear();
    modal.vm.$emit('confirm');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith('leadConfig/updateStage', {
      id: 1,
      is_won: true,
      is_lost: false,
    });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/get');
  });

  it('setStageType perda avisa que a etapa de perda atual deixa de ser', async () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('setStageType', { id: 2, type: 'lost' });
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent(ConfirmModal).props('message')).toContain(
      'RAMON.FUNIL.STAGE.CONFIRM_LOST_PREVIOUS'
    );
  });

  it('setStageType normal salva direto', () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('setStageType', { id: 9, type: 'normal' });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/updateStage', {
      id: 9,
      is_won: false,
      is_lost: false,
    });
  });

  it('mostra a mensagem do servidor quando renomear falha', async () => {
    const wrapper = mountBoard();
    dispatch.mockRejectedValueOnce({
      response: { data: { message: 'Nome já está em uso' } },
    });
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('renameStage', { id: 1, name: 'Qualificado' });
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('Nome já está em uso');
  });

  it('removeStage abre o RemoveStageModal e confirm dispara deleteStage', async () => {
    const wrapper = mountBoard();
    expect(wrapper.findComponent(RemoveStageModal).exists()).toBe(false);

    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('removeStage', { id: 1, name: 'Novo' });
    await wrapper.vm.$nextTick();

    const modal = wrapper.findComponent(RemoveStageModal);
    expect(modal.exists()).toBe(true);
    modal.vm.$emit('confirm', { id: 1, moveToStageId: 2 });
    await wrapper.vm.$nextTick();

    expect(dispatch).toHaveBeenCalledWith('leadConfig/deleteStage', {
      id: 1,
      moveToStageId: 2,
    });
  });

  it('removeStage cancel fecha o modal sem dispatch de deleteStage', async () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('removeStage', { id: 1, name: 'Novo' });
    await wrapper.vm.$nextTick();

    wrapper.findComponent(RemoveStageModal).vm.$emit('cancel');
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(RemoveStageModal).exists()).toBe(false);
    expect(dispatch).not.toHaveBeenCalledWith(
      'leadConfig/deleteStage',
      expect.anything()
    );
  });

  it('addStage abre o modal de nome e confirma criando a etapa', async () => {
    const wrapper = mountBoard();

    await wrapper.find('[data-testid="add-stage"]').trigger('click');

    const modal = wrapper.findComponent({ name: 'NamePromptModal' });
    expect(modal.exists()).toBe(true);
    await modal
      .find('[data-testid="name-prompt-input"]')
      .setValue('Nova etapa');
    await modal.find('[data-testid="name-prompt-confirm"]').trigger('click');

    expect(dispatch).toHaveBeenCalledWith('leadConfig/createStage', {
      name: 'Nova etapa',
    });
  });

  it('addStage cancelado fecha o modal sem criar etapa', async () => {
    const wrapper = mountBoard();

    await wrapper.find('[data-testid="add-stage"]').trigger('click');
    const modal = wrapper.findComponent({ name: 'NamePromptModal' });
    await modal.find('[data-testid="name-prompt-cancel"]').trigger('click');
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent({ name: 'NamePromptModal' }).exists()).toBe(
      false
    );
    expect(dispatch).not.toHaveBeenCalledWith(
      'leadConfig/createStage',
      expect.anything()
    );
  });

  it('carrega filtros no mount e reage ao update dos filtros', () => {
    const wrapper = mountBoard();
    expect(dispatch).toHaveBeenCalledWith('leads/loadFilters');
    wrapper.findComponent({ name: 'KanbanFilters' }).vm.$emit('update', {
      q: 'ana',
    });
    expect(dispatch).toHaveBeenCalledWith('leads/setFilters', { q: 'ana' });
  });

  it('reordenar colunas dispara reorderStages com a nova ordem de ids', async () => {
    const wrapper = mountBoard();
    const draggable = wrapper.findComponent({ name: 'draggable' });

    await draggable.vm.$emit('update:modelValue', [
      { id: 2, name: 'Qualificado', color: '#111' },
      { id: 1, name: 'Novo', color: '#000' },
    ]);
    await draggable.vm.$emit('change');

    expect(dispatch).toHaveBeenCalledWith('leadConfig/reorderStages', [2, 1]);
  });

  it('pedido de ganho do Ctrl K abre o modal de valor e grava no confirmar', async () => {
    const wrapper = mountBoard({
      // a etapa 5 precisa existir (e ser de ganho) para o useTrocaEtapa pedir o valor
      stages: [...STAGES, { id: 5, name: 'Fechado', is_won: true }],
      wonRequest: { id: 10, leadStageId: 5 },
    });
    await wrapper.vm.$nextTick();
    // consome o pedido para não reabrir
    expect(dispatch).toHaveBeenCalledWith('leads/requestWon', null);
    const modal = wrapper.findComponent(WonValueModal);
    expect(modal.exists()).toBe(true);

    modal.vm.$emit('confirmValue', { value: 1500 });
    await wrapper.vm.$nextTick();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/update',
      expect.objectContaining({ id: 10, lead_stage_id: 5, value: 1500 })
    );
  });

  it('Ctrl K com lead fora dos filtros (não carregado): pede o motivo de pular Documentos pelo lead do pedido', async () => {
    LeadsAPI.createNote.mockClear();
    const wrapper = mountBoard({
      etapaDocumentos: true,
      leads: [],
      stages: [
        ...STAGES,
        { id: 7, name: 'Fechado', label: 'fase-fechado', is_won: true },
        { id: 8, name: 'Documentos', label: 'fase-documentos', is_won: true },
      ],
      wonRequest: {
        id: 30,
        leadStageId: 7,
        lead: {
          id: 30,
          lead_stage_id: 1,
          value: 900,
          thesis_passa_documentos: true,
          docs_total: 2,
        },
      },
    });
    await wrapper.vm.$nextTick();
    const modal = wrapper.findComponent(WonValueModal);
    expect(modal.props()).toMatchObject({
      pedeMotivo: true,
      initialValue: 900,
    });

    modal.vm.$emit('confirmValue', { value: null, motivo: 'Pasta pronta' });
    await flushPromises();
    expect(LeadsAPI.createNote).toHaveBeenCalledWith(
      30,
      'RAMON.FUNIL.WON.NOTA_PULA_DOCUMENTOS'
    );
  });

  it('agente não vê + Etapa, vê o ⋯ só com Recolher coluna e não reordena colunas', async () => {
    const wrapper = mountBoard({ role: 'agent' });
    expect(wrapper.find('[data-testid="add-stage"]').exists()).toBe(false);
    expect(wrapper.findComponent(KanbanColumn).props('editable')).toBe(false);
    const toggle = wrapper.find('[data-testid="stage-menu-toggle"]');
    expect(toggle.exists()).toBe(true);
    await toggle.trigger('click');
    expect(
      document.body.querySelector('[data-testid="stage-collapse-toggle"]')
    ).not.toBeNull();
    expect(
      document.body.querySelector('[data-testid="stage-rename"]')
    ).toBeNull();
    wrapper.unmount();
  });

  it('"+" da coluna emite newLead com a etapa', async () => {
    const wrapper = mountBoard();
    await wrapper.findAll('[data-testid="stage-new-lead"]')[1].trigger('click');
    expect(wrapper.emitted('newLead')[0]).toEqual([2]);
    const topo = wrapper
      .findAll('button')
      .find(b => b.text().includes('RAMON.FUNIL.NEW_LEAD'));
    await topo.trigger('click');
    expect(wrapper.emitted('newLead')[1]).toEqual([null]);
  });

  it('a coluna recebe quadroTemLeads, modoSoma e lote; trocarSoma vale para todas', async () => {
    const wrapper = mountBoard({
      porEtapa: id => (id === 1 ? [{ id: 10, lead_stage_id: 1 }] : []),
    });
    const colunas = () => wrapper.findAllComponents(KanbanColumn);
    expect(colunas()[0].props('quadroTemLeads')).toBe(true);
    expect(colunas()[0].props('lote')).toBe(false);
    expect(colunas()[0].props('modoSoma')).toBe('soma');
    colunas()[0].vm.$emit('trocarSoma', 'ponderado');
    await wrapper.vm.$nextTick();
    colunas().forEach(c => expect(c.props('modoSoma')).toBe('ponderado'));
  });

  it('admin edita etapas', () => {
    const wrapper = mountBoard();
    expect(wrapper.find('[data-testid="add-stage"]').exists()).toBe(true);
    expect(wrapper.findComponent(KanbanColumn).props('editable')).toBe(true);
  });

  it('busca do header atualiza o filtro q com debounce', async () => {
    vi.useFakeTimers();
    const wrapper = mountBoard();
    await wrapper.find('[data-testid="funil-search"]').setValue('99812-3456');
    expect(dispatch).not.toHaveBeenCalledWith(
      'leads/setFilters',
      expect.anything()
    );
    vi.advanceTimersByTime(300);
    expect(dispatch).toHaveBeenCalledWith('leads/setFilters', {
      q: '99812-3456',
    });
    vi.useRealTimers();
  });

  describe('undo do drag & drop', () => {
    beforeEach(() => useAlert.mockClear());

    it('dispara toast com Desfazer após mover para etapa comum', async () => {
      const wrapper = mountBoard();
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 2, newIndex: 3 });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      expect(dispatch).toHaveBeenCalledWith('leads/move', {
        id: 10,
        leadStageId: 2,
        position: 3,
      });
      expect(useAlert).toHaveBeenCalled();
      const [, action] = useAlert.mock.calls.at(-1);
      expect(action.type).toBe('button');
    });

    it('o onClick do toast reverte para a etapa e posição originais', async () => {
      const wrapper = mountBoard();
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 2, newIndex: 3 });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      const [, action] = useAlert.mock.calls.at(-1);
      dispatch.mockClear();
      action.onClick();

      expect(dispatch).toHaveBeenCalledWith('leads/move', {
        id: 10,
        leadStageId: 1,
        position: 0,
      });
    });

    it('desfazer a saída do Perdido volta com o motivo que o lead tinha', async () => {
      const wrapper = mountBoard({
        leads: [
          { id: 10, lead_stage_id: 9, position: 2, lost_reason: 'Preço' },
        ],
      });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 1, newIndex: 0 });
      await flushPromises();

      const [, action] = useAlert.mock.calls.at(-1);
      dispatch.mockClear();
      action.onClick();
      expect(dispatch).toHaveBeenCalledWith('leads/move', {
        id: 10,
        leadStageId: 9,
        position: 2,
        lostReason: 'Preço',
      });
    });

    it('de uma etapa de ganho para outra move direto, sem o modal de valor', async () => {
      const wrapper = mountBoard({
        stages: COM_GANHOS,
        leads: [{ id: 10, lead_stage_id: 7, position: 0 }],
      });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 8, newIndex: 0 });
      await flushPromises();

      expect(wrapper.findComponent(WonValueModal).exists()).toBe(false);
      expect(dispatch).toHaveBeenCalledWith('leads/move', {
        id: 10,
        leadStageId: 8,
        position: 0,
      });
    });

    it('de etapa aberta para ganho segura o movimento no modal de valor', async () => {
      const wrapper = mountBoard({ stages: COM_GANHOS });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 8, newIndex: 0 });
      await flushPromises();

      expect(wrapper.findComponent(WonValueModal).exists()).toBe(true);
      expect(dispatch).not.toHaveBeenCalledWith(
        'leads/move',
        expect.anything()
      );
    });

    it('ganho que pula Documentos pede o motivo e grava como nota do lead', async () => {
      const wrapper = mountBoard({
        etapaDocumentos: true,
        stages: [
          ...STAGES,
          { id: 7, name: 'Fechado', label: 'fase-fechado', is_won: true },
          { id: 8, name: 'Documentos', label: 'fase-documentos', is_won: true },
        ],
        leads: [
          {
            id: 10,
            lead_stage_id: 1,
            position: 0,
            thesis_passa_documentos: true,
            docs_total: 2,
          },
        ],
      });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 7, newIndex: 0 });
      await flushPromises();
      const modal = wrapper.findComponent(WonValueModal);
      expect(modal.props('pedeMotivo')).toBe(true);

      modal.vm.$emit('confirmValue', { value: null, motivo: 'Já trouxe tudo' });
      await flushPromises();
      expect(dispatch).toHaveBeenCalledWith(
        'leads/update',
        expect.objectContaining({ id: 10, lead_stage_id: 7 })
      );
      expect(LeadsAPI.createNote).toHaveBeenCalledWith(
        10,
        'RAMON.FUNIL.WON.NOTA_PULA_DOCUMENTOS'
      );
    });

    it('ganho com "Ir para Documentos" move para Documentos, sem nota', async () => {
      LeadsAPI.createNote.mockClear();
      const wrapper = mountBoard({
        etapaDocumentos: true,
        stages: [
          ...STAGES,
          { id: 7, name: 'Fechado', label: 'fase-fechado', is_won: true },
          { id: 8, name: 'Documentos', label: 'fase-documentos', is_won: true },
        ],
        leads: [
          {
            id: 10,
            lead_stage_id: 1,
            position: 0,
            thesis_passa_documentos: true,
            docs_total: 2,
          },
        ],
      });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 7, newIndex: 0 });
      await flushPromises();
      wrapper
        .findComponent(WonValueModal)
        .vm.$emit('confirmValue', { value: null, paraDocumentos: true });
      await flushPromises();
      expect(dispatch).toHaveBeenCalledWith('leads/update', {
        id: 10,
        lead_stage_id: 8,
      });
      expect(LeadsAPI.createNote).not.toHaveBeenCalled();
    });

    it('ganho sem pular Documentos não pede motivo nem cria nota', async () => {
      LeadsAPI.createNote.mockClear();
      const wrapper = mountBoard({ stages: COM_GANHOS });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 7, newIndex: 0 });
      await flushPromises();
      const modal = wrapper.findComponent(WonValueModal);
      expect(modal.props('pedeMotivo')).toBe(false);
      modal.vm.$emit('confirmValue', { value: null });
      await flushPromises();
      expect(LeadsAPI.createNote).not.toHaveBeenCalled();
    });

    it('NÃO mostra toast quando o movimento cai no modal de perda', async () => {
      const wrapper = mountBoard();
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 9, newIndex: 0 });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      expect(useAlert).not.toHaveBeenCalled();
    });
  });

  describe('arrastar para Perdido exige motivo', () => {
    const arrastarParaPerdido = async wrapper => {
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 9, newIndex: 0 });
      await flushPromises();
    };

    it('abre a janela mesmo se o lead carrega um motivo antigo', async () => {
      const wrapper = mountBoard({
        leads: [{ id: 10, lead_stage_id: 1, position: 0, lost_reason: 'x' }],
      });
      await arrastarParaPerdido(wrapper);
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(true);
      expect(dispatch).not.toHaveBeenCalledWith(
        'leads/move',
        expect.anything()
      );
    });

    it('confirmar grava etapa e motivo num update só', async () => {
      const wrapper = mountBoard();
      await arrastarParaPerdido(wrapper);
      wrapper
        .findComponent(LostReasonModal)
        .vm.$emit('confirmMove', { lostReason: 'Preço' });
      await flushPromises();
      expect(dispatch).toHaveBeenCalledWith('leads/update', {
        id: 10,
        lead_stage_id: 9,
        position: 0,
        lost_reason: 'Preço',
      });
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(false);
    });

    it('cancelar fecha sem gravar e devolve o card à coluna de origem', async () => {
      const wrapper = mountBoard();
      await arrastarParaPerdido(wrapper);
      const coluna = wrapper.findComponent(KanbanColumn);
      const antes = coluna.props('leads');
      dispatch.mockClear();
      wrapper.findComponent(LostReasonModal).vm.$emit('cancelMove');
      await flushPromises();
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(false);
      expect(dispatch).not.toHaveBeenCalled();
      // nova referência = a coluna ressincroniza a cópia local (desfaz o drop)
      expect(coluna.props('leads')).not.toBe(antes);
    });
  });
});
