<script setup>
import { computed, ref, watch } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import ConversationBox from 'dashboard/components/widgets/conversation/ConversationBox.vue';
import Button from 'dashboard/components-next/button/Button.vue';

const props = defineProps({
  // Board com modal aberto: Esc é do modal, não do dock.
  suspendEsc: { type: Boolean, default: false },
  // Fora do Funil (Esteira, Agenda) não há ficha do lead à direita: o dock fica no canto.
  comFicha: { type: Boolean, default: true },
});

defineOptions({ name: 'ConversationDock' });

const store = useStore();
const dockId = useMapGetter('leads/getDockConversationId');
const selectedLead = useMapGetter('leads/getSelectedLead');
// O módulo conversations do Chatwoot não é namespaced: com o prefixo
// 'conversations/' o getter não existia e o dock ficava em "Carregando conversa…".
const activeChat = useMapGetter('getSelectedChat');

const isOpen = computed(() => !!dockId.value);
const drawerOpen = computed(() => props.comFicha && !!selectedLead.value);
// Só monta a ConversationBox nativa quando a conversa do dock já é a conversa
// ATIVA no store. Montá-la antes (chat vazio) quebrava o render do dock inteiro
// no caminho "conversa fria" (antes do setActiveChat async resolver).
const isReady = computed(
  () => !!dockId.value && Number(activeChat.value?.id) === Number(dockId.value)
);
const contactName = computed(() => activeChat.value?.meta?.sender?.name || '');

// Conversa que não veio (fetch falhou/404): erro com retry no lugar do
// "Carregando conversa…" eterno.
const loadFailed = ref(false);
const activate = async id => {
  if (!id) return;
  loadFailed.value = false;
  try {
    if (!store.getters.getConversationById(id)) {
      await store.dispatch('getConversation', id);
    }
  } catch (e) {
    // segue: a checagem abaixo decide pelo que ficou (ou não) no store
  }
  // Resposta velha: o dock já trocou de conversa (ou fechou) durante o fetch.
  if (Number(id) !== Number(dockId.value)) return;
  const conversation = store.getters.getConversationById(id);
  if (conversation) {
    store.dispatch('setActiveChat', { data: conversation });
  } else {
    loadFailed.value = true;
  }
};
watch(dockId, activate, { immediate: true });
const retry = () => activate(dockId.value);

const close = () => store.dispatch('leads/closeDock');
onKeyStroke('Escape', () => {
  if (isOpen.value && !props.suspendEsc) close();
});
</script>

<template>
  <Transition
    enter-active-class="transition-opacity duration-150"
    leave-active-class="transition-opacity duration-150"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <!-- bottom-20: acima do botão do Copiloto (fixed bottom-4 right-4), que cobria o Enviar -->
    <div
      v-if="isOpen"
      data-testid="conversation-dock"
      data-conversation-dock
      class="fixed z-50 inset-0 flex flex-col overflow-hidden bg-n-solid-1 border-n-weak shadow-lg md:inset-auto md:bottom-20 md:h-[560px] md:max-h-[calc(100vh-6rem)] md:w-[440px] md:rounded-xl md:border"
      :class="drawerOpen ? 'md:right-[25rem]' : 'md:right-4'"
    >
      <header class="flex items-center gap-2 px-3 py-2 border-b border-n-weak">
        <span class="flex-1 text-sm font-medium text-n-slate-12 truncate">{{
          contactName
        }}</span>
        <Button
          data-testid="dock-close"
          :title="$t('RAMON.FUNIL.DOCK_CLOSE')"
          xs
          ghost
          slate
          icon="i-lucide-x"
          @click="close"
        />
      </header>
      <!-- flex (linha): a ConversationBox não tem h-full e, num bloco, encolhia
           para a altura do conteúdo, espremendo as mensagens no topo -->
      <div data-testid="dock-corpo" class="flex flex-1 min-h-0">
        <ConversationBox
          v-if="isReady"
          :inbox-id="activeChat.inbox_id"
          :is-inbox-view="false"
        />
        <div
          v-else-if="loadFailed"
          data-testid="dock-load-error"
          class="flex flex-col items-center justify-center flex-1 gap-3 h-full text-sm text-n-slate-11"
        >
          {{ $t('RAMON.FUNIL.CONVERSATION_ERROR') }}
          <div class="flex gap-2">
            <Button
              data-testid="dock-load-retry"
              sm
              faded
              slate
              :label="$t('RAMON.LEAD_PANEL.RETRY')"
              @click="retry"
            />
            <Button
              sm
              faded
              slate
              :label="$t('RAMON.FUNIL.DOCK_CLOSE')"
              @click="close"
            />
          </div>
        </div>
        <div
          v-else
          data-testid="dock-loading"
          class="flex flex-1 items-center justify-center h-full text-sm text-n-slate-10"
        >
          {{ $t('RAMON.FUNIL.LOADING_CONVERSATION') }}
        </div>
      </div>
    </div>
  </Transition>
</template>
