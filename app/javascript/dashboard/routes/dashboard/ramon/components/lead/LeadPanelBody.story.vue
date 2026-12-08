<script setup>
// Story do painel do lead (aprovação visual por print, claro/escuro).
// Sem rede: window.axios responde com dados de exemplo por URL.
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import LeadPanelBody from './LeadPanelBody.vue';
import LeadFields from './LeadFields.vue';
import LeadConversationPanel from '../conversation/LeadConversationPanel.vue';
import Button from 'dashboard/components-next/button/Button.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

// X do slot #fechar (como o LeadConversationPanel entrega)
const FECHAR = {
  'data-testid': 'lead-panel-close',
  sm: true,
  ghost: true,
  slate: true,
  icon: 'i-lucide-x',
  'aria-label': 'Fechar painel',
};

const diasAtras = n => new Date(Date.now() - n * 86400000).toISOString();
const emDias = n => new Date(Date.now() + n * 86400000).toISOString();

const STAGES = [
  { id: 1, name: 'Novo', color: '#3b82f6', position: 1, probability: 10 },
  {
    id: 2,
    name: 'Qualificação',
    color: '#8b5cf6',
    position: 2,
    probability: 25,
  },
  {
    id: 3,
    name: 'Proposta',
    label: 'fase-negociacao',
    color: '#F59E0B',
    position: 3,
    probability: 50,
  },
  {
    id: 4,
    name: 'Assinatura',
    label: 'fase-assinatura',
    color: '#8B5CF6',
    position: 4,
    probability: 60,
  },
  {
    id: 5,
    name: 'Última chance',
    label: 'fase-ultima-chance',
    color: '#F97316',
    position: 5,
    probability: 70,
  },
  {
    id: 6,
    name: 'Fechado',
    color: '#22c55e',
    position: 6,
    probability: 100,
    is_won: true,
  },
  {
    id: 7,
    name: 'Perdido',
    color: '#ef4444',
    position: 7,
    probability: 0,
    is_lost: true,
  },
];

const THESIS = {
  id: 1,
  name: 'Auxílio-acidente',
  active: true,
  position: 1,
  items: [
    { id: 11, section: 'documento', title: 'RG e CPF' },
    { id: 12, section: 'documento', title: 'Comprovante de residência' },
    { id: 13, section: 'documento', title: 'CTPS' },
    { id: 14, section: 'documento', title: 'Laudo médico / CAT' },
    { id: 15, section: 'documento', title: 'Carta de concessão do B91' },
    {
      id: 21,
      section: 'qualificacao',
      title: 'Teve afastamento pelo INSS (B31/B91)?',
    },
    {
      id: 22,
      section: 'qualificacao',
      title: 'Ficou com sequela que reduz a capacidade?',
    },
    {
      id: 23,
      section: 'qualificacao',
      title: 'Tinha carteira assinada no acidente?',
    },
    { id: 24, section: 'qualificacao', title: 'Recebe algum benefício hoje?' },
    { id: 41, section: 'colheita', title: 'Profissão na época do acidente' },
    { id: 42, section: 'colheita', title: 'Data do acidente' },
    { id: 43, section: 'colheita', title: 'Empresa abriu CAT?' },
    {
      id: 31,
      section: 'apresentacao',
      title: 'Abertura',
      content:
        'Oi! Aqui é do escritório Ramon Antonio. Vi que você teve um acidente — posso te fazer umas perguntas rápidas?',
    },
    {
      id: 32,
      section: 'objecao',
      title: 'Já tentei e o INSS negou',
      content:
        'Muita gente ouve "não" no INSS e depois consegue na Justiça. O que conta é a sequela e o laudo.',
    },
  ],
};

