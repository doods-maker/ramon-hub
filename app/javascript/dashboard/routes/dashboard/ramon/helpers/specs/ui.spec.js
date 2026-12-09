import {
  opcoesDeArrasto,
  semSelecaoNoArrasto,
  FILETE_CELULA,
  FILETE_RISCO,
} from '../ui';

describe('opcoesDeArrasto', () => {
  it('arrasto levanta: fallback no body, classe de levantar, vaga invisível, reflow 340', () => {
    expect(opcoesDeArrasto(false)).toMatchObject({
      animation: 340,
      easing: 'cubic-bezier(.55,.05,.35,1)',
      forceFallback: true,
      fallbackOnBody: true,
      fallbackTolerance: 3,
      dragClass: 'ramon-drag-lift',
      ghostClass: 'ramon-drag-vaga',
      draggable: '.ramon-drag-item',
      // FU-02: a ordem da coluna é automática; arrastar só troca de etapa
      sort: false,
    });
  });

  it('pegar o cartão desliga a seleção de texto do body; soltar religa', () => {
    const sel = document.createElement('p');
    sel.textContent = 'texto de outro cartão';
    document.body.appendChild(sel);
    window.getSelection().selectAllChildren(sel);
    const o = opcoesDeArrasto(false);
    o.onChoose();
    expect(document.body.style.userSelect).toBe('none');
    expect(window.getSelection().toString()).toBe('');
    o.onUnchoose();
    expect(document.body.style.userSelect).toBe('');
    sel.remove();
  });

  it('semSelecaoNoArrasto(false) não mexe na seleção do usuário', () => {
    semSelecaoNoArrasto(false);
    expect(document.body.style.userSelect).toBe('');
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
