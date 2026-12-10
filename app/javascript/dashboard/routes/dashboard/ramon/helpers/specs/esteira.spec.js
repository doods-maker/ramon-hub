import { dataDeVolta, severityDotClass, tomMotivo } from '../esteira';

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

// HJ-14 (7.5): o mesmo motivo tem a mesma cor no chip do cartão e no ponto da lista.
describe('cor por motivo (uma tabela só)', () => {
  const item = key => ({ reasons: [{ key }] });

  it('parado é neutro nos dois; tarefa de hoje é âmbar nos dois', () => {
    expect(tomMotivo('STALLED')).toBe('slate');
    expect(severityDotClass(item('STALLED'))).toBe('bg-n-slate-9');
    expect(tomMotivo('TASK_TODAY')).toBe('amber');
    expect(severityDotClass(item('TASK_TODAY'))).toBe('bg-n-amber-9');
  });

  it('prescrição é ruby nos dois; sem motivo, neutro', () => {
    expect(severityDotClass(item('PRESCRIPTION_BLEEDING'))).toBe('bg-n-ruby-9');
    expect(severityDotClass({ reasons: [] })).toBe('bg-n-slate-9');
  });
});