const LEAD = {
  id: 42,
  name: 'João Carlos Pereira',
  lead_stage_id: 3,
  created_at: diasAtras(9),
  stage_entered_at: diasAtras(4),
  value: 18500,
  thesis_id: 1,
  thesis_name: 'Auxílio-acidente',
  dcb_em: '2021-12-10',
  benefit_monthly_value: 1412,
  channel: 'whatsapp',
  source: 'Meta Ads',
  contact_id: 7,
  contact_name: 'João Carlos Pereira',
  contact_phone: '+55 48 99812-3456',
  contact_cpf: '12345678909',
  contact_email: 'joao.pereira@email.com',
  contact_data_nascimento: '1979-04-22',
  contact_sexo: 'M',
  sdr_name: 'Eduardo',
  closer_name: 'Dr. Ramon',
  docs_total: 5,
  docs_received: 3,
  conversation_id: 101,
  follow_up_count: 1,
  cnis_resumo: {
    filename: 'CNIS-joao-pereira.pdf',
    competencias: 214,
    vinculos: 6,
  },
  stalled: false,
  custom_attributes: {
    valor_estimado: { origem: 'auto' },
    doc_status: {
      11: 'recebido',
      12: 'recebido',
      13: 'recebido',
      14: 'solicitado',
    },
    qualificacao_status: { 21: 'ok', 22: 'ok', 23: 'falta' },
    colheita_status: { 41: 'ia', 43: true },
    colheita: {
      extraida_em: diasAtras(1),
      dados: {
        cliente: { profissao: 'pedreiro', estado_civil: null },
        acidente: {
          data: '2025-03-14',
          tipo: 'trabalho',
          cat_emitida: 'sim',
        },
        sequela: { descricao: 'perda de força no punho direito' },
        beneficios: [
          {
            especie: 'B91',
            dib: '2025-03-15',
            dcb: '2025-07-20',
            situacao: 'cessado',
          },
        ],
      },
      confirmar: ['acidente.data'],
      lacunas: [
        { campo: 'Data do acidente', como_obter: 'CAT ou boletim do hospital' },
      ],
    },
    ultima_simulacao: {
      mensal: 706,
      atrasados: 25416,
      honorario_valor: 9742.8,
      tese: 'Auxílio-acidente',
      em: diasAtras(3),
      parametros: {
        der: '2021-12-11',
        salario: '2824',
        beneficio: 'acidente',
        origem: 'acidentaria',
        acrescimo_25: false,
        usar_cnis: true,
      },
    },
  },
};

// Lead parado (cartão "Risco de esfriar") com rascunho de retomada nas notas
const LEAD_PARADO = {
  ...LEAD,
  id: 43,
  stalled: true,
  stage_entered_at: diasAtras(12),
  follow_up_count: 1,
};

// DCB há mais de 5 anos: parcelas já prescrevendo (chip ruby no cabeçalho)
const LEAD_PRESCREVENDO = { ...LEAD, dcb_em: '2020-06-10' };

// Reunião (compromisso) que já passou
const LEAD_REUNIAO = { ...LEAD, id: 44 };

// Em Qualificação: ainda sem contrato em jogo (painel com 4 ícones)
const LEAD_QUALIFICACAO = { ...LEAD, id: 45, lead_stage_id: 2 };

// Em Assinatura: fase de contrato (painel com 5 ícones)
const LEAD_CONTRATO = {
  ...LEAD,
  id: 46,
  lead_stage_id: 4,
  stage_entered_at: diasAtras(1),
};

// Em Qualificação com as 4 perguntas respondidas (linha teal "Qualificado")
const LEAD_QUALIFICADO = {
  ...LEAD_QUALIFICACAO,
  id: 47,
  custom_attributes: {
    ...LEAD.custom_attributes,
    qualificacao_status: { 21: 'ok', 22: 'ok', 23: 'ok', 24: 'ok' },
  },
};

// Mockup #comercial: Valdir Rosa, Qualificação, IA atendendo, prioridade Alta, SDR sem Closer
const LEAD_COMERCIAL = {
  id: 48,
  name: 'Valdir Rosa',
  lead_stage_id: 2,
  created_at: '2026-12-05T14:00:00Z',
  stage_entered_at: diasAtras(1),
  value: 7200,
  thesis_id: 1,
  thesis_name: 'Auxílio-acidente',
  dcb_em: '2025-03-14',
  channel: 'whatsapp',
  source: 'anuncio-auxilio-acidente',
  priority: 'high',
  contact_id: 8,
  contact_name: 'Valdir Rosa',
  contact_phone: '+55 47 99812-3184',
  sdr_id: 1,
  sdr_name: 'Larissa Prado',
  docs_total: 5,
  docs_received: 1,
  conversation_id: 212,
  follow_up_count: 0,
  stalled: false,
  custom_attributes: {
    valor_estimado: { origem: 'auto' },
    doc_status: { 11: 'recebido' },
  },
};

