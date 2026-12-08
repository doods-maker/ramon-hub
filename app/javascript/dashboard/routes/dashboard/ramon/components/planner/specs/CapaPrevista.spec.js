import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import CapaPrevista from '../CapaPrevista.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const capa = props =>
  mount(CapaPrevista, { props }).get('[data-testid="capa-prevista"]');

describe('CapaPrevista', () => {
  it('grande: gancho como card do feed, tese no alto, marca e fundo do formato', () => {
    const el = capa({
      gancho: 'Voltar a trabalhar',
      formato: 'carrossel',
      tese: 'Auxílio-acidente',
    });
    expect(el.text()).toContain('Voltar a trabalhar');
    expect(el.get('[data-testid="capa-tese"]').text()).toBe('Auxílio-acidente');
    expect(el.text()).toContain('RAMON.PLANNER.CAPA_MARCA');
    expect(el.classes()).toContain('aspect-[4/5]');
    expect(el.classes().some(c => c.includes('#1e3a8a'))).toBe(true);
    expect(el.find('.i-lucide-gallery-horizontal').exists()).toBe(true);
  });

  it('sem tese, sem kicker', () => {
    expect(
      capa({ gancho: 'G', formato: 'estatico' })
        .find('[data-testid="capa-tese"]')
        .exists()
    ).toBe(false);
  });

  it('com capa real, mostra a imagem (gancho no alt)', () => {
    const el = capa({ gancho: 'G', formato: 'carrossel', capa: 'c.jpg' });
    expect(el.element.tagName).toBe('IMG');
    expect(el.attributes('src')).toBe('c.jpg');
    expect(el.attributes('alt')).toBe('G');
  });

  it('capa real pequena (título já ao lado): alt vazio', () => {
    const el = capa({
      gancho: 'G',
      formato: 'carrossel',
      capa: 'c.jpg',
      tamanho: 'mini',
    });
    expect(el.attributes('alt')).toBe('');
  });

  it('mini e opcao: só fundo + ícone, no tamanho pedido', () => {
    const mini = capa({ gancho: 'G', formato: 'reel', tamanho: 'mini' });
    expect(mini.text()).toBe('');
    expect(mini.classes()).toContain('w-[30px]');
    expect(mini.find('.i-lucide-clapperboard').exists()).toBe(true);
    expect(capa({ formato: 'reel', tamanho: 'opcao' }).classes()).toContain(
      'w-[34px]'
    );
  });

  it('formato sem capa (story) cai no estático', () => {
    expect(
      capa({ formato: 'story', tamanho: 'mini' })
        .find('.i-lucide-image')
        .exists()
    ).toBe(true);
  });
});
