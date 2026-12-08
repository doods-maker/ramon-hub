import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import BotaoRecolherMenu from '../BotaoRecolherMenu.vue';

const uiSettings = ref({});
const updateUISettings = vi.fn();
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ uiSettings, updateUISettings }),
}));
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { conversation_id: '212' } }),
}));
vi.mock('@vueuse/core', async original => ({
  ...(await original()),
  useWindowSize: () => ({ width: ref(1440) }),
}));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const montar = () => mount(BotaoRecolherMenu);

describe('BotaoRecolherMenu', () => {
  beforeEach(() => {
    updateUISettings.mockClear();
    uiSettings.value = { is_contact_sidebar_open: true };
  });

  it('ghost 28 com panel-left, aria-label e dica; clicar inverte a preferência', async () => {
    const w = montar();
    const b = w.find('[data-testid="botao-recolher-menu"]');
    expect(b.attributes('aria-label')).toBe('RAMON.MENU_CONVERSAS.RECOLHER');
    expect(b.attributes('icon')).toBe('i-lucide-panel-left');
    expect(b.classes()).toContain('!size-7');
    await b.trigger('click');
    expect(updateUISettings).toHaveBeenCalledWith({
      ramon_menu_conversas_recolhido: true,
    });
  });

  it('com o menu recolhido, clicar reabre', async () => {
    uiSettings.value = {
      is_contact_sidebar_open: true,
      ramon_menu_conversas_recolhido: true,
    };
    await montar().find('[data-testid="botao-recolher-menu"]').trigger('click');
    expect(updateUISettings).toHaveBeenCalledWith({
      ramon_menu_conversas_recolhido: false,
    });
  });

  it('não aparece com o painel fechado', () => {
    uiSettings.value = { is_contact_sidebar_open: false };
    expect(montar().find('[data-testid="botao-recolher-menu"]').exists()).toBe(
      false
    );
  });
});
