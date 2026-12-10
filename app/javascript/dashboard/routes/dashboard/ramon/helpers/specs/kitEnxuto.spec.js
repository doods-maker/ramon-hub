import fs from 'node:fs';
import path from 'node:path';
import * as ui from '../ui';

// 7.4 (Padrões Astryx, "Uma peça por função", GL-11): uma peça por função no kit.
// Este spec barra a volta das peças apagadas e das cópias locais.
const APAGADAS = [
  'CHIP_ETAPA', // idêntica ao CHIP_NEUTRO
  'MENU_FLUTUANTE', // virou o MENU
  'ITEM_POP', // virou o ITEM_MENU
  'ITEM_POP_ALTO', // ITEM_MENU_ALTO
  'ITEM_POP_ALTO_CENTRO', // ITEM_MENU_ALTO_CENTRO
  'ROTULO_CAMPO', // virou o ROTULO
  'ABA', // virou a ABA_PAGINA_ALINHADA, numa FILA_ABAS
  'ABA_ATIVA',
  'ABA_INATIVA',
  'SELECT_GRANDE', // sem uso
  'CONTADOR_MENU', // sem uso fora do kit
];

const RAIZ = path.resolve(process.cwd(), 'app/javascript');
const KIT = path.join(RAIZ, 'dashboard/routes/dashboard/ramon/helpers/ui.js');
const fontes = [];
const andar = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) andar(p);
    else if (/\.(vue|js)$/.test(e.name) && !/\.spec\./.test(e.name))
      fontes.push(p);
  });
andar(RAIZ);
const ler = p => fs.readFileSync(p, 'utf8');
const nome = p => path.relative(RAIZ, p).replace(/\\/g, '/');

