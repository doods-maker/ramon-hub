<script setup>
// Story do rastro da IA no fio do escritório (aprovação por print, claro/escuro):
// MessageList real com a sequência do mockup ia.html. Dados fictícios, sem rede.
import { provide, reactive } from 'vue';
import { routeLocationKey } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import MessageList from 'next/message/MessageList.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

provide(routeLocationKey, reactive({ query: {} }));
setActivePinia(createPinia());

const store = useStore();
const EU = 1;
const ESCRITORIO = 2;
const CONVERSA = 201;
const agora = Date.now();

const OSMAR = { id: 60, type: 'contact', name: 'Osmar Pereira', thumbnail: '' };
const IA = { id: 9, type: 'captain_assistant', name: 'IA', thumbnail: '' };

const hoje = (hora, minuto) => {
  const d = new Date(agora);
  d.setHours(hora, minuto, 0, 0);
  return Math.floor(d.getTime() / 1000);
};

let id = 9500;
const msg = (createdAt, content, extra = {}) => {
  id += 1;
  return {
    id,
    content,
    inbox_id: ESCRITORIO,
    conversation_id: CONVERSA,
    message_type: 1,
    content_type: 'text',
    status: 'sent',
    content_attributes: {},
    created_at: createdAt,
    private: false,
    source_id: null,
    sender: null,
    ...extra,
  };
};
const osmar = (createdAt, content) =>
  msg(createdAt, content, {
    message_type: 0,
    sender_id: OSMAR.id,
    sender_type: 'Contact',
    sender: OSMAR,
  });
const rastro = (createdAt, content, contentAttributes) =>
  msg(createdAt, content, {
    message_type: 2,
    content_attributes: contentAttributes,
  });

const fio = [
  osmar(hoje(14, 4), 'Teve novidade no meu processo?'),
  rastro(hoje(14, 4), 'IA leu a mensagem', {
    ramon_event: 'tool_lida',
    estado: 'ok',
  }),
  rastro(hoje(14, 4), 'Consultou o ADVBOX', {
    ramon_event: 'tool_advbox',
    estado: 'ok',
    ver_andamentos: true,
    processo: {
      numero: '5004321-18.2025.4.04.7207',
      protocolo: null,
      compromisso: {
        tipo: 'pericia',
        quando: '2027-01-12 09:00:00',
        formato: 'presencial',
      },
    },
  }),
  msg(
    hoje(14, 5),
    'Oi, seu Osmar! Tem novidade, sim: a perícia médica foi marcada para 12/01, às 9h, na Justiça Federal de Tubarão. Quer que eu mande a lista do que levar?',
    {
      status: 'read',
      source_id: 'wamid.fictício-1',
      sender_id: IA.id,
      sender_type: 'Captain::Assistant',
      sender: IA,
    }
  ),
  rastro(hoje(14, 5), 'Guardou Próxima perícia:', {
    ramon_event: 'dado_guardado',
    valor: '12/01, 9h',
  }),
  osmar(hoje(14, 7), 'Quero sim! E o da minha esposa?'),
  // createdAt = agora: o spinner não passa dos 120 s durante o print
  rastro(Math.floor(agora / 1000), 'Consultando o ADVBOX…', {
    ramon_event: 'tool_advbox',
    estado: 'andamento',
  }),
];

const semear = () => {
  const conversa = { id: CONVERSA, inbox_id: ESCRITORIO, messages: fio };
  store.commit(`inboxes/${types.SET_INBOXES}`, [
    {
      id: ESCRITORIO,
      channel_type: 'Channel::Whatsapp',
      portaria_enabled: true,
    },
  ]);
  store.commit(types.SET_ALL_CONVERSATION, [conversa]);
  store.commit(types.SET_CURRENT_CHAT_WINDOW, conversa);
  store.commit(types.SET_CURRENT_USER, {
    id: EU,
    name: 'Eduardo Schlata',
    avatar_url: '',
  });
};
</script>

<template>
  <Story
    title="Ramon/Conversas/IA no fio"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="conversa" :init-state="semear">
      <div
        class="bg-n-surface-1 overflow-hidden flex flex-col justify-end h-screen w-full"
      >
        <MessageList
          class="flex flex-col px-4 py-4"
          :current-user-id="EU"
          :messages="fio"
        />
      </div>
    </Variant>
  </Story>
</template>
