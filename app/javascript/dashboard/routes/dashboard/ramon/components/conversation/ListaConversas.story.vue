<script setup>
// Story da lista de conversas inteira (P04): topo (título, segmentado, busca, "+", chips) + cartões de 88.
// Dados FICTÍCIOS do mockup `conversas.html`. A mesma story fotografa o "antes" (origin/ramon) porque o
// clique em "Todas" cai na 3ª aba quando o segmentado novo não existe.
import { getCurrentInstance, provide, reactive } from 'vue';
import { routeLocationKey, routerKey } from 'vue-router';
import { createPinia } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import WootUiKit from 'dashboard/components';
import FluentIcon from 'shared/components/FluentIcon/DashboardIcon.vue';
import ChatList from 'dashboard/components/ChatList.vue';
import EmptyState from 'dashboard/components/widgets/conversation/EmptyState/EmptyState.vue';

const { app } = getCurrentInstance().appContext;
if (!app.component('woot-tabs')) app.use(WootUiKit);
if (!app.component('fluent-icon')) app.component('fluent-icon', FluentIcon);
if (!app.config.globalProperties.$pinia) app.use(createPinia());

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const agora = Math.floor(Date.now() / 1000);
const MIN = 60;
const DIA = 86400;

const INBOXES = [
  {
    id: 1,
    name: 'Comercial',
    channel_type: 'Channel::Whatsapp',
    provider: 'whatsapp_cloud',
    phone_number: '+5548900000001',
    auto_create_lead: true,
  },
  {
    id: 2,
    name: 'Escritório',
    channel_type: 'Channel::Whatsapp',
    provider: 'whatsapp_cloud',
    phone_number: '+5548900000002',
    portaria_enabled: true,
  },
];
const AGENTE = { id: 1, name: 'Eduardo Schlata', thumbnail: '' };

const recebida = content => ({
  id: 1,
  content,
  message_type: 0,
  private: false,
  created_at: agora - 300,
  content_type: 'text',
});
const enviada = content => ({ ...recebida(content), message_type: 1 });
const nota = content => ({ ...enviada(content), private: true });
const lead = (stage_name, thesis_name, stage_color, extra = {}) => ({
  stage_name,
  thesis_name,
  stage_color,
  ...extra,
});

// minutos = idade da última atividade; extra sobrescreve qualquer campo.
const conversa = (id, nome, inboxId, status, minutos, ultima, extra = {}) => ({
  id,
  inbox_id: inboxId,
  status,
  unread_count: 0,
  timestamp: agora - minutos * MIN,
  created_at: agora - 2 * DIA,
  first_reply_created_at: agora - DIA,
  labels: [],
  priority: null,
  messages: [],
  last_non_activity_message: ultima,
  meta: {
    sender: {
      id: id * 10,
      name: nome,
      thumbnail: '',
      phone_number: `+5548900000${id}`,
    },
    assignee: null,
    channel: 'Channel::Whatsapp',
  },
  ...extra,
});
const com = (c, assignee, resto = {}) => ({
  ...c,
  meta: { ...c.meta, assignee: assignee ? { id: 9, name: assignee } : null },
  ...resto,
});

