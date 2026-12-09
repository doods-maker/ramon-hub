import { ehEscritorio, porMundo } from '../escritorio';

describe('escritorio', () => {
  it('a caixa com portaria é a do escritório; sem caixa ou sem portaria, comercial', () => {
    expect(ehEscritorio({ portaria_enabled: true })).toBe(true);
    expect(ehEscritorio({ portaria_enabled: false })).toBe(false);
    expect(ehEscritorio(undefined)).toBe(false);
  });

  it('porMundo escolhe no mapa', () => {
    const mapa = { escritorio: 'E', comercial: 'C' };
    expect(porMundo(true, mapa)).toBe('E');
    expect(porMundo(false, mapa)).toBe('C');
  });
});
