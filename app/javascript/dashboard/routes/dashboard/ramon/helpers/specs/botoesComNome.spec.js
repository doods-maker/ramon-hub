import fs from 'node:fs';
import path from 'node:path';

// 7.6 (IA-17, Padrões Astryx): botão só de ícone tem nome (aria-label) para o
// leitor de tela. Varre as telas do fork: um <Button icon> sem rótulo, ou um
// <button> sem texto, sem aria-label/title/v-tooltip, quebra este teste.
// ponytail: leitura por regex; um ">" dentro de atributo (v-if="a > 0") corta a
// tag e o botão escapa. Trocar por @vue/compiler-sfc se isso morder.
const RAIZ = path.resolve(process.cwd(), 'app/javascript/dashboard');
const PASTAS = [
  'routes/dashboard/ramon',
  'routes/dashboard/captain',
  'components-next/captain',
];
const NOMEADO = /\blabel=|aria-label|v-tooltip|\btitle=|aria-labelledby/;

const arquivos = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'specs' ? [] : arquivos(p);
    return p.endsWith('.vue') && !p.endsWith('.story.vue') ? [p] : [];
  });

const semNome = arquivo => {
  const src = fs.readFileSync(arquivo, 'utf8');
  const inicio = src.indexOf('<template');
  const tpl = src.slice(inicio);
  const achados = [];
  const re = /<(Button|NextButton|button)\b([^>]*?)(\/?)>/gs;
  let m = re.exec(tpl);
  while (m) {
    const [tag, nome, attrs, fecha] = m;
    const ehIcone = nome === 'button' || /\bicon=/.test(attrs);
    let texto = '';
    if (!fecha) {
      const fim = tpl.indexOf(`</${nome}>`, m.index);
      texto = tpl.slice(m.index + tag.length, fim);
    }
    const temTexto =
      /\{\{|<slot/.test(texto) || texto.replace(/<[^>]+>/g, '').trim();
    if (ehIcone && !NOMEADO.test(attrs) && !temTexto) {
      const linha = src.slice(0, inicio + m.index).split('\n').length;
      achados.push(
        `${path.relative(RAIZ, arquivo).split(path.sep).join('/')}:${linha}`
      );
    }
    m = re.exec(tpl);
  }
  return achados;
};

describe('botão só de ícone com nome', () => {
  it.each(PASTAS)('%s: nenhum botão de ícone mudo', pasta => {
    const mudos = arquivos(path.join(RAIZ, pasta)).flatMap(semNome);
    expect(mudos).toEqual([]);
  });
});
