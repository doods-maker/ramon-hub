import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import NightCopilot from '../NightCopilot.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const dispatchSpy = vi.fn();
const suggestionsRef = ref([]);
const metaRef = ref({ reviewedCount: 32 });
const flagsRef = ref({ isFetching: false, isApplying: false, hasError: false });
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy }),
  useStoreGetters: () => ({
    'copilotSuggestions/getSuggestions': suggestionsRef,
    'copilotSuggestions/getMeta': metaRef,
    'copilotSuggestions/getUIFlags': flagsRef,
  }),
}));

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));

const suggestions = () => [
  {
    id: 1,
    lead_id: 10,
    lead_name: 'Rosana Beltrão',
    kind: 'draft',
    run_at: '2026-07-23T08:00:00Z',
    payload: {
      texto: 'Oi Rosana, ficou alguma dúvida sobre os documentos do BPC?',
      days_stalled: 3,
    },
  },
  {
    id: 2,
    lead_id: 11,
    lead_name: 'Ivone Castro Dias',
    kind: 'move_stage',
    run_at: '2026-07-23T08:00:00Z',
    payload: {
      etapa_sugerida: 'Qualificação',
      justificativa: 'Triagem concluída: preenche requisitos.',
    },
  },
  {
    id: 3,
    lead_id: 12,
    lead_name: 'Sebastião Ramos',
    kind: 'alert',
    run_at: '2026-07-23T08:00:00Z',
    payload: { justificativa: 'Mencionou "outro advogado me ligou".' },
  },
];

const mountBlock = async (props = {}) => {
  const wrapper = mount(NightCopilot, {
    props,
    global: { mocks: { $t: k => k } },
  });
  await flushPromises();
  return wrapper;
};

