import { mount, flushPromises } from '@vue/test-utils';
import { reactive } from 'vue';
import IntranetSidebar from '../IntranetSidebar.vue';

const rota = reactive({ name: 'ramon_funil', query: {} });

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

const montar = () =>
  mount(IntranetSidebar, {
    attachTo: document.body,
    global: {
      stubs: {
        'router-link': {
          props: ['to'],
          template: '<a :data-to="to.name"><slot /></a>',
        },
      },
    },
  });

const link = (wrapper, rotulo) =>
  wrapper.findAll('a').find(a => a.text() === rotulo);

describe('IntranetSidebar.vue', () => {
  beforeEach(() => {
    rota.name = 'ramon_funil';
  });

  it('GL-14: o menu fica no fundo da página (como o das Conversas), não num cartão', () => {
    const menu = montar().find('aside');
    expect(menu.classes()).toContain('bg-n-background');
    expect(menu.classes()).not.toContain('bg-n-solid-1');
  });

  it('título Intranet 16/600 e as três seções do navIntranet', () => {
    const wrapper = montar();
    expect(wrapper.find('h2').classes()).toEqual(
      expect.arrayContaining(['text-base', 'font-semibold'])
    );
    expect(wrapper.findAll('button[aria-expanded]').map(b => b.text())).toEqual(
      ['RAMON.NAV.OPERACAO', 'RAMON.NAV.GESTAO', 'RAMON.NAV.INTELIGENCIA']
    );
  });

  it('item ativo na pele do menu, sem iris', () => {
    const funil = link(montar(), 'RAMON.NAV.FUNIL');
    expect(funil.classes()).toEqual(
      expect.arrayContaining([
        'active',
        'bg-n-alpha-2',
        'text-n-slate-12',
        'h-8',
      ])
    );
    expect(funil.classes()).not.toContain('text-n-iris-11');
  });

  it('recolhe e reabre a seção pelo título', async () => {
    const wrapper = montar();
    const gestao = wrapper.findAll('button[aria-expanded]')[1];
    await gestao.trigger('click');
    expect(gestao.attributes('aria-expanded')).toBe('false');
    expect(link(wrapper, 'RAMON.NAV.RESULTADOS').isVisible()).toBe(false);
    await gestao.trigger('click');
    expect(gestao.attributes('aria-expanded')).toBe('true');
    expect(link(wrapper, 'RAMON.NAV.RESULTADOS').isVisible()).toBe(true);
  });

  it('navegar para uma página de seção recolhida reabre a seção', async () => {
    const wrapper = montar();
    await wrapper.findAll('button[aria-expanded]')[1].trigger('click');
    rota.name = 'ramon_painel_time';
    await flushPromises();
    expect(
      wrapper.findAll('button[aria-expanded]')[1].attributes('aria-expanded')
    ).toBe('true');
  });

  it('celular: tocar num item do menu fecha a gaveta (GL-02)', async () => {
    const wrapper = montar();
    await link(wrapper, 'RAMON.NAV.HOJE').trigger('click');
    expect(wrapper.emitted('closeMobileSidebar')).toHaveLength(1);
  });

  it('celular: atalho de Notificações abre a Caixa', () => {
    const atalho = montar().find('a[data-to="inbox_view"]');
    expect(atalho.text()).toContain('RAMON.SINO.TITULO');
  });
});
