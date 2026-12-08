import { posicaoDoMenu } from '../menuFixo';

const ancora = { top: 100, bottom: 132, right: 1200 };

describe('posicaoDoMenu', () => {
  it('4 px abaixo do âncora, alinhado à direita dele', () => {
    expect(posicaoDoMenu(ancora, { largura: 224, altura: 300 }, 900)).toEqual({
      top: 136,
      left: 976,
    });
  });

  it('vira para cima quando não cabe abaixo (8 px de folga na janela)', () => {
    // 136 + 300 = 436 > 440 - 8
    expect(posicaoDoMenu(ancora, { largura: 224, altura: 300 }, 440)).toEqual({
      top: 8,
      left: 976,
    });
    const baixo = { top: 600, bottom: 632, right: 1200 };
    expect(posicaoDoMenu(baixo, { largura: 224, altura: 300 }, 768)).toEqual({
      top: 296,
      left: 976,
    });
  });

  it('nunca sai pela esquerda nem pelo topo (piso 8)', () => {
    expect(
      posicaoDoMenu(
        { top: 20, bottom: 52, right: 100 },
        { largura: 224, altura: 900 },
        600
      )
    ).toEqual({ top: 8, left: 8 });
  });
});
