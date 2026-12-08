import { dataCurta } from '../dataLocal';

describe('dataLocal', () => {
  it('dataCurta: dia, mês curto sem ponto e ano', () => {
    expect(dataCurta('2026-12-05T15:00:00Z')).toBe('05 dez 2026');
    expect(dataCurta(1764946800)).toBe('05 dez 2025'); // segundos Unix (contato)
    expect(dataCurta(null)).toBe('');
  });
});
