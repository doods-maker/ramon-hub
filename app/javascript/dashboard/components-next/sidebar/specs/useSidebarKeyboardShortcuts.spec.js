import { useSidebarKeyboardShortcuts } from '../useSidebarKeyboardShortcuts';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { haJanelaAberta } from 'dashboard/routes/dashboard/ramon/components/Janela.vue';

const push = vi.fn();
vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'ramon_funil' }),
  useRouter: () => ({ push }),
}));
vi.mock('dashboard/routes/dashboard/ramon/components/Janela.vue', () => ({
  haJanelaAberta: vi.fn(() => false),
}));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: vi.fn(),
}));

const atalhos = () => {
  useSidebarKeyboardShortcuts(vi.fn());
  return useKeyboardEvents.mock.calls.at(-1)[0];
};

describe('useSidebarKeyboardShortcuts', () => {
  beforeEach(() => {
    push.mockClear();
    haJanelaAberta.mockReturnValue(false);
  });

  it('Alt+C leva às Conversas', () => {
    atalhos()['Alt+KeyC'].action();
    expect(push).toHaveBeenCalledWith({ name: 'home' });
  });

  it('com uma janela aberta, Alt+C/V/R/S não navegam por trás dela', () => {
    haJanelaAberta.mockReturnValue(true);
    const eventos = atalhos();
    ['Alt+KeyC', 'Alt+KeyV', 'Alt+KeyR', 'Alt+KeyS'].forEach(tecla =>
      eventos[tecla].action()
    );
    expect(push).not.toHaveBeenCalled();
  });
});
