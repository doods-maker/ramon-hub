import {
  dataCurta,
  dataPorExtenso,
  diaCurto,
  diaSp,
  hojeBr,
} from '../dataLocal';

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

describe('diaSp', () => {
  it('dia de São Paulo de um horário (23h de SP já é amanhã em UTC)', () => {
    expect(diaSp('2026-12-10T02:00:00Z')).toBe('2026-12-09');
    expect(diaSp('2026-12-10T03:00:00Z')).toBe('2026-12-10');
  });
});

describe('diaCurto', () => {
  it("'AAAA-MM-DD' vira 'DD/MM' (o formatador único de dia e mês)", () => {
    expect(diaCurto('2026-12-08')).toBe('08/12');
    expect(diaCurto('2026-01-31T10:00:00')).toBe('31/01');
  });
});

describe('dataPorExtenso', () => {
  it('é o dia em São Paulo: às 22h daqui o UTC já virou o dia seguinte', () => {
    expect(dataPorExtenso(new Date('2026-12-10T01:00:00Z'))).toBe(
      'quarta-feira, 9 de dezembro'
    );
  });
});
