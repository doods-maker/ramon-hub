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

import MenuAdiarPendente from 'dashboard/routes/dashboard/ramon/components/conversation/MenuAdiarPendente.vue';
import {
  ehEscritorio,
  porMundo,
} from 'dashboard/routes/dashboard/ramon/helpers/escritorio';
import {
  acaoPrincipal,
  CMD_MUDAR_STATUS,
} from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import { navegarMenu } from 'dashboard/routes/dashboard/ramon/helpers/navegarMenu';
import {
  BOTAO_CABECALHO,
  BOTAO_DIVIDIDO,
  SEGMENTO_DIVIDIDO,
  ABERTO_DIVIDIDO,
  ABERTO_SEGMENTO,
  MENU,
  ITEM_MENU,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import ConversationResolveAttributesModal from 'dashboard/components-next/ConversationWorkflow/ConversationResolveAttributesModal.vue';

// FORK-PONTO (ramon, visual P05): pele do cabeçalho. semMenu (degrau 900) tira o
// ⌄ (Adiar/Pendente vão para o ⋯); soIcone (degrau 640) deixa só o ícone.
// Sem o ⌄, Alt+M emite abrirMais (o ⋯ abre). Status muda só por toggleStatus.
const props = defineProps({
  semMenu: { type: Boolean, default: false },
  soIcone: { type: Boolean, default: false },
});
const emit = defineEmits(['abrirMais']);

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
const { checkMissingAttributes } = useConversationRequiredAttributes();

const arrowDownButtonRef = ref(null);
const isLoading = ref(false);
const resolveAttributesModalRef = ref(null);

const menuAberto = ref(false);
const fecharMenu = () => {
  menuAberto.value = false;
};
onKeyStroke('Escape', () => {
  if (menuAberto.value) fecharMenu();
});

const currentChat = computed(() => getters.getSelectedChat.value);

const isPending = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.PENDING
);
const isSnoozed = computed(
  () => currentChat.value.status === wootConstants.STATUS_TYPE.SNOOZED
);

// FORK-PONTO (ramon): na caixa do escritório, Pendente = a IA respondeu e a Recepção confere ("Conferir andamento");
// conferir é Resolver, num clique — sem passar por "Abrir" (decisão Eduardo 03/12). Regra em acaoPrincipal.
const escritorio = computed(() =>
  ehEscritorio(getters['inboxes/getInbox'].value(currentChat.value.inbox_id))
);
// rótulo do ⌄: no comercial o item é "Devolver à IA" (CV-06)
const ROTULO_DO_MENU = {
  escritorio: {
    aria: 'RAMON.CABECALHO.RESOLVER.MENU_ARIA',
    title: 'RAMON.CABECALHO.RESOLVER.MENU_TITLE',
  },
  comercial: {
    aria: 'RAMON.CABECALHO.RESOLVER.MENU_ARIA_COMERCIAL',
    title: 'RAMON.CABECALHO.RESOLVER.MENU_TITLE_COMERCIAL',
  },
};
const rotuloDoMenu = computed(() => porMundo(escritorio.value, ROTULO_DO_MENU));
const resolverDireto = computed(() => isPending.value && escritorio.value);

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

// Único caminho para mudar o status (⌄, ⋯, atalhos). Clique duplo não grava
// duas vezes; o menu fecha antes do await; falha avisa e destrava.
const toggleStatus = async (status, snoozedUntil, customAttributes = null) => {
  if (isLoading.value) return;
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

  try {
    await store.dispatch('toggleStatus', payload);
    useAlert(t('CONVERSATION.CHANGE_STATUS'));
  } catch (e) {
    useAlert(t('CONVERSATION.CHANGE_STATUS_FAILED'));
  } finally {
    isLoading.value = false;
  }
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

// Qual é o botão principal agora (rótulo, ícone e ação): helpers/cabecalho.
const principal = computed(() => {
  const a = acaoPrincipal(currentChat.value.status, escritorio.value);
  return {
    rotulo: t(a.chave),
    icone: a.icone,
    acao: a.resolve ? onCmdResolveConversation : onCmdOpenConversation,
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
    action: () => {
      if (dividido.value) arrowDownButtonRef.value?.click();
      else if (props.semMenu && showAdditionalActions.value) emit('abrirMais');
    },
    allowOnFocusedInput: true,
  },
  'Alt+KeyE': {
    action: async event => {
      // no Windows o Chrome abre o menu dele com Alt+E por cima do atalho
      event.preventDefault();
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
useEmitter(CMD_MUDAR_STATUS, ({ status, snoozedUntil }) =>
  toggleStatus(status, snoozedUntil)
);
</script>

<template>
  <div
    v-on-click-outside="fecharMenu"
    class="relative flex items-center resolve-actions"
    @keydown="navegarMenu"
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
        :aria-label="t(rotuloDoMenu.aria)"
        :title="t(rotuloDoMenu.title)"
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
      :class="MENU"
    >
      <button
        type="button"
        role="menuitem"
        data-testid="resolver-menu-principal"
        :class="ITEM_MENU"
        @click="principal.acao"
      >
        <span
          :class="principal.icone"
          class="size-4 shrink-0 text-n-slate-10"
        />
        <span>{{ principal.rotulo }}</span>
      </button>
      <MenuAdiarPendente
        prefixo="resolver"
        :escritorio="escritorio"
        :status="currentChat.status"
        @mudar="toggleStatus"
        @feito="fecharMenu"
      />
    </div>
    <ConversationResolveAttributesModal
      ref="resolveAttributesModalRef"
      @submit="handleResolveWithAttributes"
    />
  </div>
</template>
