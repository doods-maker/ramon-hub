<script setup>
// Story das Automações (B2) — prints de aprovação claro/escuro. Sem rede:
// window.axios responde com dados FICTÍCIOS por URL. Fluxo = o do mockup,
// só com passos da B1.
import { provide, reactive } from 'vue';
import { routeLocationKey, routerKey } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import Lista from './Lista.vue';
import Editor from './Editor.vue';
import Execucao from './Execucao.vue';
import RodarFluxo from './RodarFluxo.vue';
import { MODELOS } from './modelos';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const DIA = 86400000;
const atras = ms => new Date(Date.now() - ms).toISOString();
const no = (id, tipo, config, x, y) => ({
  id,
  tipo,
  config,
  posicao: { x, y },
});
const GRAFO = {
  nos: [
    no(
      'n1',
      'gatilho',
      { tipo: 'lead_mudou_etapa', para_etapa_ids: [4] },
      300,
      0
    ),
    no(
      'n2',
      'rascunho_texto',
      { rotulo: 'Boas-vindas', texto: 'Olá, {nome}! Seja bem-vindo(a).' },
      300,
      120
    ),
    no(
      'n3',
      'criar_tarefa',
      { titulo: 'Conferir documentos', tipo: 'document', prazo_dias: 1 },
      300,
      265
    ),
    no('n4', 'esperar', { quantidade: 2, unidade: 'dias' }, 300, 385),
    no(
      'n5',
      'se',
      {
        rotulo: 'Documentos completos?',
        juncao: 'e',
        condicoes: [
          { campo: 'etiquetas', operador: 'contem', valor: 'docs-ok' },
        ],
      },
      300,
      505
    ),
    no('n6', 'mover_etapa', { etapa_id: 5 }, 80, 660),
    no(
      'n7',
      'rascunho_texto',
      {
        rotulo: 'Lembrete dos documentos',
        texto: 'Oi, {nome}! Passando para lembrar dos documentos.',
      },
      520,
      660
    ),
    no(
      'n8',
      'avisar_push',
      { texto: '{nome} ainda deve documentos' },
      520,
      805
    ),
  ],
  setas: [
    { de: 'n1', saida: 's', para: 'n2' },
    { de: 'n2', saida: 's', para: 'n3' },
    { de: 'n3', saida: 's', para: 'n4' },
    { de: 'n4', saida: 's', para: 'n5' },
    { de: 'n5', saida: 'sim', para: 'n6' },
    { de: 'n5', saida: 'nao', para: 'n7' },
    { de: 'n7', saida: 's', para: 'n8' },
  ],
};
const linha = (n, tipo, saida, resumo, h) => ({
  no: n,
  tipo,
  em: atras(h * 3600000),
  saida,
  resumo,
  erro: false,
});
const EXEC = {
  id: 412,
  fluxo_id: 1,
  versao: 3,
  alvo_type: 'Lead',
  alvo_id: 231,
  alvo_nome: 'Maria da Silva',
  lead_id: 231,
  conversation_display_id: 1802,
  status: 'concluida',
  ensaio: false,
  no_atual: null,
  retomar_em: null,
  erro: null,
  created_at: atras(2 * DIA),
  updated_at: atras(0),
  grafo: GRAFO,
  trilha: [
    linha('n1', 'gatilho', 's', 'lead_mudou_etapa', 48),
    linha(
      'n2',
      'rascunho_texto',
      's',
      'rascunho criado: Olá, Maria! Seja bem-vindo(a).',
      48
    ),
    linha('n3', 'criar_tarefa', 's', 'tarefa "Conferir documentos" · Ana', 48),
    linha('n4', 'esperar', 's', 'espera até 04/10 14:31', 48),
    linha('n5', 'se', 'nao', 'não', 1),
    linha(
      'n7',
      'rascunho_texto',
      's',
      'rascunho criado: Oi, Maria! Passando para lembrar dos documentos.',
      1
    ),
    linha('n8', 'avisar_push', 's', 'push: Maria ainda deve documentos', 1),
  ],
};
const FLUXO = {
  id: 1,
  nome: 'Pós-contrato: pedir documentos',
  descricao: null,
  gatilho_tipo: 'lead_mudou_etapa',
  ativo: true,
  limite_dia: 20,
  origem: 'usuario',
  sistema_chave: null,
  modo: 'normal',
  versao: 3,
  editado_em: atras(DIA),
  hoje: 3,
  esperando: 8,
  falharam_24h: 0,
  ultima_em: atras(12 * 60000),
  rascunho: GRAFO,
  versoes: [3, 2, 1].map(n => ({ numero: n, created_at: atras(n * DIA) })),
};
// B3: a aba "Do sistema" e os desenhos abertos vêm dos JSON de verdade
// (db/seeds/ramon/fluxos/sistema); "Hoje" FICTÍCIO, sem contador = "—".
const DESENHOS_SISTEMA = import.meta.glob(
  '../../../../../../../db/seeds/ramon/fluxos/sistema/*.json',
  { eager: true, import: 'default' }
);
const HOJE_SISTEMA = {
  cadencia: 6,
  sla_primeira_resposta: 9,
  lembretes_reuniao: 2,
  eventos_advbox: 4,
  lead_ganho: 1,
  docs_completos: 2,
  contrato_limpo: 1,
  copiloto_noturno: 12,
  chegada_cliente: 0,
  publicar_pecas: 1,
};
// 08/10: o "Abrir o fluxo" da ficha — fluxos FICTÍCIOS no lugar das chaves (a API troca pelos da conta).
const NOMES_FLUXO = {
  reuniao_marcada: 'Reunião marcada',
  reuniao_cancelada: 'Reunião cancelada',
  lembretes_reuniao: 'Lembretes de reunião',
};
const comFluxos = (d, i) =>
  d.ficha && {
    ...d.ficha,
    fluxos: (d.ficha.fluxos || []).map((chave, j) => ({
      id: 300 + i * 3 + j,
      nome: NOMES_FLUXO[chave] || d.nome,
      modo: 'normal',
      ativo: true,
    })),
  };
