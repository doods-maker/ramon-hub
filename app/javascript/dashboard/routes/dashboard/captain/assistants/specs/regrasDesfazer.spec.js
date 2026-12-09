import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';
import Diretrizes from '../guidelines/Index.vue';
import Limites from '../guardrails/Index.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal()),
  useRoute: () => ({ params: { assistantId: '1', accountId: '1' } }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: {
      value: {
        show_response_guidelines_suggestions: false,
        show_guardrails_suggestions: false,
      },
    },
    updateUISettings: vi.fn(),
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock(
  'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue',
  () => ({
    default: {},
    oferecerDesfazer: vi.fn(),
  })
);

// IA-02: a lixeira de Diretrizes e Limites apaga na hora e oferece "Desfazer";
// apagar em lote pede confirmação antes.
describe.each([
  ['Diretrizes', Diretrizes, 'response_guidelines'],
  ['Limites', Limites, 'guardrails'],
])('%s — lixeira com Desfazer (IA-02)', (_, Pagina, campo) => {
  let salvos;

  const montar = () => {
    salvos = [];
    const store = createStore({
      modules: {
        captainAssistants: {
          namespaced: true,
          state: () => ({ registro: { id: 1, [campo]: ['A', 'B', 'C'] } }),
          getters: {
            getUIFlags: () => ({}),
            getRecord: state => () => state.registro,
          },
          mutations: {
            gravar: (state, lista) => {
              state.registro = { ...state.registro, [campo]: lista };
            },
          },
          actions: {
            update: ({ commit }, { assistant }) => {
              salvos.push(assistant[campo]);
              commit('gravar', assistant[campo]);
            },
          },
        },
      },
    });
    return mount(Pagina, {
      global: {
        plugins: [store],
        mocks: { $t: key => key },
        stubs: {
          PageLayout: { template: '<div><slot name="body" /></div>' },
          SettingsHeader: true,
          SuggestedRules: true,
          AddNewRulesInput: true,
          AddNewRulesDialog: true,
          Input: true,
          Button: true,
          ConfirmModal: true,
          RuleCard: {
            name: 'RuleCard',
            props: ['id'],
            emits: ['delete'],
            template: '<i />',
          },
          BulkSelectBar: {
            name: 'BulkSelectBar',
            emits: ['bulkDelete'],
            template: '<i />',
          },
        },
      },
    });
  };

  beforeEach(() => oferecerDesfazer.mockReset());

  it('apaga na hora e o Desfazer devolve a regra ao mesmo lugar', async () => {
    const w = montar();
    w.findAllComponents({ name: 'RuleCard' })[1].vm.$emit('delete', 1);
    await flushPromises();
    expect(salvos.at(-1)).toEqual(['A', 'C']);
    expect(oferecerDesfazer).toHaveBeenCalledTimes(1);

    await oferecerDesfazer.mock.calls[0][1]();
    expect(salvos.at(-1)).toEqual(['A', 'B', 'C']);
  });

  it('apagar em lote pede confirmação; confirmado, apaga e oferece Desfazer', async () => {
    const w = montar();
    w.vm.$.setupState.bulkSelectedIds = new Set([0, 2]);
    await w.vm.$nextTick();
    w.findComponent({ name: 'BulkSelectBar' }).vm.$emit('bulkDelete');
    await w.vm.$nextTick();
    expect(salvos).toEqual([]);

    w.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm');
    await flushPromises();
    expect(salvos.at(-1)).toEqual(['B']);

    await oferecerDesfazer.mock.calls[0][1]();
    expect(salvos.at(-1)).toEqual(['A', 'B', 'C']);
  });
});
