import { shallowMount, flushPromises } from '@vue/test-utils';
import LeadPanelToggle from '../LeadPanelToggle.vue';

const updateSpy = vi.fn();
const settings = { is_contact_sidebar_open: false };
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

  it('ao abrir, o foco vai para o X do painel', async () => {
    const x = document.createElement('button');
    x.dataset.testid = 'lead-panel-close';
    document.body.appendChild(x);
    const wrapper = mountToggle();
    await botao(wrapper).trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(x);
    x.remove();
  });

  it('com o painel aberto o botão some (quem fecha é o X do painel)', () => {
    settings.is_contact_sidebar_open = true;
    expect(botao(mountToggle()).exists()).toBe(false);
  });

  it('rótulo vem do i18n: lead, e cliente no escritório', () => {
    expect(botao(mountToggle()).attributes('aria-label')).toBe(
      'RAMON.CABECALHO.PAINEL.ABRIR_LEAD'
    );
    expect(botao(mountToggle()).attributes('title')).toBe(
      'RAMON.CABECALHO.PAINEL.TITULO_LEAD'
    );
    const esc = botao(mountToggle({ escritorio: true }));
    expect(esc.attributes('aria-label')).toBe(
      'RAMON.CABECALHO.PAINEL.ABRIR_CLIENTE'
    );
    expect(esc.attributes('title')).toBe(
      'RAMON.CABECALHO.PAINEL.TITULO_CLIENTE'
    );
  });
});
