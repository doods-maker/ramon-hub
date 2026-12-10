import { mount } from '@vue/test-utils';
import WorldRail from '../WorldRail.vue';
import SidebarProfileMenu from 'next/sidebar/SidebarProfileMenu.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('vue-router', () => ({
  useRoute: () => ({ meta: { world: 'intranet' } }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/composables/useUISettings', async () => {
  const { ref } = await import('vue');
  return { useUISettings: () => ({ uiSettings: ref({}) }) };
});
vi.mock('../../helpers/worldChrome', () => ({ applyWorldChrome: vi.fn() }));

const montar = () =>
  mount(WorldRail, {
    global: {
      // a dica do kit (floating-vue): guarda o texto para o teste ler
      directives: {
        tooltip: {
          mounted(el, { value, modifiers }) {
            el.dataset.dica = value;
            el.dataset.lado = Object.keys(modifiers).join();
          },
        },
      },
      stubs: {
        // o stub declara os eventos do menu de verdade: um stub mudo escondia
        // que o trilho não escutava "Atalhos de teclado" (GL-01)
        SidebarProfileMenu: {
          name: 'SidebarProfileMenu',
          emits: SidebarProfileMenu.emits,
          template: '<button data-testid="perfil" />',
        },
        SinoNotificacoes: { template: '<button data-testid="sino" />' },
        'router-link': {
          props: ['to'],
          template: '<a><slot /></a>',
        },
      },
    },
  });

describe('WorldRail.vue', () => {
  it('o sino fica logo acima do perfil, no pé do trilho', () => {
    const html = montar().html();
    expect(html.indexOf('data-testid="sino"')).toBeGreaterThan(
      html.indexOf('RAMON.RAIL.MANAGE')
    );
    expect(html.indexOf('data-testid="sino"')).toBeLessThan(
      html.indexOf('data-testid="perfil"')
    );
  });

  it('contrato: o menu de perfil de verdade emite openKeyShortcutModal', () => {
    // se o nome do evento mudar no menu, este teste quebra junto com o trilho
    expect(SidebarProfileMenu.emits).toContain('openKeyShortcutModal');
  });

  it('"Atalhos de teclado" do avatar sobe para quem abre a lista de atalhos', async () => {
    const wrapper = montar();
    wrapper
      .findComponent({ name: 'SidebarProfileMenu' })
      .vm.$emit('openKeyShortcutModal');
    expect(wrapper.emitted('openKeyShortcutModal')).toHaveLength(1);
  });

  it('mundo ativo: fundo selecionado e ícone forte, sem iris, com aria-current', () => {
    const intranet = montar().find('a[aria-label="RAMON.RAIL.INTRANET"]');
    expect(intranet.classes()).toEqual(
      expect.arrayContaining(['bg-n-alpha-2', 'text-n-slate-12'])
    );
    expect(intranet.classes()).not.toContain('text-n-iris-11');
    expect(intranet.attributes('aria-current')).toBe('page');
  });

  it('mundo inativo: hover leve (hover:bg-n-hover), sem aria-current', () => {
    const conversas = montar().find('a[aria-label="RAMON.RAIL.CONVERSAS"]');
    expect(conversas.classes()).toEqual(
      expect.arrayContaining(['text-n-slate-10', 'hover:bg-n-hover'])
    );
    expect(conversas.attributes('aria-current')).toBeUndefined();
  });

  it('rótulos INTERNOS/EXTERNOS em 10/600 caps com slate-11', () => {
    const rotulo = montar()
      .findAll('p')
      .find(p => p.text() === 'RAMON.RAIL.INTERNOS');
    expect(rotulo.classes()).toEqual(
      expect.arrayContaining([
        'text-[10px]',
        'font-semibold',
        'uppercase',
        'text-n-slate-11',
      ])
    );
  });

  it('GL-15: todo botão do trilho tem dica de verdade (mouse e foco), à direita, sem o title lento', () => {
    const botoes = montar().findAll('nav a, a[aria-label="RAMON.RAIL.MANAGE"]');
    expect(botoes.length).toBeGreaterThanOrEqual(3);
    botoes.forEach(b => {
      expect(b.attributes('data-dica')).toBe(b.attributes('aria-label'));
      expect(b.attributes('data-lado')).toBe('right');
      expect(b.attributes('title')).toBeUndefined();
    });
  });
});
