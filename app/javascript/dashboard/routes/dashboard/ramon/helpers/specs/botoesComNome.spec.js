import { withFullI18n } from 'test-i18n';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@vue/compiler-sfc';

withFullI18n();

// 7.6 (IA-17, Padrões Astryx): botão só de ícone tem nome (aria-label) para o
// leitor de tela. Varre as telas do fork pelo parser do Vue: um <Button icon>
// sem rótulo, ou um <button> sem texto, sem aria-label, quebra este teste.
// title sozinho não conta (a dica nativa é lenta e some no Tab).
const RAIZ = path.resolve(process.cwd(), 'app/javascript/dashboard');
const PASTAS = [
  'routes/dashboard/ramon',
  'routes/dashboard/captain',
  'components-next/captain',
];
const BOTOES = ['Button', 'NextButton', 'button'];
const NOME = ['aria-label', 'aria-labelledby', 'label'];
const ELEMENTO = 1;
const TEXTO = 2;
const INTERPOLACAO = 5;
const ATRIBUTO = 6;

const arquivos = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'specs' ? [] : arquivos(p);
    return p.endsWith('.vue') && !p.endsWith('.story.vue') ? [p] : [];
  });

// nome do atributo, estático (aria-label="…") ou ligado (:aria-label="…")
const nomeDoProp = p => (p.type === ATRIBUTO ? p.name : p.arg?.content);

// texto visível dentro do botão (texto, {{ }}, <slot>, ou o de um filho)
const temTexto = no =>
  (no.children || []).some(
    filho =>
      (filho.type === TEXTO && filho.content.trim()) ||
      filho.type === INTERPOLACAO ||
      (filho.type === ELEMENTO && (filho.tag === 'slot' || temTexto(filho)))
  );

const mudos = (no, nome, achados) => {
  if (no.type === ELEMENTO && BOTOES.includes(no.tag)) {
    const props = no.props.map(nomeDoProp);
    const ehIcone = no.tag === 'button' || props.includes('icon');
    const temNome = props.some(p => NOME.includes(p));
    if (ehIcone && !temNome && !temTexto(no)) {
      achados.push(`${nome}:${no.loc.start.line}`);
    }
  }
  (no.children || []).forEach(filho => mudos(filho, nome, achados));
};

const semNomeNoFonte = (fonte, nome) => {
  const { descriptor } = parse(fonte, { filename: nome });
  const achados = [];
  if (descriptor.template) mudos(descriptor.template.ast, nome, achados);
  return achados;
};
const semNome = arquivo =>
  semNomeNoFonte(
    fs.readFileSync(arquivo, 'utf8'),
    path.relative(RAIZ, arquivo).split(path.sep).join('/')
  );

describe('botão só de ícone com nome', () => {
  it.each(PASTAS)('%s: nenhum botão de ícone mudo', pasta => {
    expect(arquivos(path.join(RAIZ, pasta)).flatMap(semNome)).toEqual([]);
  });

  it('o leitor respeita aspas: ">" dentro de atributo não esconde o botão', () => {
    const fonte =
      '<template><button v-if="a > 0" class="[&>span]:size-4" title="Próxima"><span class="i-lucide-x" /></button></template>';
    expect(semNomeNoFonte(fonte, 'Teste.vue')).toEqual(['Teste.vue:1']);
  });
});
