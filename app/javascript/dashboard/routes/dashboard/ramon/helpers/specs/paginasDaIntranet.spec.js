import fs from 'node:fs';
import path from 'node:path';
import { secoesIntranet } from '../navIntranet';

// 7.1 (Padrões Astryx, "Página e título"): toda página nossa da Intranet monta a PaginaIntranet
// (moldura, título de 24 e abas no cabeçalho). Este teste pega cada rota do menu da Intranet
// (abas + rotas que acendem a aba), acha o componente dela nos arquivos de rotas do fork e
// quebra se ele não usar a peça. Rota nativa do Chatwoot (relatórios, configurações, campanhas)
// não está nesses arquivos e fica de fora; as nossas que ainda não migraram estão em EXCECOES,
// cada uma com o motivo.
const RAIZ = path.resolve(
  process.cwd(),
  'app/javascript/dashboard/routes/dashboard'
);
const ARQUIVOS_DE_ROTAS = [
  'ramon/ramon.routes.js',
  'captain/captain.routes.js',
];

const EXCECOES = {
  // Telas do Captain (Chatwoot) no PageLayout nativo: seletor de assistente, paginação e paywall
  // moram nele; trocar a casca dessas telas é o pacote G da Inteligência (ver o relatório do 7.1).
  captain_assistants_responses_index: 'PageLayout nativo do Captain',
  captain_assistants_responses_pending: 'PageLayout nativo do Captain',
  captain_assistants_documents_index: 'PageLayout nativo do Captain',
  captain_assistants_create_index: 'PageLayout nativo do Captain',
  captain_assistants_inboxes_index: 'PageLayout nativo do Captain',
  captain_assistants_settings_index: 'PageLayout nativo do Captain',
  captain_assistants_guidelines_index: 'PageLayout nativo do Captain',
  captain_assistants_guardrails_index: 'PageLayout nativo do Captain',
  captain_assistants_scenarios_index: 'PageLayout nativo do Captain',
  captain_assistants_playground_index: 'PageLayout nativo do Captain',
  captain_assistants_casos_teste_index: 'PageLayout nativo do Captain',
  captain_tools_index: 'PageLayout nativo do Captain',
  // Ferramentas de tela cheia (quadro de fluxo): o título é um campo editável na barra de 52,
  // com voltar, selos e Salvar/Publicar; virar página com moldura é outro desenho.
  captain_automacoes_editor: 'editor de fluxo em tela cheia',
  captain_automacoes_execucao: 'quadro da execução em tela cheia',
};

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

const rotasDoMenu = () =>
  secoesIntranet(true, true, true)
    .flatMap(s => s.grupos)
    .flatMap(g => g.abas)
    .flatMap(a => a.names);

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

  it('toda rota nossa do menu monta a peça (ou está nas exceções, com motivo)', () => {
    const semAPeca = rotas.filter(n => !EXCECOES[n] && !usaAPeca(mapa[n]));
    expect(semAPeca).toEqual([]);
  });

  it('exceção que passou a usar a peça sai da lista', () => {
    const jaMigradas = Object.keys(EXCECOES).filter(
      n => mapa[n] && usaAPeca(mapa[n])
    );
    expect(jaMigradas).toEqual([]);
  });
});
