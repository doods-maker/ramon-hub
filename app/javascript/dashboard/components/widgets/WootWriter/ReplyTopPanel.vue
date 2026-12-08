<script>
import { ref } from 'vue';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { useCaptain } from 'dashboard/composables/useCaptain';
import { useTrack } from 'dashboard/composables';
import { vOnClickOutside } from '@vueuse/components';
import { REPLY_EDITOR_MODES, CHAR_LENGTH_WARNING } from './constants';
import { CAPTAIN_EVENTS } from 'dashboard/helper/AnalyticsHelper/events';
import NextButton from 'dashboard/components-next/button/Button.vue';
import {
  CAIXA_ABERTO,
  CAIXA_ICONE,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import ModoDaResposta from 'dashboard/routes/dashboard/ramon/components/conversation/ModoDaResposta.vue';
import CopilotMenuBar from './CopilotMenuBar.vue';

export default {
  name: 'ReplyTopPanel',
  components: {
    NextButton,
    ModoDaResposta,
    CopilotMenuBar,
  },
  directives: {
    OnClickOutside: vOnClickOutside,
  },
  props: {
    mode: {
      type: String,
      default: REPLY_EDITOR_MODES.REPLY,
    },
    isReplyRestricted: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    isEditorDisabled: {
      type: Boolean,
      default: false,
    },
    conversationId: {
      type: Number,
      default: null,
    },
    isMessageLengthReachingThreshold: {
      type: Boolean,
      default: () => false,
    },
    charactersRemaining: {
      type: Number,
      default: () => 0,
    },
    editorContent: {
      type: String,
      default: undefined,
    },
    hasContent: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['setReplyMode', 'toggleEditorSize', 'executeCopilotAction'],
  setup(props, { emit }) {
    const setReplyMode = mode => {
      emit('setReplyMode', mode);
    };
    const handleReplyClick = () => {
      if (props.isReplyRestricted) return;
      setReplyMode(REPLY_EDITOR_MODES.REPLY);
    };
    const handleNoteClick = () => {
      setReplyMode(REPLY_EDITOR_MODES.NOTE);
    };
    const { captainTasksEnabled } = useCaptain();
    const showCopilotMenu = ref(false);
    const copilotToggleRef = ref(null);

    const handleCopilotAction = (actionKey, data) => {
      emit('executeCopilotAction', actionKey, data || props.editorContent);
      showCopilotMenu.value = false;
    };

    const toggleCopilotMenu = () => {
      const isOpening = !showCopilotMenu.value;
      if (isOpening) {
        useTrack(CAPTAIN_EVENTS.EDITOR_AI_MENU_OPENED, {
          conversationId: props.conversationId,
          entryPoint: 'top_panel',
        });
      }
      showCopilotMenu.value = isOpening;
    };

    const handleClickOutside = () => {
      showCopilotMenu.value = false;
    };

    const keyboardEvents = {
      'Alt+KeyP': {
        action: () => handleNoteClick(),
        allowOnFocusedInput: false,
      },
      'Alt+KeyL': {
        action: () => handleReplyClick(),
        allowOnFocusedInput: false,
      },
    };
    useKeyboardEvents(keyboardEvents);

    return {
      setReplyMode,
      CAIXA_ICONE,
      CAIXA_ABERTO,
      handleReplyClick,
      handleNoteClick,
      REPLY_EDITOR_MODES,
      captainTasksEnabled,
      handleCopilotAction,
      showCopilotMenu,
      copilotToggleRef,
      toggleCopilotMenu,
      handleClickOutside,
    };
  },
  computed: {
    replyButtonClass() {
      return {
        'is-active': this.mode === REPLY_EDITOR_MODES.REPLY,
      };
    },
    noteButtonClass() {
      return {
        'is-active': this.mode === REPLY_EDITOR_MODES.NOTE,
      };
    },
    charLengthClass() {
      return this.charactersRemaining < 0 ? 'text-n-ruby-9' : 'text-n-slate-11';
    },
    characterLengthWarning() {
      return this.charactersRemaining < 0
        ? `${-this.charactersRemaining} ${CHAR_LENGTH_WARNING.NEGATIVE}`
        : `${this.charactersRemaining} ${CHAR_LENGTH_WARNING.UNDER_50}`;
    },
  },
  watch: {
    // Nota não tem Copiloto: o menu aberto não pode ficar para trás.
    mode(novo) {
      if (novo === REPLY_EDITOR_MODES.NOTE) this.showCopilotMenu = false;
    },
  },
};
</script>

<template>
  <div class="flex h-7 items-center gap-1">
    <ModoDaResposta
      :mode="mode"
      :disabled="disabled"
      :is-reply-restricted="isReplyRestricted"
      @escolher="setReplyMode"
    />
    <div class="flex flex-1 items-center">
      <div v-if="isMessageLengthReachingThreshold" class="text-xs">
        <span :class="charLengthClass">
          {{ characterLengthWarning }}
        </span>
      </div>
    </div>
    <div
      v-if="captainTasksEnabled && mode !== REPLY_EDITOR_MODES.NOTE"
      class="relative"
    >
      <NextButton
        ref="copilotToggleRef"
        v-tooltip.top="$t('RAMON.CAIXA.COPILOTO_DICA')"
        ghost
        slate
        sm
        icon="i-lucide-sparkles"
        data-testid="caixa-copiloto"
        :aria-label="$t('RAMON.CAIXA.COPILOTO')"
        :disabled="disabled || isEditorDisabled"
        :class="[CAIXA_ICONE, showCopilotMenu && CAIXA_ABERTO]"
        @click="toggleCopilotMenu"
      />
      <CopilotMenuBar
        v-if="showCopilotMenu"
        v-on-click-outside="[
          handleClickOutside,
          { ignore: [copilotToggleRef] },
        ]"
        :has-selection="false"
        :has-content="hasContent"
        :conversation-id="conversationId"
        class="ltr:right-0 rtl:left-0 bottom-full mb-2"
        @execute-copilot-action="handleCopilotAction"
      />
    </div>
    <NextButton
      v-tooltip.top="$t('RAMON.CAIXA.AMPLIAR_DICA')"
      ghost
      slate
      sm
      icon="i-lucide-maximize-2"
      data-testid="caixa-ampliar"
      :class="CAIXA_ICONE"
      :aria-label="$t('RAMON.CAIXA.AMPLIAR')"
      @click="$emit('toggleEditorSize')"
    />
  </div>
</template>
