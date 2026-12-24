<script setup>
import { computed, inject, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';
import { useElementSize } from '@vueuse/core';
import BackButton from 'dashboard/components/widgets/BackButton.vue';
import MoreActions from './MoreActions.vue';
import Avatar from 'next/avatar/Avatar.vue';
import SLACardLabel from 'dashboard/components/widgets/conversation/components/SLACardLabel.vue';
import ConversationCallButton from 'dashboard/components/widgets/conversation/ConversationCallButton.vue';
import EtapaNoCabecalho from 'dashboard/routes/dashboard/ramon/components/conversation/EtapaNoCabecalho.vue';
import PilulaStatus from 'dashboard/routes/dashboard/ramon/components/conversation/PilulaStatus.vue';
import BotaoMacros from 'dashboard/routes/dashboard/ramon/components/conversation/BotaoMacros.vue';
import LeadFollowUpBanner from 'dashboard/routes/dashboard/ramon/components/conversation/LeadFollowUpBanner.vue';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import SeloWhats from 'dashboard/routes/dashboard/ramon/components/SeloWhats.vue';
import LeadPanelToggle from 'dashboard/routes/dashboard/ramon/components/conversation/LeadPanelToggle.vue';
import IaDaConversa from 'dashboard/routes/dashboard/ramon/components/conversation/IaDaConversa.vue';
import { conversationListPageURL } from 'dashboard/helper/URLHelper';
import { useInbox } from 'dashboard/composables/useInbox';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { useAlert } from 'dashboard/composables';
import { useI18n } from 'vue-i18n';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { getTypingUsersText } from 'dashboard/helper/commons';
import { useEquipeStore } from 'dashboard/stores/equipe';
import { identidadeConversa } from 'dashboard/routes/dashboard/ramon/helpers/equipe';
import {
  recolhimento,
  CONVERSA_NO_DOCK,
} from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import { ehEscritorio } from 'dashboard/routes/dashboard/ramon/helpers/escritorio';
import {
  TEXTO_NOME,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const props = defineProps({
  chat: {
    type: Object,
    default: () => ({}),
  },
  showBackButton: {
    type: Boolean,
    default: false,
  },
});

const { t } = useI18n();
const store = useStore();
const route = useRoute();
const conversationHeader = ref(null);
// FORK(ramon, visual P05): a largura da coluna decide o que recolhe (helpers/cabecalho.js)
const { width } = useElementSize(conversationHeader, undefined, {
  box: 'border-box',
});
const { isAWebWidgetInbox, isAWhatsAppChannel } = useInbox();
const { uiSettings } = useUISettings();

const currentChat = computed(() => store.getters.getSelectedChat);
const accountId = computed(() => store.getters.getCurrentAccountId);

const chatMetadata = computed(() => props.chat.meta);

const backButtonUrl = computed(() => {
  const {
    params: { inbox_id: inboxId, label, teamId, id: customViewId },
    name,
  } = route;

  const conversationTypeMap = {
    conversation_through_mentions: 'mention',
    conversation_through_participating: 'participating',
    conversation_through_unattended: 'unattended',
  };
  return conversationListPageURL({
    accountId: accountId.value,
    inboxId,
    label,
    teamId,
    conversationType: conversationTypeMap[name],
    customViewId,
  });
});

const isHMACVerified = computed(() => {
  if (!isAWebWidgetInbox.value) {
    return true;
  }
  return chatMetadata.value.hmac_verified;
});

const currentContact = computed(() =>
  store.getters['contacts/getContact'](props.chat.meta.sender.id)
);

const inbox = computed(() => {
  const { inbox_id: inboxId } = props.chat;
  return store.getters['inboxes/getInbox'](inboxId);
});

// FORK(ramon): caixa Equipe. Topo de WhatsApp: foto, nome e participantes ou quem digita.
const equipeStore = useEquipeStore();
const equipe = computed(() => !!inbox.value?.equipe);
const identidade = computed(() =>
  equipe.value
    ? identidadeConversa(props.chat, store.getters.getCurrentUserID)
    : null
);
const nomeTopo = computed(
  () => identidade.value?.nome ?? currentContact.value.name
);
const fotoTopo = computed(() =>
  identidade.value ? identidade.value.foto : currentContact.value.thumbnail
);
const digitandoEquipe = computed(() => {
  const pessoas =
    store.getters['conversationTypingStatus/getUserList'](props.chat.id) || [];
  if (!equipe.value || !pessoas.length) return '';
  const [chave, params] = getTypingUsersText(pessoas);
  return `${t(chave, params)}…`;
});
const participantesEquipe = computed(() => {
  const total = equipeStore.participantes[props.chat.id]?.length;
  if (!equipe.value || props.chat.equipe_tipo !== 'grupo' || !total) return '';
  return t('RAMON.EQUIPE.PARTICIPANTES', total);
});

// Equipe: cabeçalho de hoje; as demais caixas: 48 numa linha, recolhida por `recolhimento`.
const escritorio = computed(() => ehEscritorio(inbox.value));
const painelAberto = computed(() =>
  Boolean(uiSettings.value.is_contact_sidebar_open)
);
const status = computed(() => currentChat.value.status);
const snoozedUntil = computed(() => currentChat.value.snoozed_until);
// FORK(ramon): no dock o cabeçalho é compacto; ligação e painel vão ao ⋯ (o MoreActions lê o dock)
const noDock = !!inject(CONVERSA_NO_DOCK, null)?.compacto;
const degraus = computed(() =>
  recolhimento(width.value, {
    escritorio: escritorio.value,
    painelAberto: painelAberto.value,
    status: status.value,
    compacto: noDock,
  })
);
const SEPARADOR = '·';

const hasSlaPolicyId = computed(() => props.chat?.sla_policy_id);

const copyConversationId = async () => {
  try {
    await copyTextToClipboard(String(props.chat.id));
    useAlert(t('CONVERSATION.HEADER.COPY_ID_SUCCESS'));
  } catch (error) {
    // error
  }
};
</script>

<template>
  <div
    v-if="equipe"
    ref="conversationHeader"
    class="flex flex-col gap-3 items-center justify-between flex-1 w-full min-w-0 xl:flex-row px-3 pt-3 pb-2 h-16"
  >
    <div
      class="flex items-center justify-start w-full xl:w-auto max-w-full min-w-0 xl:flex-1"
    >
      <BackButton
        v-if="showBackButton && !noDock"
        :back-url="backButtonUrl"
        class="ltr:mr-2 rtl:ml-2"
      />
      <Avatar
        :name="nomeTopo"
        :src="fotoTopo"
        :size="40"
        rounded-full
        :status="currentContact.availability_status"
        hide-offline-status
      />
      <div
        class="flex flex-col items-start min-w-0 ml-2 overflow-hidden rtl:ml-0 rtl:mr-2"
      >
        <div class="flex flex-row items-center max-w-full gap-1 p-0 m-0">
          <span
            class="text-sm font-medium truncate leading-tight text-n-slate-12"
          >
            {{ nomeTopo }}
          </span>
          <fluent-icon
            v-if="!isHMACVerified"
            v-tooltip="$t('CONVERSATION.UNVERIFIED_SESSION')"
            size="14"
            class="text-n-amber-10 my-0 mx-0 min-w-[14px] flex-shrink-0"
            icon="warning"
          />
        </div>
        <div
          class="max-w-full text-xs truncate"
          :class="
            digitandoEquipe
              ? 'font-medium text-[rgb(var(--ramon-nao-lida-texto))]'
              : 'text-n-slate-11'
          "
        >
          {{ digitandoEquipe || participantesEquipe }}
        </div>
      </div>
    </div>
  </div>
  <div
    v-else
    ref="conversationHeader"
    class="flex h-12 w-full min-w-0 items-center gap-1.5 px-4"
  >
    <BackButton
      v-if="showBackButton && !noDock"
      :back-url="backButtonUrl"
      class="ltr:mr-2 rtl:ml-2"
    />
    <span v-if="!degraus.semAvatar" class="relative mr-1.5 shrink-0">
      <Avatar
        v-if="fotoTopo"
        :name="nomeTopo"
        :src="fotoTopo"
        :size="36"
        rounded-full
      />
      <AvatarIniciais v-else :nome="nomeTopo" :tamanho="36" tipo="pessoa" />
      <!-- selo a -3px do canto: base.css .selo-wa do mockup -->
      <SeloWhats
        v-if="isAWhatsAppChannel"
        :tamanho="16"
        class="absolute -bottom-[3px] -right-[3px]"
      />
    </span>
    <div class="mr-0.5 flex min-w-[72px] shrink flex-col">
      <div class="flex items-center gap-1">
        <span
          class="truncate font-semibold text-n-slate-12"
          :class="TEXTO_NOME"
        >
          {{ nomeTopo }}
        </span>
        <fluent-icon
          v-if="!isHMACVerified"
          v-tooltip="$t('CONVERSATION.UNVERIFIED_SESSION')"
          size="14"
          class="text-n-amber-10 my-0 mx-0 min-w-[14px] flex-shrink-0"
          icon="warning"
        />
      </div>
      <div
        v-if="degraus.subtitulo"
        class="flex items-center gap-1 truncate text-n-slate-10"
        :class="TEXTO_META"
      >
        <template v-if="degraus.motivoNoSubtitulo">
          <span class="truncate">
            {{ $t('RAMON.CABECALHO.STATUS.MOTIVO_ESCRITORIO') }}
          </span>
          <span>{{ SEPARADOR }}</span>
        </template>
        <button
          type="button"
          class="shrink-0 !p-0 hover:text-n-slate-12"
          @click="copyConversationId"
        >
          {{ `#${chat.id}` }}
        </button>
        <template v-if="!degraus.motivoNoSubtitulo && inbox?.name">
          <span>{{ SEPARADOR }}</span>
          <span class="truncate">{{ inbox.name }}</span>
        </template>
      </div>
    </div>
    <EtapaNoCabecalho
      v-if="!escritorio && currentChat.id"
      :conversation-id="chat.id"
      :compacta="degraus.etapaCompacta"
    />
    <span class="flex-1" />
    <SLACardLabel
      v-if="hasSlaPolicyId"
      :chat="chat"
      :show-extended-info="!noDock"
      :parent-width="width"
      class="hidden md:flex"
    />
    <LeadFollowUpBanner :compacto="degraus.bannerCompacto" />
    <ConversationCallButton v-if="!noDock" :inbox="inbox" :chat="currentChat" />
    <IaDaConversa
      v-if="currentChat.id"
      :so-icone="degraus.iaSoIcone"
      :escritorio="escritorio"
    />
    <PilulaStatus
      v-if="!degraus.pilulaEMacrosNoMais"
      :status="status"
      :snoozed-until="snoozedUntil"
      :escritorio="escritorio"
      :so-icone="degraus.pilulaSoIcone"
      :sem-motivo="degraus.motivoNoSubtitulo"
    />
    <BotaoMacros
      v-if="!degraus.pilulaEMacrosNoMais"
      :conversation-id="currentChat.id"
      :so-icone="degraus.macrosSoIcone"
    />
    <MoreActions :conversation-id="currentChat.id" :degraus="degraus" />
    <LeadPanelToggle v-if="!noDock" :escritorio="escritorio" />
  </div>
</template>
