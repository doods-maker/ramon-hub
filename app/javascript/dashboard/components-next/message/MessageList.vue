<script setup>
import { computed, reactive } from 'vue';
import Message from './Message.vue';
import { MESSAGE_TYPES } from './constants.js';
import { useCamelCase } from 'dashboard/composables/useTransformKeys';
import { useMapGetter } from 'dashboard/composables/store.js';
import MessageApi from 'dashboard/api/inbox/message.js';
import { useI18n } from 'vue-i18n';
import { blocosDoFio } from 'dashboard/routes/dashboard/ramon/helpers/fio';
import { nomesDaHora } from 'dashboard/routes/dashboard/ramon/helpers/listaConversas';
import { PILULA_DIA } from 'dashboard/routes/dashboard/ramon/helpers/ui';

/**
 * Props definition for the component
 * @typedef {Object} Props
 * @property {Array} readMessages - Array of read messages
 * @property {Array} unReadMessages - Array of unread messages
 * @property {Number} currentUserId - ID of the current user
 * @property {Boolean} isAnEmailChannel - Whether this is an email channel
 * @property {Object} inboxSupportsReplyTo - Inbox reply support configuration
 * @property {Array} messages - Array of all messages [These are not in camelcase]
 */
const props = defineProps({
  currentUserId: {
    type: Number,
    required: true,
  },
  firstUnreadId: {
    type: Number,
    default: null,
  },
  isAnEmailChannel: {
    type: Boolean,
    default: false,
  },
  inboxSupportsReplyTo: {
    type: Object,
    default: () => ({ incoming: false, outgoing: false }),
  },
  messages: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['retry']);

const allMessages = computed(() => {
  return useCamelCase(props.messages, {
    deep: true,
    stopPaths: ['content_attributes.translations'],
  });
});

const currentChat = useMapGetter('getSelectedChat');

// FORK(ramon): blocos por autor e dia em toda caixa, com separador de dia.
const { t } = useI18n();
const inboxGetter = useMapGetter('inboxes/getInbox');
const isEquipe = computed(
  () => !!inboxGetter.value(currentChat.value?.inbox_id)?.equipe
);
const blocos = computed(() => blocosDoFio(allMessages.value, Date.now()));
const nomes = computed(() => nomesDaHora(t));
const separadorDia = index => {
  const { tipo, valor } = blocos.value[index]?.dia ?? {};
  if (!tipo) return null;
  if (tipo === 'hoje') return t('RAMON.EQUIPE.HOJE');
  if (tipo === 'ontem') return nomes.value.ontem;
  return tipo === 'semana' ? nomes.value.dias[valor] : valor;
};
const ehData = index => blocos.value[index].dia?.tipo === 'data';
// Fora da Equipe, 16 acima e abaixo: a atividade anterior deixa 12 (mb-3), a pílula soma 4.
const margemDoDia = index => {
  if (isEquipe.value) return 'my-2';
  const anterior = allMessages.value[index - 1];
  return anterior?.messageType === MESSAGE_TYPES.ACTIVITY
    ? 'mt-1 mb-4'
    : 'mb-4';
};

// Cache for fetched reply messages to avoid duplicate API calls
const fetchedReplyMessages = reactive(new Map());

/**
 * Fetches a specific message from the API by trying to get messages around it
 * @param {number} messageId - The ID of the message to fetch
 * @param {number} conversationId - The ID of the conversation
 * @returns {Promise<Object|null>} - The fetched message or null if not found/error
 */
const fetchReplyMessage = async (messageId, conversationId) => {
  // Return cached result if already fetched
  if (fetchedReplyMessages.has(messageId)) {
    return fetchedReplyMessages.get(messageId);
  }

  try {
    const response = await MessageApi.getPreviousMessages({
      conversationId,
      before: messageId + 100,
      after: messageId - 100,
    });

    const messages = response.data?.payload || [];
    const targetMessage = messages.find(msg => msg.id === messageId);

    if (targetMessage) {
      const camelCaseMessage = useCamelCase(targetMessage);
      fetchedReplyMessages.set(messageId, camelCaseMessage);
      return camelCaseMessage;
    }

    // Cache null result to avoid repeated API calls
    fetchedReplyMessages.set(messageId, null);
    return null;
  } catch (error) {
    fetchedReplyMessages.set(messageId, null);
    return null;
  }
};

/**
 * Gets the message that was replied to
 * @param {Object} parentMessage - The message containing the reply reference
 * @returns {Object|null} - The message being replied to, or null if not found
 */
const getInReplyToMessage = parentMessage => {
  if (!parentMessage) return null;

  const inReplyToMessageId =
    parentMessage.contentAttributes?.inReplyTo ??
    parentMessage.content_attributes?.in_reply_to;

  if (!inReplyToMessageId) return null;

  // Try to find in current messages first
  let replyMessage = props.messages?.find(msg => msg.id === inReplyToMessageId);

  // Then try store messages
  if (!replyMessage && currentChat.value?.messages) {
    replyMessage = currentChat.value.messages.find(
      msg => msg.id === inReplyToMessageId
    );
  }

  // Then check fetch cache
  if (!replyMessage && fetchedReplyMessages.has(inReplyToMessageId)) {
    replyMessage = fetchedReplyMessages.get(inReplyToMessageId);
  }

  // If still not found and we have conversation context, fetch it
  if (!replyMessage && currentChat.value?.id) {
    fetchReplyMessage(inReplyToMessageId, currentChat.value.id);
    return null; // Let UI handle loading state
  }

  return replyMessage ? useCamelCase(replyMessage) : null;
};
</script>

<template>
  <ul
    class="px-4 bg-n-surface-1"
    :class="isEquipe ? 'md:px-[8%]' : 'md:px-[max(1rem,calc((100%-728px)/2))]'"
  >
    <!-- FORK(ramon): Equipe = mesma margem da caixa de escrever; as outras, fio de 760 centrado -->
    <slot name="beforeAll" />
    <template v-for="(message, index) in allMessages" :key="message.id">
      <!-- FORK(ramon): separador de dia, em toda caixa -->
      <li
        v-if="separadorDia(index)"
        class="flex justify-center list-none"
        :class="margemDoDia(index)"
        data-testid="equipe-dia"
      >
        <span
          class="text-n-slate-11"
          :class="[PILULA_DIA, { 'font-mono tabular-nums': ehData(index) }]"
        >
          {{ separadorDia(index) }}
        </span>
      </li>
      <slot
        v-if="firstUnreadId && message.id === firstUnreadId"
        name="unreadBadge"
      />
      <!-- FORK(ramon): a pendente não traz a caixa; sem ela, nasceria fora da Equipe -->
      <Message
        v-bind="message"
        :inbox-id="message.inboxId ?? currentChat?.inbox_id"
        :is-email-inbox="isAnEmailChannel"
        :in-reply-to="getInReplyToMessage(message)"
        :group-with-next="blocos[index].agruparComProxima"
        :primeiro-do-autor="blocos[index].primeiroDoAutor"
        :inbox-supports-reply-to="inboxSupportsReplyTo"
        :current-user-id="currentUserId"
        data-clarity-mask="True"
        @retry="emit('retry', message)"
      />
    </template>
    <slot name="after" />
  </ul>
</template>
