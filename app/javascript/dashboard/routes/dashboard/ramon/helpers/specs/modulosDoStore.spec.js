/* eslint-disable no-underscore-dangle -- lê o registro interno do Vuex: é o store real que vale */
import store from 'dashboard/store';

// GL-20: rede contra o próximo "módulo errado". O "Abrir conversa" do funil
// quebrou com `conversations/...` num módulo que NÃO é namespaced, e o spec
// passava porque mockava o store do mesmo jeito errado. Aqui vale o store de
// verdade: cada chave literal de getter/action/mutation usada em ramon/** tem
// de existir nele, e prefixo "x/" só com módulo registrado e namespaced.
// Só código de produção: spec e story montam store de mentira com mutations
// de teste; o uso real que eles cobrem já é checado aqui no arquivo de produção.
const fontes = import.meta.glob(
  ['../../**/*.{js,vue}', '!**/specs/**', '!**/*.spec.js', '!**/*.story.vue'],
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

// [{ arquivo, chave, tipo }] de todas as chaves literais.
const usos = Object.entries(fontes).flatMap(([arquivo, codigo]) => [
  ...[...codigo.matchAll(CHAMADA)].map(m => ({
    arquivo,
    chave: m[3],
    tipo: tipoDa(m[1]),
  })),
  ...[...codigo.matchAll(MAP)].flatMap(m =>
    [...m[2].matchAll(/['"]([^'"]+\/[^'"]+)['"]/g)].map(s => ({
      arquivo,
      chave: s[1],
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
  }
  return ONDE[tipo].has(chave) ? null : `${tipo} "${chave}" não existe`;
};

describe('Vuex em ramon/**: módulo e chave batem com o store real (GL-20)', () => {
  it('lê o namespaced do próprio store', () => {
    expect(modulos.conversations).toBe(false);
    expect(modulos.leads).toBe(true);
  });

  it('a varredura acha as chamadas (não passa por estar vazia)', () => {
    expect(usos.length).toBeGreaterThan(100);
  });

  it('pega o bug do funil: módulo não namespaced usado com barra', () => {
    expect(
      problema({ chave: 'conversations/getSelectedChat', tipo: 'getter' })
    ).toContain('não é namespaced');
    expect(problema({ chave: 'lead/getLeads', tipo: 'getter' })).toContain(
      'não existe'
    );
  });

  it('nenhum uso errado', () => {
    const erros = usos
      .map(uso => ({ ...uso, erro: problema(uso) }))
      .filter(uso => uso.erro)
      .map(({ arquivo, chave, erro }) => `${arquivo}: ${chave} → ${erro}`);
    expect(erros).toEqual([]);
  });
});
