<script setup>
import { onMounted, computed, ref, toRefs } from 'vue';
import { useTimeoutFn } from '@vueuse/core';
import { provideMessageContext } from './provider.js';
import { isContactSide } from 'dashboard/store/modules/conversations/helpers';
import { useTrack } from 'dashboard/composables';
import { useMapGetter } from 'dashboard/composables/store';
import { emitter } from 'shared/helpers/mitt';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { LocalStorage } from 'shared/helpers/localStorage';
import { ACCOUNT_EVENTS } from 'dashboard/helper/AnalyticsHelper/events';
import { LOCAL_STORAGE_KEYS } from 'dashboard/constants/localStorage';
import { getInboxIconByType } from 'dashboard/helper/inbox';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import {
  MESSAGE_TYPES,
  ATTACHMENT_TYPES,
  MESSAGE_VARIANTS,
  SENDER_TYPES,
  ORIENTATION,
  MESSAGE_STATUS,
  CONTENT_TYPES,
} from './constants';

import Avatar from 'next/avatar/Avatar.vue';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';

import TextBubble from './bubbles/Text/Index.vue';
import ActivityBubble from './bubbles/Activity.vue';
import RamonEventBubble from './bubbles/RamonEvent.vue';
import ImageBubble from './bubbles/Image.vue';
import FileBubble from './bubbles/File.vue';
import AudioBubble from './bubbles/Audio.vue';
import VideoBubble from './bubbles/Video.vue';
import EmbedBubble from './bubbles/Embed.vue';
import FallbackBubble from './bubbles/Fallback.vue';
import InstagramStoryBubble from './bubbles/InstagramStory.vue';
import EmailBubble from './bubbles/Email/Index.vue';
import UnsupportedBubble from './bubbles/Unsupported.vue';
import ContactBubble from './bubbles/Contact.vue';
import DyteBubble from './bubbles/Dyte.vue';
import LocationBubble from './bubbles/Location.vue';
import CSATBubble from './bubbles/CSAT.vue';
import FormBubble from './bubbles/Form.vue';
import VoiceCallBubble from './bubbles/VoiceCall.vue';
import WhatsappFlowResponseBubble from './bubbles/WhatsappFlowResponse.vue';
import WhatsappReferral from './bubbles/Text/WhatsappReferral.vue';

import MessageError from './MessageError.vue';
import MessageMeta from './MessageMeta.vue';
import CaptainGenerationDetails from './CaptainGenerationDetails.vue';
import PilotoCarimbo from './PilotoCarimbo.vue';
import RascunhoCarimbo from './RascunhoCarimbo.vue';
import RascunhoAcoes from './RascunhoAcoes.vue';
import EquipeReacoes from 'dashboard/routes/dashboard/ramon/components/equipe/EquipeReacoes.vue';
import ForwardEmailPanel from './forward/ForwardEmailPanel.vue';
import ForwardedEmailBanner from './forward/ForwardedEmailBanner.vue';
import ContextMenu from 'dashboard/modules/conversations/components/MessageContextMenu.vue';
import { useInbox } from 'dashboard/composables/useInbox';
import { useBranding } from 'shared/composables/useBranding';
import { useEquipeStore } from 'dashboard/stores/equipe';
import { marcaUsuario } from 'dashboard/routes/dashboard/ramon/helpers/equipe';
import {
  pendenteLocal,
  tipoDoAutor,
} from 'dashboard/routes/dashboard/ramon/helpers/fio';
import { FADE_ENTRADA } from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { useTranslations } from 'dashboard/composables/useTranslations';

/**
 * @typedef {Object} Attachment
 * @property {number} id - Unique identifier for the attachment
 * @property {number} messageId - ID of the associated message
 * @property {'image'|'audio'|'video'|'file'|'location'|'fallback'|'share'|'story_mention'|'contact'|'ig_reel'} fileType - Type of the attachment (file or image)
 * @property {number} accountId - ID of the associated account
 * @property {string|null} extension - File extension
 * @property {string} dataUrl - URL to access the full attachment data
 * @property {string} thumbUrl - URL to access the thumbnail version
 * @property {number} fileSize - Size of the file in bytes
 * @property {number|null} width - Width of the image if applicable
 * @property {number|null} height - Height of the image if applicable
 */

/**
 * @typedef {Object} Sender
 * @property {Object} additional_attributes - Additional attributes of the sender
 * @property {Object} custom_attributes - Custom attributes of the sender
 * @property {string} email - Email of the sender
 * @property {number} id - ID of the sender
 * @property {string|null} identifier - Identifier of the sender
 * @property {string} name - Name of the sender
 * @property {string|null} phone_number - Phone number of the sender
 * @property {string} thumbnail - Thumbnail URL of the sender
 * @property {string} type - Type of sender
 */

