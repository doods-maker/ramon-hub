import { withFullI18n } from 'test-i18n';
import { shallowMount } from '@vue/test-utils';
import { ref } from 'vue';
import Dashboard from '../Dashboard.vue';
import { useSidebarKeyboardShortcuts } from 'next/sidebar/useSidebarKeyboardShortcuts';

withFullI18n();

// GL-01: os atalhos (Ctrl+/, Alt+C/V/R/S) e a lista de atalhos moram no
// Dashboard, que monta nos dois mundos; antes eram do menu das Conversas.
const { casca } = vi.hoisted(() => ({
  casca: (name, emits = []) => ({
    name,
    emits,
    props: ['show'],
    template: '<div />',
  }),
}));

vi.mock('next/sidebar/useSidebarKeyboardShortcuts', () => ({
  useSidebarKeyboardShortcuts: vi.fn(),
}));
vi.mock('../ramon/components/BarraDeComandos.vue', () => ({
  default: casca('CommandBar'),
}));
vi.mock('next/sidebar/Sidebar.vue', () => ({ default: casca('NextSidebar') }));
vi.mock('../ramon/components/WorldRail.vue', () => ({
  default: casca('WorldRail', ['openKeyShortcutModal']),
}));
vi.mock('../ramon/components/IntranetSidebar.vue', () => ({
  default: casca('IntranetSidebar'),
}));
vi.mock('../ramon/components/AbasIntranet.vue', () => ({
  default: casca('AbasIntranet'),
}));
vi.mock('../ramon/components/equipe/AlertaChegada.vue', () => ({
  default: casca('AlertaChegada'),
}));
vi.mock('../ramon/components/equipe/ChegouCliente.vue', () => ({
  default: casca('ChegouCliente'),
}));
vi.mock('dashboard/components/widgets/modal/WootKeyShortcutModal.vue', () => ({
  default: casca('WootKeyShortcutModal'),
}));
vi.mock('dashboard/components/app/AddAccountModal.vue', () => ({
  default: casca('AddAccountModal'),
}));
vi.mock('dashboard/routes/dashboard/upgrade/UpgradePage.vue', () => ({
  default: casca('UpgradePage'),
}));
vi.mock('dashboard/components-next/copilot/CopilotLauncher.vue', () => ({
  default: casca('CopilotLauncher'),
}));
vi.mock('dashboard/components/copilot/CopilotContainer.vue', () => ({
  default: casca('CopilotContainer'),
}));
vi.mock('dashboard/components-next/sidebar/MobileSidebarLauncher.vue', () => ({
  default: casca('MobileSidebarLauncher'),
}));
vi.mock('dashboard/stores/calls', () => ({
  useCallsStore: () => ({ hasActiveCall: false, hasIncomingCall: false }),
}));
vi.mock('dashboard/composables/useRingingCallsOnLoad', () => ({
  useRingingCallsOnLoad: vi.fn(),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ uiSettings: ref({}), updateUISettings: vi.fn() }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountId: ref(1) }),
}));
vi.mock('../ramon/composables/useMenuConversas', () => ({
  useMenuConversas: () => ({ recolhido: ref(false) }),
}));

const montar = () =>
  shallowMount(Dashboard, {
    global: {
      mocks: { $route: { meta: { world: 'intranet' }, name: 'ramon_funil' } },
      stubs: { 'router-view': true },
    },
  });

const modalAberto = wrapper =>
  wrapper.findComponent({ name: 'WootKeyShortcutModal' }).props('show');

describe('Dashboard.vue: atalhos de teclado (GL-01)', () => {
  beforeEach(() => useSidebarKeyboardShortcuts.mockClear());

  it('registra Ctrl+/ e Alt+C/V/R/S também na Intranet', () => {
    const wrapper = montar();
    expect(useSidebarKeyboardShortcuts).toHaveBeenCalledTimes(1);
    expect(modalAberto(wrapper)).toBe(false);
  });

  it('Ctrl+/ abre e Ctrl+Esc fecha a lista de atalhos', async () => {
    const wrapper = montar();
    const [alternar] = useSidebarKeyboardShortcuts.mock.calls[0];
    alternar(true);
    await wrapper.vm.$nextTick();
    expect(modalAberto(wrapper)).toBe(true);
    alternar(false);
    await wrapper.vm.$nextTick();
    expect(modalAberto(wrapper)).toBe(false);
  });

  it('"Atalhos de teclado" no avatar do trilho abre a lista', async () => {
    const wrapper = montar();
    wrapper
      .findComponent({ name: 'WorldRail' })
      .vm.$emit('openKeyShortcutModal');
    await wrapper.vm.$nextTick();
    expect(modalAberto(wrapper)).toBe(true);
  });
});