const SISTEMA = Object.entries(DESENHOS_SISTEMA).map(([arquivo, d], i) => {
  const chave = arquivo.split('/').pop().replace('.json', '');
  const gatilho = d.desenho.nos.find(n => n.tipo === 'gatilho').config;
  return {
    ...FLUXO,
    id: 101 + i,
    nome: d.nome,
    descricao: d.descricao,
    resumo: d.resumo,
    gatilho_tipo: gatilho.tipo,
    gatilho_rotulo: gatilho.rotulo ?? null,
    grupo: d.grupo,
    alcance: d.alcance ?? null,
    fixa: d.fixa === true,
    ficha: comFluxos(d, i),
    ativo: false,
    limite_dia: d.limite_dia ?? null,
    origem: 'sistema',
    sistema_chave: chave,
    versao: null,
    hoje: HOJE_SISTEMA[chave] ?? null,
    esperando: 0,
    falharam_24h: 0,
    ultima_em: null,
    rascunho: d.desenho,
    versoes: [],
  };
});
// P16: o exemplo do mockup (automacoes.html), com nó de 440.
const TEXTO_PEDIR_DOCUMENTOS = `Oi, {nome}! Aqui é da Ramon Antonio Advogados. Recebemos o seu contrato assinado, obrigado pela confiança.

Para começarmos, precisamos destes documentos:
• RG ou CNH
• Comprovante de residência
• CAT, se você tiver
• Laudos e atestados do acidente

Pode mandar foto por aqui mesmo.`;
const MOCKUP = {
  largura_no: 440,
  nos: [
    no('n1', 'gatilho', { tipo: 'contrato_assinado' }, 0, 0),
    no(
      'n2',
      'se',
      {
        juncao: 'e',
        condicoes: [
          { campo: 'etiquetas', operador: 'contem', valor: 'auxilio-acidente' },
        ],
      },
      0,
      156
    ),
    no(
      'n3',
      'rascunho_texto',
      {
        rotulo: 'Pedir documentos do auxílio-acidente',
        texto: TEXTO_PEDIR_DOCUMENTOS,
      },
      0,
      311
    ),
    no(
      'n4',
      'escolha',
      {
        campo: 'origem',
        casos: [
          { chave: 'c1', rotulo: 'anúncio', valores: ['anuncio'] },
          { chave: 'c2', rotulo: 'Indicação', valores: ['indicacao'] },
          { chave: 'c3', rotulo: 'Balcão', valores: ['balcao'] },
        ],
      },
      0,
      508
    ),
    no(
      'n5',
      'acao_chatwoot',
      { acoes: [{ action_name: 'assign_agent', action_params: [41] }] },
      0,
      663
    ),
    no('n6', 'parar', {}, 472, 167),
    no(
      'n7',
      'acao_chatwoot',
      { acoes: [{ action_name: 'assign_agent', action_params: [42] }] },
      472,
      437
    ),
    no('n8', 'mover_etapa', { etapa_id: 7 }, 472, 519),
    no('n9', 'parar', {}, 472, 601),
  ],
  setas: [
    { de: 'n1', saida: 's', para: 'n2' },
    { de: 'n2', saida: 'sim', para: 'n3' },
    { de: 'n2', saida: 'nao', para: 'n6' },
    { de: 'n3', saida: 's', para: 'n4' },
    { de: 'n4', saida: 'c1', para: 'n5' },
    { de: 'n4', saida: 'c2', para: 'n7' },
    { de: 'n4', saida: 'c3', para: 'n8' },
    { de: 'n4', saida: 'outro', para: 'n9' },
  ],
};
const FLUXO_MOCKUP = {
  ...FLUXO,
  id: 21,
  nome: 'Contrato assinado: pedir documentos',
  gatilho_tipo: 'contrato_assinado',
  versao: 3,
  ativo: true,
  limite_dia: 20,
  hoje: 7,
  rascunho: MOCKUP,
};
const ERRO_N5 =
  'n5: Não consegui atribuir: Larissa Prado não está na caixa Comercial.';