/**
 * @typedef {Object} ContentAttributes
 * @property {string} externalError - an error message to be shown if the message failed to send
 */

/**
 * @typedef {Object} Props
 * @property {('sent'|'delivered'|'read'|'failed'|'progress')} status - The delivery status of the message
 * @property {ContentAttributes} [contentAttributes={}] - Additional attributes of the message content
 * @property {Attachment[]} [attachments=[]] - The attachments associated with the message
 * @property {Sender|null} [sender=null] - The sender information
 * @property {boolean} [private=false] - Whether the message is private
 * @property {number|null} [senderId=null] - The ID of the sender
 * @property {number} createdAt - Timestamp when the message was created
 * @property {number} currentUserId - The ID of the current user
 * @property {number} id - The unique identifier for the message
 * @property {number} messageType - The type of message (must be one of MESSAGE_TYPES)
 * @property {string|null} [error=null] - Error message if the message failed to send
 * @property {string|null} [senderType=null] - The type of the sender
 * @property {string} content - The message content
 * @property {boolean} [groupWithNext=false] - Whether the message should be grouped with the next message
 * @property {Object|null} [inReplyTo=null] - The message to which this message is a reply
 * @property {boolean} [isEmailInbox=false] - Whether the message is from an email inbox
 * @property {number} conversationId - The ID of the conversation to which the message belongs
 * @property {number} inboxId - The ID of the inbox to which the message belongs
 */

// eslint-disable-next-line vue/define-macros-order
const props = defineProps({
  id: { type: Number, required: true },
  messageType: {
    type: Number,
    required: true,
    validator: value => Object.values(MESSAGE_TYPES).includes(value),
  },
  status: {
    type: String,
    required: true,
    validator: value => Object.values(MESSAGE_STATUS).includes(value),
  },
  attachments: { type: Array, default: () => [] },
  call: { type: Object, default: null }, // eslint-disable-line vue/no-unused-properties
  content: { type: String, default: null },
  contentAttributes: { type: Object, default: () => ({}) },
  contentType: {
    type: String,
    default: 'text',
    validator: value => Object.values(CONTENT_TYPES).includes(value),
  },
  conversationId: { type: Number, required: true },
  createdAt: { type: Number, required: true }, // eslint-disable-line vue/no-unused-properties
  currentUserId: { type: Number, required: true }, // eslint-disable-line vue/no-unused-properties
  groupWithNext: { type: Boolean, default: false },
  inboxId: { type: Number, default: null }, // eslint-disable-line vue/no-unused-properties
  inboxSupportsReplyTo: { type: Object, default: () => ({}) },
  inReplyTo: { type: Object, default: null }, // eslint-disable-line vue/no-unused-properties
  isEmailInbox: { type: Boolean, default: false },
  primeiroDoAutor: { type: Boolean, default: false },
  private: { type: Boolean, default: false },
  additionalAttributes: { type: Object, default: () => ({}) }, // eslint-disable-line vue/no-unused-properties
  sender: { type: Object, default: null },
  senderId: { type: Number, default: null },
  senderType: { type: String, default: null },
  sourceId: { type: String, default: '' }, // eslint-disable-line vue/no-unused-properties
});

const emit = defineEmits(['retry']);

const contextMenuPosition = ref({});
const showBackgroundHighlight = ref(false);
const showContextMenu = ref(false);
const showForwardEmail = ref(false);
const forwardEmailPosition = ref({});
const { t } = useI18n();
const route = useRoute();
const inboxGetter = useMapGetter('inboxes/getInbox');
const inbox = computed(() => inboxGetter.value(props.inboxId) || {});
const isOnChatwootCloud = useMapGetter('globalConfig/isOnChatwootCloud');
const { replaceInstallationName } = useBranding();
const { isAWhatsAppChannel } = useInbox(props.inboxId);
const currentUser = useMapGetter('getCurrentUser');

// FORK(ramon): caixa Equipe (chat interno) com cara de WhatsApp. Só ramifica aqui.
const isEquipe = computed(() => !!inbox.value.equipe);
const conversationGetter = useMapGetter('getConversationById');
const currentRole = useMapGetter('getCurrentRole');
const chatEquipe = computed(() =>
  isEquipe.value ? conversationGetter.value(props.conversationId) : null
);
const souAutor = computed(
  () => (props.senderId ?? props.sender?.id) === props.currentUserId
);
// A 1:1 já traz as duas pessoas.
const pessoasEquipe = computed(() => {
  if (!isEquipe.value) return null;
  return chatEquipe.value?.equipe_tipo === '1a1'
    ? chatEquipe.value.equipe_pessoas
    : useEquipeStore().participantes[props.conversationId];
});
// true | false | null (lista ainda não carregou).
const participaEquipe = computed(() => {
  const lista = pessoasEquipe.value;
  return lista?.length
    ? lista.some(pessoa => pessoa.id === props.currentUserId)
    : null;
});

