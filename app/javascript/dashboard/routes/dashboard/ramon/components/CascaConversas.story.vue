<script setup>
// Story da casca do mundo Conversas: trilho (com o sino) + menu de Conversas
// (NextSidebar, dados do mockup) + <main>. Repete o Dashboard.vue.
// Sem rede: window.axios responde por URL; sem router: a rota entra por provide.
// Só nomes fictícios; o único nome real é o do usuário logado.
import {
  getCurrentInstance,
  h,
  nextTick,
  onMounted,
  provide,
  reactive,
} from 'vue';
import { createPinia } from 'pinia';
import { routeLocationKey, routerKey } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import NextSidebar from 'next/sidebar/Sidebar.vue';
import WorldRail from './WorldRail.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const hoje = (hora, m, dias = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  d.setHours(hora, m, 0, 0);
  return Math.floor(d.getTime() / 1000);
};
const aviso = (id, tipo, titulo, corpo, quando, extra = {}) => ({
  id,
  notification_type: tipo,
  primary_actor_type: 'Lead',
  primary_actor_id: 100 + id,
  push_message_title: titulo,
  push_message_body: corpo,
  read_at: null,
  created_at: quando,
  last_activity_at: quando,
  ...extra,
});
const NOTIFICACOES = [
  aviso(
    1,
    'conversation_mention',
    'Larissa Prado mencionou você em Valdir Rosa',
    '“@Eduardo o laudo chegou. Marco a reunião com o Bruno?”',
    hoje(14, 6),
    {
      primary_actor_type: 'Conversation',
      primary_actor: {
        id: 11,
        meta: { sender: { name: 'Valdir Rosa' } },
      },
      secondary_actor: { sender: { name: 'Larissa Prado' } },
    }
  ),
  aviso(
    2,
    'ramon_ia_gasto',
    'IA do Comercial preparou uma resposta para Sônia Wagner',
    'Espera sua aprovação antes de enviar',
    hoje(14, 2),
    { primary_actor: { id: 102, name: 'Sônia Wagner' } }
  ),
  aviso(
    3,
    'conversation_assignment',
    'Conversa de Rodrigo Pereira atribuída a você',
    'Comercial · por Helena Duarte (Recepção)',
    hoje(13, 48),
    {
      primary_actor_type: 'Conversation',
      primary_actor: { id: 13, meta: { sender: { name: 'Rodrigo Pereira' } } },
    }
  ),
  aviso(
    4,
    'ramon_fluxo_aviso',
    'Paulo Henrique Lenz está parado há 72 h',
    'Última chance · sem resposta desde 03/12',
    hoje(9, 0),
    { primary_actor: { id: 104, name: 'Paulo Henrique Lenz' } }
  ),
  aviso(
    5,
    'ramon_meeting_reminder',
    'Perícia de Adriana Kowalski na terça, 08/12 às 09:30',
    'INSS Joinville · lançada pela Controladoria',
    hoje(18, 20, 1),
    {
      read_at: hoje(18, 30, 1),
      primary_actor: { id: 105, name: 'Adriana Kowalski' },
    }
  ),
  aviso(
    6,
    'ramon_contract_status',
    'Terezinha Moser assinou o contrato',
    'ZapSign · BPC/LOAS · pasta Aguardando Docs',
    hoje(16, 12, 1),
    {
      read_at: hoje(16, 30, 1),
      primary_actor: { id: 106, name: 'Terezinha Moser' },
    }
  ),
];

const CONTAGENS = {
  all_count: 40,
  inboxes: { 1: 24, 2: 13, 3: 3 },
  labels: { 1: 8, 2: 5, 3: 3, 4: 4 },
  teams: { 1: 7, 2: 3, 3: 12, 4: 18 },
};

