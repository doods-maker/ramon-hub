import { mount } from '@vue/test-utils';
import SavedViews from '../SavedViews.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));

// Mesmo padrão do LeadPanelToggle.spec: stub com .value lido sob demanda.
const updateUISettings = vi.fn();
const settings = { current: {} };
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: {
      get value() {
        return settings.current;
      },
    },
    updateUISettings: (...args) => updateUISettings(...args),
  }),
}));

const dispatch = vi.fn();
const stubStore = {
  getters: {
    'leads/getLeads': [
      { id: 1, lead_stage_id: 1, channel: 'whatsapp' },
      { id: 2, lead_stage_id: 2, channel: 'meta_ads' },
    ],
    'leads/getFilters': { channel: '', q: '' },
  },
  dispatch,
};

const mountViews = () =>
  mount(SavedViews, {
    global: {
      mocks: { $t: k => k },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = stubStore;
          },
        },
      ],
    },
  });

describe('SavedViews (quadros salvos)', () => {
  beforeEach(() => {
    dispatch.mockClear();
    updateUISettings.mockClear();
    settings.current = {};
    localStorage.clear();
  });

  it('converte o legado ramon_lead_views em ramon_lead_boards uma única vez', () => {
    settings.current = {
      ramon_lead_views: [
        { name: 'WhatsApp', filters: { channel: 'whatsapp' } },
      ],
    };
    mountViews();
    expect(updateUISettings).toHaveBeenCalledTimes(1);
    const [payload] = updateUISettings.mock.calls[0];
    expect(payload.ramon_lead_boards).toHaveLength(1);
    expect(payload.ramon_lead_boards[0]).toMatchObject({
      name: 'WhatsApp',
      filters: { channel: 'whatsapp' },
      view: 'columns',
      groupBy: 'thesis',
    });
  });

  it('NÃO converte quando ramon_lead_boards já existe', () => {
    settings.current = {
      ramon_lead_views: [{ name: 'X', filters: {} }],
      ramon_lead_boards: [],
    };
    mountViews();
    expect(updateUISettings).not.toHaveBeenCalled();
  });

  const BOARD_7 = {
    id: 7,
    name: 'WhatsApp',
    color: '#c9a97c',
    filters: { channel: 'whatsapp' },
    collapsed: [3],
    view: 'lanes',
    groupBy: 'sdr',
  };

  it('mostra Todos + os quadros como abas e marca a ativa com aria-pressed', async () => {
    settings.current = { ramon_lead_boards: [BOARD_7] };
    const wrapper = mountViews();
    const todos = wrapper.find('[data-testid="board-item-all"]');
    const aba = wrapper.find('[data-testid="board-item"]');
    expect(todos.text()).toBe('RAMON.FUNIL.BOARDS.TODOS');
    expect(aba.text()).toBe('WhatsApp');
    expect(todos.attributes('aria-pressed')).toBe('true');
    expect(aba.attributes('aria-pressed')).toBe('false');
    // sem o quadradinho de cor
    expect(aba.find('span').exists()).toBe(false);

    await aba.trigger('click');
    expect(aba.attributes('aria-pressed')).toBe('true');
    expect(todos.attributes('aria-pressed')).toBe('false');
    expect(dispatch).toHaveBeenCalledWith(
      'leads/setFilters',
      expect.objectContaining({ channel: 'whatsapp', q: '' })
    );
    expect(wrapper.emitted().apply[0][0]).toMatchObject({ id: 7 });
    // o quadro aplicado grava o colapso salvo das colunas
    expect(localStorage.getItem('ramon_kanban_collapsed')).toBe('[3]');
  });

  it('escreve o quadro ativo no v-model e volta para Todos quando o pai põe null', async () => {
    settings.current = { ramon_lead_boards: [BOARD_7] };
    localStorage.setItem('ramon_lead_board_active', '7');
    let wrapper;
    const escrito = [];
    wrapper = mount(SavedViews, {
      props: {
        quadro: null,
        'onUpdate:quadro': q => {
          escrito.push(q);
          wrapper?.setProps({ quadro: q });
        },
      },
      global: {
        mocks: { $t: k => k },
        plugins: [
          {
            install: app => {
              app.config.globalProperties.$store = stubStore;
            },
          },
        ],
      },
    });
    // lido do localStorage na montagem
    expect(escrito[0]).toMatchObject({ id: 7 });
    await wrapper.setProps({ quadro: escrito[0] });

    await wrapper.setProps({ quadro: null });
    await wrapper.vm.$nextTick();
    const todos = wrapper.find('[data-testid="board-item-all"]');
    expect(todos.attributes('aria-pressed')).toBe('true');
    expect(dispatch).toHaveBeenCalledWith(
      'leads/setFilters',
      expect.objectContaining({ channel: '', q: '' })
    );
    expect(localStorage.getItem('ramon_lead_board_active')).toBe('null');
  });

  it('"Novo quadro" fica no menu "Meus quadros"; renomear/excluir foram para o "⋯" da página', async () => {
    settings.current = { ramon_lead_boards: [BOARD_7] };
    const wrapper = mountViews();
    const toggle = wrapper.find('[data-testid="board-dropdown-toggle"]');
    expect(toggle.attributes('aria-label')).toBe('RAMON.FUNIL.BOARDS.TITLE');
    const menu = wrapper.find('[data-testid="board-dropdown"]');
    expect(menu.attributes('style')).toContain('display: none');
    await toggle.trigger('click');
    expect(menu.attributes('style') ?? '').not.toContain('display: none');
    expect(menu.find('[data-testid="board-new"]').exists()).toBe(true);
    expect(menu.find('[data-testid="board-rename"]').exists()).toBe(false);
    expect(menu.find('[data-testid="board-remove"]').exists()).toBe(false);
  });

  it('com filtro diferente do quadro ativo, "Salvar no quadro" fica no menu', async () => {
    settings.current = { ramon_lead_boards: [BOARD_7] };
    localStorage.setItem('ramon_lead_board_active', '7');
    const wrapper = mountViews();
    await wrapper
      .find('[data-testid="board-dropdown-toggle"]')
      .trigger('click');
    const salvar = wrapper
      .find('[data-testid="board-dropdown"]')
      .find('[data-testid="board-save-current"]');
    expect(salvar.exists()).toBe(true);
    await salvar.trigger('click');
    const [payload] = updateUISettings.mock.calls.at(-1);
    expect(payload.ramon_lead_boards[0].filters).toMatchObject({ q: '' });
  });

  it('cria quadro novo a partir dos filtros atuais', async () => {
    settings.current = { ramon_lead_boards: [] };
    const wrapper = mountViews();
    await wrapper
      .find('[data-testid="board-dropdown-toggle"]')
      .trigger('click');
    await wrapper.find('[data-testid="board-new"]').trigger('click');

    const modal = wrapper.findComponent({ name: 'NamePromptModal' });
    await modal
      .find('[data-testid="name-prompt-input"]')
      .setValue('Meu quadro');
    await modal.find('[data-testid="name-prompt-confirm"]').trigger('click');

    const [payload] = updateUISettings.mock.calls.at(-1);
    expect(payload.ramon_lead_boards[0]).toMatchObject({
      name: 'Meu quadro',
      filters: { channel: '', q: '' },
    });
    expect(wrapper.emitted().apply).toBeTruthy();
  });

  it('"Renomear quadro" do ⋯ da página abre o nome do quadro ativo', async () => {
    settings.current = { ramon_lead_boards: [BOARD_7] };
    localStorage.setItem('ramon_lead_board_active', '7');
    const wrapper = mountViews();
    wrapper.vm.renomearAtivo();
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent({ name: 'NamePromptModal' }).exists()).toBe(
      true
    );
  });

  it('excluir quadro remove da lista e volta para Todos quando era o ativo', async () => {
    settings.current = {
      ramon_lead_boards: [
        { id: 7, name: 'X', color: '#c9a97c', filters: {}, collapsed: [] },
      ],
    };
    localStorage.setItem('ramon_lead_board_active', '7');
    const wrapper = mountViews();
    // o "Excluir quadro" do ⋯ da página chama o exposto
    wrapper.vm.excluirAtivo();
    await wrapper.vm.$nextTick();
    await wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm');
    await wrapper.vm.$nextTick();

    const [payload] = updateUISettings.mock.calls.at(-1);
    expect(payload.ramon_lead_boards).toEqual([]);
    expect(wrapper.emitted().apply.at(-1)[0]).toBeNull();
  });
});
