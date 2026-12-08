<script setup>
import { ref, computed } from 'vue';
import { useAlert } from 'dashboard/composables';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useEmitter } from 'dashboard/composables/emitter';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { useConversationRequiredAttributes } from 'dashboard/composables/useConversationRequiredAttributes';

import wootConstants from 'dashboard/constants/globals';
import {
  CMD_REOPEN_CONVERSATION,
  CMD_RESOLVE_CONVERSATION,
} from 'dashboard/helper/commandbar/events';

import SubmenuAdiar from 'dashboard/routes/dashboard/ramon/components/conversation/SubmenuAdiar.vue';
import {
  BOTAO_CABECALHO,
  BOTAO_DIVIDIDO,
  SEGMENTO_DIVIDIDO,
  ABERTO_DIVIDIDO,
  ABERTO_SEGMENTO,
  MENU_FLUTUANTE,
  ITEM_POP,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import ConversationResolveAttributesModal from 'dashboard/components-next/ConversationWorkflow/ConversationResolveAttributesModal.vue';

// FORK-PONTO (ramon, visual P05): pele do cabeçalho. semMenu (degrau 900) tira o
// ⌄ (Adiar/Pendente vão para o ⋯); soIcone (degrau 640) deixa só o ícone.
const props = defineProps({
  semMenu: { type: Boolean, default: false },
  soIcone: { type: Boolean, default: false },
});

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
const { checkMissingAttributes } = useConversationRequiredAttributes();

const arrowDownButtonRef = ref(null);
const isLoading = ref(false);
const resolveAttributesModalRef = ref(null);

const menuAberto = ref(false);
const submenuAberto = ref(false);
const fecharMenu = () => {
  menuAberto.value = false;
  submenuAberto.value = false;
};
onKeyStroke('Escape', () => {
  if (menuAberto.value) fecharMenu();
});

const currentChat = computed(() => getters.getSelectedChat.value);

const isOpen = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.OPEN
);
const isPending = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.PENDING
);
const isResolved = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.RESOLVED
);
const isSnoozed = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.SNOOZED
);

// FORK-PONTO (ramon): na caixa do escritório, Pendente = a IA respondeu e a Recepção confere ("Conferir andamento");
// conferir é Resolver, num clique — sem passar por "Abrir" (decisão Eduardo 03/12).
const resolverDireto = computed(
  () =>
    isPending.value &&
    !!getters['inboxes/getInbox'].value(currentChat.value.inbox_id)
      ?.portaria_enabled
);

const showAdditionalActions = computed(
  () => !isPending.value && !isSnoozed.value
);
const getConversationParams = () => {
  const allConversations = document.querySelectorAll(
    '.conversations-list .conversation'
  );

  const activeConversation = document.querySelector(
    'div.conversations-list div.conversation.active'
  );
  const activeConversationIndex = [...allConversations].indexOf(
    activeConversation
  );
  const lastConversationIndex = allConversations.length - 1;

  return {
    all: allConversations,
    activeIndex: activeConversationIndex,
    lastIndex: lastConversationIndex,
  };
};

const toggleStatus = (status, snoozedUntil, customAttributes = null) => {
  fecharMenu();
  isLoading.value = true;

  const payload = {
    conversationId: currentChat.value.id,
    status,
    snoozedUntil,
  };

  if (customAttributes) {
    payload.customAttributes = customAttributes;
  }

  store.dispatch('toggleStatus', payload).then(() => {
    useAlert(t('CONVERSATION.CHANGE_STATUS'));
    isLoading.value = false;
  });
};

const handleResolveWithAttributes = ({ attributes, context }) => {
  if (context) {
    const currentCustomAttributes = currentChat.value.custom_attributes || {};
    const mergedAttributes = { ...currentCustomAttributes, ...attributes };
    toggleStatus(
      wootConstants.STATUS_TYPE.RESOLVED,
      context.snoozedUntil,
      mergedAttributes
    );
  }
};

const onCmdOpenConversation = () => {
  toggleStatus(wootConstants.STATUS_TYPE.OPEN);
};

const onCmdResolveConversation = () => {
  const currentCustomAttributes = currentChat.value.custom_attributes || {};
  const { hasMissing, missing } = checkMissingAttributes(
    currentCustomAttributes
  );

  if (hasMissing) {
    const conversationContext = {
      id: currentChat.value.id,
      snoozedUntil: null,
    };
    resolveAttributesModalRef.value?.open(
      missing,
      currentCustomAttributes,
      conversationContext
    );
  } else {
    toggleStatus(wootConstants.STATUS_TYPE.RESOLVED);
  }
};

// Qual é o botão principal agora (rótulo, ícone e ação).
const principal = computed(() => {
  if (resolverDireto.value || isOpen.value) {
    return {
      rotulo: t('CONVERSATION.HEADER.RESOLVE_ACTION'),
      icone: 'i-lucide-circle-check',
      acao: onCmdResolveConversation,
    };
  }
  if (isResolved.value) {
    return {
      rotulo: t('CONVERSATION.HEADER.REOPEN_ACTION'),
      icone: 'i-lucide-rotate-ccw',
      acao: onCmdOpenConversation,
    };
  }
  return {
    rotulo: t('CONVERSATION.HEADER.OPEN_ACTION'),
    icone: 'i-lucide-circle-dot',
    acao: onCmdOpenConversation,
  };
});
const iconeDoPrincipal = computed(() =>
  isLoading.value
    ? 'i-lucide-loader-circle animate-spin'
    : principal.value.icone
);
// Dividido só com ⌄ (abertas/resolvidas, sem os degraus que o tiram).
const dividido = computed(
  () => showAdditionalActions.value && !props.semMenu && !props.soIcone
);

