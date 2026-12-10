import fs from 'node:fs';
import path from 'node:path';
import {
  BUSCA_MENU,
  CONTROLE_40,
  FOCO_ANEL,
  FOCO_ANEL_DENTRO,
  ITEM_MENU,
  ITEM_MENU_ALTO,
  ITEM_MENU_ALTO_CENTRO,
  ITEM_PERIGO,
  LINHA,
  SECAO_TITULO,
  TITULO_GRUPO_LATERAL,
  TOQUE_CELULAR,
} from '../ui';

// 7.6 (Padrões Astryx, "Teclado, foco e leitor de tela"): anel de 2 px com
// afastamento em tudo que é clicável, no kit e nos botões nativos.
const scss = fs.readFileSync(
  path.resolve(
    process.cwd(),
    'app/javascript/dashboard/assets/scss/_ramon-brand.scss'
  ),
  'utf8'
);

describe('anel de foco', () => {
  it('FOCO_ANEL: contorno de 2 px afastado 2 px, na cor --ramon-foco', () => {
    expect(FOCO_ANEL.split(' ')).toEqual(
      expect.arrayContaining([
        'focus-visible:outline',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-[rgb(var(--ramon-foco))]',
      ])
    );
    // o outline-none antigo apagava o contorno global
    expect(FOCO_ANEL).not.toContain('outline-none');
  });

  it('FOCO_ANEL_DENTRO: o mesmo anel, por dentro (aba, linha e segmento encostados na borda)', () => {
    expect(FOCO_ANEL_DENTRO).toContain(FOCO_ANEL);
    expect(FOCO_ANEL_DENTRO).toContain('focus-visible:!outline-offset-[-2px]');
  });

  it('peça de largura total (dentro de lista ou menu que rola) usa o anel por dentro', () => {
    [
      LINHA,
      ITEM_MENU,
      ITEM_MENU_ALTO,
      ITEM_MENU_ALTO_CENTRO,
      ITEM_PERIGO,
      SECAO_TITULO,
      TITULO_GRUPO_LATERAL,
      CONTROLE_40,
      BUSCA_MENU,
    ].forEach(peca =>
      expect(peca).toContain('focus-visible:!outline-offset-[-2px]')
    );
  });

  it('--ramon-foco existe no claro (azul 9) e no escuro (azul 11)', () => {
    const valores = [...scss.matchAll(/--ramon-foco: (\d+ \d+ \d+);/g)].map(
      m => m[1]
    );
    expect(valores).toEqual(['37 99 235', '96 165 250']);
  });

  it('regra global: botão e link nativos ganham o anel (vence outline-transparent do Button)', () => {
    const bloco = scss.match(
      /button:focus-visible,\s*a\[href\]:focus-visible[^{]*\{([^}]*)\}/
    );
    expect(bloco).not.toBeNull();
    expect(bloco[1]).toContain('outline: 2px solid rgb(var(--ramon-foco))');
    expect(bloco[1]).toContain('outline-offset: 2px');
  });

  it('regra global: papel de botão/aba e tabindex com especificidade zero (classe da tela vence)', () => {
    expect(scss).toMatch(/:where\(\s*\[role='button'\]:focus-visible,/);
    expect(scss).toMatch(/\[tabindex\]:not\(\[tabindex='-1'\]\):focus-visible/);
  });
});

describe('TOQUE_CELULAR', () => {
  it('abaixo da largura de tablet, alvo de toque de 44 px', () => {
    expect(TOQUE_CELULAR.split(' ')).toEqual(
      expect.arrayContaining(['max-md:min-h-11', 'max-md:min-w-11'])
    );
  });
});
