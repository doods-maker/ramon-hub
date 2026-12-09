import { dataDeVolta } from '../esteira';

describe('dataDeVolta (Adiar da Esteira)', () => {
  // qua 09/12/2026, 22h: o dia é o local, não o UTC
  const quarta = new Date(2026, 11, 9, 22, 0, 0);

  it('amanhã', () => {
    expect(dataDeVolta('amanha', '', quarta)).toBe('2026-12-10');
  });

  it('segunda que vem; numa segunda, a da outra semana', () => {
    expect(dataDeVolta('segunda', '', quarta)).toBe('2026-12-14');
    expect(dataDeVolta('segunda', '', new Date(2026, 11, 14, 9))).toBe(
      '2026-12-21'
    );
  });

  it('data escolhida; sem data, deixa o servidor decidir (amanhã)', () => {
    expect(dataDeVolta('data', '2026-12-30', quarta)).toBe('2026-12-30');
    expect(dataDeVolta('data', '', quarta)).toBeNull();
  });
});