describe('kit enxuto (7.4)', () => {
  it('as peças apagadas não voltam ao kit', () => {
    APAGADAS.forEach(n => expect(ui).not.toHaveProperty(n));
  });

  it('ninguém importa peça apagada', () => {
    const re = /import\s*\{([^}]*)\}\s*from\s*['"][^'"]*\/ui(?:\.js)?['"]/g;
    const achados = fontes.flatMap(p =>
      [...ler(p).matchAll(re)].flatMap(m =>
        m[1]
          .split(',')
          .map(s => s.trim().split(/\s+as\s+/)[0])
          .filter(n => APAGADAS.includes(n))
          .map(n => `${nome(p)}: ${n}`)
      )
    );
    expect(achados).toEqual([]);
  });

  // Montar em cima da peça do kit (`${LINK_AVISO} text-xs`) pode; reescrever as classes, não.
  // Constante que não é classe (ABA_INICIAL = 'painel') não conta.
  it('link, esqueleto, erro de campo, menu, item, rótulo e chip não têm cópia local (pelo nome)', () => {
    const copia =
      /(?:export )?const (LINK|LINK_AVISO|ESQUELETO|CAMPO_ERRO|ERRO_CAMPO|MENU|ROTULO|CHIP|CHIP_[A-Z0-9_]+|ITEM_(?:MENU|PERIGO|POP)[A-Z_]*|ABA|ABA_ATIVA|ABA_INATIVA|ABA_PAGINA[A-Z_]*|FILA_ABAS|SEGMENTADO[A-Z_]*)\s*=\s*\n?\s*(['"`])(?!\$\{)([^'"`]*)\2/g;
    const pareceClasse = v =>
      /(^|\s)(text-|bg-|rounded|border|flex|px-|py-|shadow|outline|animate-)/.test(
        v
      );
    const achados = fontes
      .filter(p => p !== KIT)
      .flatMap(p =>
        [...ler(p).matchAll(copia)]
          .filter(m => pareceClasse(m[3]))
          .map(m => `${nome(p)}: ${m[1]}`)
      );
    expect(achados).toEqual([]);
  });

  // O conteúdo das peças apagadas e os padrões de cópia, nas telas do fork (ramon/ e captain/).
  const DO_FORK = fontes.filter(
    p =>
      p !== KIT &&
      /^dashboard\/routes\/dashboard\/(ramon|captain)\//.test(nome(p))
  );
  const textos = p =>
    [...ler(p).matchAll(/(["'`])([^"'`]*?)\1/g)].map(m => m[2]);
  const PADROES = {
    'esqueleto fora do kit': t => t.includes('animate-ramon-pulso'),
    // a string inteira: uma <ul> com essas classes + list-disc não é rótulo
    'ROTULO antigo (cor do placeholder)': t =>
      t === 'flex flex-col gap-1 text-xs text-n-slate-10',
    'MENU antigo (borda + shadow-lg)': t =>
      /border border-n-weak bg-n-solid-2 p-1\.5 shadow-lg/.test(t),
    'ITEM_POP antigo (canto 6)': t => /rounded-md px-2 text-left/.test(t),
    'ABA antiga (12,5 px)': t =>
      /border-b-2 border-solid px-3 py-2 text-\[12\.5px\]/.test(t),
    'menu suspenso à mão (posição + rounded-xl + sombra)': t =>
      // sem prefixo: o dock da conversa vira cartão flutuante só no md: (md:rounded-xl)
      /(^|\s)(absolute|fixed)(\s|$)/.test(t) &&
      /(^|\s)rounded-xl(\s|$)/.test(t) &&
      /(^|\s)shadow-(md|lg|xl)(\s|$)/.test(t),
  };

  it('o conteúdo das peças apagadas e as cópias de menu e esqueleto não voltam', () => {
    expect(DO_FORK.length).toBeGreaterThan(100); // o filtro de pasta pega as telas do fork
    const achados = DO_FORK.flatMap(p =>
      textos(p).flatMap(t =>
        Object.entries(PADROES)
          .filter(([, bate]) => bate(t))
          .map(([qual]) => `${nome(p)}: ${qual}`)
      )
    );
    expect(achados).toEqual([]);
  });

  it('rótulo nunca na cor do placeholder (<label class="… text-n-slate-10">)', () => {
    const re = /<label\b[^>]*\sclass="[^"]*\btext-n-slate-10\b[^"]*"/g;
    const achados = DO_FORK.filter(p => re.test(ler(p))).map(nome);
    expect(achados).toEqual([]);
  });

  it('um rótulo de campo: 12/500 em slate-11, nunca a cor do placeholder', () => {
    expect(ui.ROTULO.split(' ')).toEqual(
      expect.arrayContaining(['text-xs', 'font-medium', 'text-n-slate-11'])
    );
    expect(ui.ROTULO).not.toContain('text-n-slate-10');
  });

  it('um menu (o do LiderHub, sem borda, SOMBRA_POP) e um item de menu (canto 8)', () => {
    expect(ui.MENU).toContain(ui.SOMBRA_POP);
    expect(ui.MENU).not.toMatch(/\bborder\b/);
    expect(ui.ITEM_MENU).toContain('rounded-lg');
    // altura mínima, não fixa: o nome longo quebra a linha em vez de ser cortado (Testar com caso)
    expect(ui.ITEM_MENU.split(' ')).toContain('min-h-8');
    expect(ui.ITEM_MENU.split(' ')).not.toContain('h-8');
    [ui.ITEM_PERIGO, ui.ITEM_MENU_ALTO, ui.ITEM_MENU_ALTO_CENTRO].forEach(p =>
      expect(p).toContain('rounded-lg')
    );
  });

  it('um botão secundário pequeno: a pele do botão do cabeçalho, em 28', () => {
    expect(ui.BOTAO_SEC_28.startsWith(ui.BOTAO_CABECALHO)).toBe(true);
    expect(ui.BOTAO_SEC_28).toContain('!h-7');
  });

  it('uma aba: a da página, numa fila com trilho embaixo que rola só na horizontal', () => {
    expect(ui.FILA_ABAS.split(' ')).toEqual(
      expect.arrayContaining([
        'border-b',
        'overflow-x-auto',
        'overflow-y-hidden',
      ])
    );
    expect(ui.ABA_PAGINA).toContain(ui.ABA_PAGINA_ALINHADA);
  });

  it('o halo azul do anel sai do token de foco, não de rgba escrito à mão', () => {
    [ui.ANEL, ui.ANEL_DENTRO].forEach(p => {
      expect(p).not.toContain('rgba(37,99,235');
      expect(p).not.toContain('rgba(96,165,250');
      expect(p).toContain('--ramon-foco');
    });
  });

  it('item selecionado (cartão, linha): fundo + anel, e o anel não some no foco', () => {
    const pecas = ui.SELECIONADO.split(' ');
    expect(pecas).toEqual(
      expect.arrayContaining(['relative', 'before:absolute', 'before:inset-0'])
    );
    expect(pecas.some(c => c.startsWith('bg-n-blue-9/'))).toBe(true);
    expect(ui.SELECIONADO).toContain('before:shadow-[inset_0_0_0_2px_');
    // o foco (FOCO_ANEL, foco da linha) é outline: a seleção não usa outline, nem a sombra
    // ou o anel do próprio elemento (filete de risco, ANEL do j/k)
    expect(pecas.some(c => /^(outline|ring|shadow)/.test(c))).toBe(false);
  });
});
