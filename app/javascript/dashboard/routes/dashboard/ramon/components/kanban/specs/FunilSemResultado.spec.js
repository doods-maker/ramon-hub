import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import FunilSemResultado from '../FunilSemResultado.vue';

const i18nPt = () =>
  createI18n({ legacy: false, locale: 'pt_BR', messages: i18nMessages });

const store = {
  getters: {
    'leadConfig/getChannels': [],
    'leadConfig/getStages': [],
    'agents/getAgents': [{ id: 3, name: 'Bruno Teixeira' }],
  },
  dispatch: vi.fn(),
};
const filtros = (extra = {}) => ({
  q: '',
  priority: null,
  agentId: null,
  source: '',
  channel: '',
  leadStageId: null,
  ...extra,
});
const mountCard = (props = {}) =>
  mount(FunilSemResultado, {
    props: {
      total: 22,
      quadro: { id: 3, name: 'Trabalhista' },
      filters: filtros({ agentId: 3, q: 'Kowalski' }),
      ...props,
    },
    global: {
      plugins: [
        i18nPt(),
        {
          install: app => {
            app.config.globalProperties.$store = store;
          },
        },
      ],
    },
  });

describe('FunilSemResultado.vue', () => {
  it('título, "Os 22 leads do funil ficaram de fora." e a dica', () => {
    const wrapper = mountCard();
    expect(wrapper.attributes('role')).toBe('status');
    const texto = wrapper.text();
    expect(texto).toContain('Nenhum lead com estes filtros');
    expect(texto).toContain('Os 22 leads do funil ficaram de fora.');
    expect(texto).toContain('Tire um filtro ou limpe todos.');
  });

  it('com 1 lead no funil usa o singular', () => {
    expect(mountCard({ total: 1 }).text()).toContain(
      'O único lead do funil ficou de fora.'
    );
  });

  it('sem total mostra só a dica (sem número inventado)', () => {
    const texto = mountCard({ total: null }).text();
    expect(texto).toContain('Tire um filtro ou limpe todos.');
    expect(texto).not.toContain('ficaram de fora');
    expect(texto).not.toContain('ficou de fora');
  });

  it('total 0 também mostra só a dica (nada de "Os 0 leads")', () => {
    const texto = mountCard({ total: 0 }).text();
    expect(texto).toContain('Tire um filtro ou limpe todos.');
    expect(texto).not.toContain('0 leads');
    expect(texto).not.toContain('de fora');
  });

  it('chips Quadro: Trabalhista, Responsável: Bruno Teixeira, Busca: “Kowalski”, nessa ordem', () => {
    const chips = mountCard()
      .findAll('[data-testid^="filter-chip-"]')
      .filter(c => !c.attributes('data-testid').includes('remove'))
      .map(c => c.text());
    expect(chips).toEqual([
      'Quadro: Trabalhista',
      'Responsável: Bruno Teixeira',
      'Busca: “Kowalski”',
    ]);
  });

  it('× do quadro emite removerQuadro; × da busca emite update({ q: "" }); Limpar emite limpar', async () => {
    const wrapper = mountCard();
    await wrapper
      .find('[data-testid="filter-chip-remove-quadro"]')
      .trigger('click');
    expect(wrapper.emitted().removerQuadro).toHaveLength(1);
    const busca = wrapper.find('[data-testid="filter-chip-remove-q"]');
    expect(busca.attributes('aria-label')).toBe('Limpar a busca');
    await busca.trigger('click');
    expect(wrapper.emitted().update[0][0]).toEqual({ q: '' });
    await wrapper.find('[data-testid="funil-limpar"]').trigger('click');
    expect(wrapper.emitted().limpar).toHaveLength(1);
  });
});