const CAIXAS = [
  { id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' },
  { id: 2, name: 'Escritório', channel_type: 'Channel::Whatsapp' },
  { id: 3, name: 'Instagram', channel_type: 'Channel::Instagram' },
  { id: 4, name: 'Equipe', channel_type: 'Channel::Api', equipe: true },
];
const ETIQUETAS = [
  ['acompanhar', '#F59E0B'],
  ['follow-up-1', '#0EA5E9'],
  ['follow-up-2', '#6366F1'],
  ['sem-documentacao', '#E5484D'],
].map(([title, color], i) => ({
  id: i + 1,
  title,
  color,
  show_on_sidebar: true,
}));
const TIMES = ['Recepção', 'Controladoria', 'Advogados', 'Comercial'].map(
  (name, i) => ({ id: i + 1, name, is_member: true })
);
const PASTAS = ['Aguardando laudo', 'Reuniões da semana'].map((name, i) => ({
  id: i + 1,
  name,
  filter_type: 'conversation',
}));

const vazio = async () => ({ data: { payload: [] } });
window.axios = {
  get: async url => {
    if (url.endsWith('/unread_counts')) return { data: { payload: CONTAGENS } };
    if (url.endsWith('/cache_keys')) {
      return { data: { cache_keys: { team: 1, inbox: 1, label: 1 } } };
    }
    if (url.endsWith('/teams')) return { data: TIMES };
    if (url.endsWith('/inboxes')) return { data: { payload: CAIXAS } };
    if (url.endsWith('/labels')) return { data: { payload: ETIQUETAS } };
    if (url.includes('/custom_filters?filter_type=')) {
      return { data: url.endsWith('=contact') ? [] : PASTAS };
    }
    if (url.endsWith('/ramon_equipe')) {
      return { data: { inbox_id: 4, nao_lidas: 2 } };
    }
    if (url.endsWith('/notifications/unread_count')) return { data: 4 };
    if (url.endsWith('/notifications')) {
      return {
        data: {
          data: {
            payload: NOTIFICACOES,
            meta: { unread_count: 4, count: NOTIFICACOES.length },
          },
        },
      };
    }
    return vazio();
  },
  post: vazio,
  patch: vazio,
  put: vazio,
  delete: vazio,
};

// o menu usa Pinia (caixa Equipe); o harness não instala
getCurrentInstance().appContext.app.use(createPinia());
const store = useStore();
// sem router: getCurrentAccountId lê a conta de rootState.route
store.registerModule('route', { state: { params: { accountId: 1 } } });
store.commit(types.SET_CURRENT_USER, {
  id: 1,
  name: 'Eduardo Schlata',
  accounts: [{ id: 1, role: 'administrator', permissions: ['administrator'] }],
});

store.commit('accounts/ADD_ACCOUNT', {
  id: 1,
  features: { conversation_unread_counts: true },
});
store.commit('inboxes/SET_INBOXES', CAIXAS);
store.commit('labels/SET_LABELS', ETIQUETAS);
store.commit('teams/SET_TEAMS', TIMES);
store.commit('customViews/SET_CUSTOM_VIEW', {
  filterType: 'conversation',
  data: PASTAS,
});
store.dispatch('conversationUnreadCounts/get');

// As duas Variants usam a mesma casca (nada de markup repetido).
const Casca = () =>
  h('div', { class: 'flex h-screen overflow-hidden text-n-slate-12' }, [
    h(WorldRail),
    // no celular o menu é o drawer: abre já aberto para o print
    h(NextSidebar, { isMobileSidebarOpen: window.innerWidth < 768 }),
    h('main', {
      class: 'flex flex-1 h-full min-h-0 overflow-hidden bg-n-surface-1',
    }),
  ]);

const rota = reactive({
  name: 'conversation_through_inbox', // caixa Comercial ativa, como no mockup
  path: '/app/accounts/1/inbox/1',
  params: { accountId: 1, inbox_id: 1 },
  query: {},
  meta: {},
});
provide(routeLocationKey, rota);
provide(routerKey, {
  push: () => Promise.resolve(),
  replace: () => Promise.resolve(),
  // path por nome (o menu compara com a rota ativa para abrir o grupo)
  resolve: to => ({
    href: '#',
    path:
      to?.name === 'inbox_dashboard'
        ? `/app/accounts/1/inbox/${to.params.inbox_id}`
        : `/app/accounts/1/${to?.name}`,
    meta: {},
  }),
  currentRoute: { value: rota },
});

// A Variant do harness é função (sem ciclo de vida): o clique vai aqui.
onMounted(() => {
  if (new URLSearchParams(window.location.search).get('v') === 'notificacoes') {
    nextTick(() => document.querySelector('[data-testid="sino"]')?.click());
  }
});
</script>

<template>
  <Story
    title="Ramon/Casca Conversas"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="comercial"><Casca /></Variant>
    <Variant title="notificacoes"><Casca /></Variant>
  </Story>
</template>
