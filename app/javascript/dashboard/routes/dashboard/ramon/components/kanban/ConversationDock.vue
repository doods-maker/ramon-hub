<script setup>
import { computed, nextTick, provide, ref, watch } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import ConversationBox from 'dashboard/components/widgets/conversation/ConversationBox.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import { CONVERSA_NO_DOCK } from '../../helpers/cabecalho';
import { useAbrirNoFunil } from '../../composables/useAbrirNoFunil';
import {
  CONTACT_CONVERSATION_NAVIGATION,
  useContactConversationNavigation,
} from 'dashboard/composables/useContactConversationNavigation';

const props = defineProps({
  // Board com modal aberto: Esc é do modal, não do dock.
  suspendEsc: { type: Boolean, default: false },
  // A ficha do lead está aberta à direita (Funil): o dock anda para o lado dela. Quem monta decide.
  comFicha: { type: Boolean, default: false },
  // A tela tem a ficha do lead (Funil): o "Painel do lead" do ⋯ a abre ali. Sem ela (Esteira,
  // Agenda), o item leva ao lead no Funil.
  abreFicha: { type: Boolean, default: false },
});

defineOptions({ name: 'ConversationDock' });

const store = useStore();
const dockId = useMapGetter('leads/getDockConversationId');
// O módulo conversations do Chatwoot não é namespaced: com o prefixo
// 'conversations/' o getter não existia e o dock ficava em "Carregando conversa…".
const activeChat = useMapGetter('getSelectedChat');

const isOpen = computed(() => !!dockId.value);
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

// O cabeçalho da conversa fica compacto aqui (~440): sem "Anterior", o resto no ⋯.
// O painel do Conversas não monta no dock (a ConversationBox não o tem): o painel é a ficha.
const getLead = useMapGetter('leads/getLeadByConversationId');
const { abrirLead } = useAbrirNoFunil();
const abrirFicha = computed(() => {
  const lead = getLead.value?.(Number(dockId.value));
  if (!lead) return null;
  if (props.abreFicha) return () => store.dispatch('leads/select', lead.id);
  // Sair da tela fecha o dock (useDockNaTela): já no Funil, reabre a mesma conversa no canto.
  return () => {
    const id = dockId.value;
    return Promise.resolve(abrirLead(lead.id))
      .then(() => nextTick())
      .then(() => store.dispatch('leads/openDock', id));
  };
});
provide(CONVERSA_NO_DOCK, { compacto: true, abrirFicha });
// o fio de mensagens do Chatwoot espera isto de quem o monta (como a ConversationView)
provide(CONTACT_CONVERSATION_NAVIGATION, useContactConversationNavigation());

const close = () => store.dispatch('leads/closeDock');
// Esc fecha só a camada de cima: com um menu aberto no dock (⋯, IA, etapa), o Esc é dele.
const dockEl = ref(null);
onKeyStroke('Escape', () => {
  if (dockEl.value?.querySelector('[role="menu"]')) return;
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
      ref="dockEl"
      data-testid="conversation-dock"
      class="fixed z-50 inset-0 flex flex-col overflow-hidden bg-n-solid-1 border-n-weak shadow-lg md:inset-auto md:bottom-20 md:h-[560px] md:max-h-[calc(100vh-6rem)] md:w-[440px] md:rounded-xl md:border"
      :class="comFicha ? 'md:right-[25rem]' : 'md:right-4'"
    >
      <header class="flex items-center gap-2 px-3 py-2 border-b border-n-weak">
        <span class="flex-1 text-sm font-medium text-n-slate-12 truncate">{{
          contactName
        }}</span>
        <Button
          v-tooltip.top="$t('RAMON.FUNIL.DOCK_CLOSE')"
          data-testid="dock-close"
          :aria-label="$t('RAMON.FUNIL.DOCK_CLOSE')"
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