const itemTrilha = (n, tipo, h, saida, resumo, erro = false) => ({
  no: n,
  tipo,
  em: `2026-12-04T${h}Z`,
  saida,
  resumo,
  erro,
});
const TRILHA_ERRO = [
  itemTrilha('n1', 'gatilho', '21:20:04', 's', 'contrato_assinado'),
  itemTrilha(
    'n2',
    'se',
    '21:20:04',
    'sim',
    'Tem a etiqueta auxilio-acidente → sim'
  ),
  itemTrilha(
    'n3',
    'rascunho_texto',
    '21:20:05',
    's',
    'Nota RASCUNHO criada na conversa. Ninguém enviou ainda.'
  ),
  itemTrilha(
    'n4',
    'escolha',
    '21:20:05',
    'c1',
    'Origem = anuncio → seguiu pelo eixo.'
  ),
  itemTrilha(
    'n5',
    'acao_chatwoot',
    '21:20:06',
    null,
    `erro: ${ERRO_N5.slice(4)}`,
    true
  ),
];
const TRILHA_OK = [
  itemTrilha('n1', 'gatilho', '18:02:10', 's', 'contrato_assinado'),
  itemTrilha(
    'n2',
    'se',
    '18:02:10',
    'sim',
    'Tem a etiqueta auxilio-acidente → sim'
  ),
  itemTrilha('n3', 'rascunho_texto', '18:02:11', 's', 'Nota RASCUNHO criada.'),
  itemTrilha('n4', 'escolha', '18:02:11', 'c2', 'Origem = indicacao.'),
  itemTrilha(
    'n7',
    'acao_chatwoot',
    '18:02:12',
    's',
    'Atribuída a Camila Rocha.'
  ),
];
const TRILHA_CURTA = [
  itemTrilha('n1', 'gatilho', '13:47:30', 's', 'contrato_assinado'),
  itemTrilha(
    'n2',
    'se',
    '13:47:30',
    'nao',
    'Sem a etiqueta auxilio-acidente → não'
  ),
  itemTrilha('n6', 'parar', '13:47:31', 's', 'Parou.'),
];
const execucao = (id, nome, status, created, trilha) => ({
  ...EXEC,
  id,
  fluxo_id: 21,
  versao: 3,
  alvo_nome: nome,
  status,
  created_at: created,
  grafo: undefined,
  trilha,
});
const EXECUCOES_21 = [
  execucao(4821, 'Gilmar Souza', 'falhou', '2026-12-04T21:20:04Z', TRILHA_ERRO),
  execucao(
    4815,
    'João Batista Vieira',
    'concluida',
    '2026-12-04T18:02:09Z',
    TRILHA_OK
  ),
  execucao(
    4790,
    'Terezinha Luz',
    'concluida',
    '2026-12-03T13:47:29Z',
    TRILHA_CURTA
  ),
  execucao(4766, 'Edson Ramos', 'concluida', '2026-12-02T19:31:02Z', TRILHA_OK),
];
const NOMES_LISTA = [
  ['Contrato assinado: pedir documentos', 'contrato_assinado', 7, 4 * 60000],
  ['Boas-vindas ao lead novo', 'lead_criado', 18, 12 * 60000],
  ['Documento recebido: conferir o checklist', 'documento_recebido', 3, null],
  ['Lead parado 3 dias: avisar o responsável', 'lead_parado', 5, null],
  ['Reunião marcada: lembrete na véspera', 'reuniao_marcada', 4, 3600000],
  ['Lead ganho: passar ao jurídico', 'lead_ganho', 0, null],
  ['Chegada na recepção: avisar a advogada', 'chegada_cliente', 2, 2 * 3600000],
  ['Reunião gravada: gerar a ata', 'reuniao_gravada', 1, 3 * 3600000],
  ['Contrato recusado: avisar o closer', 'contrato_recusado', 0, 25 * 3600000],
  ['Resumo do dia às 18h', 'relogio', 0, 26 * 3600000],
  [
    'Lead perdido: perguntar o motivo',
    'lead_perdido',
    0,
    '2026-11-28T14:10:00',
  ],
  [
    'Conversa resolvida: pedir avaliação',
    'conversa_resolvida',
    0,
    '2026-11-15T11:32:00',
  ],
];
// versão de cada linha, na ordem do mockup (null = nunca publicado)
const VERSOES_LISTA = [3, 6, 2, 1, 4, null, 2, 3, 1, 2, 1, 2];
const hojeAs = (h, m) =>
  new Date(new Date().setHours(h, m, 0, 0)).toISOString();
