import { formatBrl, parseBrlInput, brlInteiro } from '../currency';

describe('formatBrl', () => {
  it('formats a number as BRL', () => {
    // Intl usa espaço não separável entre R$ e o número
    expect(formatBrl(1234.56)).toBe('R$ 1.234,56');
  });
  it('returns empty string for null/undefined/empty', () => {
    expect(formatBrl(null)).toBe('');
    expect(formatBrl(undefined)).toBe('');
    expect(formatBrl('')).toBe('');
  });
});

describe('parseBrlInput', () => {
  it('parses pt-BR format with thousands and comma', () => {
    expect(parseBrlInput('1.234,56')).toBe(1234.56);
    expect(parseBrlInput('R$ 1.234,56')).toBe(1234.56);
  });
  it('parses comma-only decimals', () => {
    expect(parseBrlInput('1234,5')).toBe(1234.5);
  });
  it('parses plain numbers (dot decimal, no comma)', () => {
    expect(parseBrlInput('1234.56')).toBe(1234.56);
    expect(parseBrlInput('1500')).toBe(1500);
  });
  // RS-16: ponto em grupos de 3, sem vírgula, é milhar ("1.500" não é R$ 1,50).
  it.each([
    ['1.500', 1500],
    ['1.500,50', 1500.5],
    ['1500', 1500],
    ['1,5', 1.5],
    ['1.234.567', 1234567],
    ['R$ 1.500', 1500],
    ['1.5', 1.5],
    ['12.50', 12.5],
  ])('lê "%s" como %s', (texto, numero) => {
    expect(parseBrlInput(texto)).toBe(numero);
  });
  it('returns null for empty or garbage', () => {
    expect(parseBrlInput('')).toBeNull();
    expect(parseBrlInput(null)).toBeNull();
    expect(parseBrlInput('abc')).toBeNull();
  });
});

describe('brlInteiro', () => {
  it('sem centavos', () => {
    expect(brlInteiro(7200)).toBe('R$\u00a07.200');
    expect(brlInteiro(0)).toBe('R$\u00a00');
    expect(brlInteiro(7200.6)).toBe('R$\u00a07.201');
  });
});