const autoTranslate = useMapGetter('getAutoTranslate');
const translationState = useMapGetter('getMessageTranslationState');
const showingOriginal = ref(false);
const contactSide = computed(() =>
  isContactSide(props.messageType, props.sender?.type ?? props.senderType)
);
const { translationContent } = useTranslations(
  computed(() => props.contentAttributes),
  contactSide
);
const displayedContent = computed(() =>
  showingOriginal.value || !translationContent.value
    ? props.content
    : translationContent.value
);

const isAutoTranslated = computed(() => {
  const { pending } = translationState.value(props.id);
  return (
    !!autoTranslate.value.language && (!!translationContent.value || pending)
  );
});

const isCaptainMessage = computed(() => {
  const senderType = props.sender?.type ?? props.senderType;
  return senderType === SENDER_TYPES.CAPTAIN_ASSISTANT;
});

/**
 * Computes the message variant based on props
 * @type {import('vue').ComputedRef<'user'|'agent'|'activity'|'private'|'bot'|'template'>}
 */
// ramon: nota-rascunho (IA/automação) ganha Enviar/Editar/Copiar (RascunhoAcoes)
const ehRascunho = computed(
  () =>
    props.private &&
    (props.content || '').startsWith('RASCUNHO (revisar antes de enviar)')
);

const variant = computed(() => {
  if (props.private) return MESSAGE_VARIANTS.PRIVATE;

  if (props.isEmailInbox) {
    const emailInboxTypes = [MESSAGE_TYPES.INCOMING, MESSAGE_TYPES.OUTGOING];
    if (emailInboxTypes.includes(props.messageType)) {
      return MESSAGE_VARIANTS.EMAIL;
    }
  }

  if (props.contentType === CONTENT_TYPES.INCOMING_EMAIL) {
    return MESSAGE_VARIANTS.EMAIL;
  }

  if (props.status === MESSAGE_STATUS.FAILED) return MESSAGE_VARIANTS.ERROR;
  if (props.contentAttributes?.isUnsupported)
    return MESSAGE_VARIANTS.UNSUPPORTED;

  if (props.contentAttributes?.externalEcho) {
    return MESSAGE_VARIANTS.AGENT;
  }

  // FORK(ramon): na Equipe tudo é outgoing; o colega fica no cinza.
  if (
    isEquipe.value &&
    props.messageType === MESSAGE_TYPES.OUTGOING &&
    // eslint-disable-next-line no-use-before-define
    !isBotOrAgentMessage.value
  ) {
    return MESSAGE_VARIANTS.USER;
  }

  const isBot =
    props.sender?.type === SENDER_TYPES.AGENT_BOT ||
    props.senderType === SENDER_TYPES.AGENT_BOT ||
    (!props.sender && !props.additionalAttributes?.senderName);
  if (isBot && props.messageType === MESSAGE_TYPES.OUTGOING) {
    return MESSAGE_VARIANTS.BOT;
  }

  const variants = {
    [MESSAGE_TYPES.INCOMING]: MESSAGE_VARIANTS.USER,
    [MESSAGE_TYPES.ACTIVITY]: MESSAGE_VARIANTS.ACTIVITY,
    [MESSAGE_TYPES.OUTGOING]: MESSAGE_VARIANTS.AGENT,
    [MESSAGE_TYPES.TEMPLATE]: MESSAGE_VARIANTS.TEMPLATE,
  };

  return variants[props.messageType] || MESSAGE_VARIANTS.USER;
});

const isBotOrAgentMessage = computed(() => {
  if (props.messageType === MESSAGE_TYPES.ACTIVITY) {
    return false;
  }
  // if an outgoing message is still processing, then it's definitely a
  // message sent by the current user
  if (
    props.status === MESSAGE_STATUS.PROGRESS &&
    props.messageType === MESSAGE_TYPES.OUTGOING
  ) {
    return true;
  }
  const senderId = props.senderId ?? props.sender?.id;
  const senderType = props.sender?.type ?? props.senderType;

  // FORK(ramon): na Equipe só a minha fica à direita (admin de fora: nenhuma). Sem
  // autor gravado é usuário apagado (dependent: :nullify), não minha; a falha local
  // ainda não tem autor. Vem antes do teste nativo, que daria direita a ambas.
  if (isEquipe.value) {
    return (
      props.status === MESSAGE_STATUS.FAILED || senderId === props.currentUserId
    );
  }

  if (!senderType || !senderId) {
    return true;
  }

  if (
    [SENDER_TYPES.AGENT_BOT, SENDER_TYPES.CAPTAIN_ASSISTANT].includes(
      senderType
    )
  ) {
    return true;
  }

  return senderType.toLowerCase() === SENDER_TYPES.USER.toLowerCase();
});

