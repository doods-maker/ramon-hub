import { useSidebarKeyboardShortcuts } from '../useSidebarKeyboardShortcuts';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';

const push = vi.fn();
vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'ramon_funil' }),
  useRouter: () => ({ push }),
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
    document.body.innerHTML = '';
  });

  it('Alt+C leva às Conversas', () => {
    atalhos()['Alt+KeyC'].action();
    expect(push).toHaveBeenCalledWith({ name: 'home' });
  });

  it('com uma janela aberta, Alt+C/V/R/S não navegam por trás dela', () => {
    document.body.innerHTML = '<dialog open>Excluir lead?</dialog>';
    const eventos = atalhos();
    ['Alt+KeyC', 'Alt+KeyV', 'Alt+KeyR', 'Alt+KeyS'].forEach(tecla =>
      eventos[tecla].action()
    );
    expect(push).not.toHaveBeenCalled();
  });
});