// Mockup #perdido: Rogério Lima, Perdido, sem valor, motivo e atendente Larissa Prado
const LEAD_PERDIDO = {
  id: 49,
  name: 'Rogério Lima',
  lead_stage_id: 7,
  created_at: '2026-11-28T14:00:00Z',
  stage_entered_at: diasAtras(8),
  value: null,
  thesis_id: 2,
  thesis_name: 'Auxílio-doença',
  channel: 'whatsapp',
  source: 'anuncio-auxilio-doenca',
  priority: null,
  contact_id: 9,
  contact_name: 'Rogério Lima',
  contact_phone: '+55 47 99154-2271',
  sdr_id: 1,
  sdr_name: 'Larissa Prado',
  docs_total: 0,
  docs_received: 0,
  conversation_id: 187,
  lost_at: '2026-11-30T19:41:00Z',
  lost_reason: 'Sem qualidade de segurado: última contribuição em 2019.',
  stalled: false,
  custom_attributes: {},
};

const NOTAS_FASE = [
  {
    id: 5,
    author_name: 'Eduardo',
    body: 'Reunião feita com o Dr. Ramon. Cliente topou, falta só o laudo atualizado para mandar o contrato.',
    created_at: diasAtras(0.2),
  },
];

// Contrato já gerado no ZapSign (link pronto, 2 campos saíram em branco)
const LEAD_CONTRATO_GERADO = {
  ...LEAD,
  custom_attributes: {
    ...LEAD.custom_attributes,
    zapsign: {
      doc_token: 'doc-1',
      sign_url: 'https://app.zapsign.com.br/verificar/doc-1',
      faltando: ['{{número}}', '{{bairro}}'],
      template_name: 'Contrato + procuração — auxílio-acidente',
      criado_em: diasAtras(1),
    },
  },
};

// Assinado (webhook do ZapSign) e recusado pelo cliente
const LEAD_CONTRATO_ASSINADO = {
  ...LEAD_CONTRATO_GERADO,
  custom_attributes: {
    ...LEAD.custom_attributes,
    zapsign: {
      ...LEAD_CONTRATO_GERADO.custom_attributes.zapsign,
      status: 'signed',
      assinado_em: diasAtras(0),
    },
  },
};
const LEAD_CONTRATO_RECUSADO = {
  ...LEAD_CONTRATO_GERADO,
  custom_attributes: {
    ...LEAD.custom_attributes,
    zapsign: {
      ...LEAD_CONTRATO_GERADO.custom_attributes.zapsign,
      status: 'refused',
      recusado_em: diasAtras(0),
    },
  },
};

