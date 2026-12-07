import { mount } from '@vue/test-utils';
import { h } from 'vue';
import SidebarGroupLeaf from '../SidebarGroupLeaf.vue';

vi.mock('../provider', () => ({
  useSidebarContext: () => ({
    resolvePermissions: () => [],
    resolveFeatureFlag: () => '',
  }),
}));

const PolicyStub = {
  props: ['as', 'permissions', 'featureFlag'],
  template: '<li><slot /></li>',
};

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

const mountLeaf = props =>
  mount(SidebarGroupLeaf, {
    props: {
      label: 'Support',
      to: '/support',
      ...props,
    },
    global: {
      stubs: {
        Icon: true,
        Policy: PolicyStub,
        RouterLink: RouterLinkStub,
      },
    },
  });

describe('SidebarGroupLeaf', () => {
  it('renders unread badge when count is present', () => {
    const wrapper = mountLeaf({ badgeCount: 7 });
    const badge = wrapper.find('[data-test-id="sidebar-unread-badge"]');

    expect(badge.exists()).toBe(true);
    expect(badge.text()).toBe('7');
  });

  it('mostra o zero quando o item é contado (prompt 6.1.1)', () => {
    expect(
      mountLeaf({ badgeCount: 0 })
        .find('[data-test-id="sidebar-unread-badge"]')
        .text()
    ).toBe('0');
  });

  it('item sem contagem não mostra número', () => {
    expect(
      mountLeaf({}).find('[data-test-id="sidebar-unread-badge"]').exists()
    ).toBe(false);
    expect(
      mountLeaf({ badgeCount: null })
        .find('[data-test-id="sidebar-unread-badge"]')
        .exists()
    ).toBe(false);
  });

  it('item ativo usa a pele do menu: selecionado e contador 600', () => {
    const wrapper = mountLeaf({ badgeCount: 7, active: true });
    expect(wrapper.find('a').classes()).toEqual(
      expect.arrayContaining([
        'active',
        'bg-n-alpha-2',
        'text-n-slate-12',
        'h-8',
        'rounded-lg',
      ])
    );
    expect(
      wrapper.find('[data-test-id="sidebar-unread-badge"]').classes()
    ).toEqual(
      expect.arrayContaining([
        'font-mono',
        'tabular-nums',
        'text-n-slate-10',
        'group-[.active]:font-semibold',
      ])
    );
  });

  it('item inativo: hover do menu, sem linha de árvore', () => {
    const wrapper = mountLeaf({});
    expect(wrapper.find('a').classes()).toEqual(
      expect.arrayContaining(['text-n-slate-11', 'hover:bg-n-alpha-1'])
    );
    expect(wrapper.find('a').classes()).not.toContain(
      'dark:hover:bg-n-alpha-3'
    );
    expect(wrapper.find('li').classes()).not.toContain('child-item');
    expect(wrapper.find('li').classes()).not.toContain('ms-3');
  });

  it('nome longo trunca e o contador continua visível', () => {
    const wrapper = mountLeaf({
      label: 'sem-documentacao-urgente-do-escritorio',
      badgeCount: 120,
    });
    expect(wrapper.find('a > div').classes()).toEqual(
      expect.arrayContaining(['truncate', 'min-w-0'])
    );
    expect(
      wrapper.find('[data-test-id="sidebar-unread-badge"]').classes()
    ).toContain('shrink-0');
  });

  it('caps large unread counts', () => {
    const wrapper = mountLeaf({ badgeCount: 120 });

    expect(wrapper.find('[data-test-id="sidebar-unread-badge"]').text()).toBe(
      '99+'
    );
  });

  it('passes unread count to custom leaf components', () => {
    const wrapper = mountLeaf({
      badgeCount: 4,
      component: leafProps =>
        h(
          'span',
          { 'data-test-id': 'custom-leaf-count' },
          leafProps.badgeCount
        ),
    });

    expect(wrapper.find('[data-test-id="custom-leaf-count"]').text()).toBe('4');
  });
});