const FILA_IA = [
  conversa(
    11,
    'Sônia Wagner',
    1,
    'pending',
    6,
    recebida('Trabalhei 30 anos numa cerâmica. Já posso me aposentar?'),
    {
      unread_count: 1,
      ramon_lead: lead('Novo', 'Aposentadoria', '#8B5CF6'),
    }
  ),
  conversa(
    12,
    'Valdir Rosa',
    1,
    'pending',
    8,
    recebida('Fiquei sem firmeza em dois dedos da mão direita. Tenho o laudo'),
    { ramon_lead: lead('Qualificação', 'Auxílio-acidente', '#0EA5E9') }
  ),
  conversa(
    13,
    'Rodrigo Pereira',
    1,
    'pending',
    24,
    enviada('O senhor tinha carteira assinada nessa época, Rodrigo?'),
    { ramon_lead: lead('Qualificação', 'Trabalhista', '#0EA5E9') }
  ),
  conversa(
    14,
    'Adriana Kowalski',
    1,
    'pending',
    52,
    recebida('Meu marido é aposentado e tem cardiopatia grave'),
    { ramon_lead: lead('Qualificação', 'Isenção de IR', '#0EA5E9') }
  ),
  conversa(
    15,
    'Leandro Bittencourt',
    1,
    'pending',
    120,
    enviada('Pode mandar a foto do laudo por aqui mesmo.'),
    { ramon_lead: lead('Qualificação', 'Auxílio-acidente', '#0EA5E9') }
  ),
  conversa(
    16,
    'Terezinha Moser',
    1,
    'pending',
    60 * 26,
    enviada('A sua mãe mora com quantas pessoas, Dona Terezinha?'),
    { ramon_lead: lead('Qualificação', 'BPC/LOAS', '#0EA5E9') }
  ),
  com(
    conversa(
      17,
      'Paulo Henrique Lenz',
      1,
      'pending',
      60 * 28,
      nota('Ligar de novo na segunda de manhã'),
      { ramon_lead: lead('Última chance', 'Aposentadoria', '#F59E0B') }
    ),
    'Larissa Prado'
  ),
];

// Prazo da 1ª resposta = criada + 300 s: criada há 19 s / 199 s / 499 s.
const prazo = (id, nome, seg, n, texto, tese, naoLidas) =>
  conversa(id, nome, 1, 'open', n, recebida(texto), {
    unread_count: naoLidas,
    created_at: agora - seg,
    first_reply_created_at: null,
    ramon_lead: lead('Novo', tese, '#8B5CF6'),
  });
const ABERTAS = [
  prazo(
    21,
    'Jéssica Moraes',
    19,
    5,
    'Oi! Vi o anúncio de vocês sobre isenção de imposto de renda',
    'Isenção de IR',
    2
  ),
  prazo(
    22,
    'Cristiano Hoffmann',
    199,
    8,
    'Boa tarde. Trabalho em obra e caí do andaime em agosto',
    'Auxílio-acidente',
    1
  ),
  prazo(
    23,
    'Márcia Duarte',
    499,
    13,
    'Meu pai é aposentado e fez cirurgia de câncer no ano passado',
    'Isenção de IR',
    3
  ),
  com(
    conversa(
      24,
      'Edson Klein',
      1,
      'open',
      29,
      enviada('Combinado, Edson. Fica marcada a reunião de amanhã às 10h.'),
      { ramon_lead: lead('Qualificação', 'Trabalhista', '#0EA5E9') }
    ),
    'Bruno Teixeira'
  ),
  com(
    conversa(
      25,
      'Luciane Batista',
      1,
      'open',
      60,
      recebida('Vou ler o contrato com calma hoje à noite.'),
      { ramon_lead: lead('Assinatura', 'Auxílio-acidente', '#EC4899') }
    ),
    'Bruno Teixeira'
  ),
  com(
    conversa(
      26,
      'Gilmar Souza',
      1,
      'open',
      180,
      enviada('Recebi os documentos, obrigado! Já passei ao jurídico.'),
      { ramon_lead: lead('Documentos', 'Auxílio-acidente', '#14B8A6') }
    ),
    'Larissa Prado'
  ),
  com(
    conversa(
      27,
      'Rogério Lima',
      1,
      'open',
      60 * 24 * 3,
      recebida('Ok, obrigado pela atenção.'),
      { ramon_lead: lead('Perdido', 'Auxílio-doença', '#EF4444') }
    ),
    'Larissa Prado'
  ),
];

const esc = (id, nome, min, assunto, ultima, quem, extra = {}) =>
  com(
    conversa(id, nome, 2, 'pending', min, ultima, {
      additional_attributes: { ramon_escritorio: assunto },
      ...extra,
    }),
    quem
  );
