import { mount } from '@vue/test-utils';
import SidebarUnreadBadge from '../SidebarUnreadBadge.vue';

const badge = count =>
  mount(SidebarUnreadBadge, { props: { count } }).find(
    '[data-test-id="sidebar-unread-badge"]'
  );

describe('SidebarUnreadBadge', () => {
  it.each([null, undefined, '', 'abc'])('%j esconde', count => {
    expect(badge(count).exists()).toBe(false);
  });

  it.each([
    [0, '0'],
    ['7', '7'],
    [-3, '0'],
    [150, '99+'],
  ])('%j mostra %s', (count, texto) => {
    expect(badge(count).text()).toBe(texto);
  });
});
