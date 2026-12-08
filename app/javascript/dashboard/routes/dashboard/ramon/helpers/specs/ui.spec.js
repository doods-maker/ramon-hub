import { opcoesDeArrasto, FILETE_CELULA, FILETE_RISCO } from '../ui';

describe('opcoesDeArrasto', () => {
  it('arrasto levanta: fallback no body, classe de levantar, vaga invisível, reflow 340', () => {
    expect(opcoesDeArrasto(false)).toEqual({
      animation: 340,
      easing: 'cubic-bezier(.55,.05,.35,1)',
      forceFallback: true,
      fallbackOnBody: true,
      fallbackTolerance: 3,
      dragClass: 'ramon-drag-lift',
      ghostClass: 'ramon-drag-vaga',
      draggable: '.ramon-drag-item',
    });
  });

  it('com movimento reduzido o reflow é 0', () => {
    expect(opcoesDeArrasto(true).animation).toBe(0);
  });
});

describe('FILETE_CELULA', () => {
  it('só o inset 3px, sem a sombra xs da célula; mesma cor do FILETE_RISCO', () => {
    ['perigo', 'alerta'].forEach(k => {
      expect(FILETE_CELULA[k]).toMatch(
        /^shadow-\[inset_3px_0_0_rgb\(var\(--ramon-/
      );
      expect(FILETE_CELULA[k]).not.toContain('rgba(16,24,40');
      const cor = FILETE_CELULA[k].match(/--ramon-[a-z-]+/)[0];
      expect(FILETE_RISCO[k]).toContain(cor);
    });
  });
});
