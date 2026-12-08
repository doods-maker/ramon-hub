import { mount } from '@vue/test-utils';
import FioCarregando from '../FioCarregando.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const montar = () => mount(FioCarregando);
const linhas = w => w.findAll('[data-testid="esq-linha"]');

describe('FioCarregando', () => {
  it('anuncia a carga', () => {
    const raiz = montar().find('[data-testid="fio-carregando"]');
    expect(raiz.attributes()).toMatchObject({
      'aria-busy': 'true',
      'aria-label': 'RAMON.FIO.CARREGANDO',
    });
  });
  it('pílula do dia de 56 × 24', () => {
    expect(montar().find('[data-testid="esq-dia"]').classes()).toEqual(
      expect.arrayContaining(['w-14', 'h-6', 'rounded-full', 'bg-n-sunken'])
    );
  });
  it('cinco bolhas alternando os lados, alturas 66 e 44 do mockup', () => {
    const w = montar();
    expect(linhas(w)).toHaveLength(5);
    expect(
      linhas(w).map(l => l.classes().includes('flex-row-reverse'))
    ).toEqual([false, true, false, true, false]);
    expect(
      w
        .findAll('[data-testid="esq-bolha"]')
        .map(b => b.classes().find(c => c.startsWith('h-')))
    ).toEqual(['h-[66px]', 'h-11', 'h-11', 'h-[66px]', 'h-[66px]']);
  });
  it('ancorado embaixo do fio (mt-auto)', () => {
    expect(montar().classes()).toContain('mt-auto');
  });
  it('bolha raio 20 e avatar 28 no cinza afundado, com pulso que para no reduced-motion', () => {
    const w = montar();
    const [avatar] = w.findAll('[data-testid="esq-avatar"]');
    const [bolha] = w.findAll('[data-testid="esq-bolha"]');
    expect(avatar.classes()).toEqual(
      expect.arrayContaining(['size-7', 'rounded-full', 'mb-5', 'bg-n-sunken'])
    );
    expect(bolha.classes()).toEqual(
      expect.arrayContaining([
        'rounded-[20px]',
        'bg-n-sunken',
        'animate-ramon-pulso',
        'motion-reduce:animate-none',
      ])
    );
  });
});
