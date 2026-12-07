import { mount } from '@vue/test-utils';
import { ref, nextTick } from 'vue';
import SeloPrazo from '../SeloPrazo.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p, n) => `${k}|${JSON.stringify(p)}|${n}`,
  }),
}));

const AGORA = Date.UTC(2026, 11, 7, 15, 0, 0);
const montar = (prazoEm, agora = ref(AGORA)) =>
  mount(SeloPrazo, {
    props: { prazoEm },
    global: { provide: { agoraDaLista: agora } },
  });

describe('SeloPrazo', () => {
  it('cinza com mais de 2 min', () => {
    const w = montar(AGORA + 281000);
    expect(w.text()).toBe('4:41');
    expect(w.classes()).toEqual(
      expect.arrayContaining(['bg-n-sunken', 'text-n-slate-11'])
    );
    expect(w.find('.i-lucide-timer').exists()).toBe(true);
  });

  it('âmbar com 2 min ou menos', () => {
    const w = montar(AGORA + 101000);
    expect(w.text()).toBe('1:41');
    expect(w.classes()).toContain('bg-n-amber-9/15');
  });

  it('vermelho vencido e anda com o relógio da lista', async () => {
    const agora = ref(AGORA);
    const w = montar(AGORA - 199000, agora);
    expect(w.text()).toBe('+3:19');
    expect(w.classes()).toContain('bg-n-ruby-9/10');
    agora.value += 1000;
    await nextTick();
    expect(w.text()).toBe('+3:20');
  });

  it('aria-label diz quanto falta (plural pelo minuto)', () => {
    const w = montar(AGORA + 101000);
    expect(w.attributes('aria-label')).toBe(
      'RAMON.LISTA.PRAZO.FALTA|{"min":1,"seg":41}|1'
    );
    expect(w.attributes('title')).toBe(
      'RAMON.LISTA.PRAZO.TITULO|undefined|undefined'
    );
    expect(montar(AGORA - 199000).attributes('aria-label')).toContain(
      'RAMON.LISTA.PRAZO.VENCIDO'
    );
  });
});