/**
 * Computes the message orientation based on sender type and message type
 * @returns {import('vue').ComputedRef<'left'|'right'|'center'>} The computed orientation
 */
const orientation = computed(() => {
  if (isBotOrAgentMessage.value) {
    return ORIENTATION.RIGHT;
  }

  if (props.messageType === MESSAGE_TYPES.ACTIVITY) return ORIENTATION.CENTER;

  return ORIENTATION.LEFT;
});

// FORK(ramon): 1:1 sem nome nem foto, salvo para o admin de fora, que precisa
// saber quem é quem com os dois lados à esquerda.
const mostrarAutor = computed(
  () =>
    isEquipe.value &&
    orientation.value === ORIENTATION.LEFT &&
    (chatEquipe.value?.equipe_tipo !== '1a1' || participaEquipe.value === false)
);

// FORK(ramon): marcação minha na bolha do colega; @todos não marca admin de fora.
const marcadoEquipe = computed(
  () =>
    isEquipe.value &&
    orientation.value === ORIENTATION.LEFT &&
    participaEquipe.value !== false &&
    marcaUsuario(props.content, props.currentUserId)
);

const flexOrientationClass = computed(() => {
  const map = {
    [ORIENTATION.LEFT]: 'justify-start',
    [ORIENTATION.RIGHT]: 'justify-end',
    [ORIENTATION.CENTER]: 'justify-center',
  };

  return map[orientation.value];
});

const gridClass = computed(() => {
  // FORK(ramon): Equipe sem foto à direita; à esquerda, coluna da foto se há autor
  if (isEquipe.value) {
    return mostrarAutor.value
      ? 'grid grid-cols-[28px_1fr]'
      : 'grid grid-cols-1fr';
  }

  // FORK(ramon): fio LiderHub: coluna do avatar de 28 e bolha até o menor de 65 % e 560 px.
  if (variant.value !== MESSAGE_VARIANTS.EMAIL) {
    return orientation.value === ORIENTATION.LEFT
      ? 'grid w-full justify-start grid-cols-[28px_fit-content(min(65%,560px))]'
      : 'grid w-full justify-end grid-cols-[fit-content(min(65%,560px))_28px]';
  }

  const map = {
    [ORIENTATION.LEFT]: 'grid grid-cols-1fr',
    [ORIENTATION.RIGHT]: 'grid grid-cols-[1fr_24px]',
  };

  return map[orientation.value];
});

const gridTemplate = computed(() => {
  // FORK(ramon): as áreas acompanham as colunas do gridClass da Equipe
  if (isEquipe.value) {
    return mostrarAutor.value
      ? `
      "avatar bubble"
      "spacer meta"
    `
      : `
      "bubble"
      "meta"
    `;
  }

  if (variant.value !== MESSAGE_VARIANTS.EMAIL) {
    return orientation.value === ORIENTATION.LEFT
      ? `
      "avatar bubble"
      "spacer meta"
    `
      : `
      "bubble avatar"
      "meta spacer"
    `;
  }

  const map = {
    [ORIENTATION.LEFT]: `
      "bubble"
      "meta"
    `,
    [ORIENTATION.RIGHT]: `
      "bubble avatar"
      "meta spacer"
    `,
  };

  return map[orientation.value];
});

const shouldGroupWithNext = computed(() => {
  if (props.status === MESSAGE_STATUS.FAILED) return false;

  return props.groupWithNext;
});

const shouldShowAvatar = computed(() => {
  if (props.messageType === MESSAGE_TYPES.ACTIVITY) return false;
  // FORK(ramon): na Equipe a foto vai na primeira do bloco, junto do nome. Sem autor
  // gravado, sem foto: avatarInfo daria o avatar de bot.
  if (isEquipe.value) {
    return mostrarAutor.value && props.primeiroDoAutor && !!props.sender;
  }
  // FORK(ramon): fora do e-mail o contato também tem avatar (à esquerda).
  if (
    orientation.value === ORIENTATION.LEFT &&
    variant.value === MESSAGE_VARIANTS.EMAIL
  ) {
    return false;
  }

  return true;
});

