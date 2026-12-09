import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import BulkActionsBar from '../BulkActionsBar.vue';
import LostReasonModal from '../LostReasonModal.vue';
import ConfirmModal from '../../ConfirmModal.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));

vi.mock('dashboard/composables', () => ({
  useAlert: vi.fn(),
}));
import { useAlert } from 'dashboard/composables';
vi.mock('dashboard/api/leads', () => ({
  default: { createNote: vi.fn(() => Promise.resolve({})) },
}));
import LeadsAPI from 'dashboard/api/leads';

const dispatch = vi.fn().mockResolvedValue();

const stubStore = {
  getters: {
    'leads/getSelectedIds': [10, 11],
    'leads/getLeads': [
      { id: 10, lead_stage_id: 1 },
      { id: 11, lead_stage_id: 1 },
      { id: 12, lead_stage_id: 7 },
    ],
    'leads/getDockConversationId': null,
    'leadConfig/getStages': [
      { id: 1, name: 'Novo', color: '#000' },
      { id: 9, name: 'Perdido', color: '#111', is_lost: true },
      { id: 8, name: 'Ganho', color: '#222', is_won: true },
      { id: 7, name: 'Fechado', color: '#333', is_won: true },
    ],
    'leadConfig/getLostReasons': [{ id: 5, name: 'Preço' }],
    'leadConfig/getLostReasonFormato': { outro: 'Outro', separador: ' — ' },
    'agents/getAgents': [{ id: 3, name: 'Eduardo' }],
    getCurrentRole: 'administrator',
  },
  dispatch,
};

const mountBar = (store = stubStore) =>
  mount(BulkActionsBar, {
    global: {
      mocks: { $t: k => k },
      stubs: { transition: true, RouterLink: true },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = store;
          },
        },
      ],
    },
  });

enableAutoUnmount(afterEach);