const ultimaLista = u => {
  if (u === null) return null;
  return typeof u === 'string' ? new Date(u).toISOString() : atras(u);
};
const LISTA_MOCKUP = NOMES_LISTA.map(([nome, gatilho, hoje, u], i) => ({
  ...FLUXO,
  id: 21 + i,
  nome,
  gatilho_tipo: gatilho,
  hoje,
  versao: VERSOES_LISTA[i],
  ativo: !['lead_ganho', 'lead_perdido', 'conversa_resolvida'].includes(
    gatilho
  ),
  falharam_24h: gatilho === 'documento_recebido' ? 1 : 0,
  esperando: 0,
  // "Documento recebido": hoje 09:40; "Lead parado": hoje 08:00 (a rotina das 8h)
  ultima_em:
    {
      documento_recebido: hojeAs(9, 40),
      lead_parado: hojeAs(8, 0),
    }[gatilho] ?? ultimaLista(u),
}));
const API = {
  ramon_fluxos: {
    payload: [
      FLUXO,
      {
        ...FLUXO,
        id: 2,
        nome: 'Fora do horário',
        gatilho_tipo: 'mensagem_recebida',
        versao: 2,
        limite_dia: 50,
        hoje: 14,
        esperando: 0,
        ultima_em: atras(4 * 60000),
      },
      {
        ...FLUXO,
        id: 3,
        nome: 'Lead ganho',
        gatilho_tipo: 'lead_ganho',
        versao: 1,
        limite_dia: null,
        hoje: 1,
        esperando: 0,
        falharam_24h: 1,
        ultima_em: atras(3600000),
      },
      {
        ...FLUXO,
        id: 4,
        nome: 'Rodar na mão: pedir documentos',
        gatilho_tipo: null,
        versao: null,
        ativo: false,
        hoje: 0,
        esperando: 0,
        ultima_em: null,
      },
      ...SISTEMA,
    ],
    resumo: { ligados: 3, total: 4, hoje: 18, esperando: 8, falharam_24h: 1 },
  },
  'ramon_fluxos/1': FLUXO,
  ...Object.fromEntries(SISTEMA.map(f => [`ramon_fluxos/${f.id}`, f])),
  'ramon_fluxos/1/execucoes': {
    payload: [
      { ...EXEC, grafo: undefined },
      {
        ...EXEC,
        id: 411,
        ensaio: true,
        alvo_nome: 'João Pereira',
        created_at: atras(3 * DIA),
      },
    ],
  },
  'ramon_fluxos/1/execucoes/412': EXEC,
  'ramon_fluxos/21': FLUXO_MOCKUP,
  'ramon_fluxos/21/execucoes': { payload: EXECUCOES_21 },
  'ramon_fluxos/21/execucoes/4821': {
    ...EXECUCOES_21[0],
    lead_id: 2318,
    conversation_display_id: 1802,
    updated_at: '2026-12-04T21:20:06Z',
    erro: ERRO_N5,
    grafo: MOCKUP,
  },
  // B2b: opções do passo ADVBOX e assistentes/skills do Captain
  'ramon_fluxos/opcoes_advbox': {
    usuarios: [
      { id: 11, nome: 'Ana Souza' },
      { id: 12, nome: 'Carlos Lima' },
    ],
    tipos_tarefa: [
      { id: 21, nome: 'Conferir documentos' },
      { id: 22, nome: 'Protocolar requerimento' },
    ],
  },
  'captain/assistants': {
    payload: [
      { id: 1, name: 'Assistente Previdenciário' },
      { id: 2, name: 'Assistente Trabalhista' },
    ],
  },
  'captain/assistants/1/scenarios': {
    payload: [
      { id: 31, title: 'Resumir documentos recebidos' },
      { id: 32, title: 'Montar checklist do caso' },
    ],
  },
};
const responder = async url => ({
  data: API[url.replace(/^\/api\/v1\/(accounts\/\d+\/)?/, '')] ?? {
    payload: [],
  },
});
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const rota = reactive({
  name: 'captain_automacoes_index',
  params: { accountId: 1, fluxoId: '1', execId: '412' },
  query: {},
});
provide(routeLocationKey, rota);
provide(routerKey, {
  push: () => {},
  replace: () => {},
  resolve: () => ({ href: '#' }),
  currentRoute: { value: rota },
});