const ESCRITORIO = [
  esc(
    31,
    'Rosângela Becker',
    5,
    'meu_processo',
    recebida('Obrigada! Preciso levar algum documento na perícia?'),
    'Helena Duarte'
  ),
  esc(
    32,
    'Marli Fernandes',
    22,
    'recepcao',
    recebida('Bom dia, posso mandar os documentos por aqui?'),
    null,
    { unread_count: 1 }
  ),
  esc(
    33,
    'João Batista Cardoso',
    41,
    'meu_processo',
    enviada('Consultei o seu processo: ele está concluso para sentença.'),
    null
  ),
  esc(
    34,
    'Antônio Vieira',
    145,
    'meu_processo',
    enviada('A Dra. Camila liga para o senhor ainda hoje à tarde.'),
    'Dra. Camila Rocha'
  ),
  esc(
    35,
    'Neusa Pacheco',
    210,
    'recepcao',
    recebida('Chegou uma carta do INSS aqui em casa, vocês podem olhar?'),
    'Helena Duarte',
    { unread_count: 2 }
  ),
  esc(
    36,
    'Cleusa Martins',
    60 * 27,
    'meu_processo',
    recebida('Obrigada, doutora! Até a audiência.'),
    'Dra. Camila Rocha'
  ),
  esc(
    37,
    'Sebastião Rocha',
    60 * 29,
    'meu_processo',
    nota('Confirmar o endereço novo antes da audiência'),
    'Patrícia Lemos'
  ),
  esc(
    38,
    'Ademir Costa',
    60 * 24 * 9,
    'recepcao',
    enviada('Documento recebido, seu Ademir. Obrigado!'),
    'Helena Duarte'
  ),
];

const PENDENTE = Symbol('pendente'); // a rota nunca responde (esqueleto)
const ERRO = Symbol('erro'); // a rota falha (aviso sobre as linhas)
const CONTAGENS = { open: 24, pending: 9, snoozed: 3, resolved: 31 };
const VARIANTES = {
  comercial: {
    inbox: 1,
    status: 'pending',
    lista: FILA_IA,
    meta: {
      mine_count: 0,
      unassigned_count: 8,
      all_count: 9,
      status_counts: CONTAGENS,
    },
    aberta: 12,
  },
  abertas: {
    inbox: 1,
    status: 'open',
    lista: ABERTAS,
    meta: {
      mine_count: 6,
      unassigned_count: 11,
      all_count: 24,
      status_counts: CONTAGENS,
    },
    aberta: null,
  },
  escritorio: {
    inbox: 2,
    status: 'pending',
    lista: ESCRITORIO,
    meta: {
      mine_count: 2,
      unassigned_count: 3,
      all_count: 8,
      status_counts: { open: 13, pending: 8, snoozed: 1, resolved: 52 },
    },
    aberta: 31,
  },
};

// vazio: "Minhas" não devolve nada; ao "Limpar filtros" (Todas) voltam as linhas.
VARIANTES.vazio = {
  ...VARIANTES.comercial,
  lista: [],
  meta: { ...VARIANTES.comercial.meta, all_count: 9 },
  aberta: null,
};
VARIANTES.carregando = {
  ...VARIANTES.comercial,
  lista: PENDENTE,
  aberta: null,
};
VARIANTES.erro = { ...VARIANTES.comercial, aberta: null };