// FORK(ramon): visual LiderHub. tipoAutor decide o avatar; horaFora põe a hora na grade.
const tipoAutor = computed(() => tipoDoAutor(props));
const falhou = computed(
  () =>
    props.status === MESSAGE_STATUS.FAILED ||
    !!props.contentAttributes?.externalError
);
const horaFora = computed(
  () =>
    !isEquipe.value &&
    variant.value !== MESSAGE_VARIANTS.EMAIL &&
    !shouldGroupWithNext.value &&
    props.messageType !== MESSAGE_TYPES.ACTIVITY &&
    props.contentType !== CONTENT_TYPES.VOICE_CALL
);
// ponytail: relógio do cliente, teto de 10 s; para precisão, marcar no store as mensagens que chegam pelo cable.
const nasceuAgora = Date.now() / 1000 - props.createdAt < 10;
// FORK(ramon): Equipe 2 / 8 (bloco / entre blocos); fora dela 4 / 16 e atividade 12 (o P17 conta com o mb-3).
const margemDaLinha = computed(() => {
  if (isEquipe.value) return shouldGroupWithNext.value ? 'mb-0.5' : 'mb-2';
  if (props.messageType === MESSAGE_TYPES.ACTIVITY) return 'mb-3';
  return shouldGroupWithNext.value ? 'mb-1' : 'mb-4';
});
// FORK(ramon): o fio LiderHub e o e-mail (que mantém a trilha de hoje) usam folga fixa de 32 no balão.
const folgaNaBolha = computed(
  () => isEquipe.value || variant.value === MESSAGE_VARIANTS.EMAIL
);

const componentToRender = computed(() => {
  if (props.isEmailInbox && !props.private) {
    const emailInboxTypes = [MESSAGE_TYPES.INCOMING, MESSAGE_TYPES.OUTGOING];
    if (emailInboxTypes.includes(props.messageType)) return EmailBubble;
  }

  if (props.contentAttributes?.whatsappFlowResponse) {
    return WhatsappFlowResponseBubble;
  }

  if (props.contentType === CONTENT_TYPES.INPUT_CSAT) {
    return CSATBubble;
  }

  if (
    [CONTENT_TYPES.INPUT_SELECT, CONTENT_TYPES.FORM].includes(props.contentType)
  ) {
    return FormBubble;
  }

  if (props.contentType === CONTENT_TYPES.VOICE_CALL) {
    return VoiceCallBubble;
  }

  if (props.contentType === CONTENT_TYPES.INCOMING_EMAIL) {
    return EmailBubble;
  }

  if (props.contentAttributes?.isUnsupported) {
    return UnsupportedBubble;
  }

  if (props.contentAttributes.type === 'dyte') {
    return DyteBubble;
  }

  const instagramSharedTypes = [
    ATTACHMENT_TYPES.STORY_MENTION,
    ATTACHMENT_TYPES.IG_STORY,
    ATTACHMENT_TYPES.IG_STORY_REPLY,
    ATTACHMENT_TYPES.IG_POST,
  ];
  if (instagramSharedTypes.includes(props.contentAttributes.imageType)) {
    return InstagramStoryBubble;
  }

  if (Array.isArray(props.attachments) && props.attachments.length === 1) {
    const fileType = props.attachments[0].fileType;

    if (fileType === ATTACHMENT_TYPES.FALLBACK) return FallbackBubble;

    if (!props.content) {
      if (fileType === ATTACHMENT_TYPES.IMAGE) return ImageBubble;
      if (fileType === ATTACHMENT_TYPES.FILE) return FileBubble;
      if (fileType === ATTACHMENT_TYPES.AUDIO) return AudioBubble;
      if (fileType === ATTACHMENT_TYPES.VIDEO) return VideoBubble;
      if (fileType === ATTACHMENT_TYPES.IG_REEL) return VideoBubble;
      if (fileType === ATTACHMENT_TYPES.EMBED) return EmbedBubble;
      if (fileType === ATTACHMENT_TYPES.LOCATION) return LocationBubble;
    }
    // Attachment content is the name of the contact
    if (fileType === ATTACHMENT_TYPES.CONTACT) return ContactBubble;
  }

  return TextBubble;
});

const isBubble = computed(() => {
  return props.messageType !== MESSAGE_TYPES.ACTIVITY;
});

const isMessageDeleted = computed(() => {
  return props.contentAttributes?.deleted;
});

// FORK(ramon): reação só em mensagem já gravada e não apagada.
const mostrarReacoes = computed(
  () =>
    isEquipe.value &&
    !isMessageDeleted.value &&
    ![MESSAGE_STATUS.FAILED, MESSAGE_STATUS.PROGRESS].includes(props.status)
);

const isForwardedEmail = computed(
  () => !!props.contentAttributes?.forwardedMessageId && !isMessageDeleted.value
);

const shouldShowWhatsappReferral = computed(
  () =>
    variant.value === MESSAGE_VARIANTS.USER &&
    !!props.contentAttributes?.referral
);

