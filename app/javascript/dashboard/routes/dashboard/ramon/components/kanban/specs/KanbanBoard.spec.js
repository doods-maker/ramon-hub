import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { reactive } from 'vue';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import * as vueuse from '@vueuse/core';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import KanbanBoard from '../KanbanBoard.vue';
import KanbanColumn from '../KanbanColumn.vue';
import LeadCard from '../LeadCard.vue';
import RemoveStageModal from '../RemoveStageModal.vue';
import WonValueModal from '../WonValueModal.vue';
import LostReasonModal from '../LostReasonModal.vue';
import ConfirmModal from '../../ConfirmModal.vue';

vi.mock('vue-i18n', async importOriginal => ({
  ...(await importOriginal()),
  useI18n: () => ({ t: key => key }),
}));
// Largura da área do quadro: o teste a controla por `vueuse.larguraDaArea`.
vi.mock('@vueuse/core', async importOriginal => {
  const { ref } = await import('vue');
  const largura = ref(0);
  return {
    ...(await importOriginal()),
    useElementSize: () => ({ width: largura }),
    larguraDaArea: largura,
  };
});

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
const FILTROS_VAZIOS = { q: '', priority: null, agentId: null, source: '' };
const buildStore = ({
  role = 'administrator',
  wonRequest = null,
  leads = [{ id: 10, lead_stage_id: 1, position: 0 }],
  stages = STAGES,
  etapaDocumentos = false,
  porEtapa = () => [],
  // leads/flags/filtros que o teste pode mudar depois de montar
  estado = reactive({ isFetching: false, leads, filters: FILTROS_VAZIOS }),
  dashboard = null,
} = {}) =>
  createStore({
    getters: { getCurrentRole: () => role },
    modules: {
      leads: {
        namespaced: true,
        getters: {
          getLeadsByStage: () => porEtapa,
          getLeads: () => estado.leads,
          getSelectedIds: () => [],
          getDockConversationId: () => null,
          getWonRequest: () => wonRequest,
          getUIFlags: () => ({ isFetching: estado.isFetching }),
          getFilters: () => estado.filters,
        },
      },
      ramonDashboard: {
        namespaced: true,
        getters: { getData: () => dashboard },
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

// `pt`: texto real em pt_BR (resumo com <i18n-t>, rótulos); sem ele `$t` devolve a chave.
const mountBoard = (options, { pt = false, attachTo } = {}) => {
  const store = buildStore(options);
  store.dispatch = dispatch;
  return mount(KanbanBoard, {
    attachTo,
    global: {
      plugins: pt
        ? [
            store,
            createI18n({
              legacy: false,
              locale: 'pt_BR',
              messages: i18nMessages,
            }),
          ]
        : [store],
      mocks: pt ? {} : { $t: k => k },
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
  beforeEach(() => {
    dispatch.mockClear();
    // visão (Colunas/Raias/Lista) e quadro ativo persistem no localStorage
    localStorage.clear();
  });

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

  it('remover etapa usada por fluxo ativo mostra a recusa do servidor e mantém o modal', async () => {
    const wrapper = mountBoard();
    const recusa =
      'Etapa usada por automação ativa: Reunião marcada. Edite esses fluxos antes de remover.';
    dispatch.mockRejectedValueOnce({ response: { data: { error: recusa } } });
    wrapper
      .findComponent(KanbanColumn)
      .vm.$emit('removeStage', { id: 1, name: 'Novo' });
    await wrapper.vm.$nextTick();

    wrapper
      .findComponent(RemoveStageModal)
      .vm.$emit('confirm', { id: 1, moveToStageId: 2 });
    await flushPromises();

    expect(useAlert).toHaveBeenCalledWith(recusa);
    expect(wrapper.findComponent(RemoveStageModal).exists()).toBe(true);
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

  it('arrastar coluna deixa a vaga com ramon-drag-vaga (sem o ghost iris)', () => {
    const draggable = mountBoard().findComponent({ name: 'draggable' });
    expect(draggable.vm.$attrs['ghost-class']).toBe('ramon-drag-vaga');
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
  });

  it('Novo lead do cabeçalho emite newLead(null)', async () => {
    const wrapper = mountBoard();
    await wrapper.find('[data-testid="new-lead"]').trigger('click');
    expect(wrapper.emitted('newLead')).toEqual([[null]]);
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

  describe('cabeçalho de página e faixa de quadros', () => {
    const SEM_ESPACOS = txt => txt.replace(/\s+/g, ' ').trim();
    // 22 leads na 1ª etapa somando R$ 110.400
    const leads22 = () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: 100 + i,
        name: `Lead ${i}`,
        lead_stage_id: 1,
        value: i === 0 ? 5400 : 5000,
      }));
    const porEtapaDe = estado => id =>
      estado.leads.filter(l => l.lead_stage_id === id);
    const montarComEstado = (inicial, extra = {}, opcoes = {}) => {
      const estado = reactive({
        isFetching: false,
        leads: [],
        filters: FILTROS_VAZIOS,
        ...inicial,
      });
      const wrapper = mountBoard(
        { estado, porEtapa: porEtapaDe(estado), ...extra },
        { pt: true, ...opcoes }
      );
      return { wrapper, estado };
    };
    // uma carga do servidor: liga e desliga o isFetching
    const carregar = async (estado, leads, filters) => {
      estado.isFetching = true;
      await Promise.resolve();
      if (filters) estado.filters = filters;
      estado.leads = leads;
      estado.isFetching = false;
      await flushPromises();
    };
    const resumo = wrapper => wrapper.find('[data-testid="pipeline-summary"]');

    beforeEach(() => {
      vueuse.larguraDaArea.value = 0;
    });

    it('resumo "22 leads · R$ 110.400" soma todos os cartões, números em mono', async () => {
      const { wrapper } = montarComEstado({ leads: leads22() });
      await wrapper.vm.$nextTick();
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('22 leads · R$ 110.400');
      expect(resumo(wrapper).classes()).not.toContain('font-mono');
      const numeros = resumo(wrapper).findAll('.font-mono.tabular-nums');
      expect(numeros.map(n => SEM_ESPACOS(n.text()))).toEqual([
        '22',
        'R$ 110.400',
      ]);
    });

    it('no singular: "1 lead · R$ 0"', () => {
      const { wrapper } = montarComEstado({
        leads: [{ id: 1, name: 'Ana', lead_stage_id: 1 }],
      });
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('1 lead · R$ 0');
    });

    it('enquanto o 1º carregamento não termina, "Carregando o funil…"', () => {
      const { wrapper } = montarComEstado({ isFetching: true });
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('Carregando o funil…');
    });

    it('com filtro depois de uma carga sem filtro: "0 de 22 leads · R$ 0" (totalSemFiltro)', async () => {
      const { wrapper, estado } = montarComEstado({});
      await carregar(estado, leads22());
      await carregar(estado, [], { ...FILTROS_VAZIOS, q: 'Kowalski' });
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('0 de 22 leads · R$ 0');
      // o total fica quando o filtro sai e volta: nunca é zerado
      await carregar(estado, leads22(), FILTROS_VAZIOS);
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('22 leads · R$ 110.400');
    });

    it('página aberta já filtrada: sem total conhecido, "0 leads · R$ 0" sem "de"', async () => {
      const { wrapper, estado } = montarComEstado({
        filters: { ...FILTROS_VAZIOS, q: 'Kowalski' },
      });
      await carregar(estado, []);
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('0 leads · R$ 0');
    });

    it('a busca pode trazer mais que o total (fura os 90 dias): "40 leads", sem "de"', async () => {
      const { wrapper, estado } = montarComEstado({});
      await carregar(estado, leads22());
      const quarenta = Array.from({ length: 40 }, (_, i) => ({
        id: 500 + i,
        name: `Lead ${i}`,
        lead_stage_id: 1,
        value: 0,
      }));
      await carregar(estado, quarenta, { ...FILTROS_VAZIOS, q: 'Silva' });
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('40 leads · R$ 0');
    });

    it('o total não usa o funnel do dashboard', async () => {
      const { wrapper, estado } = montarComEstado(
        {},
        {
          dashboard: { conversion: [], funnel: [{ stage_id: 1, count: 1480 }] },
        }
      );
      await carregar(estado, leads22());
      await carregar(estado, [], { ...FILTROS_VAZIOS, q: 'x' });
      expect(SEM_ESPACOS(resumo(wrapper).text())).toBe('0 de 22 leads · R$ 0');
    });

    it('com quadro ativo (sem filtro) o resumo também mostra "de"', async () => {
      const { wrapper, estado } = montarComEstado({});
      await carregar(estado, leads22());
      wrapper
        .findComponent({ name: 'SavedViews' })
        .vm.$emit('update:quadro', { id: 1, name: 'Trabalhista' });
      await carregar(estado, leads22().slice(0, 4));
      expect(SEM_ESPACOS(resumo(wrapper).text())).toMatch(/^4 de 22 leads/);
    });

    it('primeiro carregamento desenha as colunas reais com aria-busy (board-skeleton)', () => {
      const { wrapper } = montarComEstado({ isFetching: true });
      const quadro = wrapper.find('[data-testid="board-skeleton"]');
      expect(quadro.attributes('aria-busy')).toBe('true');
      const colunas = quadro.findAllComponents(KanbanColumn);
      expect(colunas).toHaveLength(STAGES.length);
      expect(colunas.every(c => c.props('carregando'))).toBe(true);
      expect(colunas.map(c => c.props('indice'))).toEqual([0, 1, 2]);
      expect(quadro.text()).toContain('Novo');
      expect(wrapper.find('.animate-spin').exists()).toBe(false);
    });

    it('sem etapas ainda: colunas-esqueleto padrão com aria-busy', () => {
      const { wrapper } = montarComEstado({ isFetching: true }, { stages: [] });
      const quadro = wrapper.find('[data-testid="board-skeleton"]');
      expect(quadro.attributes('aria-busy')).toBe('true');
      const colunas = quadro.findAllComponents(KanbanColumn);
      expect(colunas.length).toBeGreaterThan(0);
      expect(colunas.every(c => c.props('carregando'))).toBe(true);
    });

    describe('filtro sem resultado', () => {
      const cartao = wrapper =>
        wrapper.find('[data-testid="funil-sem-resultado"]');
      const comFiltroSemLeads = async () => {
        const m = montarComEstado({});
        await carregar(m.estado, leads22());
        await carregar(m.estado, [], { ...FILTROS_VAZIOS, q: 'Kowalski' });
        return m;
      };

      it('colunas sem tracejado e o cartão central com o total do funil', async () => {
        const { wrapper } = await comFiltroSemLeads();
        expect(wrapper.find('[data-testid="column-empty"]').exists()).toBe(
          false
        );
        expect(cartao(wrapper).text()).toContain(
          'Os 22 leads do funil ficaram de fora.'
        );
        expect(wrapper.find('[data-testid="filter-chip-q"]').exists()).toBe(
          true
        );
      });

      it('na Lista, filtro sem resultado mostra o FunilSemResultado e não a tabela', async () => {
        const { wrapper } = await comFiltroSemLeads();
        await wrapper.find('[data-testid="view-toggle-list"]').trigger('click');
        expect(cartao(wrapper).exists()).toBe(true);
        expect(wrapper.find('[data-testid="lead-list"]').exists()).toBe(false);
      });

      it('Limpar manda EMPTY_FILTERS sem quadro', async () => {
        const { wrapper } = await comFiltroSemLeads();
        dispatch.mockClear();
        await wrapper.find('[data-testid="funil-limpar"]').trigger('click');
        const cargas = dispatch.mock.calls.filter(
          ([tipo]) => tipo === 'leads/setFilters'
        );
        expect(cargas).toHaveLength(1);
        expect(cargas[0][1]).toEqual(EMPTY_FILTERS);
      });

      it('Limpar com quadro ativo só volta para Todos: nenhuma carga a mais (o SavedViews zera uma vez)', async () => {
        const { wrapper } = await comFiltroSemLeads();
        const views = wrapper.findComponent({ name: 'SavedViews' });
        views.vm.$emit('update:quadro', { id: 3, name: 'Trabalhista' });
        await flushPromises();
        expect(
          wrapper.find('[data-testid="filter-chip-quadro"]').text()
        ).toContain('Trabalhista');
        dispatch.mockClear();
        await wrapper.find('[data-testid="funil-limpar"]').trigger('click');
        expect(
          dispatch.mock.calls.filter(([tipo]) => tipo === 'leads/setFilters')
        ).toHaveLength(0);
        expect(views.props('quadro')).toBeNull();
      });

      it('o Limpar do painel de Filtros segue a mesma regra', async () => {
        const { wrapper } = await comFiltroSemLeads();
        wrapper
          .findComponent({ name: 'SavedViews' })
          .vm.$emit('update:quadro', { id: 3, name: 'Trabalhista' });
        await flushPromises();
        dispatch.mockClear();
        await wrapper.find('[data-testid="filter-clear"]').trigger('click');
        expect(
          dispatch.mock.calls.filter(([tipo]) => tipo === 'leads/setFilters')
        ).toHaveLength(0);
      });

      it('× do quadro volta para Todos; × de um filtro manda só o parcial', async () => {
        const { wrapper } = await comFiltroSemLeads();
        wrapper
          .findComponent({ name: 'SavedViews' })
          .vm.$emit('update:quadro', { id: 3, name: 'Trabalhista' });
        await flushPromises();
        dispatch.mockClear();
        await wrapper
          .find('[data-testid="filter-chip-remove-q"]')
          .trigger('click');
        expect(dispatch).toHaveBeenCalledWith('leads/setFilters', { q: '' });
        await wrapper
          .find('[data-testid="filter-chip-remove-quadro"]')
          .trigger('click');
        expect(
          wrapper.findComponent({ name: 'SavedViews' }).props('quadro')
        ).toBeNull();
      });

      it('funil vazio sem filtro não mostra o cartão central', async () => {
        const { wrapper, estado } = montarComEstado({});
        await carregar(estado, []);
        expect(cartao(wrapper).exists()).toBe(false);
      });
    });

    it('Filtros conta 1 com responsável + busca (a busca não conta)', () => {
      const { wrapper } = montarComEstado({
        filters: { ...FILTROS_VAZIOS, q: 'ana', agentId: 3 },
      });
      const toggle = wrapper.find('[data-testid="filters-toggle"]');
      const contador = toggle.find('[data-testid="filters-active-count"]');
      expect(contador.text()).toBe('1');
      expect(contador.attributes('aria-label')).toBe('1 filtro ativo');
    });

    it('só a busca: o Filtros fica sem contador; atalho do Centro conta', () => {
      const { wrapper: soBusca } = montarComEstado({
        filters: { ...FILTROS_VAZIOS, q: 'ana' },
      });
      expect(
        soBusca.find('[data-testid="filters-active-count"]').exists()
      ).toBe(false);
      const { wrapper: centro } = montarComEstado({
        filters: { ...FILTROS_VAZIOS, overdueTask: true, stalled: true },
      });
      expect(
        centro
          .find('[data-testid="filters-active-count"]')
          .attributes('aria-label')
      ).toBe('2 filtros ativos');
    });

    // Eduardo 08/12: o "Qualquer data" abria a barra e não fechava mais.
    it('o Filtros e o chip de período abrem e fecham o painel (aria-expanded)', async () => {
      const { wrapper } = montarComEstado({});
      const toggle = wrapper.find('[data-testid="filters-toggle"]');
      expect(toggle.attributes('aria-expanded')).toBe('false');
      await toggle.trigger('click');
      expect(toggle.attributes('aria-expanded')).toBe('true');
      await toggle.trigger('click');
      const chip = wrapper.find('[data-testid="period-chip"]');
      await chip.trigger('click');
      expect(toggle.attributes('aria-expanded')).toBe('true');
      expect(chip.attributes('aria-expanded')).toBe('true');
      await chip.trigger('click');
      expect(toggle.attributes('aria-expanded')).toBe('false');
    });

    it('chip de período: "Qualquer data", "Desde 05/11" e "05/11 a 20/11"', () => {
      const rotulo = filters =>
        montarComEstado({ filters: { ...FILTROS_VAZIOS, ...filters } })
          .wrapper.find('[data-testid="period-chip"]')
          .text();
      expect(rotulo({})).toBe('Qualquer data');
      expect(rotulo({ createdAfter: '2026-11-05' })).toBe('Desde 05/11');
      expect(
        rotulo({ createdAfter: '2026-11-05', createdBefore: '2026-11-20' })
      ).toBe('05/11 a 20/11');
    });

    it('a linha de chips do topo saiu', () => {
      // com leads na tela o cartão de "sem resultado" não existe: nenhum chip
      const { wrapper } = montarComEstado({
        leads: leads22(),
        filters: { ...FILTROS_VAZIOS, agentId: 3 },
      });
      expect(wrapper.find('[data-testid="filter-chips"]').exists()).toBe(false);
    });

    it('a 1049 de área a busca vira lupa; clicar mostra o campo focado', async () => {
      vueuse.larguraDaArea.value = 1049;
      const { wrapper } = montarComEstado({}, {}, { attachTo: document.body });
      expect(wrapper.find('[data-testid="funil-search"]').exists()).toBe(false);
      const lupa = wrapper.find('[data-testid="funil-search-open"]');
      expect(lupa.attributes('aria-label')).toBe('Buscar no funil');
      expect(lupa.attributes('title')).toBe('Buscar');
      await lupa.trigger('click');
      await wrapper.vm.$nextTick();
      const campo = wrapper.find('[data-testid="funil-search"]');
      expect(campo.exists()).toBe(true);
      expect(document.activeElement).toBe(campo.element);
      expect(wrapper.find('[data-testid="funil-search-open"]').exists()).toBe(
        false
      );
      // sair do campo vazio volta à lupa
      await campo.trigger('blur');
      expect(wrapper.find('[data-testid="funil-search"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="funil-search-open"]').exists()).toBe(
        true
      );
      wrapper.unmount();
    });

    it('a 1049 com busca digitada o campo não volta para a lupa', async () => {
      vueuse.larguraDaArea.value = 1049;
      const { wrapper } = montarComEstado({
        filters: { ...FILTROS_VAZIOS, q: 'ana' },
      });
      expect(wrapper.find('[data-testid="funil-search"]').exists()).toBe(true);
    });

    it('a 1088 de área (1366) a busca fica inteira', () => {
      vueuse.larguraDaArea.value = 1088;
      const { wrapper } = montarComEstado({});
      const campo = wrapper.find('[data-testid="funil-search"]');
      expect(campo.exists()).toBe(true);
      expect(campo.attributes('placeholder')).toBe('Buscar leads…');
      expect(wrapper.find('[data-testid="funil-search-open"]').exists()).toBe(
        false
      );
    });

    it('segmentado Colunas · Raias · Lista com aria-pressed', async () => {
      const { wrapper } = montarComEstado({});
      const grupo = wrapper.find('[data-testid="view-toggle"]');
      expect(grupo.attributes('role')).toBe('group');
      expect(grupo.attributes('aria-label')).toBe('Visão');
      const botao = m => wrapper.find(`[data-testid="view-toggle-${m}"]`);
      expect(botao('columns').attributes('aria-pressed')).toBe('true');
      expect(botao('lanes').attributes('aria-pressed')).toBe('false');
      await botao('lanes').trigger('click');
      expect(botao('lanes').attributes('aria-pressed')).toBe('true');
      expect(botao('columns').attributes('aria-pressed')).toBe('false');
    });

    it('"Agrupar por" só aparece nas Raias', async () => {
      const { wrapper } = montarComEstado({});
      const grupo = wrapper.find('[data-testid="lanes-group-by"]');
      expect(grupo.attributes('style') ?? '').toContain('display: none');
      await wrapper.find('[data-testid="view-toggle-lanes"]').trigger('click');
      expect(grupo.attributes('style') ?? '').not.toContain('display: none');
    });

    describe('Fila do dia: mover pelo cartão', () => {
      const FECHADO_NA_FILA = {
        id: 55,
        name: 'Rosana',
        lead_stage_id: 7,
        position: 0,
      };
      const abrirFila = async lead => {
        LeadsAPI.get.mockResolvedValueOnce({ data: { payload: [lead] } });
        const { wrapper } = montarComEstado(
          { leads: [] },
          { stages: COM_GANHOS }
        );
        await wrapper.find('[data-testid="fila-toggle"]').trigger('click');
        await flushPromises();
        return wrapper;
      };

      it('move da Fila do dia de lead fora do store usa o lead do pedido: ganho vindo de Fechado não pede valor', async () => {
        useAlert.mockClear();
        const wrapper = await abrirFila(FECHADO_NA_FILA);
        const card = wrapper
          .find('[data-testid="fila-lista"]')
          .findComponent(LeadCard);
        card.vm.$emit('move', {
          id: 55,
          leadStageId: 8,
          newIndex: 0,
          lead: FECHADO_NA_FILA,
        });
        await flushPromises();
        expect(wrapper.findComponent(WonValueModal).exists()).toBe(false);
        expect(dispatch).toHaveBeenCalledWith('leads/move', {
          id: 55,
          leadStageId: 8,
          position: 0,
        });
        // com o lead guardado, o aviso "Desfazer" aparece mesmo fora do store
        const [, action] = useAlert.mock.calls.at(-1);
        expect(action.type).toBe('button');
        dispatch.mockClear();
        action.onClick();
        expect(dispatch).toHaveBeenCalledWith('leads/move', {
          id: 55,
          leadStageId: 7,
          position: 0,
        });
      });

      it('depois de mover pela Fila do dia, a fila recarrega', async () => {
        const wrapper = await abrirFila(FECHADO_NA_FILA);
        LeadsAPI.get.mockClear();
        wrapper
          .find('[data-testid="fila-lista"]')
          .findComponent(LeadCard)
          .vm.$emit('move', {
            id: 55,
            leadStageId: 8,
            newIndex: 0,
            lead: FECHADO_NA_FILA,
          });
        await flushPromises();
        expect(LeadsAPI.get).toHaveBeenCalledWith(
          expect.objectContaining({ ordem: 'fila' })
        );
      });

      it('Fila: mover para ganho vindo de aberta abre a janela de valor', async () => {
        const aberto = {
          id: 56,
          name: 'Gilmar',
          lead_stage_id: 1,
          position: 0,
        };
        const wrapper = await abrirFila(aberto);
        const emitir = leadStageId =>
          wrapper
            .find('[data-testid="fila-lista"]')
            .findComponent(LeadCard)
            .vm.$emit('move', {
              id: 56,
              leadStageId,
              newIndex: 0,
              lead: aberto,
            });
        emitir(7);
        await flushPromises();
        expect(wrapper.findComponent(WonValueModal).exists()).toBe(true);
        expect(dispatch).not.toHaveBeenCalledWith(
          'leads/move',
          expect.anything()
        );
      });

      it('Fila: confirmar o ganho com sucesso recarrega a fila; com falha, não', async () => {
        const aberto = {
          id: 56,
          name: 'Gilmar',
          lead_stage_id: 1,
          position: 0,
        };
        const wrapper = await abrirFila(aberto);
        wrapper
          .find('[data-testid="fila-lista"]')
          .findComponent(LeadCard)
          .vm.$emit('move', {
            id: 56,
            leadStageId: 7,
            newIndex: 0,
            lead: aberto,
          });
        await flushPromises();
        LeadsAPI.get.mockClear();
        dispatch.mockRejectedValueOnce(new Error('falhou'));
        wrapper
          .findComponent(WonValueModal)
          .vm.$emit('confirmValue', { value: 900 });
        await flushPromises();
        expect(LeadsAPI.get).not.toHaveBeenCalled();
        wrapper
          .findComponent(WonValueModal)
          .vm.$emit('confirmValue', { value: 900 });
        await flushPromises();
        expect(LeadsAPI.get).toHaveBeenCalledWith(
          expect.objectContaining({ ordem: 'fila' })
        );
      });

      it('Fila: mover para Perdido abre a janela de motivo', async () => {
        const aberto = {
          id: 56,
          name: 'Gilmar',
          lead_stage_id: 1,
          position: 0,
        };
        const wrapper = await abrirFila(aberto);
        wrapper
          .find('[data-testid="fila-lista"]')
          .findComponent(LeadCard)
          .vm.$emit('move', {
            id: 56,
            leadStageId: 9,
            newIndex: 0,
            lead: aberto,
          });
        await flushPromises();
        expect(wrapper.findComponent(LostReasonModal).exists()).toBe(true);
      });
    });

    it('Fila do dia continua abrindo a lista ordenada', async () => {
      LeadsAPI.get.mockClear();
      const { wrapper } = montarComEstado({});
      const fila = wrapper.find('[data-testid="fila-toggle"]');
      expect(fila.attributes('aria-pressed')).toBe('false');
      await fila.trigger('click');
      await flushPromises();
      expect(LeadsAPI.get).toHaveBeenCalledWith(
        expect.objectContaining({ ordem: 'fila' })
      );
      expect(fila.attributes('aria-pressed')).toBe('true');
      expect(wrapper.find('[data-testid="fila-lista"]').exists()).toBe(true);
    });
  });

  describe('undo do drag & drop', () => {
    beforeEach(() => useAlert.mockClear());

    // FU-06: a LeadPolicy barra o lead de outro vendedor (401); "tente de novo" não resolve.
    it('lead de outro vendedor: avisa de quem é, não "tente de novo"', async () => {
      const wrapper = mountBoard();
      dispatch.mockRejectedValueOnce({
        response: {
          status: 401,
          data: { error: 'You are not authorized to do this action' },
        },
      });
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 2, newIndex: 3 });
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith('RAMON.FUNIL.OUTRO_VENDEDOR');
    });

    it('outra falha segue com "Não foi possível salvar"', async () => {
      const wrapper = mountBoard();
      dispatch.mockRejectedValueOnce(new Error('rede'));
      wrapper
        .findComponent(KanbanColumn)
        .vm.$emit('move', { id: 10, leadStageId: 2, newIndex: 3 });
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith('RAMON.FUNIL.SAVE_ERROR');
    });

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
