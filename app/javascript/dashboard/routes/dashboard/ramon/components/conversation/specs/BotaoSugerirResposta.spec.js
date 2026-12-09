import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import BotaoSugerirResposta from '../BotaoSugerirResposta.vue';

const lead = ref(undefined);

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: name =>
    name === 'getSelectedChat' ? ref({ id: 101 }) : ref(() => lead.value),
}));
vi.mock('dashboard/api/ramonCopilot', () => ({
  default: { generate: vi.fn() },
}));

const montar = () =>
  mount(BotaoSugerirResposta, {
    global: {
      mocks: { $t: k => k },
      directives: { tooltip: {} },
      stubs: { NextButton: false },
    },
  });
const botao = w => w.find('[data-testid="copilot-suggest"]');

describe('BotaoSugerirResposta (barra da caixa de resposta)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lead.value = { id: 9 };
  });

  it('conversa sem lead: sem botão', () => {
    lead.value = undefined;
    expect(botao(montar()).exists()).toBe(false);
  });

  it('gera o rascunho da conversa aberta e só põe no editor (nada é enviado)', async () => {
    RamonCopilotAPI.generate.mockResolvedValue({
      data: { content: 'Oi João!' },
    });
    const w = montar();
    await botao(w).trigger('click');
    await flushPromises();
    expect(RamonCopilotAPI.generate).toHaveBeenCalledWith(101, 'draft');
    expect(emitter.emit).toHaveBeenCalledWith(
      BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR,
      'Oi João!'
    );
    expect(useAlert).toHaveBeenCalledWith('RAMON.COPILOT.DRAFT_READY');
  });

  it('guard de duplo-clique enquanto gera', async () => {
    RamonCopilotAPI.generate.mockReturnValue(new Promise(() => {}));
    const w = montar();
    await botao(w).trigger('click');
    await botao(w).trigger('click');
    expect(RamonCopilotAPI.generate).toHaveBeenCalledTimes(1);
  });

  it('só o ícone sparkles, com o nome no aria-label', () => {
    const soIcone = botao(montar());
    expect(soIcone.find('.i-lucide-sparkles').exists()).toBe(true);
    expect(soIcone.text()).toBe('');
    expect(soIcone.attributes('aria-label')).toBe('RAMON.COPILOT.SUGGEST');
  });
});
