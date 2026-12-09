import { mount, flushPromises } from '@vue/test-utils';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';
import { createStore } from 'vuex';
import Index from '../Index.vue';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal()),
  useRoute: () => ({ params: { assistantId: '1' } }),
  useRouter: () => ({ push }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: { value: { show_scenarios_suggestions: false } },
    updateUISettings: vi.fn(),
  }),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: true }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock(
  'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue',
  () => ({
    default: {},
    oferecerDesfazer: vi.fn(),
  })
);

const acoes = {
  delete: vi.fn(),
  restaurar: vi.fn(),
};

const montar = () => {
  const scenarios = [
    { id: 1, title: 'A', enabled: true, edited: false, exemplo: 'Fala A' },
    { id: 2, title: 'B', enabled: false, edited: false },
  ];
  const store = createStore({
    modules: {
      captainScenarios: {
        namespaced: true,
        getters: { getRecords: () => scenarios, getUIFlags: () => ({}) },
        actions: {
          get: () => {},
          update: () => {},
          delete: (_, p) => acoes.delete(p),
          restaurar: (_, p) => acoes.restaurar(p),
        },
      },
      teams: {
        namespaced: true,
        getters: { getTeams: () => [] },
        actions: { get: () => {} },
      },
      captainTools: {
        namespaced: true,
        getters: { getRecords: () => [] },
        actions: { getTools: () => {} },
      },
    },
  });
  return mount(Index, {
    global: {
      plugins: [store],
      mocks: { $t: key => key },
      stubs: {
        PageLayout: { template: '<div><slot name="body" /></div>' },
        SettingsHeader: true,
        ScenariosCard: true,
        ConfirmModal: true,
        AddNewScenariosDialog: true,
        Input: true,
        Button: true,
        BulkSelectBar: {
          name: 'BulkSelectBar',
          props: ['modelValue'],
          emits: ['bulkDelete'],
          template: '<i data-testid="bulk" :data-n="modelValue.size" />',
        },
      },
    },
  });
};

describe('Skills — abas e seleção em lote', () => {
  it('trocar de aba limpa a seleção', async () => {
    const wrapper = montar();
    wrapper.findComponent({ name: 'BulkSelectBar' });
    const bulk = () => wrapper.find('[data-testid="bulk"]');
    wrapper.vm.$.setupState.bulkSelectedIds = new Set([1]);
    await wrapper.vm.$nextTick();
    expect(bulk().attributes('data-n')).toBe('1');
    await wrapper
      .findAll('[data-testid="skills-abas"] button')[1]
      .trigger('click');
    expect(bulk().attributes('data-n')).toBe('0');
  });
});

describe('Skills — Testar esta skill', () => {
  it('abre o Testar do mesmo assistente com a fala de exemplo', async () => {
    const wrapper = montar();
    wrapper.findAllComponents({ name: 'ScenariosCard' })[0].vm.$emit('testar');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'captain_assistants_playground_index',
        query: { fala: 'Fala A' },
      })
    );
  });
});

describe('Skills — apagar pede confirmação e tem Desfazer (IA-02, decisão 10)', () => {
  beforeEach(() => {
    acoes.delete.mockReset();
    acoes.restaurar.mockReset();
    oferecerDesfazer.mockReset();
  });
  const confirmacao = w => w.findComponent({ name: 'ConfirmModal' });

  it('a lixeira abre a confirmação; só o confirmar apaga e oferece o Desfazer', async () => {
    const wrapper = montar();
    wrapper.findAllComponents({ name: 'ScenariosCard' })[0].vm.$emit('delete');
    await wrapper.vm.$nextTick();
    expect(confirmacao(wrapper).exists()).toBe(true);
    expect(acoes.delete).not.toHaveBeenCalled();

    confirmacao(wrapper).vm.$emit('confirm');
    await flushPromises();
    expect(acoes.delete).toHaveBeenCalledWith({ id: 1, assistantId: 1 });
    expect(confirmacao(wrapper).exists()).toBe(false);
    expect(oferecerDesfazer).toHaveBeenCalledTimes(1);

    const [, desfazer] = oferecerDesfazer.mock.calls[0];
    await desfazer();
    expect(acoes.restaurar).toHaveBeenCalledWith({ id: 1, assistantId: 1 });
  });

  it('Manter não apaga', async () => {
    const wrapper = montar();
    wrapper.findAllComponents({ name: 'ScenariosCard' })[0].vm.$emit('delete');
    await wrapper.vm.$nextTick();
    confirmacao(wrapper).vm.$emit('cancel');
    await flushPromises();
    expect(acoes.delete).not.toHaveBeenCalled();
    expect(confirmacao(wrapper).exists()).toBe(false);
  });

  it('volta em lote pela metade: diz quantas voltaram e oferece "Tentar de novo" para as que faltaram', async () => {
    acoes.restaurar.mockImplementation(({ id }) =>
      id === 2 ? Promise.reject(new Error('rede')) : Promise.resolve({})
    );
    const wrapper = montar();
    wrapper.vm.$.setupState.bulkSelectedIds = new Set([1, 2]);
    await wrapper.vm.$nextTick();
    wrapper.findComponent({ name: 'BulkSelectBar' }).vm.$emit('bulkDelete');
    await wrapper.vm.$nextTick();
    confirmacao(wrapper).vm.$emit('confirm');
    await flushPromises();

    await oferecerDesfazer.mock.calls[0][1]();
    expect(oferecerDesfazer).toHaveBeenCalledTimes(2);
    const [frase, deNovo, opcoes] = oferecerDesfazer.mock.calls[1];
    expect(frase).toBe('RAMON.DESFAZER.SKILLS_PARCIAL');
    expect(opcoes).toEqual({ acao: 'RAMON.DESFAZER.TENTAR' });

    acoes.restaurar.mockClear();
    acoes.restaurar.mockResolvedValue({});
    await deNovo();
    expect(acoes.restaurar).toHaveBeenCalledTimes(1);
    expect(acoes.restaurar).toHaveBeenCalledWith({ id: 2, assistantId: 1 });
  });

  it('apagar em lote também pede confirmação antes', async () => {
    const wrapper = montar();
    wrapper.vm.$.setupState.bulkSelectedIds = new Set([1]);
    await wrapper.vm.$nextTick();
    wrapper.findComponent({ name: 'BulkSelectBar' }).vm.$emit('bulkDelete');
    await wrapper.vm.$nextTick();
    expect(acoes.delete).not.toHaveBeenCalled();
    confirmacao(wrapper).vm.$emit('confirm');
    await flushPromises();
    expect(acoes.delete).toHaveBeenCalledWith({ id: 1, assistantId: 1 });
  });
});