const API = {
  lead_config: {
    stages: STAGES,
    channels: [{ key: 'whatsapp', label: 'WhatsApp' }],
    lost_reasons: [{ id: 1, name: 'Sem documentos' }],
  },
  theses: [
    THESIS,
    { id: 2, name: 'Auxílio-doença', active: true, position: 2, items: [] },
  ],
  'theses/1': THESIS,
  'leads/42/tasks': {
    payload: [
      {
        id: 1,
        lead_id: 42,
        title: 'Ligar para confirmar a reunião',
        kind: 'follow_up',
        due_at: emDias(1),
      },
    ],
  },
  'leads/45/tasks': {
    payload: [
      {
        id: 3,
        lead_id: 45,
        title: 'Perguntar se tinha carteira assinada',
        kind: 'follow_up',
        due_at: emDias(0.2),
      },
    ],
  },
  'leads/46/tasks': {
    payload: [
      {
        id: 4,
        lead_id: 46,
        title: 'Mandar o contrato pelo ZapSign',
        kind: 'follow_up',
        due_at: emDias(1),
      },
    ],
  },
  'leads/44/tasks': {
    payload: [
      {
        id: 2,
        lead_id: 44,
        title: 'Reunião Cal.com: Primeiro Atendimento',
        kind: 'meeting',
        due_at: diasAtras(1),
      },
    ],
  },
  'leads/44/notes': {
    payload: [
      {
        id: 4,
        author_name: null,
        body: 'RASCUNHO (revisar antes de enviar) — confirmação de reunião:\n"Oi João! Nossa conversa está confirmada pra sexta, 02/10 às 14:00. Vou te esperar, tá? Se não puder comparecer, me avise com antecedência que a gente remarca sem problema."',
        created_at: diasAtras(4),
      },
    ],
  },
  'leads/45/notes': { payload: NOTAS_FASE },
  'leads/46/notes': {
    payload: [
      {
        id: 6,
        author_name: 'Eduardo',
        body: 'Mandou a CTPS.',
        created_at: diasAtras(3),
      },
      ...NOTAS_FASE,
    ],
  },
  'conversations/101/attachments': {
    payload: [
      ['audio', 'Áudio-1.ogg', 0.1],
      ['image', 'Laudo do ortopedista.jpg', 0.2],
      ['file', 'CTPS - João Carlos.pdf', 1.1],
      ['audio', 'Áudio-2.ogg', 1.15],
      ['video', 'Mão direita.mp4', 3.2],
      ['file', 'Comprovante de residência.docx', 3.3],
    ].map(([tipo, nome, dias], i) => ({
      id: i + 1,
      file_type: tipo,
      extension: nome.split('.').pop(),
      data_url: `https://hub.exemplo/rails/active_storage/blobs/redirect/x${i}/${encodeURIComponent(nome)}`,
      created_at: Math.floor(Date.now() / 1000 - dias * 86400),
    })),
  },
  'conversations/101/ramon_copilot': {
    content:
      'João sofreu acidente de trabalho em 2019 (metalúrgica), ficou afastado pelo B91 até 12/2021 e voltou com perda de força na mão direita. Tem CAT e CTPS; falta o laudo atualizado. Perguntou quanto tempo demora e se paga algo antes — respondi que não há cobrança adiantada. Está animado, mas com receio de perder o emprego.',
  },
  'leads/42/notes': {
    payload: [
      {
        id: 1,
        author_name: 'Eduardo',
        body: 'Cliente mandou a CTPS pelo WhatsApp. Falta o laudo.',
        created_at: diasAtras(1),
      },
    ],
  },
  'leads/43/notes': {
    payload: [
      {
        id: 2,
        author_name: 'Eduardo',
        body: 'Ligou dizendo que ia buscar o laudo no posto.',
        created_at: diasAtras(13),
      },
      {
        id: 3,
        author_name: null,
        body: 'RASCUNHO (revisar antes de enviar) — retomada nº 2:\nOi João, tudo bem? Conseguiu pegar o laudo no posto? Se quiser, me manda uma foto dele por aqui que eu já confiro pra você.',
        created_at: diasAtras(0),
      },
    ],
  },
  'leads/42/activities': {
    payload: [
      {
        id: 1,
        kind: 'created',
        to_value: 'Meta Ads',
        created_at: diasAtras(9),
      },
      {
        id: 2,
        kind: 'stage_changed',
        from_value: 'Novo',
        to_value: 'Qualificação',
        author_name: 'Eduardo',
        created_at: diasAtras(7),
      },
      {
        id: 3,
        kind: 'value_changed',
        to_value: '18500',
        created_at: diasAtras(6),
      },
      {
        id: 4,
        kind: 'closer_changed',
        to_value: 'Dr. Ramon',
        author_name: 'Eduardo',
        created_at: diasAtras(5),
      },
      {
        id: 5,
        kind: 'stage_changed',
        from_value: 'Qualificação',
        to_value: 'Proposta',
        author_name: 'Eduardo',
        created_at: diasAtras(4),
      },
      {
        id: 6,
        kind: 'meeting_scheduled',
        to_value: 'Primeiro Atendimento',
        created_at: diasAtras(4),
      },
      {
        id: 7,
        kind: 'note_added',
        to_value: 'Cliente mandou a CTPS pelo WhatsApp. Falta o laudo.',
        author_name: 'Eduardo',
        created_at: diasAtras(1),
      },
    ],
  },
  'leads/48/tasks': {
    payload: [
      {
        id: 10,
        lead_id: 48,
        title:
          'Pedir a foto do laudo do ortopedista e marcar a reunião com o Closer.',
        kind: 'follow_up',
        due_at: emDias(0.2),
      },
    ],
  },
  'leads/48/notes': {
    payload: [
      {
        id: 11,
        author_name: 'Larissa Prado',
        body: 'Cliente tem o laudo do ortopedista; vai mandar a foto.',
        created_at: diasAtras(0.5),
      },
    ],
  },
  'conversations/212/ramon_copilot': {
    content:
      'Operador de prensa em Joinville, CLT. Acidente com a mão direita em 2024, auxílio-doença por cerca de 4 meses, DCB 14/03/2025. Relata perda de firmeza em dois dedos e tem laudo do ortopedista.',
  },
  'leads/zapsign_templates': [
    { token: 'a', name: 'Contrato + procuração — auxílio-acidente' },
  ],
};