let atual = VARIANTES.comercial;
const responder = async (url, config) => {
  const path = url
    .split('?')[0]
    .replace(/^\/api\/v1\/(accounts\/\d+\/)?/, '')
    .replace(/^\//, '');
  if (path === 'conversations') {
    if (atual.lista === PENDENTE) return new Promise(() => {});
    if (atual.lista === ERRO) throw new Error('falha de rede');
    if (atual === VARIANTES.vazio && config?.params?.assignee_type === 'me') {
      return { data: { data: { meta: atual.meta, payload: [] } } };
    }
    if (atual === VARIANTES.vazio) {
      return { data: { data: { meta: atual.meta, payload: FILA_IA } } };
    }
    return { data: { data: { meta: atual.meta, payload: atual.lista } } };
  }
  if (path === 'conversations/meta') return { data: { meta: atual.meta } };
  if (path === 'inboxes') return { data: { payload: INBOXES } };
  return { data: { payload: [] } };
};
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const store = useStore();
store.registerModule('route', { state: { params: { accountId: 1 } } });
const montarStore = status => {
  store.commit(types.SET_CURRENT_USER, {
    id: 1,
    name: 'Eduardo Schlata',
    accounts: [
      {
        id: 1,
        role: 'administrator',
        permissions: ['administrator'],
        active_at: new Date().toISOString(),
      },
    ],
    ui_settings: {
      conversation_display_type: 'condensed',
      conversations_filter_by: { status },
    },
  });
  store.commit(`inboxes/${types.SET_INBOXES}`, INBOXES);
  store.commit(`agents/${types.SET_AGENTS}`, [AGENTE]);
};

const rota = reactive({
  name: 'home',
  params: { accountId: 1 },
  query: {},
  path: '/app/accounts/1/dashboard',
  meta: {},
});
provide(routeLocationKey, rota);
provide(routerKey, {
  push: () => Promise.resolve(),
  replace: () => Promise.resolve(),
  resolve: () => ({ href: '#' }),
  currentRoute: { value: rota },
});

// Aba "Todas": no hub novo é o segmento; no "antes" é a 3ª aba.
const abrir = nome => {
  atual = VARIANTES[nome];
  montarStore(atual.status);
  store.dispatch('setActiveInbox', atual.inbox);
  if (!['vazio', 'carregando'].includes(nome)) {
    setTimeout(
      () =>
        (
          document.querySelector('[data-testid="lista-segmento-all"]') ??
          document.querySelectorAll('.conversations-list-wrap li a')[2]
        )?.click(),
      1500
    );
  }
  if (nome === 'carregando') {
    // o topo já tem os números (a rota de meta é outra): só a lista segue pendente
    setTimeout(() => store.commit(types.SET_CONV_TAB_META, atual.meta), 800);
  }
  if (nome === 'erro') {
    // o que o ReconnectService faz: recarrega a lista e a rota falha
    setTimeout(() => {
      atual = { ...atual, lista: ERRO };
      store.dispatch('fetchAllConversations');
    }, 3000);
  }
  if (atual.aberta) {
    setTimeout(
      () => store.commit(types.SET_CURRENT_CHAT_WINDOW, { id: atual.aberta }),
      2500
    );
  }
};

// D24: painel do lead aberto numa conversa -> o botão que recolhe o menu aparece
const abrirComPainel = () => {
  abrir('comercial');
  store.commit(types.SET_CURRENT_USER, {
    ...store.getters.getCurrentUser,
    ui_settings: {
      ...store.getters.getCurrentUser.ui_settings,
      is_contact_sidebar_open: true,
    },
  });
  rota.params.conversation_id = '212';
};
</script>

<template>
  <Story
    title="Ramon/Lista de conversas"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="comercial" :init-state="() => abrir('comercial')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="abertas" :init-state="() => abrir('abertas')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="escritorio" :init-state="() => abrir('escritorio')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="2" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="vazio" :init-state="() => abrir('vazio')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="carregando" :init-state="() => abrir('carregando')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="menu-botao" :init-state="() => abrirComPainel()">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
    <Variant title="erro" :init-state="() => abrir('erro')">
      <div class="flex h-screen bg-n-surface-1">
        <ChatList :conversation-inbox="1" />
        <div class="flex-1 border-l border-n-weak"><EmptyState /></div>
      </div>
    </Variant>
  </Story>
</template>