const keyboardEvents = {
  'Alt+KeyM': {
    action: () => arrowDownButtonRef.value?.click(),
    allowOnFocusedInput: true,
  },
  'Alt+KeyE': {
    action: async () => {
      onCmdResolveConversation();
    },
  },
  '$mod+Alt+KeyE': {
    action: async event => {
      const { all, activeIndex, lastIndex } = getConversationParams();
      onCmdResolveConversation();

      if (activeIndex < lastIndex) {
        all[activeIndex + 1].click();
      } else if (all.length > 1) {
        all[0].click();
        document.querySelector('.conversations-list').scrollTop = 0;
      }
      event.preventDefault();
    },
  },
};

useKeyboardEvents(keyboardEvents);

useEmitter(CMD_REOPEN_CONVERSATION, onCmdOpenConversation);
useEmitter(CMD_RESOLVE_CONVERSATION, onCmdResolveConversation);
</script>

<template>
  <div
    v-on-click-outside="fecharMenu"
    class="relative flex items-center resolve-actions"
  >
    <!-- Dividido "Resolver | ⌄" (aberta) ou "Reabrir | ⌄" (resolvida) -->
    <div
      v-if="dividido"
      class="bg-n-surface-1"
      :class="[BOTAO_DIVIDIDO, menuAberto && ABERTO_DIVIDIDO]"
    >
      <button
        type="button"
        data-testid="resolver-principal"
        :disabled="isLoading"
        class="gap-1.5 px-3 font-medium text-n-slate-12"
        :class="[SEGMENTO_DIVIDIDO, TEXTO_UI]"
        @click="principal.acao"
      >
        <span :class="iconeDoPrincipal" class="size-4 shrink-0" />
        {{ principal.rotulo }}
      </button>
      <button
        ref="arrowDownButtonRef"
        type="button"
        aria-haspopup="menu"
        :aria-expanded="menuAberto"
        :aria-label="t('RAMON.CABECALHO.RESOLVER.MENU_ARIA')"
        :title="t('RAMON.CABECALHO.RESOLVER.MENU_TITLE')"
        :disabled="isLoading"
        class="w-[30px] justify-center border-l border-solid border-n-weak text-n-slate-11"
        :class="[SEGMENTO_DIVIDIDO, menuAberto && ABERTO_SEGMENTO]"
        @click="menuAberto = !menuAberto"
      >
        <span class="i-lucide-chevron-down size-3" />
      </button>
    </div>
    <!-- Um botão só: Abrir (Pendente do comercial / Adiada), resolver-direto (Escritório) ou sem ⌄ -->
    <button
      v-else
      type="button"
      :data-testid="resolverDireto ? 'resolver-direto' : 'resolver-principal'"
      :disabled="isLoading"
      :aria-label="soIcone ? principal.rotulo : undefined"
      :title="soIcone ? principal.rotulo : undefined"
      :class="[BOTAO_CABECALHO, soIcone && 'w-8 justify-center !px-0']"
      @click="principal.acao"
    >
      <span :class="iconeDoPrincipal" class="size-4 shrink-0" />
      <template v-if="!soIcone">{{ principal.rotulo }}</template>
    </button>
    <div
      v-if="menuAberto && dividido"
      role="menu"
      data-testid="resolver-menu"
      class="absolute right-0 top-full mt-1.5 w-[232px]"
      :class="MENU_FLUTUANTE"
    >
      <button
        type="button"
        role="menuitem"
        data-testid="resolver-menu-principal"
        :class="ITEM_POP"
        @click="principal.acao"
      >
        <span
          :class="principal.icone"
          class="size-4 shrink-0 text-n-slate-10"
        />
        <span>{{ principal.rotulo }}</span>
      </button>
      <div class="relative">
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          data-testid="resolver-adiar"
          :aria-expanded="submenuAberto"
          :class="[ITEM_POP, submenuAberto && ABERTO_SEGMENTO]"
          @click="submenuAberto = !submenuAberto"
        >
          <span class="i-lucide-alarm-clock size-4 shrink-0 text-n-slate-10" />
          <span>{{ t('RAMON.CABECALHO.RESOLVER.ADIAR') }}</span>
          <span
            class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10"
          />
        </button>
        <SubmenuAdiar
          v-if="submenuAberto"
          :conversation-id="currentChat.id"
          @feito="fecharMenu"
        />
      </div>
      <button
        type="button"
        role="menuitem"
        data-testid="resolver-pendente"
        :class="ITEM_POP"
        @click="toggleStatus(wootConstants.STATUS_TYPE.PENDING)"
      >
        <span class="i-lucide-clock size-4 shrink-0 text-n-slate-10" />
        <span>{{ t('RAMON.CABECALHO.RESOLVER.PENDENTE') }}</span>
      </button>
    </div>
    <ConversationResolveAttributesModal
      ref="resolveAttributesModalRef"
      @submit="handleResolveWithAttributes"
    />
  </div>
</template>
