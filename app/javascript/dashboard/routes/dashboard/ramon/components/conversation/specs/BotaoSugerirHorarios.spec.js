import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import BotaoSugerirHorarios from '../BotaoSugerirHorarios.vue';

const lead = ref(undefined);

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: name =>
    name === 'getSelectedChat' ? ref({ id: 101 }) : ref(() => lead.value),
}));
vi.mock('dashboard/api/leads', () => ({
  default: { horariosLivres: vi.fn() },
}));

const montar = (props = {}) =>
  mount(BotaoSugerirHorarios, {
    props,
    global: { mocks: { $t: k => k }, stubs: { NextButton: false } },
  });

describe('BotaoSugerirHorarios', () => {
  beforeEach(() => {
    lead.value = undefined;
  });

  it('conversa sem lead: nem botão nem divisor', () => {
    const w = montar();
    expect(w.find('[data-testid="sugerir-horarios"]').exists()).toBe(false);
    expect(w.find('[data-testid="caixa-divisor"]').exists()).toBe(false);
  });

  it('com lead e comRotulo: divisor e "Sugerir horários" com calendar-clock', () => {
    lead.value = { id: 9 };
    const w = montar({ comRotulo: true });
    expect(w.find('[data-testid="caixa-divisor"]').exists()).toBe(true);
    const botao = w.find('[data-testid="sugerir-horarios"]');
    expect(botao.text()).toContain('RAMON.AGENDA.SUGERIR_HORARIOS');
    expect(botao.find('.i-lucide-calendar-clock').exists()).toBe(true);
  });

  it('sem comRotulo: só o ícone', () => {
    lead.value = { id: 9 };
    const botao = montar().find('[data-testid="sugerir-horarios"]');
    expect(botao.text()).toBe('');
    expect(botao.attributes('aria-label')).toBe(
      'RAMON.AGENDA.SUGERIR_HORARIOS'
    );
  });
});
