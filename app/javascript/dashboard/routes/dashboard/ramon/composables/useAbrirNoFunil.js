import { useRouter } from 'vue-router';
import { useStore } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';

// Abrir no Funil, de qualquer tela (Centro de Comando, Esteira, Pós-venda): vai ao quadro e abre
// a ficha do lead ou a conversa no dock. A conversa só abre, nunca alterna: o dock pode ter ficado
// aberto nela (HJ-02).
export function useAbrirNoFunil() {
  const router = useRouter();
  const store = useStore();
  const { accountScopedRoute } = useAccount();

  const irAoFunil = () => router.push(accountScopedRoute('ramon_funil'));
  const abrirLead = leadId => {
    irAoFunil();
    store.dispatch('leads/select', leadId);
  };
  const abrirConversa = conversationId => {
    irAoFunil();
    store.dispatch('leads/openDock', conversationId);
  };
  return { abrirLead, abrirConversa };
}
