import { withFullI18n } from 'test-i18n';
/* eslint-disable no-underscore-dangle -- lê o registro interno do Vuex: é o store real que vale */
import store from 'dashboard/store';

withFullI18n();

// GL-20: rede contra o próximo "módulo errado". O "Abrir conversa" do funil
// quebrou com `conversations/...` num módulo que NÃO é namespaced, e o spec
// passava porque mockava o store do mesmo jeito errado. Aqui vale o store de
// verdade: cada chave literal de getter/action/mutation usada em ramon/**,
// captain/** e modules/command-bar/** tem de existir nele, e prefixo "x/" só
// com módulo registrado e namespaced.
// Só código de produção: spec e story montam store de mentira com mutations
// de teste; o uso real que eles cobrem já é checado aqui no arquivo de produção.
const fontes = import.meta.glob(
  [
    '../../**/*.{js,vue}',
    '../../../captain/**/*.{js,vue}',
    '../../../../../modules/command-bar/**/*.{js,vue}',
    '!**/specs/**',
    '!**/spec/**',
    '!**/*.spec.js',
    '!**/*.story.vue',
  ],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
);

const modulos = Object.fromEntries(
  Object.entries(store._modules.root._children).map(([nome, m]) => [
    nome,
    !!m._rawModule.namespaced,
  ])
);

const ONDE = {
  getter: new Set(Object.keys(store.getters)),
  action: new Set(Object.keys(store._actions)),
  mutation: new Set(Object.keys(store._mutations)),
};

// ponytail: só chave literal. Template string com `${}` (chave montada em
// tempo de execução) não casa aqui e fica de fora da checagem.
const CHAMADA =
  /(getters\[\s*|(?:dispatch|commit|useMapGetter)\(\s*)(['"`])([^'"`$\s]+)\2/g;
const MAP = /map(Getters|Actions|Mutations)\(([^)]*)\)/g;
const TIPO_DO_MAP = {
  Getters: 'getter',
  Actions: 'action',
  Mutations: 'mutation',
};
const tipoDa = chamada => {
  if (chamada.startsWith('dispatch')) return 'action';
  if (chamada.startsWith('commit')) return 'mutation';
  return 'getter';
};

// Chaves de mapGetters/mapActions/mapMutations: ['a', 'x/b'], { a: 'x/b' } e
// a forma com namespace ('x', ['b']). Chave de objeto entre aspas não conta.
const chavesDoMap = args => {
  const textos = [...args.matchAll(/['"]([^'"]+)['"](?!\s*:)/g)].map(s => s[1]);
  const comNamespace = /^\s*['"][^'"]+['"]\s*,/.test(args);
  if (!comNamespace) return textos;
  const [ns, ...resto] = textos;
  return resto.map(chave => `${ns}/${chave}`);
};

// [{ arquivo, chave, tipo }] de todas as chaves literais.
const usos = Object.entries(fontes).flatMap(([arquivo, codigo]) => [
  ...[...codigo.matchAll(CHAMADA)].map(m => ({
    arquivo,
    chave: m[3],
    tipo: tipoDa(m[1]),
  })),
  ...[...codigo.matchAll(MAP)].flatMap(m =>
    chavesDoMap(m[2]).map(chave => ({
      arquivo,
      chave,
      tipo: TIPO_DO_MAP[m[1]],
    }))
  ),
]);

const problema = ({ chave, tipo }) => {
  if (chave.includes('/')) {
    const nome = chave.split('/')[0];
    if (!(nome in modulos)) return `módulo "${nome}" não existe no store`;
    if (!modulos[nome])
      return `módulo "${nome}" não é namespaced: use "${chave.slice(nome.length + 1)}" sem o prefixo`;
  } else if (!ONDE[tipo].has(chave)) {
    const dentro = [...ONDE[tipo]].find(k => k.endsWith(`/${chave}`));
    if (dentro)
      return `${tipo} "${chave}" só existe em módulo namespaced: use "${dentro}"`;
  }
  return ONDE[tipo].has(chave) ? null : `${tipo} "${chave}" não existe`;
};

describe('Vuex em ramon/captain/command-bar: módulo e chave batem com o store real (GL-20)', () => {
  it('lê o namespaced do próprio store', () => {
    expect(modulos.conversations).toBe(false);
    expect(modulos.leads).toBe(true);
  });

  it('a varredura acha as chamadas das três pastas (não passa por estar vazia)', () => {
    expect(usos.length).toBeGreaterThan(100);
    const daRamon = u => /^\.\.\/\.\.\/(?!\.\.)/.test(u.arquivo);
    expect(usos.some(daRamon)).toBe(true);
    expect(usos.some(u => u.arquivo.includes('/captain/'))).toBe(true);
    expect(usos.some(u => u.arquivo.includes('/command-bar/'))).toBe(true);
  });

  it('pega o bug do funil: módulo não namespaced usado com barra', () => {
    expect(
      problema({ chave: 'conversations/getSelectedChat', tipo: 'getter' })
    ).toContain('não é namespaced');
    expect(problema({ chave: 'lead/getLeads', tipo: 'getter' })).toContain(
      'não existe'
    );
  });

  it('pega getter sem barra que só existe dentro de módulo namespaced', () => {
    expect(problema({ chave: 'getLeads', tipo: 'getter' })).toContain(
      'use "leads/getLeads"'
    );
  });

  it('lê as três formas do mapGetters', () => {
    expect(chavesDoMap("['getLeads', 'leads/getUIFlags']")).toEqual([
      'getLeads',
      'leads/getUIFlags',
    ]);
    expect(chavesDoMap("{ todos: 'leads/getLeads' }")).toEqual([
      'leads/getLeads',
    ]);
    expect(chavesDoMap("'leads', ['getLeads']")).toEqual(['leads/getLeads']);
  });

  it('nenhum uso errado', () => {
    const erros = usos
      .map(uso => ({ ...uso, erro: problema(uso) }))
      .filter(uso => uso.erro)
      .map(({ arquivo, chave, erro }) => `${arquivo}: ${chave} → ${erro}`);
    expect(erros).toEqual([]);
  });
});
