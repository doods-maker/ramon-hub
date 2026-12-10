import { flushPromises, mount } from '@vue/test-utils';
import { reactive, h } from 'vue';
import PaginaIntranet from '../PaginaIntranet.vue';
import AbasIntranet from '../AbasIntranet.vue';

const rota = reactive({ name: 'ramon_radar', query: {} });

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

const global = {
  stubs: {
    // o vitest.setup.js troca as abas por stub em todo spec de página; aqui são o assunto
    AbasIntranet: false,
    'router-link': {
      props: ['to'],
      template: '<a :data-to="to.name"><slot /></a>',
    },
  },
  directives: { tooltip: {} },
};

const montar = (props = {}, slots = {}) =>
  mount(PaginaIntranet, {
    props: { titulo: 'Radar de prescrição', ...props },
    slots,
    global,
    attachTo: document.body,
  });

describe('PaginaIntranet.vue', () => {
  beforeEach(() => {
    rota.name = 'ramon_radar';
  });

  it('um título só, sempre 24 (TEXTO_DESTAQUE), com o subtítulo embaixo', () => {
    const wrapper = montar({ subtitulo: 'Benefícios perto de prescrever' });
    const titulo = wrapper.find('h1');
    expect(titulo.text()).toBe('Radar de prescrição');
    expect(titulo.classes()).toEqual(
      expect.arrayContaining(['text-2xl', 'leading-8', 'font-semibold'])
    );
    expect(wrapper.findAll('h1')).toHaveLength(1);
    expect(wrapper.find('header').text()).toContain(
      'Benefícios perto de prescrever'
    );
    wrapper.unmount();
  });

  it('a moldura dá margem e largura máxima; "cheia" tira a largura', () => {
    const padrao = montar();
    expect(padrao.classes()).toEqual(
      expect.arrayContaining(['p-4', 'sm:p-8', 'overflow-y-auto'])
    );
    expect(padrao.find('[data-testid="pagina-miolo"]').classes()).toContain(
      'max-w-6xl'
    );
    padrao.unmount();
    const cheia = montar({ largura: 'cheia' });
    expect(cheia.find('[data-testid="pagina-miolo"]').classes()).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^max-w-/)])
    );
    cheia.unmount();
  });

  it('ação principal à direita; as secundárias no "⋯", que abre e fecha', async () => {
    const wrapper = montar(
      {},
      {
        acoes: () => h('button', { 'data-testid': 'novo' }, 'Novo'),
        menu: () =>
          h('button', { role: 'menuitem', 'data-testid': 'exportar' }, 'CSV'),
      }
    );
    expect(wrapper.find('header [data-testid="novo"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="exportar"]').exists()).toBe(false);
    const mais = wrapper.find('[data-testid="pagina-mais-acoes"]');
    expect(mais.attributes('aria-label')).toBe('RAMON.PAGINA.MAIS_ACOES');
    expect(mais.attributes('aria-expanded')).toBe('false');
    await mais.trigger('click');
    await flushPromises();
    expect(mais.attributes('aria-expanded')).toBe('true');
    // o foco vai para o 1º item (dá para seguir no teclado)
    expect(document.activeElement.dataset.testid).toBe('exportar');
    // clicar num item fecha o menu
    await wrapper.find('[data-testid="exportar"]').trigger('click');
    expect(wrapper.find('[data-testid="exportar"]').exists()).toBe(false);
    // Esc também fecha e devolve o foco ao "⋯"
    await mais.trigger('click');
    await flushPromises();
    await wrapper.find('[role="menu"]').trigger('keydown', { key: 'Escape' });
    await flushPromises();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(mais.element);
    wrapper.unmount();
  });

  it('sem secundárias, sem "⋯"', () => {
    const wrapper = montar();
    expect(wrapper.find('[data-testid="pagina-mais-acoes"]').exists()).toBe(
      false
    );
    wrapper.unmount();
  });

  it('as abas do item ficam logo abaixo do título, dentro do cabeçalho', () => {
    const wrapper = montar();
    const nav = wrapper.find('header nav');
    expect(nav.exists()).toBe(true);
    expect(nav.text()).toContain('RAMON.NAV.FUNIL');
    expect(nav.find('a[aria-current="page"]').text()).toBe('RAMON.NAV.RADAR');
    wrapper.unmount();
  });

  it('com a página montada, a faixa de abas do topo some (e volta quando ela sai)', async () => {
    const faixa = mount(AbasIntranet, { global });
    expect(faixa.find('nav').exists()).toBe(true);
    const pagina = montar();
    await faixa.vm.$nextTick();
    expect(faixa.find('nav').exists()).toBe(false);
    pagina.unmount();
    await faixa.vm.$nextTick();
    expect(faixa.find('nav').exists()).toBe(true);
    faixa.unmount();
  });
});
