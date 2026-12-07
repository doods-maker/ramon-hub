import { diffPalavras } from '../diffPalavras';

describe('diffPalavras', () => {
  it('troca no meio, saiu antes de entrou', () => {
    expect(
      diffPalavras(
        'o INSS sempre erra na análise',
        'é comum haver erro na análise'
      )
    ).toEqual([
      { tipo: 'saiu', texto: 'o INSS sempre erra' },
      { tipo: 'entrou', texto: 'é comum haver erro' },
      { tipo: 'igual', texto: 'na análise' },
    ]);
  });

  it('texto igual vira um bloco só', () => {
    expect(diffPalavras('igual', 'igual')).toEqual([
      { tipo: 'igual', texto: 'igual' },
    ]);
  });
});
