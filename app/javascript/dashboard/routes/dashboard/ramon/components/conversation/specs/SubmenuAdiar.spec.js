import { mount } from '@vue/test-utils';
import SubmenuAdiar from '../SubmenuAdiar.vue';
import { CONVERSA_NO_DOCK } from '../../../helpers/cabecalho';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const montar = provide =>
  mount(SubmenuAdiar, { global: { provide } }).find(
    '[data-testid="submenu-adiar"]'
  );

describe('SubmenuAdiar', () => {
  it('fora do dock: flutua à esquerda do item (como hoje)', () => {
    expect(montar({}).classes()).toEqual(
      expect.arrayContaining(['absolute', 'right-full', 'w-[240px]'])
    );
  });

  // Revisão do #463: no dock (~440, overflow-hidden) o submenu à esquerda perdia ~44 px.
  it('no dock: abre para baixo, dentro do próprio menu, sem flutuar', () => {
    const sub = montar({ [CONVERSA_NO_DOCK]: { compacto: true } });
    expect(sub.classes()).not.toContain('absolute');
    expect(sub.classes()).not.toContain('right-full');
    expect(sub.findAll('[role="menuitem"]').length).toBe(4);
  });
});
