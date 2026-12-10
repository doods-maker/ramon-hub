import { mount } from '@vue/test-utils';
import { reactive } from 'vue';
import AbasIntranet from '../AbasIntranet.vue';
import { FILA_ABAS } from '../../helpers/ui';

// Marketing tem tela nativa (Campanhas): as abas moram na faixa do topo (7.1)
const rota = reactive({ name: 'ramon_marketing_planner', query: {} });

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('vue-router', () => ({ useRoute: () => rota }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/composables/useAdmin', async () => {
  const { ref } = await import('vue');
  return { useAdmin: () => ({ isAdmin: ref(true) }) };
});
vi.mock('../../composables/usePainelAgentes', async () => {
  const { ref } = await import('vue');
  return { usePainelAgentes: () => ({ url: ref('') }) };
});
vi.mock('../../composables/useJuridico', async () => {
  const { ref } = await import('vue');
  return { useJuridico: () => ref(false) };
});

const montar = (props = {}) =>
  mount(AbasIntranet, {
    props,
    global: {
      stubs: {
        'router-link': {
          props: ['to'],
          template: '<a :data-to="to.name"><slot /></a>',
        },
      },
    },
  });

describe('AbasIntranet.vue', () => {
  beforeEach(() => {
    rota.name = 'ramon_marketing_planner';
  });

  it('faixa de 44 com a aba ativa sublinhada em slate-12 (não azul)', () => {
    const wrapper = montar();
    expect(wrapper.find('nav').classes()).toEqual(
      expect.arrayContaining(['h-11', 'bg-n-background', 'border-b'])
    );
    const ativa = wrapper.find('a[aria-current="page"]');
    expect(ativa.text()).toBe('RAMON.NAV.PLANNER');
    expect(ativa.classes()).toEqual(
      expect.arrayContaining([
        'border-n-slate-12',
        'font-medium',
        'text-n-slate-12',
      ])
    );
    expect(ativa.classes()).not.toContain('border-n-blue-9');
  });

  it('7.1: a ativa não muda o peso da letra (a aba não alarga ao clicar)', () => {
    const wrapper = montar();
    const peso = a =>
      a.classes().filter(c => /^font-(medium|semibold|bold)$/.test(c));
    const [ativa] = wrapper.findAll('a[aria-current="page"]');
    const inativa = wrapper
      .findAll('a')
      .find(a => !a.attributes('aria-current'));
    expect(peso(ativa)).toEqual(['font-medium']);
    expect(peso(inativa)).toEqual(['font-medium']);
  });

  it('rola só na horizontal: sem barra vertical quando a aba passa 1px da faixa', () => {
    const nav = montar().find('nav');
    expect(nav.classes()).toContain('overflow-x-auto');
    expect(nav.classes()).toContain('overflow-y-hidden');
  });

  it('7.4: no cabeçalho da página, a fila é a FILA_ABAS do kit (a mesma das abas dentro da tela)', () => {
    rota.name = 'ramon_esteira'; // item só com telas nossas: abas no cabeçalho
    const nav = montar({ lugar: 'pagina' }).find('nav');
    expect(nav.classes()).toEqual(expect.arrayContaining(FILA_ABAS.split(' ')));
  });

  it('some com uma aba só', () => {
    rota.name = 'captain_automacoes_index';
    expect(montar().find('nav').exists()).toBe(false);
  });

  it('não tem sino', () => {
    expect(montar().find('[data-testid="sino"]').exists()).toBe(false);
  });
});