const payloadForContextMenu = computed(() => {
  return {
    id: props.id,
    content_attributes: props.contentAttributes,
    content: displayedContent.value,
    conversation_id: props.conversationId,
  };
});

const contextMenuEnabledOptions = computed(() => {
  const hasText = !!props.content;
  const hasAttachments = !!(props.attachments && props.attachments.length > 0);

  const isOutgoing = props.messageType === MESSAGE_TYPES.OUTGOING;
  const isFailedOrProcessing =
    props.status === MESSAGE_STATUS.FAILED ||
    props.status === MESSAGE_STATUS.PROGRESS;

  const options = {
    copy: hasText,
    delete:
      (hasText || hasAttachments) &&
      !isFailedOrProcessing &&
      !isMessageDeleted.value,
    cannedResponse: isOutgoing && hasText && !isMessageDeleted.value,
    // ramon (A4): só resposta enviada ao lead (não nota privada) vira FAQ pendente
    virarFaq:
      isOutgoing &&
      hasText &&
      !props.private &&
      !isMessageDeleted.value &&
      !isFailedOrProcessing,
    copyLink: !isFailedOrProcessing,
    translate:
      !isFailedOrProcessing &&
      !isMessageDeleted.value &&
      hasText &&
      !isAutoTranslated.value,
    replyTo:
      !props.private &&
      props.inboxSupportsReplyTo.outgoing &&
      !isFailedOrProcessing,
    forwardEmail:
      props.isEmailInbox &&
      !props.private &&
      !isFailedOrProcessing &&
      !isMessageDeleted.value,
    report:
      isOnChatwootCloud.value &&
      isCaptainMessage.value &&
      !isMessageDeleted.value,
  };
  if (!isEquipe.value) return options;

  // FORK(ramon): Equipe = copiar, responder e apagar (autor ou admin que participa,
  // a mesma regra de Ramon::Equipe.pode_apagar?). Fora do chat, só copiar.
  // equipe: o menu tira os separadores que ficariam soltos só neste caso.
  const foraDoChat = participaEquipe.value === false;
  const adminDoChat =
    currentRole.value === 'administrator' && participaEquipe.value === true;
  return {
    equipe: true,
    copy: options.copy,
    replyTo: options.replyTo && !foraDoChat,
    delete: options.delete && !foraDoChat && (souAutor.value || adminDoChat),
  };
});

const shouldShowContextMenu = computed(() => {
  // FORK(ramon): na Equipe pode não sobrar opção (anexo sem texto, admin de fora)
  const { copy, replyTo, delete: apagar } = contextMenuEnabledOptions.value;
  if (isEquipe.value && !copy && !replyTo && !apagar) return false;
  return !props.contentAttributes?.isUnsupported;
});

const shouldRenderMessage = computed(() => {
  // FORK(ramon): o chat interno não mostra "conversa reaberta" e afins
  if (isEquipe.value && props.messageType === MESSAGE_TYPES.ACTIVITY) {
    return false;
  }

  const hasAttachments = !!(props.attachments && props.attachments.length > 0);
  const isEmailContentType = props.contentType === CONTENT_TYPES.INCOMING_EMAIL;
  const isUnsupported = props.contentAttributes?.isUnsupported;
  const isAnIntegrationMessage =
    props.contentType === CONTENT_TYPES.INTEGRATIONS;
  const hasWhatsappFlowResponse =
    !!props.contentAttributes?.whatsappFlowResponse;
  const isFailedMessage = props.status === MESSAGE_STATUS.FAILED;
  const hasExternalError = !!props.contentAttributes?.externalError;

  return (
    hasAttachments ||
    props.content ||
    isEmailContentType ||
    isUnsupported ||
    isAnIntegrationMessage ||
    hasWhatsappFlowResponse ||
    shouldShowWhatsappReferral.value ||
    isFailedMessage ||
    hasExternalError
  );
});

function openContextMenu(e) {
  const shouldSkipContextMenu =
    e.target?.classList.contains('skip-context-menu') ||
    ['a', 'img'].includes(e.target?.tagName.toLowerCase());
  if (shouldSkipContextMenu || getSelection().toString()) {
    return;
  }

  e.preventDefault();
  if (e.type === 'contextmenu') {
    useTrack(ACCOUNT_EVENTS.OPEN_MESSAGE_CONTEXT_MENU);
  }
  contextMenuPosition.value = {
    x: e.pageX || e.clientX,
    y: e.pageY || e.clientY,
  };
  showContextMenu.value = true;
}

function closeContextMenu() {
  showContextMenu.value = false;
  contextMenuPosition.value = { x: null, y: null };
}

function openForwardEmail() {
  forwardEmailPosition.value = { ...contextMenuPosition.value };
  showForwardEmail.value = true;
}

