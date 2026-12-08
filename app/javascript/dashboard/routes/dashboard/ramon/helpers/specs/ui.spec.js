import { opcoesDeArrasto } from '../ui';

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
