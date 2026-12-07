<script setup>
// Story da casca do mundo Conversas: trilho (com o sino) + coluna do menu
// (a Task 5 acrescenta o menu de Conversas) + <main>. Repete o Dashboard.vue.
// Sem rede: window.axios responde por URL; sem router: a rota entra por provide.
// Só nomes fictícios; o único nome real é o do usuário logado.
import { nextTick, onMounted, provide, reactive } from 'vue';
import { routeLocationKey, routerKey } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import WorldRail from './WorldRail.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const hoje = (h, m, dias = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  d.setHours(h, m, 0, 0);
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

const vazio = async () => ({ data: { payload: [] } });
window.axios = {
  get: async url => {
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

const store = useStore();
// sem router: getCurrentAccountId lê a conta de rootState.route
store.registerModule('route', { state: { params: { accountId: 1 } } });
store.commit(types.SET_CURRENT_USER, {
  id: 1,
  name: 'Eduardo Schlata',
  accounts: [{ id: 1, role: 'administrator', permissions: ['administrator'] }],
});

const rota = reactive({
  name: 'home',
  params: { accountId: 1 },
  query: {},
  meta: {},
});
provide(routeLocationKey, rota);
provide(routerKey, {
  push: () => Promise.resolve(),
  replace: () => Promise.resolve(),
  resolve: () => ({ href: '#' }),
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
    <Variant title="comercial">
      <div class="flex h-screen overflow-hidden text-n-slate-12">
        <WorldRail />
        <!-- menu de Conversas entra na Task 5 -->
        <main
          class="flex flex-1 h-full min-h-0 overflow-hidden bg-n-surface-1"
        />
      </div>
    </Variant>
    <Variant title="notificacoes">
      <div class="flex h-screen overflow-hidden text-n-slate-12">
        <WorldRail />
        <main
          class="flex flex-1 h-full min-h-0 overflow-hidden bg-n-surface-1"
        />
      </div>
    </Variant>
  </Story>
</template>
