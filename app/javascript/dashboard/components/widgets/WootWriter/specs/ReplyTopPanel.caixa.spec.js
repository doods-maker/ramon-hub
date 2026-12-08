import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import ReplyTopPanel from '../ReplyTopPanel.vue';
import { REPLY_EDITOR_MODES } from '../constants';

let captain = true;

vi.mock('dashboard/composables/useCaptain', () => ({
  useCaptain: () => ({ captainTasksEnabled: ref(captain) }),
}));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: () => {},
}));
vi.mock('dashboard/composables', () => ({ useTrack: () => {} }));

const montar = (props = {}) =>
  mount(ReplyTopPanel, {
    props: { mode: REPLY_EDITOR_MODES.REPLY, ...props },
    global: {
      mocks: { $t: k => k },
      stubs: {
        CopilotMenuBar: { template: '<div data-testid="menu-copiloto" />' },
        ModoDaResposta: true,
        NextButton: {
          props: ['icon'],
          template: '<button :data-icon="icon" v-bind="$attrs" />',
        },
      },
    },
  });

describe('ReplyTopPanel.vue (caixa)', () => {
  it('Responder: Copiloto sparkles neutro e Ampliar', () => {
    captain = true;
    const w = montar();
    const copiloto = w.find('[data-testid="caixa-copiloto"]');
    expect(copiloto.attributes('data-icon')).toBe('i-lucide-sparkles');
    expect(copiloto.classes()).not.toContain('text-n-violet-9');
    expect(
      w.find('[data-testid="caixa-ampliar"]').attributes('data-icon')
    ).toBe('i-lucide-maximize-2');
  });

  it('Nota: Copiloto some, Ampliar fica', () => {
    captain = true;
    const w = montar({ mode: REPLY_EDITOR_MODES.NOTE });
    expect(w.find('[data-testid="caixa-copiloto"]').exists()).toBe(false);
    expect(w.find('[data-testid="caixa-ampliar"]').exists()).toBe(true);
  });

  it('trocar para Nota fecha o menu do Copiloto', async () => {
    captain = true;
    const w = montar();
    await w.find('[data-testid="caixa-copiloto"]').trigger('click');
    expect(w.find('[data-testid="menu-copiloto"]').exists()).toBe(true);
    await w.setProps({ mode: REPLY_EDITOR_MODES.NOTE });
    await w.setProps({ mode: REPLY_EDITOR_MODES.REPLY });
    expect(w.find('[data-testid="menu-copiloto"]').exists()).toBe(false);
  });

  it('sem Captain: Ampliar continua e emite toggleEditorSize', async () => {
    captain = false;
    const w = montar();
    expect(w.find('[data-testid="caixa-copiloto"]').exists()).toBe(false);
    await w.find('[data-testid="caixa-ampliar"]').trigger('click');
    expect(w.emitted('toggleEditorSize')).toHaveLength(1);
  });
});
