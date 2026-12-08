<script>
import { ref } from 'vue';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import FileUpload from 'vue-upload-component';
import * as ActiveStorage from 'activestorage';
import inboxMixin from 'shared/mixins/inboxMixin';
import { FEATURE_FLAGS } from 'dashboard/featureFlags';
import { getAllowedFileTypesByChannel } from '@chatwoot/utils';
import VideoCallButton from '../VideoCallButton.vue';
import { INBOX_TYPES } from 'dashboard/helper/inbox';
import { mapGetters } from 'vuex';
import { vOnClickOutside } from '@vueuse/components';
import NextButton from 'dashboard/components-next/button/Button.vue';
import {
  CAIXA_ICONE,
  CAIXA_BOTAO,
  AVISO_TEXTO,
  MENU,
  LINHA,
  FOCO_ANEL,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import BotaoSugerirHorarios from 'dashboard/routes/dashboard/ramon/components/conversation/BotaoSugerirHorarios.vue';
import BotaoAndamento from 'dashboard/routes/dashboard/ramon/components/conversation/BotaoAndamento.vue';

export default {
  name: 'ReplyBottomPanel',
  components: {
    NextButton,
    FileUpload,
    VideoCallButton,
    BotaoSugerirHorarios,
    BotaoAndamento,
  },
  directives: {
    OnClickOutside: vOnClickOutside,
  },
  mixins: [inboxMixin],
  props: {
    isNote: {
      type: Boolean,
      default: false,
    },
    onSend: {
      type: Function,
      default: () => {},
    },
    sendButtonText: {
      type: String,
      default: '',
    },
    recordingAudioDurationText: {
      type: String,
      default: '00:00',
    },
    // inbox prop is used in /mixins/inboxMixin,
    // remove this props when refactoring to composable if not needed
    // eslint-disable-next-line vue/no-unused-properties
    inbox: {
      type: Object,
      default: () => ({}),
    },
    showFileUpload: {
      type: Boolean,
      default: false,
    },
    showAudioRecorder: {
      type: Boolean,
      default: false,
    },
    onFileUpload: {
      type: Function,
      default: () => {},
    },
    toggleEmojiPicker: {
      type: Function,
      default: () => {},
    },
    toggleAudioRecorder: {
      type: Function,
      default: () => {},
    },
    toggleAudioRecorderPlayPause: {
      type: Function,
      default: () => {},
    },
    isRecordingAudio: {
      type: Boolean,
      default: false,
    },
    recordingAudioState: {
      type: String,
      default: '',
    },
    isSendDisabled: {
      type: Boolean,
      default: false,
    },
    isOnPrivateNote: {
      type: Boolean,
      default: false,
    },
    enableMultipleFileUpload: {
      type: Boolean,
      default: true,
    },
    enableWhatsAppTemplates: {
      type: Boolean,
      default: false,
    },
    enableContentTemplates: {
      type: Boolean,
      default: false,
    },
    conversationId: {
      type: Number,
      required: true,
    },
    // eslint-disable-next-line vue/no-unused-properties
    message: {
      type: String,
      default: '',
    },
    newConversationModalActive: {
      type: Boolean,
      default: false,
    },
    portalSlug: {
      type: String,
      required: true,
    },
    conversationType: {
      type: String,
      default: '',
    },
    showQuotedReplyToggle: {
      type: Boolean,
      default: false,
    },
    quotedReplyEnabled: {
      type: Boolean,
      default: false,
    },
    isEditorDisabled: {
      type: Boolean,
      default: false,
    },
    // FORK(ramon): caixa Equipe. Só emoji, anexo, áudio e enviar, em linha com o campo.
    equipe: {
      type: Boolean,
      default: false,
    },
    // FORK(ramon): degraus da caixa (caixaDeResposta.js): rotuloAcao, modelosNoMais.
    degraus: {
      type: Object,
      default: () => ({}),
    },
  },
  emits: [
    'toggleInsertArticle',
    'selectWhatsappTemplate',
    'selectContentTemplate',
    'toggleQuotedReply',
    'mencionar',
  ],
  setup(props) {
    const { setSignatureFlagForInbox, fetchSignatureFlagFromUISettings } =
      useUISettings();

    const uploadRef = ref(false);

    const keyboardEvents = {
      '$mod+Alt+KeyA': {
        action: () => {
          // Skip if editor is disabled (e.g., WhatsApp 24-hour window expired)
          if (props.isEditorDisabled) return;

          // TODO: This is really hacky, we need to replace the file picker component with
          // a custom one, where the logic and the component markup is isolated.
          // Once we have the custom component, we can remove the hacky logic below.

          const uploadTriggerButton = document.querySelector(
            '#conversationAttachment'
          );
          if (uploadTriggerButton) uploadTriggerButton.click();
        },
        allowOnFocusedInput: true,
      },
    };

    useKeyboardEvents(keyboardEvents);

    return {
      setSignatureFlagForInbox,
      fetchSignatureFlagFromUISettings,
      uploadRef,
      maisRef: ref(null),
      maisAberto: ref(false),
      CAIXA_ICONE,
      CAIXA_BOTAO,
      AVISO_TEXTO,
      MENU,
      LINHA,
      FOCO_ANEL,
      TEXTO_META,
    };
  },
  computed: {
    ...mapGetters({
      accountId: 'getCurrentAccountId',
      isFeatureEnabledonAccount: 'accounts/isFeatureEnabledonAccount',
      uiFlags: 'integrations/getUIFlags',
    }),
    wrapClass() {
      return {
        'is-note-mode': this.isNote,
      };
    },
    showAttachButton() {
      if (this.isEditorDisabled) return false;
      return this.showFileUpload || this.isNote;
    },
    showAudioRecorderButton() {
      if (this.isEditorDisabled) return false;
      if (this.isALineChannel || this.isATiktokChannel) {
        return false;
      }
      // Disable audio recorder for safari browser as recording is not supported
      // const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(
      //   navigator.userAgent
      // );

      return (
        this.isFeatureEnabledonAccount(
          this.accountId,
          FEATURE_FLAGS.VOICE_RECORDER
        ) && this.showAudioRecorder
        // !isSafari
      );
    },
    showAudioPlayStopButton() {
      if (this.isEditorDisabled) return false;
      return this.showAudioRecorder && this.isRecordingAudio;
    },
    isInstagramDM() {
      return this.conversationType === 'instagram_direct_message';
    },
    allowedFileTypes() {
      if (this.isOnPrivateNote) {
        return getAllowedFileTypesByChannel();
      }

      let channelType = this.channelType || this.inbox?.channel_type;
      if (this.isAnInstagramChannel || this.isInstagramDM) {
        channelType = INBOX_TYPES.INSTAGRAM;
      }

      return getAllowedFileTypesByChannel({
        channelType,
        medium: this.inbox?.medium,
      });
    },
    enableDragAndDrop() {
      return !this.newConversationModalActive;
    },
    audioRecorderPlayStopIcon() {
      switch (this.recordingAudioState) {
        // playing paused recording stopped inactive destroyed
        case 'playing':
          return this.equipe ? 'i-ph-pause' : 'i-lucide-pause';
        case 'paused':
        case 'stopped':
          return this.equipe ? 'i-ph-play' : 'i-lucide-play';
        default:
          return this.equipe ? 'i-ph-stop' : 'i-lucide-square';
      }
    },
    showMessageSignatureButton() {
      if (this.isEditorDisabled || this.equipe) return false;
      return !this.isOnPrivateNote;
    },
    sendWithSignature() {
      // channelType is sourced from inboxMixin
      return this.fetchSignatureFlagFromUISettings(this.channelType);
    },
    signatureToggleTooltip() {
      return this.sendWithSignature
        ? this.$t('CONVERSATION.FOOTER.DISABLE_SIGN_TOOLTIP')
        : this.$t('CONVERSATION.FOOTER.ENABLE_SIGN_TOOLTIP');
    },
    enableInsertArticleInReply() {
      return !this.equipe && this.portalSlug;
    },
    iconeClasse() {
      return this.equipe ? '' : CAIXA_ICONE;
    },
    modelosNaLinha() {
      return (
        (this.enableWhatsAppTemplates || this.enableContentTemplates) &&
        // janela de 24 h fechada: os Modelos são a única forma de falar com o cliente
        (this.isEditorDisabled || !this.degraus.modelosNoMais)
      );
    },
    itensDoMais() {
      if (this.equipe) return [];
      const itens = [];
      if (this.showMessageSignatureButton) {
        itens.push({
          id: 'assinatura',
          texto: this.signatureToggleTooltip,
          acao: this.toggleMessageSignature,
        });
      }
      if (this.showQuotedReplyToggle) {
        itens.push({
          id: 'citar',
          texto: this.quotedReplyToggleTooltip,
          acao: () => this.$emit('toggleQuotedReply'),
        });
      }
      if (this.enableInsertArticleInReply) {
        itens.push({
          id: 'artigo',
          texto: this.$t('HELP_CENTER.ARTICLE_SEARCH.OPEN_ARTICLE_SEARCH'),
          acao: this.toggleInsertArticle,
        });
      }
      if (
        !this.modelosNaLinha &&
        (this.enableWhatsAppTemplates || this.enableContentTemplates)
      ) {
        itens.push({
          id: 'modelos',
          texto: this.$t('RAMON.CAIXA.MODELOS'),
          acao: () =>
            this.$emit(
              this.enableWhatsAppTemplates
                ? 'selectWhatsappTemplate'
                : 'selectContentTemplate'
            ),
        });
      }
      return itens;
    },
    isFetchingAppIntegrations() {
      return this.uiFlags.isFetching;
    },
    quotedReplyToggleTooltip() {
      return this.quotedReplyEnabled
        ? this.$t('CONVERSATION.REPLYBOX.QUOTED_REPLY.DISABLE_TOOLTIP')
        : this.$t('CONVERSATION.REPLYBOX.QUOTED_REPLY.ENABLE_TOOLTIP');
    },
  },
  watch: {
    itensDoMais(itens) {
      if (!itens.length) this.maisAberto = false;
    },
  },
  mounted() {
    ActiveStorage.start();
  },
  methods: {
    toggleMessageSignature() {
      this.setSignatureFlagForInbox(this.channelType, !this.sendWithSignature);
    },
    toggleInsertArticle() {
      this.$emit('toggleInsertArticle');
    },
    escolherDoMais(item) {
      this.maisAberto = false;
      item.acao();
    },
  },
};
</script>

<template>
  <div :class="[equipe ? 'contents' : 'flex items-center gap-0.5', wrapClass]">
    <div
      :class="
        equipe
          ? 'left-wrap order-1 h-10 !gap-0.5'
          : 'flex min-w-0 items-center gap-0.5'
      "
    >
      <NextButton
        v-if="!isEditorDisabled"
        v-tooltip.top-end="$t('CONVERSATION.REPLYBOX.TIP_EMOJI_ICON')"
        :icon="equipe ? 'i-ph-smiley-sticker' : 'i-lucide-smile'"
        variant="ghost"
        :class="iconeClasse"
        slate
        :faded="equipe"
        sm
        @click="toggleEmojiPicker"
      />
      <FileUpload
        v-if="showAttachButton"
        ref="uploadRef"
        v-tooltip.top-end="$t('CONVERSATION.REPLYBOX.TIP_ATTACH_ICON')"
        input-id="conversationAttachment"
        :size="4096 * 4096"
        :accept="allowedFileTypes"
        :multiple="enableMultipleFileUpload"
        :drop="enableDragAndDrop"
        :drop-directory="false"
        :data="{
          direct_upload_url: '/rails/active_storage/direct_uploads',
          direct_upload: true,
        }"
        @input-file="onFileUpload"
      >
        <NextButton
          v-if="showAttachButton"
          v-tooltip.top-end="$t('CONVERSATION.REPLYBOX.TIP_ATTACH_ICON')"
          :icon="equipe ? 'i-ph-paperclip' : 'i-lucide-paperclip'"
          variant="ghost"
          :class="iconeClasse"
          slate
          :faded="equipe"
          sm
        />
      </FileUpload>
      <NextButton
        v-if="!equipe && isNote && !isEditorDisabled"
        v-tooltip.top-end="$t('RAMON.CAIXA.MENCIONAR_ARIA')"
        icon="i-lucide-at-sign"
        data-testid="caixa-mencionar"
        :aria-label="$t('RAMON.CAIXA.MENCIONAR_ARIA')"
        variant="ghost"
        :class="CAIXA_ICONE"
        slate
        sm
        @click="$emit('mencionar')"
      />
      <NextButton
        v-if="showAudioRecorderButton"
        v-tooltip.top-end="$t('CONVERSATION.REPLYBOX.TIP_AUDIORECORDER_ICON')"
        :icon="
          equipe
            ? !isRecordingAudio
              ? 'i-ph-microphone'
              : 'i-ph-microphone-slash'
            : !isRecordingAudio
              ? 'i-lucide-mic'
              : 'i-lucide-mic-off'
        "
        variant="ghost"
        :class="iconeClasse"
        slate
        :faded="equipe"
        sm
        @click="toggleAudioRecorder"
      />
      <NextButton
        v-if="showAudioPlayStopButton"
        :icon="audioRecorderPlayStopIcon"
        :variant="equipe ? undefined : 'ghost'"
        slate
        :faded="equipe"
        sm
        :label="recordingAudioDurationText"
        @click="toggleAudioRecorderPlayPause"
      />
      <NextButton
        v-if="equipe && showQuotedReplyToggle"
        v-tooltip.top-end="quotedReplyToggleTooltip"
        icon="i-ph-quotes"
        :variant="quotedReplyEnabled ? 'solid' : 'faded'"
        color="slate"
        sm
        :aria-pressed="quotedReplyEnabled"
        @click="$emit('toggleQuotedReply')"
      />
      <NextButton
        v-if="enableWhatsAppTemplates && (equipe || modelosNaLinha)"
        v-tooltip.top-end="$t('CONVERSATION.FOOTER.WHATSAPP_TEMPLATES')"
        :icon="equipe ? 'i-ph-whatsapp-logo' : 'i-lucide-file-text'"
        :aria-label="equipe ? undefined : $t('RAMON.CAIXA.MODELOS')"
        variant="ghost"
        :class="iconeClasse"
        slate
        :faded="equipe"
        sm
        @click="$emit('selectWhatsappTemplate')"
      />
      <NextButton
        v-if="enableContentTemplates && (equipe || modelosNaLinha)"
        v-tooltip.top-end="'Content Templates'"
        :icon="equipe ? 'i-ph-whatsapp-logo' : 'i-lucide-file-text'"
        :aria-label="equipe ? undefined : $t('RAMON.CAIXA.MODELOS')"
        variant="ghost"
        :class="iconeClasse"
        slate
        :faded="equipe"
        sm
        @click="$emit('selectContentTemplate')"
      />
      <VideoCallButton
        v-if="
          !equipe &&
          (isAWebWidgetInbox || isAPIInbox) &&
          !isOnPrivateNote &&
          !isEditorDisabled
        "
        :conversation-id="conversationId"
      />
      <transition name="modal-fade">
        <div
          v-show="uploadRef && uploadRef.dropActive"
          class="flex fixed top-0 right-0 bottom-0 left-0 z-20 flex-col gap-2 justify-center items-center w-full h-full text-n-slate-12 bg-modal-backdrop-light dark:bg-modal-backdrop-dark"
        >
          <fluent-icon icon="cloud-backup" size="40" />
          <h4 class="text-2xl break-words text-n-slate-12">
            {{ $t('CONVERSATION.REPLYBOX.DRAG_DROP') }}
          </h4>
        </div>
      </transition>
      <BotaoSugerirHorarios
        v-if="!isNote && !isEditorDisabled && !equipe"
        :com-rotulo="!!degraus.rotuloAcao"
      />
      <BotaoAndamento
        v-if="!isNote && !isEditorDisabled && !equipe"
        :com-rotulo="!!degraus.rotuloAcao"
      />
      <div v-if="itensDoMais.length" class="relative">
        <NextButton
          ref="maisRef"
          v-tooltip.top-end="$t('RAMON.CAIXA.MAIS')"
          icon="i-lucide-ellipsis"
          data-testid="caixa-mais"
          :aria-label="$t('RAMON.CAIXA.MAIS')"
          :aria-expanded="maisAberto"
          variant="ghost"
          :class="[CAIXA_ICONE, maisAberto && '!bg-n-alpha-2 !text-n-slate-12']"
          slate
          sm
          @click="maisAberto = !maisAberto"
        />
        <div
          v-if="maisAberto"
          v-on-click-outside="[
            () => (maisAberto = false),
            { ignore: [maisRef] },
          ]"
          data-testid="caixa-mais-menu"
          class="absolute bottom-full start-0 z-20 mb-1.5 min-w-[200px]"
          :class="[MENU]"
        >
          <button
            v-for="item in itensDoMais"
            :key="item.id"
            type="button"
            class="text-n-slate-12"
            :class="[LINHA, FOCO_ANEL]"
            @click="escolherDoMais(item)"
          >
            {{ item.texto }}
          </button>
        </div>
      </div>
      <NextButton
        v-if="equipe && enableInsertArticleInReply"
        v-tooltip.top-end="$t('HELP_CENTER.ARTICLE_SEARCH.OPEN_ARTICLE_SEARCH')"
        icon="i-ph-article-ny-times"
        slate
        faded
        sm
        @click="toggleInsertArticle"
      />
    </div>
    <div
      :class="
        equipe ? 'right-wrap order-3' : 'ms-auto flex items-center gap-0.5'
      "
    >
      <NextButton
        v-if="equipe"
        v-tooltip.top-end="$t('CONVERSATION.REPLYBOX.SEND')"
        icon="i-ph-paper-plane-right-fill"
        type="submit"
        color="blue"
        :aria-label="$t('CONVERSATION.REPLYBOX.SEND')"
        :disabled="isSendDisabled"
        class="flex-shrink-0 !size-10 !rounded-full"
        @click="onSend"
      />
      <template v-else>
        <span
          v-if="isNote"
          data-testid="caixa-so-equipe"
          class="me-2 inline-flex items-center gap-1 truncate"
          :class="[AVISO_TEXTO, TEXTO_META]"
        >
          <span class="i-lucide-lock size-3 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ $t('RAMON.CAIXA.SO_EQUIPE') }}</span>
        </span>
        <slot v-if="!isNote && !isEditorDisabled" name="chave" />
        <NextButton
          v-tooltip.top-end="sendButtonText"
          data-testid="caixa-enviar"
          :icon="isNote ? 'i-lucide-lock' : 'i-lucide-send-horizontal'"
          :label="
            isNote ? $t('RAMON.CAIXA.SALVAR_NOTA') : $t('RAMON.CAIXA.ENVIAR')
          "
          :aria-label="sendButtonText"
          type="submit"
          sm
          color="blue"
          :disabled="isSendDisabled"
          class="flex-shrink-0"
          :class="[CAIXA_BOTAO]"
          @click="onSend"
        />
      </template>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.left-wrap {
  @apply items-center flex gap-2;
}

.right-wrap {
  @apply flex;
}

:deep(.file-uploads) {
  label {
    @apply cursor-pointer;
  }

  &:hover button {
    @apply enabled:bg-n-slate-9/20;
  }
}
</style>
