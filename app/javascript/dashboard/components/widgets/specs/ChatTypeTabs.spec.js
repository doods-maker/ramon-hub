import { mount } from '@vue/test-utils';
import ChatTypeTabs from '../ChatTypeTabs.vue';

vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const items = [
  { key: 'me', count: 0 },
  { key: 'unassigned', count: 8 },
  { key: 'all', count: 9 },
];

const montar = (props = {}) =>
  mount(ChatTypeTabs, {
    props: { items, activeTab: 'all', ...props },
    global: { mocks: { $t: k => k } },
  });

const semEspaco = s => s.replace(/\s+/g, '');
const seg = (w, k) => w.find(`[data-testid="lista-segmento-${k}"]`);

describe('ChatTypeTabs (segmentado da lista)', () => {
  it('três segmentos com o nome do ramon e a contagem', () => {
    const w = montar();
    expect(semEspaco(seg(w, 'me').text())).toBe('RAMON.LISTA.SEGMENTO.me0');
    expect(semEspaco(seg(w, 'unassigned').text())).toBe(
      'RAMON.LISTA.SEGMENTO.unassigned8'
    );
    expect(semEspaco(seg(w, 'all').text())).toBe('RAMON.LISTA.SEGMENTO.all9');
    expect(w.find('[role="group"]').attributes('aria-label')).toBe(
      'RAMON.LISTA.RESPONSAVEL'
    );
  });

  it('o ativo tem aria-pressed, fundo de superfície e sombra xs; contagem sempre slate-11', () => {
    const w = montar();
    const ativo = seg(w, 'all');
    expect(ativo.attributes('aria-pressed')).toBe('true');
    expect(ativo.classes()).toEqual(
      expect.arrayContaining([
        'font-semibold',
        'bg-n-surface-1',
        'dark:bg-n-alpha-2',
      ])
    );
    expect(seg(w, 'me').attributes('aria-pressed')).toBe('false');
    const numeros = w.findAll('span.font-mono');
    expect(numeros).toHaveLength(3);
    numeros.forEach(n => expect(n.classes()).toContain('text-n-slate-11'));
  });

  it('clicar em outro emite chatTabChange; no ativo não', async () => {
    const w = montar();
    await seg(w, 'unassigned').trigger('click');
    expect(w.emitted('chatTabChange')).toEqual([['unassigned']]);
    await seg(w, 'all').trigger('click');
    expect(w.emitted('chatTabChange')).toHaveLength(1);
  });

  it('número grande vem compacto e o rótulo trunca', () => {
    const w = montar({ items: [{ key: 'all', count: 1204 }] });
    const botao = seg(w, 'all');
    expect(botao.text()).toContain('1.2K');
    expect(botao.classes()).toContain('min-w-0');
    const spans = botao.findAll('span');
    expect(spans[0].classes()).toContain('truncate');
    expect(spans[1].classes()).toContain('shrink-0');
  });
});
