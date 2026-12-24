import fs from 'node:fs';
import path from 'node:path';
import { secoesIntranet } from '../navIntranet';

// 7.1 (Padrões Astryx, "Página e título"): toda página nossa da Intranet monta a PaginaIntranet
// (moldura, título de 24 e, quando a rota leva, as abas no cabeçalho). Este teste pega as abas do
// menu da Intranet (rota + as que acendem), acha o componente de cada rota nos arquivos de rotas
// do fork e confere duas coisas:
// - aba sem `nativa` (abas no cabeçalho): toda rota dela monta a peça; senão a aba some da tela;
// - aba `nativa` (abas na faixa do topo): alguma rota dela é mesmo sem a peça (tela do Chatwoot,
//   PageLayout do Captain, editor de fluxo); se todas migraram, a marca sai.
// Rota ramon_* do menu monta a peça sempre, em qualquer aba.
const RAIZ = path.resolve(
  process.cwd(),
  'app/javascript/dashboard/routes/dashboard'
);
const ARQUIVOS_DE_ROTAS = [
  'ramon/ramon.routes.js',
  'captain/ramon.captain.routes.js', // antes: o redirect de captain.routes.js cita o nome da Visão geral
  'captain/captain.routes.js',
];

const fonte = rel => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

// nome da rota → arquivo .vue do componente, lido do texto dos arquivos de rotas
// (component: Ident com import, ou component: () => import('./x.vue')).
const componentesDasRotas = () => {
  const mapa = {};
  ARQUIVOS_DE_ROTAS.forEach(rel => {
    const texto = fonte(rel);
    const dir = path.dirname(rel);
    const importados = Object.fromEntries(
      [...texto.matchAll(/import (\w+) from '(\.[^']+\.vue)'/g)].map(m => [
        m[1],
        m[2],
      ])
    );
    const blocos = texto.split(/\n\s*\{\n/);
    blocos.forEach(bloco => {
      const nome = bloco.match(/name: '(\w+)'/)?.[1];
      const comp = bloco.match(
        /component: (?:\(\) => import\('([^']+)'\)|(\w+))/
      );
      if (!nome || !comp || mapa[nome]) return;
      const arquivo = comp[1] || importados[comp[2]];
      if (arquivo) mapa[nome] = path.join(dir, arquivo);
    });
  });
  return mapa;
};

const abasDoMenu = () =>
  secoesIntranet(true, true, true)
    .flatMap(s => s.grupos)
    .flatMap(g => g.abas);
const rotasDoMenu = () => abasDoMenu().flatMap(a => a.names);

// A peça pode estar no componente da rota ou num filho direto que ele monta (Funil → quadro).
const usaAPeca = rel => {
  const texto = fonte(rel);
  if (texto.includes('<PaginaIntranet')) return true;
  const filhos = [...texto.matchAll(/import \w+ from '(\.[^']+\.vue)'/g)];
  return filhos.some(([, f]) =>
    fonte(path.join(path.dirname(rel), f)).includes('<PaginaIntranet')
  );
};

describe('páginas da Intranet usam a PaginaIntranet (7.1)', () => {
  const mapa = componentesDasRotas();
  const rotas = [...new Set(rotasDoMenu())].filter(n => mapa[n]);

  it('acha as rotas nossas do menu nos arquivos de rotas', () => {
    expect(rotas).toEqual(
      expect.arrayContaining([
        'ramon_index',
        'ramon_funil',
        'ramon_lead_dossie',
        'captain_visao_geral_index',
      ])
    );
    // rota ramon_* do menu fora dos arquivos de rotas escaparia do teste
    const soltas = rotasDoMenu().filter(
      n => n.startsWith('ramon_') && !mapa[n]
    );
    expect(soltas).toEqual([]);
  });

  it('aba sem tela nativa: toda rota dela monta a peça (as abas moram no cabeçalho)', () => {
    const semAPeca = abasDoMenu()
      .filter(a => !a.nativa)
      .flatMap(a => a.names)
      .filter(n => !mapa[n] || !usaAPeca(mapa[n]));
    expect(semAPeca).toEqual([]);
  });

  it('rota ramon_* do menu monta a peça, também em item com tela nativa', () => {
    const semAPeca = rotas.filter(
      n => n.startsWith('ramon_') && !usaAPeca(mapa[n])
    );
    expect(semAPeca).toEqual([]);
  });

  it('aba marcada nativa tem mesmo uma tela sem a peça (senão a marca sai)', () => {
    const marcasVelhas = abasDoMenu()
      .filter(a => a.nativa)
      .filter(a => a.names.every(n => mapa[n] && usaAPeca(mapa[n])))
      .map(a => a.name);
    expect(marcasVelhas).toEqual([]);
  });
});