function handleReplyTo() {
  const replyStorageKey = LOCAL_STORAGE_KEYS.MESSAGE_REPLY_TO;
  const { conversationId, id: replyTo } = props;

  LocalStorage.updateJsonStore(replyStorageKey, conversationId, replyTo);
  emitter.emit(BUS_EVENTS.TOGGLE_REPLY_TO_MESSAGE, props);
}

const avatarInfo = computed(() => {
  if (props.contentAttributes?.externalEcho) {
    const { name, avatar_url, channel_type, medium, voice_enabled } =
      inbox.value;
    const iconName = avatar_url
      ? null
      : getInboxIconByType(channel_type, medium, 'fill', voice_enabled);
    return {
      name: iconName ? '' : name || t('CONVERSATION.NATIVE_APP'),
      src: avatar_url || '',
      iconName,
    };
  }

  // If no sender, check for Slack (or other integration) sender info
  if (!props.sender) {
    const { senderName, senderAvatarUrl } = props.additionalAttributes || {};
    if (senderName) {
      return { name: senderName, src: senderAvatarUrl ?? '' };
    }
    return { name: t('CONVERSATION.BOT'), src: '' };
  }

  const { sender } = props;
  const { name, type, avatarUrl, thumbnail } = sender || {};

  // If sender type is agent bot, use avatarUrl
  if ([SENDER_TYPES.AGENT_BOT, SENDER_TYPES.CAPTAIN_ASSISTANT].includes(type)) {
    return {
      name: name ?? '',
      src: avatarUrl ?? '',
    };
  }

  // For all other senders, use thumbnail
  return {
    name: name ?? '',
    src: thumbnail ?? '',
  };
});

// A pendente local (em envio ou falha local) não tem autor gravado: é do usuário atual.
const autorDoAvatar = computed(() => {
  if (tipoAutor.value !== 'pessoa' || !pendenteLocal(props))
    return avatarInfo.value;
  return {
    name: currentUser.value?.name ?? '',
    src: currentUser.value?.avatar_url ?? '',
  };
});
const avatarTooltip = computed(() => {
  if (props.contentAttributes?.externalEcho) {
    return replaceInstallationName(t('CONVERSATION.NATIVE_APP_ADVISORY'));
  }
  if (autorDoAvatar.value.name === '') return '';
  return `${t('CONVERSATION.SENT_BY')} ${autorDoAvatar.value.name}`;
});

const setupHighlightTimer = () => {
  if (Number(route.query.messageId) !== Number(props.id)) {
    return;
  }

  showBackgroundHighlight.value = true;
  const HIGHLIGHT_TIMER = 1000;
  useTimeoutFn(() => {
    showBackgroundHighlight.value = false;
  }, HIGHLIGHT_TIMER);
};

onMounted(setupHighlightTimer);

