import { semAcento } from '../texto';

describe('semAcento', () => {
  it('tira acento e cedilha, baixa a caixa; nulo vira vazio', () => {
    expect(semAcento('Conceição ÁGUA Pé')).toBe('conceicao agua pe');
    expect(semAcento(null)).toBe('');
  });
});
