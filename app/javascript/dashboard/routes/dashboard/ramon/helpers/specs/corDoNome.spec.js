import { corDoNome, MATIZES } from '../corDoNome';

describe('corDoNome', () => {
  it('tem os 12 matizes da seção 5.6, nesta ordem', () => {
    // golden: lista de referência do spec; mudar aqui exige mudar o spec.
    expect(MATIZES).toEqual([
      '#EC4899',
      '#F59E0B',
      '#0EA5E9',
      '#14B8A6',
      '#6366F1',
      '#F97316',
      '#8B5CF6',
      '#10B981',
      '#06B6D4',
      '#EA580C',
      '#3B82F6',
      '#D946EF',
    ]);
  });

  it('dá a mesma cor que o mockup para os nomes dos prints', () => {
    expect(corDoNome('Larissa Prado')).toBe('#10B981');
    expect(corDoNome('Bruno Teixeira')).toBe('#F59E0B');
    expect(corDoNome('Tereza Bittencourt')).toBe('#8B5CF6');
    expect(corDoNome('Eduardo Schlata')).toBe('#6366F1');
  });

  it('ignora acento, caixa e espaço nas pontas', () => {
    ['Rosângela Becker', 'rosangela becker', '  ROSANGELA BECKER '].forEach(n =>
      expect(corDoNome(n)).toBe('#0EA5E9')
    );
  });

  it('nome vazio ou ausente não quebra (primeiro matiz)', () => {
    expect(corDoNome('')).toBe('#EC4899');
    expect(corDoNome(null)).toBe('#EC4899');
    expect(corDoNome(undefined)).toBe('#EC4899');
  });
});
