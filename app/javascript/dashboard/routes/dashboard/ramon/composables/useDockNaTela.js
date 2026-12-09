import { computed, onScopeDispose } from 'vue';
import { useStore, useMapGetter } from 'dashboard/composables/store';

// A conversa ao lado, numa tela que monta o próprio <ConversationDock> (Esteira, Agenda) (HJ-11, HJ-10):
// abre e fecha sem ir ao Funil, e fecha quando a tela sai, para não reaparecer aberta no Funil depois.
export function useDockNaTela() {
  const store = useStore();
  const dockId = useMapGetter('leads/getDockConversationId');
  const abrirConversa = conversationId =>
    store.dispatch('leads/openDock', conversationId);
  const fecharConversa = () => store.dispatch('leads/closeDock');
  onScopeDispose(fecharConversa);
  return {
    conversaAberta: computed(() => !!dockId.value),
    abrirConversa,
    fecharConversa,
  };
}
