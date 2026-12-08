import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import PilulaSla from '../PilulaSla.vue';
import { TOM } from '../../../helpers/ui';

const montar = estado =>
  mount(PilulaSla, {
    props: { estado },
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'pt_BR', messages: i18nMessages }),
      ],
    },
  });

describe('PilulaSla.vue', () => {
  it('sem estado não desenha nada', () => {
    expect(montar(null).find('[data-testid="sla-pill"]').exists()).toBe(false);
  });

  it('estourado: "há 2h", tom ruby e title de atraso', () => {
    const w = montar({ tipo: 'estourado', ms: 2 * 3600000 });
    const pill = w.find('[data-testid="sla-pill"]');
    expect(pill.text()).toContain('há 2h');
    expect(pill.attributes('title')).toContain('2h');
    expect(pill.classes()).toContain('shrink-0');
    expect(pill.classes()).toEqual(expect.arrayContaining(TOM.ruby.split(' ')));
  });

  it('restam: "12 min" sem "há", tom amber e title de quanto resta', () => {
    const pill = montar({ tipo: 'restam', ms: 12 * 60000 }).find(
      '[data-testid="sla-pill"]'
    );
    expect(pill.text()).toContain('12 min');
    expect(pill.text()).not.toContain('há');
    expect(pill.classes()).toEqual(
      expect.arrayContaining(TOM.amber.split(' '))
    );
    expect(pill.attributes('title')).toBe('SLA · restam 12 min');
  });
});
