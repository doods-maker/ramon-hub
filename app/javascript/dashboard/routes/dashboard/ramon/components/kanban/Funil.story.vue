<script setup>
// Story do Funil (aprovação visual por print, claro/escuro). Sem rede:
// window.axios responde com dados de exemplo por URL. Estados internos do
// board (painel de filtros, menus) abrem por clique depois de montar.
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import KanbanBoard from './KanbanBoard.vue';
import WonValueModal from './WonValueModal.vue';
import LostReasonModal from './LostReasonModal.vue';
import NewLeadModal from './NewLeadModal.vue';
import RemoveStageModal from './RemoveStageModal.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

// Router de memória do showcase: a fila aberta mora em ?fila=.
const router = useRouter();

const DIA = 86400000;
const diasAtras = n => new Date(Date.now() - n * DIA).toISOString();
const emMin = n => new Date(Date.now() + n * 60000).toISOString();
const emDiasAs = (n, h) => {
  const d = new Date(Date.now() + n * DIA);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

// Quadro do mockup funil.html (hoje = 06/12): 9 etapas do Desenho 2 e 22 leads.
const STAGES = [
  {
    id: 1,
    name: 'Novo',
    label: 'fase-novo',
    color: '#737373',
    position: 1,
    probability: 10,
  },
  {
    id: 2,
    name: 'Qualificação',
    // etapa das automações (quiz/LP): o menu trava "Remover etapa"
    label: 'fase-qualificacao',
    automacao: true,
    color: '#0ea5e9',
    position: 2,
    probability: 25,
    stalled_after_days: 3,
  },
  {
    id: 3,
    name: 'Proposta',
    label: 'fase-negociacao',
    color: '#f59e0b',
    position: 3,
    probability: 50,
  },
  {
    id: 4,
    name: 'Assinatura',
    label: 'fase-assinatura',
    color: '#8b5cf6',
    position: 4,
    probability: 75,
  },
  {
    id: 5,
    name: 'Última chance',
    label: 'fase-ultima-chance',
    color: '#f97316',
    position: 5,
    probability: 30,
  },
  {
    id: 6,
    name: 'Fechado',
    label: 'fase-fechado',
    color: '#14b8a6',
    position: 6,
    probability: 100,
    is_won: true,
  },
  {
    id: 7,
    name: 'Documentos',
    label: 'fase-documentos',
    color: '#d946ef',
    position: 7,
    probability: 100,
    is_won: true,
  },
  {
    id: 8,
    name: 'Jurídico',
    label: 'fase-juridico',
    color: '#0f766e',
    position: 8,
    probability: 100,
    is_won: true,
  },
  {
    id: 9,
    name: 'Perdido',
    color: '#e5484d',
    position: 9,
    probability: 0,
    is_lost: true,
  },
];

const PESSOAS = {
  'Larissa Prado': { sdr_id: 2, sdr_name: 'Larissa Prado' },
  'Bruno Teixeira': { closer_id: 3, closer_name: 'Bruno Teixeira' },
  // Eduardo e Camila entram como SDR no dado: o Closer sem reunião acenderia o
  // sinal de apoio, que o mockup só mostra em Luciana e Terezinha. O avatar é o mesmo.
  'Eduardo Schlata': { sdr_id: 1, sdr_name: 'Eduardo Schlata' },
  'Camila Duarte': { sdr_id: 4, sdr_name: 'Camila Duarte' },
};
// Próximo passo relativo a hoje: `dias` negativo = atrasado.
const passo = (title, dias, extra = {}) => ({
  next_task_title: title,
  next_task_due_at: emDiasAs(dias, 9),
  ...extra,
});
const SEM_PASSO = { open_tasks_count: 0 };
const hojeMenos = anos =>
  new Date(Date.now() - anos * 365 * DIA).toISOString().slice(0, 10);

// [etapa, nome, "tese · cidade", valor, dias na etapa, responsável, próximo passo, extras]
const LINHAS = [
  [
    1,
    'Cleber Machado',
    'Auxílio-acidente · Joinville',
    null,
    0,
    'IA',
    SEM_PASSO,
    { sla: { due_at: emMin(12), minutes: 60 } },
  ],
  [
    1,
    'Jéssica Kowalski',
    'Isenção de IR · Blumenau',
    4800,
    1,
    'IA',
    passo('Ligar', 2),
  ],
  [
    1,
    'Marli de Souza',
    'BPC/LOAS · mãe 68 anos',
    null,
    2,
    'Larissa Prado',
    passo('Retomar', 3),
  ],
  [
    1,
    'Osmar Fernandes',
    'Auxílio-doença · Tubarão',
    null,
    3,
    'IA',
    passo('Retomar', -1),
    { priority: 'urgent', sla: { due_at: emMin(-125), minutes: 60 } },
  ],
  [
    2,
    'Rosana Becker',
    'Auxílio-acidente · Joinville',
    7200,
    2,
    'Larissa Prado',
    passo('Retomar', 3),
    {
      priority: 'high',
      docs_total: 5,
      docs_received: 2,
      follow_up_count: 2,
      follow_up_last_at: diasAtras(2),
    },
  ],
  [
    2,
    'Adriano Klein',
    'Isenção de IR · Blumenau',
    4800,
    3,
    'Larissa Prado',
    passo('Pedir laudo', 2),
  ],
  [
    2,
    'Patrícia Hoffmann',
    'Aposentadoria · Tubarão',
    6000,
    0,
    'IA',
    SEM_PASSO,
    { funil_acao: { id: 1, texto: 'moveu para Qualificação' } },
  ],
  [
    2,
    'Valdir Pereira',
    'Trabalhista · Itajaí',
    null,
    6,
    'IA',
    passo('Retomar', -2),
    { stalled: true },
  ],
  [
    3,
    'Gilmar Schmitt',
    'Trabalhista · Joinville',
    9600,
    1,
    'Eduardo Schlata',
    passo('Enviar proposta', 2),
    {
      follow_up_count: 1,
      follow_up_last_at: diasAtras(1),
      reuniao_registrada_em: diasAtras(1),
    },
  ],
  [
    3,
    'Sérgio Wagner',
    'Isenção de IR · Joinville',
    4800,
    2,
    'Bruno Teixeira',
    passo('Reunião', 4, {
      next_task_kind: 'meeting',
      next_task_due_at: emDiasAs(4, 14),
    }),
  ],
  [
    3,
    'Denise Rocha',
    'BPC/LOAS · Tubarão',
    6000,
    5,
    'Larissa Prado',
    passo('Retomar', 4),
  ],
  [
    3,
    'Rafael Medeiros',
    'Trabalhista · Tubarão',
    12000,
    5,
    'IA',
    passo('Retomar', 1),
  ],
  [
    4,
    'Ivone Bittencourt',
    'Auxílio-acidente · Blumenau',
    7200,
    3,
    'IA',
    { next_task_title: 'Assinatura no ZapSign' },
    { zapsign_status: 'pending' },
  ],
  [
    4,
    'Luciana Back',
    'Auxílio-acidente · Itajaí',
    7200,
    2,
    'Bruno Teixeira',
    passo('Ajudar com RG/CNH', 3),
  ],
  [
    5,
    'Marcos Hoffmann',
    'Isenção de IR · Blumenau',
    null,
    6,
    'Eduardo Schlata',
    passo('Retomar', -4),
    { dcb_em: hojeMenos(6), benefit_monthly_value: 1412 },
  ],
  [
    5,
    'Neusa Kuhn',
    'Aposentadoria · Itajaí',
    6000,
    8,
    'IA',
    passo('Retomar', 3),
  ],
  [
    6,
    'Edson Ramos',
    'Auxílio-acidente · Joinville',
    7200,
    1,
    'Eduardo Schlata',
    passo('Boas-vindas', 2),
    { zapsign_status: 'signed', zapsign_assinado_em: diasAtras(1) },
  ],
  [
    6,
    'Cláudia Martins',
    'BPC/LOAS · Tubarão',
    6000,
    2,
    'Eduardo Schlata',
    SEM_PASSO,
  ],
  [
    7,
    'João Batista Vieira',
    'Auxílio-acidente · Itajaí',
    7200,
    3,
    'IA',
    passo('Cobrar laudo', 3),
    { docs_total: 6, docs_received: 3 },
  ],
  [
    7,
    'Terezinha Luz',
    'Isenção de IR · Blumenau',
    4800,
    4,
    'Bruno Teixeira',
    passo('Senha gov.br', 2),
    { docs_total: 5, docs_received: 4 },
  ],
  [
    8,
    'Antônio Carlos Bez',
    'Trabalhista · Tubarão',
    9600,
    2,
    'Camila Duarte',
    passo('Protocolar', 5),
  ],
  [
    9,
    'Roberto Furtado',
    'Auxílio-doença · Joinville',
    null,
    3,
    'IA',
    SEM_PASSO,
    { lost_reason: 'Fechou com outro escritório', lost_at: diasAtras(3) },
  ],
];

const base = {
  open_tasks_count: 1,
  channel: 'whatsapp',
  source: 'Meta Ads',
  stage_entered_at: diasAtras(1),
  created_at: diasAtras(10),
};

const posicaoNaEtapa = {};
const LEADS = LINHAS.map(
  ([etapa, name, tese, value, dias, quem, proximo, extra], i) => {
    posicaoNaEtapa[etapa] = (posicaoNaEtapa[etapa] || 0) + 1;
    return {
      ...base,
      id: i + 1,
      name,
      lead_stage_id: etapa,
      position: posicaoNaEtapa[etapa],
      value,
      thesis_id: 1 + (i % 4),
      thesis_name: tese.split(' · ')[0],
      conversation_id: 101 + i,
      contact_phone: '+55 48 99000-01' + String(10 + i),
      stage_entered_at: diasAtras(dias),
      ...PESSOAS[quem],
      ...proximo,
      ...extra,
    };
  }
);

// Quadro do P14 (etapa Assinatura): ids 21-31, nomes fictícios do mockup.
// STAGES_HOJE = banco de hoje (Negociação, sem Assinatura); STAGES_E2 = depois do E1 e do E2.
const STAGES_HOJE = [
  {
    id: 21,
    name: 'Novo',
    label: 'fase-novo',
    color: '#6b7280',
    position: 0,
    probability: 10,
    stalled_after_days: 2,
  },
  {
    id: 22,
    name: 'Qualificação',
    label: 'fase-qualificacao',
    color: '#3b82f6',
    position: 1,
    probability: 20,
    stalled_after_days: 3,
    automacao: true,
  },
  {
    id: 23,
    name: 'Reunião agendada',
    label: 'fase-reuniao-agendada',
    color: '#8b5cf6',
    position: 2,
    probability: 40,
    automacao: true,
  },
  {
    id: 24,
    name: 'Reunião realizada',
    label: 'fase-reuniao-realizada',
    color: '#06b6d4',
    position: 3,
    probability: 60,
    stalled_after_days: 5,
    automacao: true,
  },
  {
    id: 25,
    name: 'Negociação',
    label: 'fase-negociacao',
    color: '#f59e0b',
    position: 4,
    probability: 75,
    stalled_after_days: 5,
  },
  {
    id: 27,
    name: 'Última chance',
    label: 'fase-ultima-chance',
    color: '#ef4444',
    position: 5,
    probability: 50,
    stalled_after_days: 7,
  },
  {
    id: 28,
    name: 'Fechado',
    label: 'fase-fechado',
    color: '#22c55e',
    position: 6,
    probability: 100,
    is_won: true,
  },
  {
    id: 29,
    name: 'Documentos',
    label: 'fase-documentos',
    color: '#14b8a6',
    position: 7,
    probability: 100,
    is_won: true,
  },
  {
    id: 30,
    name: 'Jurídico',
    label: 'fase-juridico',
    color: '#0ea5e9',
    position: 8,
    probability: 100,
    is_won: true,
  },
  {
    id: 31,
    name: 'Perdido',
    label: 'fase-perdido',
    color: '#71717a',
    position: 9,
    probability: 0,
    is_lost: true,
  },
];

const STAGES_E2 = [
  {
    id: 21,
    name: 'Novo',
    label: 'fase-novo',
    color: '#737373',
    position: 1,
    probability: 10,
  },
  {
    id: 22,
    name: 'Qualificação',
    label: 'fase-qualificacao',
    color: '#0ea5e9',
    position: 2,
    probability: 25,
    automacao: true,
  },
  {
    id: 23,
    name: 'Reunião agendada',
    label: 'fase-reuniao-agendada',
    color: '#6366f1',
    position: 3,
    probability: 40,
    automacao: true,
  },
  {
    id: 24,
    name: 'Reunião realizada',
    label: 'fase-reuniao-realizada',
    color: '#6366f1',
    position: 4,
    probability: 60,
    automacao: true,
  },
  {
    id: 25,
    name: 'Proposta',
    label: 'fase-negociacao',
    color: '#f59e0b',
    position: 5,
    probability: 75,
  },
  {
    id: 26,
    name: 'Assinatura',
    label: 'fase-assinatura',
    color: '#8b5cf6',
    position: 6,
    probability: 75,
  },
  {
    id: 27,
    name: 'Última chance',
    label: 'fase-ultima-chance',
    color: '#f97316',
    position: 7,
    probability: 50,
  },
  {
    id: 28,
    name: 'Fechado',
    label: 'fase-fechado',
    color: '#14b8a6',
    position: 8,
    probability: 100,
    is_won: true,
  },
  {
    id: 29,
    name: 'Documentos',
    label: 'fase-documentos',
    color: '#d946ef',
    position: 9,
    probability: 100,
    is_won: true,
  },
  {
    id: 30,
    name: 'Jurídico',
    label: 'fase-juridico',
    color: '#0f766e',
    position: 10,
    probability: 100,
    is_won: true,
  },
  {
    id: 31,
    name: 'Perdido',
    label: 'fase-perdido',
    color: '#e5484d',
    position: 11,
    probability: 0,
    is_lost: true,
  },
];

// Depois do E3: sem as duas etapas Reunião (os leads de LEADS_ETAPAS já
// estão em Qualificação/Proposta, onde o StageMergeJob os deixaria).
const STAGES_E3 = STAGES_E2.filter(
  e => !['fase-reuniao-agendada', 'fase-reuniao-realizada'].includes(e.label)
).map((e, i) => ({ ...e, position: i + 1 }));

const LEADS_ETAPAS = [
  {
    ...base,
    id: 41,
    name: 'Cleber Machado',
    lead_stage_id: 21,
    position: 1,
    value: null,
    thesis_id: 2,
    thesis_name: 'BPC/LOAS',
  },
  {
    ...base,
    id: 42,
    name: 'Rosana Becker',
    lead_stage_id: 22,
    position: 1,
    value: null,
    thesis_id: 3,
    thesis_name: 'Auxílio-acidente',
  },
  {
    ...base,
    id: 43,
    name: 'Gilmar Schmitt',
    lead_stage_id: 25,
    position: 1,
    value: 9600,
    thesis_id: 4,
    thesis_name: 'Trabalhista · Joinville',
  },
  {
    ...base,
    id: 44,
    name: 'Sérgio Wagner',
    lead_stage_id: 25,
    position: 2,
    value: 4800,
    thesis_id: 5,
    thesis_name: 'Isenção de IR · Joinville',
  },
  {
    ...base,
    id: 45,
    name: 'Denise Rocha',
    lead_stage_id: 25,
    position: 3,
    value: 6000,
    thesis_id: 2,
    thesis_name: 'BPC/LOAS · Tubarão',
  },
  {
    ...base,
    id: 46,
    name: 'Rafael Medeiros',
    lead_stage_id: 25,
    position: 4,
    value: 12000,
    thesis_id: 4,
    thesis_name: 'Trabalhista · Tubarão',
  },
  {
    ...base,
    id: 47,
    name: 'Ivone Bittencourt',
    lead_stage_id: 26,
    position: 1,
    value: 7200,
    thesis_id: 3,
    thesis_name: 'Auxílio-acidente · Blumenau',
  },
  {
    ...base,
    id: 48,
    name: 'Luciana Back',
    lead_stage_id: 26,
    position: 2,
    value: 7200,
    thesis_id: 3,
    thesis_name: 'Auxílio-acidente · Itajaí',
  },
];

const CONVERSAO_ETAPAS = [
  { stage_id: 21, entered: 40, rate: 62 },
  { stage_id: 22, entered: 30, rate: 48 },
  { stage_id: 25, entered: 20, rate: 58 },
  { stage_id: 26, entered: 12, rate: 72 },
  { stage_id: 27, entered: 6, rate: 30 },
  { stage_id: 28, entered: 9, rate: 95 },
  { stage_id: 29, entered: 8, rate: 88 },
];

// Filas do Funil: casos fictícios, na ordem em que o servidor devolve.
const FILAS = {
  prescrevendo: [
    {
      ...base,
      id: 61,
      name: 'Sebastião Exemplo',
      lead_stage_id: 2,
      thesis_id: 3,
      thesis_name: 'Auxílio-acidente',
      dcb_em: hojeMenos(5.5),
      benefit_monthly_value: 1412,
    },
    {
      ...base,
      id: 62,
      name: 'Terezinha Exemplo',
      lead_stage_id: 6,
      thesis_id: 3,
      thesis_name: 'Auxílio-acidente',
      dcb_em: hojeMenos(4.9),
      benefit_monthly_value: 1830,
    },
  ],
  falta_documento: [
    {
      ...base,
      id: 63,
      name: 'Osmar Exemplo',
      lead_stage_id: 6,
      docs_received: 0,
      docs_total: 0,
    },
    {
      ...base,
      id: 64,
      name: 'Ivone Exemplo',
      lead_stage_id: 6,
      thesis_id: 3,
      thesis_name: 'Auxílio-acidente',
      docs_received: 2,
      docs_total: 6,
      apto_situacao: 'devolvido',
      apto_dias_restantes: null,
      devolvido_motivo: 'Falta o laudo',
    },
  ],
};
const PARA_VALIDAR = [-2, 0, 3].map((dias, i) => ({
  id: 71 + i,
  name: ['Valdir Exemplo', 'Marlene Exemplo', 'Jair Exemplo'][i],
  tese: 'Auxílio-acidente',
  won_at: diasAtras(7 - i),
  validador_id: 2,
  advbox_lawsuit_url: null,
  apto_situacao: 'aguardando',
  apto_prazo: emDiasAs(dias, 18),
  apto_dias_restantes: dias,
  assinatura_conferida: i !== 1,
}));

const API = {
  ramon_filas: {
    prescrevendo: {
      total: FILAS.prescrevendo.length,
      mensal_prescrevendo: 1412,
      mensal_em_risco: 1830,
      contatos_resgate: 2,
    },
    falta_documento: { total: FILAS.falta_documento.length },
    para_validar: { total: PARA_VALIDAR.length, visivel: true },
  },
  lead_aptos: PARA_VALIDAR,
  lead_config: {
    stages: STAGES,
    channels: [
      { key: 'whatsapp', label: 'WhatsApp' },
      { key: 'instagram', label: 'Instagram' },
    ],
    sources: ['Meta Ads', 'Google', 'Indicação', 'Site'],
    lost_reasons: [
      { id: 1, name: 'Sem qualidade de segurado' },
      { id: 2, name: 'Fechou com outro escritório' },
    ],
  },
  leads: { payload: LEADS },
  agents: [
    { id: 1, name: 'Eduardo Schlata' },
    { id: 2, name: 'Larissa Prado' },
    { id: 3, name: 'Bruno Teixeira' },
    { id: 4, name: 'Camila Duarte' },
  ],
  ramon_dashboard: {
    // só das etapas abertas (entered > 0); a soma de `funnel` é 22
    conversion: [
      { stage_id: 1, entered: 40, rate: 62 },
      { stage_id: 2, entered: 30, rate: 48 },
      { stage_id: 3, entered: 20, rate: 58 },
      { stage_id: 4, entered: 12, rate: 72 },
      { stage_id: 5, entered: 6, rate: 30 },
    ],
    funnel: STAGES.map(e => ({
      stage_id: e.id,
      name: e.name,
      count: LEADS.filter(l => l.lead_stage_id === e.id).length,
    })),
  },
  'leads/4': {
    ...LEADS[3],
    custom_attributes: { doc_status: {}, qualificacao_status: {} },
  },
  'leads/4/tasks': { payload: [] },
  'leads/4/notes': { payload: [] },
  'leads/4/activities': { payload: [] },
};

// Espelha a janela do index (Ramon::LeadRadar.closed_window): fechados só dos
// últimos 90 dias, salvo closed_all.
const fechadoRecente = lead => {
  const fechadoEm = lead.won_at || lead.lost_at;
  return !fechadoEm || Date.now() - new Date(fechadoEm) <= 90 * DIA;
};
const responder = async (url, config = {}) => {
  const path = url.replace(/^\/api\/v1\/(accounts\/\d+\/)?/, '');
  if (path === 'leads' && config.params?.fila)
    return { data: { payload: FILAS[config.params.fila] ?? [] } };
  if (path === 'leads' && config.params?.q) return { data: { payload: [] } };
  if (path === 'leads' && !config.params?.closed_all)
    return { data: { payload: LEADS.filter(fechadoRecente) } };
  return { data: API[path] ?? {} };
};
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const store = useStore();
// O papel (getCurrentRole) lê a conta da rota, que no showcase não tem conta (null).
const contaCom = role => [{ id: store.getters.getCurrentAccountId, role }];
store.commit(types.SET_CURRENT_USER, {
  id: 1,
  ui_settings: {
    ramon_lead_boards: [
      ['Auxílio-acidente', '#2563eb', {}],
      ['Isenção de IR', '#0ea5e9', {}],
      ['Trabalhista', '#f59e0b', { agentId: 3, q: 'Kowalski' }],
      ['BPC/LOAS', '#8b5cf6', {}],
    ].map(([name, color, filters], i) => ({
      id: i + 1,
      name,
      color,
      filters,
      collapsed: [],
      view: 'columns',
      groupBy: 'thesis',
    })),
  },
  accounts: contaCom('administrator'),
});
store.dispatch('leadConfig/get');
store.dispatch('ramonDashboard/fetch');

// Banco original da story; as Variants de etapas trocam e o estado() restaura (Histoire não mistura Variants).
const ORIGINAL = {
  stages: API.lead_config.stages,
  conversion: API.ramon_dashboard.conversion,
  leads: [...LEADS],
};
const restaurarFunil = () => {
  API.lead_config.stages = ORIGINAL.stages;
  API.ramon_dashboard.conversion = ORIGINAL.conversion;
  LEADS.splice(0, LEADS.length, ...ORIGINAL.leads);
};
// Estado salvo por variante: visualização, filtros, quadro ativo, colapso.
const estado = ({
  view = 'columns',
  groupBy = 'thesis',
  filtros = {},
  quadro = null,
  fila,
} = {}) => {
  router.replace({ query: { fila } });
  restaurarFunil();
  window.axios.get = responder;
  localStorage.setItem('ramon_kanban_view', JSON.stringify({ view, groupBy }));
  localStorage.setItem('ramon_lead_filters', JSON.stringify(filtros));
  localStorage.setItem('ramon_lead_board_active', JSON.stringify(quadro));
  localStorage.setItem('ramon_kanban_collapsed', '[]');
};
const clicar = seletor =>
  setTimeout(() => document.querySelector(seletor)?.click(), 2000);
// Menus fixos fecham no resize — e o print headless redimensiona a janela na
// captura. Só nas variantes de menu, o resize deixa de ser escutado.
const semResize = () => {
  const original = window.addEventListener.bind(window);
  window.addEventListener = (tipo, ...resto) =>
    tipo === 'resize' ? undefined : original(tipo, ...resto);
};

// Troca o banco da story pelo das Variants de etapas, com cópias (antes de o estado ler o store).
const trocarFunil = (stages, conversao, leads) => {
  API.lead_config.stages = stages.map(e => ({ ...e }));
  LEADS.splice(0, LEADS.length, ...leads.map(l => ({ ...l })));
  API.ramon_dashboard.conversion = conversao.map(c => ({ ...c }));
};
const etapasAntes = () => {
  estado();
  // Assinatura no mockup é Negociação hoje: os dois leads somam 6 · R$ 46.800,00.
  trocarFunil(
    STAGES_HOJE,
    CONVERSAO_ETAPAS.filter(c => c.stage_id !== 26),
    LEADS_ETAPAS.map(l =>
      l.lead_stage_id === 26 ? { ...l, lead_stage_id: 25 } : l
    )
  );
};
const etapasE2 = () => {
  estado();
  trocarFunil(STAGES_E2, CONVERSAO_ETAPAS, LEADS_ETAPAS);
};
const etapasE3 = () => {
  estado();
  trocarFunil(STAGES_E3, CONVERSAO_ETAPAS, LEADS_ETAPAS);
};
const colunas = () => estado();
// Arraste do mockup: clone do invólucro .ramon-drag-item da Jéssica sobre a
// fronteira Novo → Qualificação, vaga aberta no original (DOM do arraste real, Task 7).
const funil = () => {
  estado();
  setTimeout(() => {
    const original = [...document.querySelectorAll('.ramon-drag-item')].find(
      el => el.textContent.includes('Jéssica Kowalski')
    );
    const qualificacao = document.querySelectorAll('.ramon-column')[1];
    const primeiro = qualificacao?.querySelector('.ramon-drag-item');
    if (!original || !primeiro) return;
    const clone = original.cloneNode(true);
    clone.classList.add(
      'ramon-drag-lift',
      'sortable-fallback',
      'fixed',
      'z-50'
    );
    clone.style.width = `${original.offsetWidth}px`;
    clone.style.left = `${qualificacao.getBoundingClientRect().left - 64}px`;
    clone.style.top = `${primeiro.getBoundingClientRect().bottom - 30}px`;
    document.body.appendChild(clone);
    original.classList.add('ramon-drag-vaga');
  }, 2000);
};
// Depois do arrasto (D19): Jéssica solta em Qualificação, 2ª posição, entrou agora.
const solto = () => {
  estado();
  LEADS.forEach((l, i) => {
    if (l.lead_stage_id === 2 && l.position >= 2)
      LEADS[i] = { ...l, position: l.position + 1 };
  });
  const j = LEADS.findIndex(l => l.name === 'Jéssica Kowalski');
  LEADS[j] = {
    ...LEADS[j],
    lead_stage_id: 2,
    position: 2,
    stage_entered_at: new Date().toISOString(),
  };
};
const raias = () => estado({ view: 'lanes' });
const raiasSdr = () => estado({ view: 'lanes', groupBy: 'sdr' });
const raiasCloser = () => estado({ view: 'lanes', groupBy: 'closer' });
// Sem linha marcada (o print do mockup não tem); o hover da linha não se força no headless.
const lista = () => estado({ view: 'list' });
const filaPrescrevendo = () => estado({ fila: 'prescrevendo' });
const filaResgate = () => {
  filaPrescrevendo();
  clicar('[data-testid="fila-resgate"]');
};
const filaFaltaDocumento = () => estado({ fila: 'falta_documento' });
const filaParaValidar = () => estado({ fila: 'para_validar' });
// Barra de ações do cartão: Rosana com o menu "Mover para" aberto (o .click() dispara mesmo
// com a barra escondida) e, 300 ms depois, foco de teclado no Gilmar (barra + anel).
const hover = () => {
  estado();
  semResize();
  const id = nome => LEADS.find(l => l.name === nome)?.id;
  const cartao = nome =>
    `[data-testid="lead-card"][data-lead-id="${id(nome)}"]`;
  clicar(`${cartao('Rosana Becker')} [data-testid="card-action-move"]`);
  setTimeout(
    () =>
      document
        .querySelector(cartao('Gilmar Schmitt'))
        ?.focus({ focusVisible: true }),
    2300
  );
};
const filtros = () => {
  estado({ filtros: { agentId: 1, channel: 'whatsapp' }, quadro: 1 });
  store.dispatch('leads/selectMany', [4, 6]);
  clicar('[data-testid="filters-toggle"]');
};
const fechadosTodos = () => estado({ filtros: { closedAll: true } });
const quadros = () => {
  estado({ quadro: 1 });
  clicar('[data-testid="board-dropdown-toggle"]');
};
const menuEtapa = () => {
  estado();
  semResize();
  clicar('[data-testid="stage-menu-toggle"]');
};
const gaveta = () => {
  estado();
  store.dispatch('leads/select', 4);
};
// Lote de 2 leads → Mover etapa → Ganho (6ª opção do menu: Fechado), num clique só
// para a janela de confirmação já estar aberta no print.
const loteGanho = () => {
  estado();
  store.dispatch('leads/selectMany', [4, 6]);
  setTimeout(() => {
    document.querySelector('[data-testid="bulk-move-stage"]')?.click();
    document.querySelectorAll('[data-testid="bulk-stage-option"]')[5]?.click();
  }, 1500);
};
// Abre o menu da n-ª etapa e, se pedido, clica numa opção dele.
const menuDaEtapa = (n, opcao) => () => {
  estado();
  semResize();
  setTimeout(() => {
    document.querySelectorAll('[data-testid="stage-menu-toggle"]')[n]?.click();
    if (opcao)
      setTimeout(
        () => document.querySelector(`[data-testid="${opcao}"]`)?.click(),
        300
      );
  }, 2000);
};
const etapaProtegida = menuDaEtapa(1);
const confirmarGanho = menuDaEtapa(1, 'stage-type-won');
const nomeParaCliente = menuDaEtapa(0, 'stage-client-name');

// Agente (não admin): etapas não são editáveis por ele.
const naoAdmin = () => {
  estado();
  store.commit(types.SET_CURRENT_USER, {
    ...store.getters.getCurrentUser,
    accounts: contaCom('agent'),
  });
};

// Faixas recolhidas (Proposta, Assinatura) e o menu ⋯ da 1ª etapa aberto. O estado()
// zera ramon_kanban_collapsed, então a chave entra depois dele e antes de montar.
const recolhida = () => {
  estado();
  localStorage.setItem('ramon_kanban_collapsed', JSON.stringify([3, 4]));
  semResize();
  clicar('[data-testid="stage-menu-toggle"]');
};
// Assinatura sem nenhum lead: tracejado "Arraste um lead para cá" e R$ 0,00.
const vazio = () => {
  estado();
  LEADS.splice(0, LEADS.length, ...LEADS.filter(l => l.lead_stage_id !== 4));
};
// Filtro sem resultado: monta sem filtro (o totalSemFiltro pega os 22) e, em 1,5 s,
// ativa a aba Trabalhista (agentId Bruno + busca Kowalski); o `responder` devolve [].
const vazioFiltro = () => {
  estado();
  setTimeout(() => {
    const abas = [...document.querySelectorAll('button')];
    abas.find(b => b.textContent.trim() === 'Trabalhista')?.click();
  }, 1500);
};
// Primeiro carregamento sem fim: a URL de leads nunca resolve (as etapas chegam antes).
const carregando = () => {
  estado();
  window.axios.get = (url, config) =>
    /\/leads$/.test(url) ? new Promise(() => {}) : responder(url, config);
};
</script>

<template>
  <Story title="Ramon/Funil" :layout="{ type: 'single', iframe: true }">
    <Variant title="funil" :init-state="funil">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Colunas" :init-state="colunas">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="etapas-antes" :init-state="etapasAntes">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="etapas-e2" :init-state="etapasE2">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="etapas-e3" :init-state="etapasE3">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Raias" :init-state="raias">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Raias por SDR" :init-state="raiasSdr">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Raias por Closer" :init-state="raiasCloser">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="hover" :init-state="hover">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="lista" :init-state="lista">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Fila prescrevendo" :init-state="filaPrescrevendo">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Fila prescrevendo: resgate" :init-state="filaResgate">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Fila falta documento" :init-state="filaFaltaDocumento">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Fila para eu validar" :init-state="filaParaValidar">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Filtros" :init-state="filtros">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Fechados todos" :init-state="fechadosTodos">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Quadros" :init-state="quadros">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Menu da etapa" :init-state="menuEtapa">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Gaveta" :init-state="gaveta">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Lote ganho" :init-state="loteGanho">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Não admin" :init-state="naoAdmin">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Ganho" :init-state="colunas">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
        <WonValueModal :initial-value="38000" />
      </div>
    </Variant>
    <Variant title="Perda" :init-state="colunas">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
        <LostReasonModal :lost-reasons="API.lead_config.lost_reasons" />
      </div>
    </Variant>
    <Variant title="Novo lead" :init-state="colunas">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
        <NewLeadModal />
      </div>
    </Variant>
    <Variant title="Etapa protegida" :init-state="etapaProtegida">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Confirmar ganho" :init-state="confirmarGanho">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Nome para o cliente" :init-state="nomeParaCliente">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="Remover etapa" :init-state="colunas">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
        <RemoveStageModal
          :stage="STAGES[2]"
          :stages="STAGES"
          :leads-count="2"
        />
      </div>
    </Variant>
    <Variant title="recolhida" :init-state="recolhida">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="vazio" :init-state="vazio">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="vazio-filtro" :init-state="vazioFiltro">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="carregando" :init-state="carregando">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
    <Variant title="solto" :init-state="solto">
      <div class="h-screen flex flex-col bg-n-background">
        <KanbanBoard />
      </div>
    </Variant>
  </Story>
</template>