describe('NightCopilot.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    suggestionsRef.value = suggestions();
    flagsRef.value = { isFetching: false, isApplying: false, hasError: false };
    // a maioria dos casos olha os cartões: bloco aberto
    localStorage.setItem('ramon_night_copilot_expanded', '1');
  });

  it('starts collapsed in one line: pending count and toggle, without approve all (HJ-04)', async () => {
    localStorage.removeItem('ramon_night_copilot_expanded');
    const wrapper = await mountBlock();
    expect(wrapper.findAll('[data-testid="night-copilot-card"]')).toHaveLength(
      0
    );
    expect(wrapper.find('[data-testid="night-copilot-pending"]').text()).toBe(
      'RAMON.NIGHT_COPILOT.PENDING'
    );
    expect(
      wrapper.find('[data-testid="night-copilot-apply-all"]').exists()
    ).toBe(false);
  });

  it('toggle expands the list and remembers it in the browser', async () => {
    localStorage.setItem('ramon_night_copilot_expanded', '0');
    const wrapper = await mountBlock();
    await wrapper.find('[data-testid="night-copilot-toggle"]').trigger('click');
    expect(wrapper.findAll('[data-testid="night-copilot-card"]')).toHaveLength(
      3
    );
    expect(localStorage.getItem('ramon_night_copilot_expanded')).toBe('1');
    await wrapper.find('[data-testid="night-copilot-toggle"]').trigger('click');
    expect(localStorage.getItem('ramon_night_copilot_expanded')).toBe('0');
  });

  it('fetches on mount and renders one card per suggestion with its tag', async () => {
    const wrapper = await mountBlock();
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/fetch');
    const cards = wrapper.findAll('[data-testid="night-copilot-card"]');
    expect(cards).toHaveLength(3);
    expect(cards[0].text()).toContain('RAMON.NIGHT_COPILOT.TAG_DRAFT');
    expect(cards[0].text()).toContain('Rosana Beltrão');
    expect(cards[1].text()).toContain('RAMON.NIGHT_COPILOT.TAG_MOVE_STAGE');
    expect(cards[2].text()).toContain('RAMON.NIGHT_COPILOT.TAG_ALERT');
  });

  it('shows the draft text and the move_stage justification', async () => {
    const wrapper = await mountBlock();
    const cards = wrapper.findAll('[data-testid="night-copilot-card"]');
    expect(cards[0].text()).toContain('documentos do BPC');
    expect(cards[1].text()).toContain('Triagem concluída');
    expect(cards[1].text()).toContain('RAMON.NIGHT_COPILOT.MOVE_TO');
  });

  it('apply calls the store with the suggestion id', async () => {
    const wrapper = await mountBlock();
    await wrapper.find('[data-testid="night-copilot-apply"]').trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/apply', 1);
  });

  it('dismiss calls the store with the suggestion id', async () => {
    const wrapper = await mountBlock();
    await wrapper
      .find('[data-testid="night-copilot-dismiss"]')
      .trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/dismiss', 1);
  });

  it('approve all (block open) saves the drafts as notes and dispatches applyAll', async () => {
    const wrapper = await mountBlock();
    const button = wrapper.find('[data-testid="night-copilot-apply-all"]');
    expect(button.text()).toContain('RAMON.NIGHT_COPILOT.APPROVE_ALL');
    await button.trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/applyAll');
  });

  it('alerts are resolved one by one: only alerts, no approve all (HJ-04)', async () => {
    suggestionsRef.value = suggestions().filter(s => s.kind === 'alert');
    const wrapper = await mountBlock();
    expect(
      wrapper.find('[data-testid="night-copilot-apply-all"]').exists()
    ).toBe(false);
    expect(
      wrapper.find('[data-testid="night-copilot-escalate"]').exists()
    ).toBe(true);
  });

  it('escalate on an alert creates a follow_up task for today and applies', async () => {
    const wrapper = await mountBlock();
    await wrapper
      .find('[data-testid="night-copilot-escalate"]')
      .trigger('click');
    await flushPromises();
    expect(dispatchSpy).toHaveBeenCalledWith(
      'leadTasks/create',
      expect.objectContaining({ leadId: 12, kind: 'follow_up' })
    );
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/apply', 3);
  });

  it('disappears entirely when there are no pending suggestions', async () => {
    suggestionsRef.value = [];
    const wrapper = await mountBlock();
    expect(wrapper.find('[data-testid="night-copilot"]').exists()).toBe(false);
  });

  it('shows the error state with retry', async () => {
    flagsRef.value = { isFetching: false, isApplying: false, hasError: true };
    const wrapper = await mountBlock();
    expect(wrapper.find('[data-testid="night-copilot-error"]').exists()).toBe(
      true
    );
    dispatchSpy.mockClear();
    await wrapper.find('[data-testid="night-copilot-retry"]').trigger('click');
    expect(dispatchSpy).toHaveBeenCalledWith('copilotSuggestions/fetch');
  });

  it('foco "todas" abre o bloco mesmo recolhido no navegador, sem gravar', async () => {
    localStorage.setItem('ramon_night_copilot_expanded', '0');
    const wrapper = await mountBlock({ foco: 'todas' });
    expect(wrapper.findAll('[data-testid="night-copilot-card"]')).toHaveLength(
      3
    );
    expect(localStorage.getItem('ramon_night_copilot_expanded')).toBe('0');
  });

  it('foco num tipo filtra, esconde Aprovar todas e "ver todas" volta', async () => {
    const wrapper = await mountBlock({ foco: 'move_stage' });
    const cards = wrapper.findAll('[data-testid="night-copilot-card"]');
    expect(cards).toHaveLength(1);
    expect(cards[0].text()).toContain('Ivone Castro Dias');
    expect(
      wrapper.find('[data-testid="night-copilot-filtro"]').text()
    ).toContain('INTEL.SUGESTOES.SO_TIPO');
    expect(
      wrapper.find('[data-testid="night-copilot-apply-all"]').exists()
    ).toBe(false);

    await wrapper
      .find('[data-testid="night-copilot-ver-todas"]')
      .trigger('click');
    expect(wrapper.findAll('[data-testid="night-copilot-card"]')).toHaveLength(
      3
    );
    expect(
      wrapper.find('[data-testid="night-copilot-apply-all"]').exists()
    ).toBe(true);
  });

  it('foco num tipo sem sugestão avisa', async () => {
    const wrapper = await mountBlock({ foco: 'zapsign' });
    expect(wrapper.findAll('[data-testid="night-copilot-card"]')).toHaveLength(
      0
    );
    expect(wrapper.text()).toContain('INTEL.SUGESTOES.NENHUMA_DO_TIPO');
  });

  it('celular (HJ-16): as ações do copiloto têm 44 px abaixo do tablet', async () => {
    const wrapper = await mountBlock();
    const botoes = wrapper.findAll('button');
    expect(botoes.length).toBeGreaterThan(0);
    botoes.forEach(b => expect(b.classes()).toContain('max-md:min-h-11'));
  });

  // HJ-13 (7.5): no Centro o principal é o "Abrir conversa" da fila; aqui nada é botão cheio.
  it('Aprovar todas e Subir na esteira são secundários (nenhum botão cheio)', async () => {
    const wrapper = await mountBlock();
    const cheios = wrapper
      .findAll('button')
      .filter(b => b.classes().includes('text-white'));
    expect(cheios.map(b => b.attributes('data-testid'))).toEqual([]);
  });

  it('Subir na esteira é faded azul (a ação da linha), não ghost', async () => {
    const wrapper = await mountBlock();
    expect(
      wrapper.find('[data-testid="night-copilot-escalate"]').classes()
    ).toContain('bg-n-brand/10');
  });
});
