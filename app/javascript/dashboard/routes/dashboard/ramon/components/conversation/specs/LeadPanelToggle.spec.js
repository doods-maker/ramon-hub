import { shallowMount } from '@vue/test-utils';
import LeadPanelToggle from '../LeadPanelToggle.vue';

const updateSpy = vi.fn();
const settings = { is_contact_sidebar_open: false };
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: { value: settings },
    updateUISettings: (...a) => updateSpy(...a),
  }),
}));

const mountToggle = (props = {}) =>
  shallowMount(LeadPanelToggle, {
    props,
    global: { mocks: { $t: k => k } },
  });
const botao = w => w.find('[data-testid="lead-panel-toggle"]');

describe('LeadPanelToggle.vue', () => {
  beforeEach(() => {
    updateSpy.mockClear();
    settings.is_contact_sidebar_open = false;
  });

  it('abre o painel (e fecha o copiloto) quando fechado', async () => {
    const wrapper = mountToggle();
    await botao(wrapper).trigger('click');
    expect(updateSpy).toHaveBeenCalledWith({
      is_contact_sidebar_open: true,
      is_copilot_panel_open: false,
    });
  });

  // Eduardo 08/12: o ícone fica no topo e também fecha (antes sumia e só o X fechava).
  it('com o painel aberto continua visível, marcado, e fecha ao clicar', async () => {
    settings.is_contact_sidebar_open = true;
    const b = botao(mountToggle());
    expect(b.exists()).toBe(true);
    expect(b.attributes('aria-pressed')).toBe('true');
    await b.trigger('click');
    expect(updateSpy).toHaveBeenCalledWith({
      is_contact_sidebar_open: false,
      is_copilot_panel_open: false,
    });
  });

  it('rótulo vem do i18n: lead, e cliente no escritório', () => {
    const b = botao(mountToggle());
    expect(b.attributes('aria-label')).toBe(
      'RAMON.CABECALHO.PAINEL.TITULO_LEAD'
    );
    expect(b.attributes('title')).toBe('RAMON.CABECALHO.PAINEL.TITULO_LEAD');
    expect(
      botao(mountToggle({ escritorio: true })).attributes('aria-label')
    ).toBe('RAMON.CABECALHO.PAINEL.TITULO_CLIENTE');
  });
});