describe('BulkActionsBar', () => {
  beforeEach(() => dispatch.mockClear());

  it('mostra a contagem de selecionados', () => {
    const wrapper = mountBar();
    expect(wrapper.find('[data-testid="bulk-count"]').text()).toContain(
      'RAMON.KANBAN.BULK.SELECTED'
    );
  });

  it('mover para etapa comum dispara bulkAction com lead_stage_id', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper.find('[data-testid="bulk-stage-option"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { lead_stage_id: 1 },
    });
  });

  it('mover para etapa de perda exige o motivo UMA vez e aplica a todos', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    const options = wrapper.findAll('[data-testid="bulk-stage-option"]');
    await options[1].trigger('click');

    // nada disparado ainda — o modal de motivo segura o lote
    expect(dispatch).not.toHaveBeenCalled();
    const modal = wrapper.findComponent(LostReasonModal);
    expect(modal.exists()).toBe(true);

    modal.vm.$emit('confirmMove', { lostReason: 'Preço' });
    await wrapper.vm.$nextTick();
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { lead_stage_id: 9, lost_reason: 'Preço' },
    });
  });

  it('mover para etapa de ganho pede confirmação antes do lote', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    const options = wrapper.findAll('[data-testid="bulk-stage-option"]');
    await options[2].trigger('click');

    // ganho dispara automações: nada sai sem o confirmar
    expect(dispatch).not.toHaveBeenCalled();
    const modal = wrapper.findComponent(ConfirmModal);
    expect(modal.exists()).toBe(true);
    expect(modal.props('title')).toBe('RAMON.KANBAN.BULK.WON_TITLE');

    modal.vm.$emit('confirm');
    await wrapper.vm.$nextTick();
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { lead_stage_id: 8 },
    });
  });

  it('selecionados todos já ganhos: mover para outra etapa de ganho vai direto', async () => {
    stubStore.getters['leads/getSelectedIds'] = [12];
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper
      .findAll('[data-testid="bulk-stage-option"]')[2]
      .trigger('click');
    stubStore.getters['leads/getSelectedIds'] = [10, 11];

    expect(wrapper.findComponent(ConfirmModal).exists()).toBe(false);
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { lead_stage_id: 8 },
    });
  });

  it('algum selecionado ainda aberto: ganho pede confirmação', async () => {
    stubStore.getters['leads/getSelectedIds'] = [12, 10];
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper
      .findAll('[data-testid="bulk-stage-option"]')[2]
      .trigger('click');
    stubStore.getters['leads/getSelectedIds'] = [10, 11];

    expect(wrapper.findComponent(ConfirmModal).exists()).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('ganho que pula Documentos, ficando no Fechado: motivo obrigatório, vira nota de cada lead que pulou', async () => {
    const { getters } = stubStore;
    const antes = {
      leads: getters['leads/getLeads'],
      stages: getters['leadConfig/getStages'],
    };
    getters['leads/getLeads'] = [
      {
        id: 10,
        lead_stage_id: 1,
        thesis_passa_documentos: true,
        docs_total: 2,
      },
      { id: 11, lead_stage_id: 1 },
    ];
    getters['leadConfig/getStages'] = [
      { id: 1, name: 'Novo' },
      { id: 7, name: 'Fechado', label: 'fase-fechado', is_won: true },
      { id: 8, name: 'Documentos', label: 'fase-documentos', is_won: true },
    ];
    getters['leadConfig/getEtapaDocumentos'] = true;
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper
      .findAll('[data-testid="bulk-stage-option"]')[1]
      .trigger('click');
    Object.assign(getters, {
      'leads/getLeads': antes.leads,
      'leadConfig/getStages': antes.stages,
      'leadConfig/getEtapaDocumentos': false,
    });

    const modal = wrapper.findComponent(ConfirmModal);
    await wrapper.find('[data-testid="pula-documentos-ficar"]').setValue(true);
    expect(modal.props('confirmDisabled')).toBe(true);
    await wrapper
      .find('[data-testid="motivo-pula-documentos"]')
      .setValue('Pasta completa');
    expect(modal.props('confirmDisabled')).toBe(false);
    modal.vm.$emit('confirm');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { lead_stage_id: 7 },
    });
    expect(LeadsAPI.createNote).toHaveBeenCalledTimes(1);
    expect(LeadsAPI.createNote).toHaveBeenCalledWith(
      10,
      expect.stringContaining('RAMON.FUNIL.WON.NOTA_PULA_DOCUMENTOS')
    );
  });

  // Teste ponta a ponta de 07/11: o padrão leva quem passa por Documentos para lá; o resto vai à coluna escolhida.
  it('ganho com "Ir para Documentos": quem passa por Documentos vai para lá, o resto para a coluna escolhida, sem nota', async () => {
    LeadsAPI.createNote.mockClear();
    const { getters } = stubStore;
    const antes = {
      leads: getters['leads/getLeads'],
      stages: getters['leadConfig/getStages'],
    };
    getters['leads/getLeads'] = [
      {
        id: 10,
        lead_stage_id: 1,
        thesis_passa_documentos: true,
        docs_total: 2,
      },
      { id: 11, lead_stage_id: 1 },
    ];
    getters['leadConfig/getStages'] = [
      { id: 1, name: 'Novo' },
      { id: 7, name: 'Fechado', label: 'fase-fechado', is_won: true },
      { id: 8, name: 'Documentos', label: 'fase-documentos', is_won: true },
    ];
    getters['leadConfig/getEtapaDocumentos'] = true;
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper
      .findAll('[data-testid="bulk-stage-option"]')[1]
      .trigger('click');
    Object.assign(getters, {
      'leads/getLeads': antes.leads,
      'leadConfig/getStages': antes.stages,
      'leadConfig/getEtapaDocumentos': false,
    });

    const modal = wrapper.findComponent(ConfirmModal);
    expect(modal.props('confirmDisabled')).toBe(false);
    modal.vm.$emit('confirm');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      ids: [11],
      fields: { lead_stage_id: 7 },
    });
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      ids: [10],
      fields: { lead_stage_id: 8 },
    });
    expect(LeadsAPI.createNote).not.toHaveBeenCalled();
  });

  it('cancelar a confirmação de ganho não dispara o lote', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper
      .findAll('[data-testid="bulk-stage-option"]')[2]
      .trigger('click');
    wrapper.findComponent(ConfirmModal).vm.$emit('cancel');
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent(ConfirmModal).exists()).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('atribuir SDR dispara bulkAction com sdr_id', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-assign-sdr"]').trigger('click');
    await wrapper.find('[data-testid="bulk-sdr-option"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { sdr_id: 3 },
    });
  });

  it('agendar follow-up dispara bulkAction com task.due_at', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-follow-up"]').trigger('click');
    await wrapper
      .find('[data-testid="bulk-task-date"]')
      .setValue('2026-08-01T09:00');
    await wrapper.find('[data-testid="bulk-task-confirm"]').trigger('click');
    const [, payload] = dispatch.mock.calls.find(
      ([action]) => action === 'leads/bulkAction'
    );
    expect(payload.task.due_at).toBe(
      new Date('2026-08-01T09:00').toISOString()
    );
  });

  it('Limpar dispara clearSelection', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-clear"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/clearSelection');
  });

  it('Esc limpa a seleção quando não há menu nem modal aberto', async () => {
    mountBar();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(dispatch).toHaveBeenCalledWith('leads/clearSelection');
  });

  // FU-19: redistribuir entre Closers (férias, sobrecarga) sem ir lead por lead.
  it('atribuir Closer dispara bulkAction com closer_id', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-assign-closer"]').trigger('click');
    await wrapper.find('[data-testid="bulk-closer-option"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/bulkAction', {
      fields: { closer_id: 3 },
    });
  });

  it('quem não é gestor não vê Atribuir SDR nem Atribuir Closer', () => {
    stubStore.getters.getCurrentRole = 'agent';
    const wrapper = mountBar();
    stubStore.getters.getCurrentRole = 'administrator';
    expect(wrapper.find('[data-testid="bulk-assign-sdr"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="bulk-assign-closer"]').exists()).toBe(
      false
    );
  });

  it('follow-up em lote leva o título digitado; vazio fica o padrão', async () => {
    const wrapper = mountBar();
    const agendar = async titulo => {
      await wrapper.find('[data-testid="bulk-follow-up"]').trigger('click');
      await wrapper
        .find('[data-testid="bulk-task-date"]')
        .setValue('2026-08-01T09:00');
      await wrapper.find('[data-testid="bulk-task-title"]').setValue(titulo);
      await wrapper.find('[data-testid="bulk-task-confirm"]').trigger('click');
      return dispatch.mock.calls.at(-1)[1].task.title;
    };
    expect(await agendar('Cobrar documentos')).toBe('Cobrar documentos');
    expect(await agendar('  ')).toBe('RAMON.KANBAN.BELL.DEFAULT_TITLE');
  });

  // FU-06: o lote conta quem ficou de fora, e por quê, em vez de ignorar calado; só o que tiver.
  const moverParaNovo = async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper.find('[data-testid="bulk-stage-option"]').trigger('click');
    await flushPromises();
  };

  it('lote com leads de outro vendedor e sumidos diz quantos moveu e por que os outros ficaram', async () => {
    useAlert.mockClear();
    dispatch.mockResolvedValueOnce({
      aceitos: 7,
      de_outro_vendedor: 2,
      nao_encontrados: 1,
    });
    await moverParaNovo();
    expect(useAlert).toHaveBeenCalledWith(
      'RAMON.KANBAN.BULK.PARCIAL.MOVIDOS {"n":7} · RAMON.KANBAN.BULK.PARCIAL.DE_OUTRO_VENDEDOR {"n":2} · RAMON.KANBAN.BULK.PARCIAL.NAO_ENCONTRADOS {"n":1}'
    );
  });

  it('só não encontrados: o aviso não fala de outro vendedor', async () => {
    useAlert.mockClear();
    dispatch.mockResolvedValueOnce({
      aceitos: 3,
      de_outro_vendedor: 0,
      nao_encontrados: 2,
    });
    await moverParaNovo();
    expect(useAlert).toHaveBeenCalledWith(
      'RAMON.KANBAN.BULK.PARCIAL.MOVIDOS {"n":3} · RAMON.KANBAN.BULK.PARCIAL.NAO_ENCONTRADOS {"n":2}'
    );
  });

  it('follow-up com lead de outro vendedor: "na fila" no lugar de "movidos"', async () => {
    useAlert.mockClear();
    dispatch.mockResolvedValueOnce({
      aceitos: 1,
      de_outro_vendedor: 1,
      nao_encontrados: 0,
    });
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-follow-up"]').trigger('click');
    await wrapper
      .find('[data-testid="bulk-task-date"]')
      .setValue('2026-12-10T09:00');
    await wrapper.find('[data-testid="bulk-task-confirm"]').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith(
      'RAMON.KANBAN.BULK.PARCIAL.ATUALIZADOS {"n":1} · RAMON.KANBAN.BULK.PARCIAL.DE_OUTRO_VENDEDOR {"n":1}'
    );
  });

  it('a data do follow-up tem rótulo visível, como o título', async () => {
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-follow-up"]').trigger('click');
    const rotulo = wrapper.find('[data-testid="bulk-task-date"]').element
      .parentElement;
    expect(rotulo.tagName).toBe('LABEL');
    expect(rotulo.textContent).toContain('RAMON.KANBAN.BULK.FOLLOW_UP_DATE');
  });

  it('lote sem ninguém de fora segue com "Lote na fila"', async () => {
    useAlert.mockClear();
    dispatch.mockResolvedValueOnce({
      aceitos: 2,
      de_outro_vendedor: 0,
      nao_encontrados: 0,
    });
    const wrapper = mountBar();
    await wrapper.find('[data-testid="bulk-move-stage"]').trigger('click');
    await wrapper.find('[data-testid="bulk-stage-option"]').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('RAMON.KANBAN.BULK.QUEUED');
  });

  it('Esc com a ficha de um lead aberta fecha a ficha e não perde o lote', () => {
    // store e dispatch próprios: no vitest o onKeyStroke (vueuse 12 com outra
    // cópia do Vue) não sai no unmount, e as barras dos testes anteriores
    // ainda ouvem o Esc pelo stubStore.
    const dispatchProprio = vi.fn().mockResolvedValue();
    mountBar({
      getters: { ...stubStore.getters, 'leads/getSelectedLead': { id: 10 } },
      dispatch: dispatchProprio,
    });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(dispatchProprio).not.toHaveBeenCalledWith('leads/clearSelection');
  });
});
