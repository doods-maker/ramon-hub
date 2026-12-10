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
  it('link, esqueleto, erro de campo, menu, item, rótulo e chip não têm cópia local', () => {
    const copia =
      /(?:export )?const (LINK|ESQUELETO|CAMPO_ERRO|MENU|ROTULO|CHIP_[A-Z_]+|ITEM_[A-Z_]+|ABA_[A-Z_]+)\s*=\s*['"`](?!\$\{)/;
    const achados = fontes
      .filter(p => p !== KIT)
      .filter(p => copia.test(ler(p)) || ler(p).includes('animate-ramon-pulso'))
      .map(nome);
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
    [ui.ITEM_PERIGO, ui.ITEM_MENU_ALTO, ui.ITEM_MENU_ALTO_CENTRO].forEach(p =>
      expect(p).toContain('rounded-lg')
    );
  });

  it('um botão secundário pequeno: a pele do botão do cabeçalho, em 28', () => {
    expect(ui.BOTAO_SEC_28.startsWith(ui.BOTAO_CABECALHO)).toBe(true);
    expect(ui.BOTAO_SEC_28).toContain('!h-7');
  });

  it('uma aba: a da página, numa fila com trilho embaixo', () => {
    expect(ui.FILA_ABAS).toContain('border-b');
    expect(ui.ABA_PAGINA).toContain(ui.ABA_PAGINA_ALINHADA);
  });

  it('o halo azul do anel sai do token de foco, não de rgba escrito à mão', () => {
    [ui.ANEL, ui.ANEL_DENTRO].forEach(p => {
      expect(p).not.toContain('rgba(37,99,235');
      expect(p).not.toContain('rgba(96,165,250');
      expect(p).toContain('--ramon-foco');
    });
  });

  it('segmento(): botão do seletor segmentado, com a pele de ligado só quando ligado', () => {
    const ligado = ui.segmento(true).flat(2).filter(Boolean).join(' ');
    const desligado = ui.segmento(false).flat(2).filter(Boolean).join(' ');
    expect(ligado).toContain(ui.SEGMENTADO_BOTAO);
    expect(ligado).toContain(ui.SEGMENTADO_ATIVO);
    expect(desligado).toContain(ui.SEGMENTADO_BOTAO);
    expect(desligado).not.toContain(ui.SEGMENTADO_ATIVO);
  });

  it('item selecionado (cartão, linha): fundo + anel, que também pinta em <tr>', () => {
    expect(ui.SELECIONADO).toMatch(/\bbg-n-blue-9\//);
    // outline, não box-shadow: a sombra não pinta em <tr> e brigaria com a do cartão
    expect(ui.SELECIONADO).toContain('outline-2');
    expect(ui.SELECIONADO).not.toContain('shadow-');
  });
});