provideMessageContext({
  ...toRefs(props),
  showingOriginal,
  contactSide,
  isCaptainMessage,
  isPrivate: computed(() => props.private),
  variant,
  orientation,
  isBotOrAgentMessage,
  shouldGroupWithNext,
  isEquipe,
  equipeTipo: computed(() => chatEquipe.value?.equipe_tipo),
  participaEquipe,
  mostrarAutor,
  marcadoEquipe,
});
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div
    v-if="shouldRenderMessage"
    :id="`message${props.id}`"
    class="flex w-full message-bubble-container"
    :data-message-id="props.id"
    :class="[
      flexOrientationClass,
      margemDaLinha,
      nasceuAgora && !isEquipe ? FADE_ENTRADA : '',
      {
        'group-with-next': shouldGroupWithNext,
        'bg-n-alpha-1': showBackgroundHighlight,
      },
    ]"
  >
    <!-- FORK(ramon): na Equipe as bolhas de um bloco ficam mais juntas (mb-0.5) -->
    <!-- FORK(ramon): w-full para o cartão do rastro chegar a 440 (P17) -->
    <div
      v-if="variant === MESSAGE_VARIANTS.ACTIVITY"
      :class="{ 'w-full': contentAttributes.ramonEvent }"
    >
      <RamonEventBubble v-if="contentAttributes.ramonEvent" />
      <ActivityBubble v-else :content="content" />
    </div>
    <div
      v-else
      :class="[
        gridClass,
        {
          'w-full': variant === MESSAGE_VARIANTS.EMAIL,
          // FORK(ramon): âncora da barra de reações; o tabindex abre a barra no toque
          'relative outline-none group/equipe': isEquipe,
        },
      ]"
      class="gap-x-2"
      :tabindex="isEquipe ? -1 : undefined"
      :style="{
        gridTemplateAreas: gridTemplate,
      }"
    >
      <!-- FORK(ramon): na Equipe quem decide a foto é shouldShowAvatar, redonda e com 28px -->
      <div
        v-if="(isEquipe || !shouldGroupWithNext) && shouldShowAvatar"
        v-tooltip.left-end="avatarTooltip"
        class="[grid-area:avatar] flex items-end"
      >
        <Avatar
          v-if="folgaNaBolha"
          v-bind="avatarInfo"
          :size="isEquipe ? 28 : 24"
          :rounded-full="isEquipe"
        />
        <AvatarDaMensagem
          v-else
          :tipo="tipoAutor"
          :nome="autorDoAvatar.name"
          :foto="autorDoAvatar.src"
          :icon-name="autorDoAvatar.iconName"
          :tamanho="28"
          :selo="tipoAutor === 'contato' && isAWhatsAppChannel"
        />
      </div>
      <div
        class="[grid-area:bubble] flex min-w-0 relative"
        :class="{
          'justify-end': orientation === ORIENTATION.RIGHT,
          'ltr:ml-8 rtl:mr-8':
            folgaNaBolha && orientation === ORIENTATION.RIGHT,
          'ltr:mr-8 rtl:ml-8': folgaNaBolha && orientation === ORIENTATION.LEFT,
          'flex-col items-start gap-2':
            shouldShowWhatsappReferral || isForwardedEmail,
        }"
        @contextmenu="openContextMenu($event)"
      >
        <WhatsappReferral
          v-if="shouldShowWhatsappReferral"
          :referral="contentAttributes.referral"
        />
        <ForwardedEmailBanner v-if="isForwardedEmail" />
        <Component :is="componentToRender" />
        <RascunhoAcoes
          v-if="ehRascunho"
          modo="icones"
          class="absolute top-1 ltr:right-1 rtl:left-1"
        />
      </div>
      <div
        v-if="
          horaFora ||
          falhou ||
          contentAttributes.ramonPiloto ||
          contentAttributes.ramonRascunhoIa ||
          ehRascunho ||
          mostrarReacoes
        "
        class="[grid-area:meta] flex flex-col gap-0.5"
        :class="{ 'items-end': orientation === ORIENTATION.RIGHT }"
      >
        <!-- FORK(ramon): a hora mora fora da bolha; os detalhes da resposta da IA vão junto dela -->
        <CaptainGenerationDetails
          v-if="horaFora && !falhou && isCaptainMessage"
          :message-id="id"
          class="mt-1 px-1.5"
        >
          <template #meta>
            <MessageMeta class="shrink-0 whitespace-nowrap" />
          </template>
        </CaptainGenerationDetails>
        <MessageMeta
          v-else-if="horaFora && !falhou"
          class="mt-1 px-1.5"
          :class="{ 'justify-end': orientation === ORIENTATION.RIGHT }"
        />
        <MessageError
          v-if="falhou"
          :error="contentAttributes.externalError || ''"
          @retry="emit('retry')"
        />
        <PilotoCarimbo v-if="contentAttributes.ramonPiloto" />
        <RascunhoCarimbo v-if="contentAttributes.ramonRascunhoIa" />
        <RascunhoAcoes v-if="ehRascunho" />
        <!-- FORK(ramon): reações da Equipe (WhatsApp) -->
        <EquipeReacoes
          v-if="mostrarReacoes"
          :conversation-id="conversationId"
          :message-id="id"
          :reacoes="contentAttributes.ramonReacoes"
          :participantes="pessoasEquipe || []"
          :meu-id="currentUserId"
          :pode-reagir="participaEquipe === true"
          :direita="orientation === ORIENTATION.RIGHT"
          :com-autor="mostrarAutor"
          @responder="handleReplyTo"
        />
      </div>
    </div>
    <div v-if="shouldShowContextMenu" class="context-menu-wrap">
      <ContextMenu
        v-if="isBubble"
        :context-menu-position="contextMenuPosition"
        :is-open="showContextMenu"
        :enabled-options="contextMenuEnabledOptions"
        :message="payloadForContextMenu"
        hide-button
        @open="openContextMenu"
        @close="closeContextMenu"
        @reply-to="handleReplyTo"
        @forward-email="openForwardEmail"
      />
      <ForwardEmailPanel
        v-if="showForwardEmail"
        :x="forwardEmailPosition.x"
        :y="forwardEmailPosition.y"
        @close="showForwardEmail = false"
      />
    </div>
  </div>
</template>

<style lang="scss">
.group-with-next + .message-bubble-container {
  .left-bubble {
    @apply ltr:rounded-tl-sm rtl:rounded-tr-sm;
  }

  .right-bubble {
    @apply ltr:rounded-tr-sm rtl:rounded-tl-sm;
  }
}
</style>
