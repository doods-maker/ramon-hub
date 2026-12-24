import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import AssistantsIndexPage from '../AssistantsIndexPage.vue';

withFullI18n();

const papel = vi.hoisted(() => ({ admin: null }));
const replace = vi.fn();
vi.mock('vuex', () => ({
  useStore: () => ({
    dispatch: vi.fn().mockResolvedValue(),
    getters: { 'captainAssistants/getRecords': [] },
  }),
}));
vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: {
      accountId: 2,
      navigationPath: 'captain_assistants_playground_index',
    },
    query: {},
  }),
  useRouter: () => ({ replace }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ uiSettings: ref({}) }),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: papel.admin }),
}));
vi.mock('dashboard/api/captain/assistenteDaBanca', () => ({
  default: { stats: vi.fn().mockResolvedValue({ data: { payload: [] } }) },
}));

const montar = async () => {
  const w = mount(AssistantsIndexPage, {
    global: { stubs: { Spinner: true } },
  });
  await flushPromises();
  return w;
};

// Sem assistente: criar é tela de admin (IA-03); o agente não é mandado para lá.
describe('AssistantsIndexPage sem assistente', () => {
  beforeEach(() => replace.mockClear());

  it('admin vai para a criação do assistente', async () => {
    papel.admin = ref(true);
    await montar();
    expect(replace).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'captain_assistants_create_index' })
    );
  });

  it('quem não é admin fica num vazio que manda pedir ao administrador', async () => {
    papel.admin = ref(false);
    const w = await montar();
    expect(replace).not.toHaveBeenCalled();
    expect(w.text()).toContain('Ask an administrator to create the assistant');
  });
});