const responder = async url => {
  if (url.includes('for_conversation')) return new Promise(() => {});
  const path = url.replace(/^\/api\/v1\/(accounts\/\d+\/)?/, '');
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
store.commit('inboxes/SET_INBOXES', [
  {
    id: 1,
    name: 'Comercial',
    channel_type: 'Channel::Whatsapp',
    phone_number: '+554733221100',
  },
]);
store.commit('teams/SET_TEAMS', [
  { id: 1, name: 'Comercial' },
  { id: 2, name: 'Recepção' },
]);
store.commit('agents/SET_AGENTS', [
  {
    id: 1,
    name: 'Larissa Prado',
    role: 'agent',
    availability_status: 'online',
  },
]);
store.commit('labels/SET_LABELS', [
  { id: 1, title: 'acompanhar', color: '#8B5CF6', show_on_sidebar: true },
  { id: 2, title: 'urgente', color: '#EF4444', show_on_sidebar: true },
]);
store.commit('conversationLabels/SET_CONVERSATION_LABELS', {
  id: 212,
  data: ['acompanhar'],
});
[
  [7, 'João Carlos Pereira', '2026-11-26T14:00:00Z'],
  [8, 'Valdir Rosa', '2026-12-05T14:00:00Z'],
  [9, 'Rogério Lima', '2026-11-28T14:00:00Z'],
].forEach(([id, name, createdAt]) =>
  store.commit('contacts/SET_CONTACT_ITEM', { id, name, created_at: createdAt })
);
const TIME = { id: 1, name: 'Comercial' };
store.commit(types.SET_ALL_CONVERSATION, [
  {
    id: 101,
    status: 'open',
    inbox_id: 1,
    messages: [],
    meta: {},
    custom_attributes: {},
    labels: [],
  },
  {
    id: 212,
    status: 'pending',
    inbox_id: 1,
    messages: [],
    meta: { team: TIME, assignee: null },
    custom_attributes: {},
    labels: ['acompanhar'],
  },
  {
    id: 187,
    status: 'resolved',
    inbox_id: 1,
    messages: [],
    meta: { team: TIME, assignee: { id: 1, name: 'Larissa Prado' } },
    custom_attributes: {},
    labels: [],
  },
]);
store.commit(types.SET_CURRENT_CHAT_WINDOW, { id: 101 });
store.dispatch('leadConfig/get');
store.dispatch('theses/get');

const comAba =
  (tab, chat = 101) =>
  () => {
    store.commit(types.SET_CURRENT_CHAT_WINDOW, { id: chat });
    localStorage.setItem('ramon_lead_panel_tab', tab);
    return {};
  };
// Resumo + cliques em sequência (abre formulário/seção para o print)
const clicando =
  (...testIds) =>
  () => {
    localStorage.setItem('ramon_lead_panel_tab', 'resumo');
    setTimeout(async () => {
      // eslint-disable-next-line no-restricted-syntax
      for (const id of testIds) {
        document.querySelector(`[data-testid="${id}"]`)?.click();
        // eslint-disable-next-line no-await-in-loop
        await new Promise(r => {
          setTimeout(r, 300);
        });
      }
    }, 800);
    return {};
  };
// Resumo rolado até o fim (depois que notas/cartões carregam)
const rolandoAoFim = () => {
  localStorage.setItem('ramon_lead_panel_tab', 'resumo');
  setTimeout(() => {
    const corpo = document.querySelector('[data-testid="lead-panel-corpo"]');
    if (corpo) corpo.scrollTop = corpo.scrollHeight;
  }, 2500);
  return {};
};
// Estados internos do cartão (janela aberta) só por clique: clica em ordem.
const comAbaEClique =
  (tab, ...testids) =>
  () => {
    testids.forEach((id, i) =>
      setTimeout(
        () => document.querySelector(`[data-testid="${id}"]`)?.click(),
        1000 + i * 500
      )
    );
    return comAba(tab)();
  };
</script>

<template>
  <Story
    title="Ramon/Painel do lead"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="Resumo" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Prescrevendo" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_PRESCREVENDO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Retomada" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_PARADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Tarefa" :init-state="clicando('panel-add-task')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant
      title="TarefaReuniao"
      :init-state="clicando('panel-add-task', 'panel-task-kind-meeting')"
    >
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant
      title="EditarTudo"
      :init-state="clicando('contact-data-toggle', 'lead-edit-all-toggle')"
    >
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="ReuniaoPassada" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_REUNIAO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Documentos" :init-state="comAba('documentos')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Contrato" :init-state="comAba('contrato')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Qualificacao" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_QUALIFICACAO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="FaseContrato" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Qualificado" :init-state="comAba('resumo')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_QUALIFICADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="ResumoIA" :init-state="clicando('copilot-summarize')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Menu" :init-state="clicando('lead-more')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant
      title="TirarDoFunil"
      :init-state="clicando('lead-more', 'lead-discard')"
    >
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Notas" :init-state="comAba('notas')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_PARADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Atividade" :init-state="comAba('atividade')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Scripts" :init-state="comAba('playbook')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <!-- fim do Resumo: link "Histórico completo na ficha" -->
    <Variant title="FimResumo" :init-state="rolandoAoFim">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <!-- Simular largo: painel à direita de uma página 1440px (conversa fake) -->
    <Variant title="Simular" :init-state="clicando('lead-nav-simulador')">
      <div class="h-screen w-full flex bg-n-background">
        <div class="flex-1 flex flex-col gap-3 p-6 border-r border-n-weak">
          <div
            v-for="n in 6"
            :key="n"
            class="h-10 rounded-xl bg-n-alpha-2"
            :class="n % 2 ? 'w-2/5' : 'w-1/3 self-end'"
          />
        </div>
        <div class="w-[340px] flex">
          <LeadPanelBody
            :lead="LEAD"
            context="conversation"
            :conversation-id="101"
          >
            <template #fechar><Button v-bind="FECHAR" /></template>
          </LeadPanelBody>
        </div>
      </div>
    </Variant>
    <Variant title="comercial" :init-state="comAba('resumo', 212)">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_COMERCIAL"
          context="conversation"
          :conversation-id="212"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="perdido" :init-state="comAba('resumo', 187)">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_PERDIDO"
          context="conversation"
          :conversation-id="187"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <!-- leads/for_conversation nunca resolve: esqueleto -->
    <Variant title="carregando" :init-state="comAba('resumo', 101)">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadConversationPanel :conversation-id="999" />
      </div>
    </Variant>
    <!-- "Dados do contato" → "Editar todos os campos" aberto -->
    <Variant title="Campos">
      <div class="w-[340px] p-3 bg-n-background">
        <LeadFields :lead="LEAD" />
      </div>
    </Variant>
    <Variant title="Contrato gerado" :init-state="comAba('contrato')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO_GERADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant
      title="Contrato gerar de novo"
      :init-state="
        comAbaEClique('contrato', 'zapsign-regenerate', 'zapsign-generate')
      "
    >
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO_GERADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Contrato assinado" :init-state="comAba('contrato')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO_ASSINADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
    <Variant title="Contrato recusado" :init-state="comAba('contrato')">
      <div class="h-screen w-[340px] flex bg-n-background">
        <LeadPanelBody
          :lead="LEAD_CONTRATO_RECUSADO"
          context="conversation"
          :conversation-id="101"
        >
          <template #fechar><Button v-bind="FECHAR" /></template>
        </LeadPanelBody>
      </div>
    </Variant>
  </Story>
</template>
