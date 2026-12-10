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
  // a peça lê a rota pelo $route global (o que o vue-router instala no app)
  config: { globalProperties: { $route: rota } },
  stubs: {
    // o vitest.setup.js troca as abas por stub em todo spec de página; aqui são o assunto
    AbasIntranet: false,
    'router-link': {
      props: ['to'],
      template: '<a :data-to="to.name"><slot /></a>',
    },
  },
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

  // smoke 10/12: trocar de aba no mesmo item não pode mexer no título (Padrões Astryx).
  it('a barra de rolagem que aparece ou some não empurra a página centralizada', () => {
    const w = montar();
    expect(w.classes()).toContain('[scrollbar-gutter:stable]');
    w.unmount();
  });

  it('"estreita": título, ações e conteúdo em 4xl; a faixa de abas na largura do item', () => {
    const w = montar(
      { largura: 'estreita' },
      {
        acoes: () => h('button', 'Novo cálculo'),
        default: () => h('p', { 'data-testid': 'conteudo' }, 'x'),
      }
    );
    expect(w.find('[data-testid="pagina-miolo"]').classes()).toContain(
      'max-w-6xl'
    );
    const linhaDoTitulo = w.find('header > div');
    expect(linhaDoTitulo.text()).toContain('Novo cálculo');
    expect(linhaDoTitulo.classes()).toContain('max-w-4xl');
    expect(linhaDoTitulo.findComponent(AbasIntranet).exists()).toBe(false);
    expect(w.findComponent(AbasIntranet).classes()).not.toContain('max-w-4xl');
    const corpo = w.find('[data-testid="conteudo"]').element.parentElement;
    expect(corpo.classList).toContain('max-w-4xl');
    w.unmount();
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

  it('setas andam entre os itens do "⋯" (navegarMenu)', async () => {
    const wrapper = montar(
      {},
      {
        menu: () => [
          h('button', { role: 'menuitem', 'data-testid': 'um' }, 'Um'),
          h('button', { role: 'menuitem', 'data-testid': 'dois' }, 'Dois'),
        ],
      }
    );
    await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
    await flushPromises();
    await wrapper.find('[data-testid="um"]').trigger('keydown', {
      key: 'ArrowDown',
    });
    expect(document.activeElement.dataset.testid).toBe('dois');
    wrapper.unmount();
  });

  it('#filtros fica à esquerda das ações, no cabeçalho', () => {
    const wrapper = montar(
      {},
      {
        filtros: () => h('div', { 'data-testid': 'periodo' }, '30 dias'),
        acoes: () => h('button', { 'data-testid': 'novo' }, 'Novo'),
      }
    );
    const html = wrapper.find('header').html();
    expect(html.indexOf('periodo')).toBeGreaterThan(-1);
    expect(html.indexOf('periodo')).toBeLessThan(html.indexOf('novo'));
    wrapper.unmount();
  });

  describe('as abas não pulam: a rota decide onde elas moram', () => {
    it('item só com telas nossas: na página, e a faixa do topo fica vazia', () => {
      rota.name = 'ramon_radar';
      const faixa = mount(AbasIntranet, { global });
      const pagina = montar();
      expect(faixa.find('nav').exists()).toBe(false);
      expect(pagina.find('header nav').exists()).toBe(true);
      faixa.unmount();
      pagina.unmount();
    });

    it('item com tela nativa (Marketing → Campanhas): na faixa, e a página só com o título', () => {
      rota.name = 'ramon_marketing_planner';
      const faixa = mount(AbasIntranet, { global });
      const pagina = montar({ titulo: 'Planner' });
      expect(faixa.find('nav').text()).toContain(
        'RAMON.NAV.CAMPANHAS_WHATSAPP'
      );
      expect(pagina.find('header nav').exists()).toBe(false);
      faixa.unmount();
      pagina.unmount();
    });
  });

  describe('largura="quadro" (Funil, Como a IA atende, iframe)', () => {
    const montarQuadro = slots =>
      montar({ titulo: 'Funil', largura: 'quadro' }, slots);

    it('cabeçalho de uma linha de 52: título, abas e ações juntos, sem a margem da página', () => {
      rota.name = 'ramon_funil';
      const wrapper = montarQuadro({
        acoes: () => h('button', { 'data-testid': 'novo' }, 'Novo'),
      });
      expect(wrapper.classes()).not.toContain('sm:p-8');
      expect(wrapper.classes()).toEqual(
        expect.arrayContaining(['flex', 'flex-col', 'overflow-hidden'])
      );
      const cab = wrapper.find('[data-testid="pagina-cabecalho"]');
      expect(cab.classes()).toEqual(
        expect.arrayContaining(['flex', 'h-[52px]', 'items-center', 'px-4'])
      );
      expect(cab.classes()).not.toContain('mb-6');
      // título 24, abas e a ação na mesma linha (filhos do mesmo cabeçalho flex)
      expect(cab.find('h1').classes()).toContain('text-2xl');
      expect(cab.find('nav a[aria-current="page"]').text()).toBe(
        'RAMON.NAV.FUNIL'
      );
      expect(cab.find('[data-testid="novo"]').exists()).toBe(true);
      // o miolo vai de borda a borda e ocupa a altura que sobra
      const miolo = wrapper.find('[data-testid="pagina-miolo"]');
      expect(miolo.classes()).toEqual(
        expect.arrayContaining(['min-h-0', 'flex-1'])
      );
      expect(miolo.classes()).not.toContain('mx-auto');
      wrapper.unmount();
    });

    it('com as abas na linha, os filtros descem para uma faixa de 44', () => {
      rota.name = 'ramon_funil';
      const wrapper = montarQuadro({
        filtros: () => h('input', { 'data-testid': 'busca' }),
      });
      const faixa = wrapper.find('[data-testid="pagina-filtros"]');
      expect(faixa.classes()).toEqual(expect.arrayContaining(['h-11', 'px-4']));
      expect(faixa.find('[data-testid="busca"]').exists()).toBe(true);
      expect(
        wrapper
          .find('[data-testid="pagina-cabecalho"] [data-testid="busca"]')
          .exists()
      ).toBe(false);
      wrapper.unmount();
    });

    it('sem abas (Funil das Conversas), os filtros ficam na linha do título', () => {
      rota.name = 'kanban_board';
      const wrapper = montarQuadro({
        filtros: () => h('input', { 'data-testid': 'busca' }),
      });
      expect(wrapper.find('nav').exists()).toBe(false);
      expect(wrapper.find('[data-testid="pagina-filtros"]').exists()).toBe(
        false
      );
      expect(
        wrapper
          .find('[data-testid="pagina-cabecalho"] [data-testid="busca"]')
          .exists()
      ).toBe(true);
      wrapper.unmount();
    });
  });
});
