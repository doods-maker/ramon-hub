import { lerPeriodo, montarPeriodo } from '../periodoFiltro';

describe('periodoFiltro', () => {
  it('monta o período do painel com o fim exclusivo', () => {
    expect(
      montarPeriodo('2026-12-01T00:00:00-03:00', '2027-01-01T00:00:00-03:00')
    ).toBe('2026-12-01..2027-01-01');
  });

  it('lê o período e acha o último dia (fim exclusivo)', () => {
    expect(lerPeriodo('2026-12-01..2027-01-01')).toEqual({
      de: '2026-12-01',
      ate: '2027-01-01',
      ultimo: '2026-12-31',
    });
  });

  it('data única, malformada ou invertida = sem filtro', () => {
    [
      '2026-12-01',
      '2026-12-01..',
      'lixo',
      '',
      null,
      '2026-13-01..2027-01-01',
      '2026-02-30..2026-03-05',
      '2027-01-01..2026-12-01',
      '2026-12-01..2026-12-01',
      '2026-12-01..2027-01-01..2027-02-01',
    ].forEach(valor => expect(lerPeriodo(valor)).toBeNull());
  });
});
