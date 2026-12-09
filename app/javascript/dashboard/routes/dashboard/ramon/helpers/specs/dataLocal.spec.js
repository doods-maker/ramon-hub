import { dataCurta, hojeBr } from '../dataLocal';

describe('dataLocal', () => {
  it('dataCurta: dia, mês curto sem ponto e ano', () => {
    expect(dataCurta('2026-12-05T15:00:00Z')).toBe('05 dez 2026');
    expect(dataCurta(1764946800)).toBe('05 dez 2025'); // segundos Unix (contato)
    expect(dataCurta(null)).toBe('');
  });
});

describe('hojeBr', () => {
  afterEach(() => vi.useRealTimers());
  it('às 22h30 de São Paulo ainda é hoje (UTC já virou o dia)', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T01:30:00Z'));
    expect(hojeBr()).toBe('2026-12-09');
  });
});
