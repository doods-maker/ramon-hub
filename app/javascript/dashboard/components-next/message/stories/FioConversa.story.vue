<script setup>
// Story do fio da conversa (aprovação por print, claro/escuro): MessageList real
// com as mensagens do mockup conversas.html. Sem rede; a rota entra por provide.
import { provide, reactive } from 'vue';
import { routeLocationKey } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import MessageList from 'next/message/MessageList.vue';
import DigitandoNoFio from 'dashboard/routes/dashboard/ramon/components/conversation/DigitandoNoFio.vue';
import FioCarregando from 'dashboard/routes/dashboard/ramon/components/conversation/FioCarregando.vue';
import { fioComercial } from '../fixtures/fioComercial.js';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

provide(routeLocationKey, reactive({ query: {} }));
setActivePinia(createPinia());

const store = useStore();
const EU = 1;
const COMERCIAL = 1;
const EQUIPE = 7;
const agora = Date.now();

const semear = (inboxId, mensagens) => {
  const conversa = { id: 101, inbox_id: inboxId, messages: mensagens };
  store.commit(`inboxes/${types.SET_INBOXES}`, [
    { id: COMERCIAL, channel_type: 'Channel::Whatsapp' },
    { id: EQUIPE, equipe: true },
  ]);
  store.commit(types.SET_ALL_CONVERSATION, [conversa]);
  store.commit(types.SET_CURRENT_CHAT_WINDOW, conversa);
  store.commit(types.SET_CURRENT_USER, {
    id: EU,
    name: 'Eduardo Schlata',
    avatar_url: '',
  });
};

const hoje = (hora, minuto) => {
  const d = new Date(agora);
  d.setHours(hora, minuto, 0, 0);
  return Math.floor(d.getTime() / 1000);
};
const colega = (id, autor, nome, quando, content) => ({
  id,
  content,
  inbox_id: EQUIPE,
  conversation_id: 101,
  message_type: 1,
  content_type: 'text',
  status: 'sent',
  content_attributes: {},
  created_at: quando,
  private: false,
  sender_id: autor,
  sender_type: 'User',
  sender: { id: autor, name: nome, thumbnail: '', type: 'user' },
});
const equipe = [
  colega(
    1,
    3,
    'Larissa Prado',
    hoje(8, 12),
    'Bom dia! A agenda de hoje já está no grupo.'
  ),
  colega(
    2,
    EU,
    'Eduardo Schlata',
    hoje(8, 20),
    'Obrigado. Quem cobre a recepção no almoço?'
  ),
  colega(3, 3, 'Larissa Prado', hoje(8, 24), 'Eu cubro hoje.'),
];

const variantes = [
  { v: 'comercial', inbox: COMERCIAL, w: 502, opcoes: {} },
  { v: 'nota', inbox: COMERCIAL, w: 502, opcoes: {} },
  { v: 'erro', inbox: COMERCIAL, w: 502, opcoes: { comFalha: true } },
  { v: 'equipe', inbox: EQUIPE, w: 502, equipe },
  { v: 'largura-1366', inbox: COMERCIAL, w: 428, opcoes: { urlLonga: true } },
];
const mensagensDe = x => x.equipe || fioComercial(agora, x.opcoes);
</script>

<template>
  <Story
    title="Ramon/Conversas/Fio da conversa"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant
      v-for="x in variantes"
      :key="x.v"
      :title="x.v"
      :init-state="() => semear(x.inbox, mensagensDe(x))"
    >
      <div
        class="bg-n-surface-1 overflow-hidden flex flex-col justify-end h-[712px]"
        :style="{ width: `${x.w}px` }"
      >
        <MessageList
          class="flex flex-col px-4 py-4"
          :current-user-id="EU"
          :messages="mensagensDe(x)"
        >
          <template v-if="x.v === 'comercial'" #after>
            <DigitandoNoFio
              :pessoa="{ id: 1, type: 'agent_bot', name: 'IA' }"
              rotulo="IA"
            />
          </template>
        </MessageList>
      </div>
    </Variant>
    <Variant title="carregando" :init-state="() => semear(COMERCIAL, [])">
      <div
        class="bg-n-surface-1 overflow-hidden flex flex-col justify-end h-[712px] w-[502px]"
      >
        <ul class="flex flex-col px-4 py-4">
          <FioCarregando />
        </ul>
      </div>
    </Variant>
  </Story>
</template>