const store = useStore();
store.registerModule('route', { state: { params: { accountId: 1 } } });
store.commit(types.SET_CURRENT_USER, {
  id: 1,
  name: 'Eduardo Schlata',
  ui_settings: {},
  accounts: [
    { id: 1, role: 'administrator', permissions: ['administrator', 'agent'] },
  ],
});
// módulos namespaced: leadConfig, agents, theses, inboxes (store/modules/*)
store.commit(`leadConfig/${types.SET_LEAD_CONFIG}`, {
  stages: [
    { id: 4, name: 'Contrato assinado', position: 4 },
    { id: 5, name: 'Documentação OK', position: 5 },
    { id: 7, name: 'Documentos', position: 7 },
  ],
});
store.commit(`inboxes/${types.SET_INBOXES}`, [
  { id: 7, name: 'WhatsApp Escritório', channel_type: 'Channel::Whatsapp' },
  { id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' },
  { id: 2, name: 'Escritório', channel_type: 'Channel::Whatsapp' },
]);
store.commit(`labels/${types.SET_LABELS}`, [
  { id: 1, title: 'auxilio-acidente', color: '#EA580C' },
]);
store.commit(`agents/${types.SET_AGENTS}`, [
  { id: 1, name: 'Ana Souza', confirmed: true },
  { id: 41, name: 'Larissa Prado', confirmed: true },
  { id: 42, name: 'Camila Rocha', confirmed: true },
]);
store.commit(`theses/${types.SET_THESES}`, [
  { id: 1, name: 'Auxílio-acidente', position: 0 },
]);

// o Editor ignora ?no=, então o passo abre por clique no nó do quadro
const clicaNoNo = id =>
  setTimeout(
    () =>
      document.querySelector(`.vue-flow__node[data-id="${id}"] > *`)?.click(),
    3000
  );
// Cada Variant começa do zero: o estado do módulo (rota, FLUXO, API) não vaza de uma para outra.
const INICIAL = {
  rota: { params: { ...rota.params }, query: { ...rota.query } },
  fluxo: structuredClone(FLUXO),
  lista: API.ramon_fluxos,
  fluxo21: API['ramon_fluxos/21'],
};
const parte = fn => () => {
  Object.assign(rota, {
    params: { ...INICIAL.rota.params },
    query: { ...INICIAL.rota.query },
  });
  Object.assign(FLUXO, structuredClone(INICIAL.fluxo));
  API.ramon_fluxos = INICIAL.lista;
  API['ramon_fluxos/21'] = INICIAL.fluxo21;
  return fn?.();
};
const comNo = id => () => {
  rota.query = { no: id };
};
// B2b: o editor abre com o modelo Pós-contrato; `ajusta` troca o que cada tela mostra
const posContrato = ajusta => () => {
  const g = structuredClone(
    MODELOS.find(m => m.chave === 'pos_contrato').desenho
  );
  const passo = id => g.nos.find(n => n.id === id);
  ajusta?.(passo);
  FLUXO.rascunho = g;
};
const trocaPasso = (id, tipo, config) => passo => {
  Object.assign(passo(id), { tipo, config });
};
const abrePasso = (id, ajusta) => () => {
  posContrato(ajusta)();
  clicaNoNo(id);
};
const clicarEm = texto => () =>
  setTimeout(
    () =>
      [...document.querySelectorAll('button')]
        .find(b => b.textContent.includes(texto))
        ?.click(),
    2000
  );
const rolarPaleta = () =>
  setTimeout(() => {
    const p = document.querySelector('[data-testid="fluxo-paleta"]');
    if (p) p.scrollTop = p.scrollHeight;
  }, 3000);
const paletaAoFim = () => {
  posContrato()();
  clicarEm('Adicionar passo')();
  rolarPaleta();
};
// B3: a lista abre na aba "Do sistema" (como na volta do desenho do sistema)
const abaSistema = () => {
  rota.query = { aba: 'sistema' };
};
// B3: o editor abre um desenho do sistema (só leitura + "Como roda hoje")
const abreSistema = chave => () => {
  rota.params.fluxoId = String(SISTEMA.find(f => f.sistema_chave === chave).id);
};
// B3: "Rodar fluxo…" lista só fluxos manuais, ligados e publicados
const rodarFluxo = () => {
  API.ramon_fluxos = {
    payload: [
      { ...FLUXO, id: 5, nome: 'Pedir documentos', gatilho_tipo: 'manual' },
      { ...FLUXO, id: 6, nome: 'Reativar lead parado', gatilho_tipo: 'manual' },
    ],
  };
};

// P16: Variants do mockup (sub-rotas de automacoes.html), fluxo 21.
const resumoLista = {
  ligados: 9,
  total: 12,
  hoje: 40,
  esperando: 6,
  falharam_24h: 1,
};
const fluxo21 = (extra, ajusta, clicaNo) => () => {
  const rascunho = structuredClone(MOCKUP);
  ajusta?.(rascunho);
  API['ramon_fluxos/21'] = { ...FLUXO_MOCKUP, rascunho, ...extra };
  rota.params.fluxoId = '21';
  if (clicaNo) clicaNoNo(clicaNo);
};
const comErro = g => {
  Object.assign(
    g.nos.find(n => n.id === 'n5'),
    { tipo: 'mover_etapa', config: {} }
  );
};
const ERRO = { versao: null, ativo: false };
const NOME_LONGO =
  'Contrato assinado: pedir documentos do auxílio-acidente e avisar a advogada responsável';
const listaMockup = () => {
  API.ramon_fluxos = { payload: LISTA_MOCKUP, resumo: resumoLista };
};
const executada = () => {
  rota.params.fluxoId = '21';
  rota.params.execId = '4821';
};
</script>

<template>
  <Story title="Captain/Automações" :layout="{ type: 'single', iframe: true }">
    <Variant title="lista" :init-state="parte(listaMockup)">
      <div class="h-screen"><Lista /></div>
    </Variant>
    <Variant title="automacoes" :init-state="parte(fluxo21({}, null, 'n3'))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="erro" :init-state="parte(fluxo21(ERRO, comErro, 'n5'))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="desligada" :init-state="parte(fluxo21({ ativo: false }))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="executada" :init-state="parte(executada)">
      <div class="h-screen"><Execucao /></div>
    </Variant>
    <Variant title="limite-quando" :init-state="parte(fluxo21({}, null, 'n1'))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="nome-longo"
      :init-state="parte(fluxo21({ ...ERRO, nome: NOME_LONGO }, comErro))"
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="Lista" :init-state="parte()">
      <div class="h-screen"><Lista /></div>
    </Variant>
    <Variant title="Novo" :init-state="parte(clicarEm('Novo fluxo'))">
      <div class="h-screen"><Lista /></div>
    </Variant>
    <Variant title="Editor" :init-state="parte(comNo('n7'))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="Paleta" :init-state="parte(clicarEm('Adicionar passo'))">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="PosContrato" :init-state="parte(posContrato())">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="AntigoAlto"
      :init-state="
        parte(() => {
          posContrato(passo => {
            passo('n2').config.texto = '';
          })();
          Object.assign(FLUXO, { versao: null, ativo: false });
          clicarEm('Publicar')();
        })
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="PaletaB2b" :init-state="parte(paletaAoFim)">
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="PainelIa"
      :init-state="
        parte(
          abrePasso(
            'n6',
            trocaPasso('n6', 'rascunho_ia', {
              rotulo: 'Lembrete dos documentos',
              instrucao:
                'Lembre {nome}, com gentileza, dos documentos que ainda faltam. Não prometa resultado nem prazo.',
            })
          )
        )
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="PainelSkill"
      :init-state="
        parte(
          abrePasso(
            'n6',
            trocaPasso('n6', 'rodar_skill', {
              rotulo: 'Resumir documentos',
              assistente_id: 1,
              skill_id: 31,
              instrucao: 'Resuma os documentos que {nome} enviou.',
            })
          )
        )
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="PainelAdvbox"
      :init-state="
        parte(
          abrePasso(
            'n3',
            trocaPasso('n3', 'advbox', {
              rotulo: 'Tarefa no ADVBOX',
              acao: 'tarefa',
              tipo_tarefa_id: 21,
              responsavel_id: 11,
              prazo_dias: 2,
              descricao: 'Conferir os documentos enviados por {nome}.',
            })
          )
        )
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="PainelWebhook"
      :init-state="
        parte(
          abrePasso(
            'n7',
            trocaPasso('n7', 'webhook', {
              rotulo: 'Avisar o n8n',
              url: 'https://n8n.exemplo.com.br/webhook/pos-contrato',
            })
          )
        )
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="GatilhoRelogio"
      :init-state="
        parte(
          abrePasso(
            'n1',
            trocaPasso('n1', 'gatilho', {
              tipo: 'lead_parado',
              dias: 3,
              hora: '11:00',
            })
          )
        )
      "
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="DoSistema" :init-state="parte(abaSistema)">
      <div class="h-screen"><Lista /></div>
    </Variant>
    <Variant
      title="SistemaLembretes"
      :init-state="parte(abreSistema('lembretes_reuniao'))"
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      title="SistemaAvisos"
      :init-state="parte(abreSistema('avisos_painel'))"
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant
      v-for="f in SISTEMA"
      :key="f.sistema_chave"
      :title="`Ficha ${f.sistema_chave}`"
      :init-state="parte(abreSistema(f.sistema_chave))"
    >
      <div class="h-screen"><Editor /></div>
    </Variant>
    <Variant title="RodarFluxo" :init-state="parte(rodarFluxo)">
      <RodarFluxo :alvo="{ lead_id: 231 }" />
    </Variant>
    <Variant title="Execucao" :init-state="parte()">
      <div class="h-screen"><Execucao /></div>
    </Variant>
  </Story>
</template>
