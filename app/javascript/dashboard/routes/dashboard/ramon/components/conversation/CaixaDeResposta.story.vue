<script setup>
// Story da caixa de resposta (P07): ReplyBox real, store semeada com dados FICTÍCIOS, sem rede.
// Variantes de largura/estado para conferir por print (claro/escuro) contra o mockup.
import {
  defineComponent,
  getCurrentInstance,
  h,
  onMounted,
  reactive,
  ref,
} from 'vue';
import { createRouter, createMemoryHistory } from 'vue-router';
import { createPinia } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import WootUiKit from 'dashboard/components';
import ReplyBox from 'dashboard/components/widgets/conversation/ReplyBox.vue';
import { REPLY_EDITOR_MODES } from 'dashboard/components/widgets/WootWriter/constants';

// Globais que o app registra no entrypoint (pinia, woot-confirm-modal, router).
const { app } = getCurrentInstance().appContext;
if (!app.config.globalProperties.$pinia) app.use(createPinia());
if (!app.component('woot-confirm-modal')) app.use(WootUiKit);
if (!app.config.globalProperties.$router) {
  app.use(
    createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { render: () => null } }],
    })
  );
}

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const store = useStore();
if (!store.hasModule('route')) {
  store.registerModule('route', { state: { params: { accountId: 1 } } });
}
store.commit(types.SET_CURRENT_USER, {
  id: 6,
  name: 'Eduardo Schlata',
  accounts: [
    {
      id: 1,
      role: 'administrator',
      permissions: ['administrator'],
      active_at: new Date().toISOString(),
    },
  ],
  ui_settings: {},
});
store.commit(`accounts/${types.ADD_ACCOUNT}`, {
  id: 1,
  name: 'Banca',
  features: { voice_recorder: true },
});
store.commit(`inboxes/${types.SET_INBOXES}`, [
  { id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' },
  {
    id: 6,
    name: 'Escritório',
    channel_type: 'Channel::Whatsapp',
    portaria_enabled: true,
  },
  { id: 9, name: 'Equipe', channel_type: 'Channel::Api', equipe: true },
]);

const AGENTES = [
  'Larissa Prado',
  'Bruno Teixeira',
  'Helena Duarte',
  'Dra. Camila Rocha',
  'Patrícia Lemos',
  'Eduardo Schlata',
];
store.commit(
  `agents/${types.SET_AGENTS}`,
  AGENTES.map((name, i) => ({
    id: i + 1,
    name,
    email: `${name
      .normalize('NFD')
      .replace(/[^\w ]/g, '')
      .toLowerCase()
      .replace(/ +/g, '.')}@exemplo.com`,
    role: 'agent',
    confirmed: true,
    thumbnail: '',
    availability_status: 'online',
  }))
);

const agora = Math.floor(Date.now() / 1000);
const conversa = (id, inboxId, nome, extra = {}) => ({
  id,
  inbox_id: inboxId,
  status: 'pending',
  can_reply: true,
  dataFetched: true,
  custom_attributes: {},
  labels: [],
  messages: [],
  unread_count: 0,
  timestamp: agora,
  created_at: agora - 3600,
  meta: {
    sender: { id: id + 1000, name: nome, thumbnail: '' },
    assignee: null,
    channel: 'Channel::Whatsapp',
  },
  ...extra,
});
const CONVERSAS = {
  212: conversa(212, 1, 'Valdir Rosa'),
  318: conversa(318, 6, 'Rosângela Becker'),
  213: conversa(213, 1, '+55 47 99999-0000'),
  214: conversa(214, 1, 'Valdir Rosa', { dataFetched: undefined }),
  400: conversa(400, 9, 'Equipe', {
    status: 'open',
    equipe_tipo: 'grupo',
    equipe_pessoas: [],
    meta: { sender: { id: 1400, name: 'Equipe' }, assignee: null },
  }),
};
store.commit(types.SET_ALL_CONVERSATION, Object.values(CONVERSAS));
store.commit(
  `contacts/${types.SET_CONTACTS}`,
  Object.values(CONVERSAS).map(c => ({ ...c.meta.sender, thumbnail: '' }))
);
store.commit(`leads/${types.SET_LEADS}`, [
  { id: 9, conversation_id: 212, name: 'Valdir Rosa' },
]);

const abrir = id => store.commit(types.SET_CURRENT_CHAT_WINDOW, CONVERSAS[id]);

// Monta o ReplyBox real e roda a ação da variante depois do 1º render.
const CaixaNoEstado = defineComponent({
  props: { acao: { type: String, default: '' } },
  setup(props) {
    const caixa = ref(null);
    // setTimeout: o ReplyBox restaura o rascunho no mounted/watch; a ação entra depois, no estado assentado.
    onMounted(() => {
      setTimeout(() => {
        if (props.acao === 'manter-ia') {
          caixa.value.addIntoEditor(
            'Pode mandar sim, Valdir! Uma foto nítida do laudo já serve.'
          );
          document
            .querySelector('[data-testid="chave-manter-ia-input"]')
            ?.focus();
        }
        if (props.acao === 'nota') {
          caixa.value.setReplyMode(REPLY_EDITOR_MODES.NOTE);
          setTimeout(
            () =>
              caixa.value.addIntoEditor(
                'O laudo chegou e a foto está boa. Pode marcar a reunião, @'
              ),
            300
          );
        }
      }, 300);
    });
    return () => h(ReplyBox, { ref: caixa, popoutReplyBox: false });
  },
});

const variantes = reactive([
  { titulo: 'comercial', largura: 502, conversa: 212 },
  { titulo: 'manter-ia', largura: 842, conversa: 212, acao: 'manter-ia' },
  { titulo: 'nota', largura: 502, conversa: 212, acao: 'nota' },
  { titulo: 'escritorio', largura: 502, conversa: 318 },
  { titulo: '1366', largura: 428, conversa: 212 },
  { titulo: '1280', largura: 342, conversa: 212 },
  { titulo: 'nota-1280', largura: 342, conversa: 212, acao: 'nota' },
  { titulo: 'sem-nome', largura: 502, conversa: 213 },
  { titulo: 'carregando', largura: 502, conversa: 214 },
  { titulo: 'equipe', largura: 502, conversa: 400 },
]);
</script>

<template>
  <Story
    title="Ramon/Conversas/Caixa de resposta"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant
      v-for="v in variantes"
      :key="v.titulo"
      :title="v.titulo"
      :init-state="() => abrir(v.conversa)"
    >
      <div
        class="flex h-[420px] flex-col justify-end bg-n-background"
        :style="{ width: `${v.largura}px` }"
      >
        <CaixaNoEstado :acao="v.acao" />
      </div>
    </Variant>
  </Story>
</template>
