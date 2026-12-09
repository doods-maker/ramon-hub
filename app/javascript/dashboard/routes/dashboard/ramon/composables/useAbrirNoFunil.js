import { onScopeDispose } from 'vue';
import { useRouter } from 'vue-router';
import { useStore } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';

// Abrir um caso de qualquer tela (Centro de Comando, Esteira, Pós-venda, Agenda, Radar, Dossiê, IA):
// abrir(item) decide sozinho: com conversation_id, a conversa no dock do Funil; sem, a ficha do lead.
// abrirLead e abrirConversa fazem só um dos dois. A conversa só abre, nunca alterna: o dock pode ter
// ficado aberto nela (HJ-02). abrirNaCaixa é para quem só tem o número da conversa (display_id, telas
// da IA): abre em Conversas. Sem lead (compromisso do Google), não sai da tela.
// dockAqui: a tela monta o próprio <ConversationDock> (Esteira, Agenda). A conversa abre ali, sem ir
// ao Funil, e o dock fecha quando a tela sai (não reaparece aberto no Funil depois) (HJ-11, HJ-10).
export function useAbrirNoFunil({ dockAqui = false } = {}) {
  const router = useRouter();
  const store = useStore();
  const { accountScopedRoute } = useAccount();

  const irAoFunil = () => router.push(accountScopedRoute('ramon_funil'));
  const abrirLead = leadId => {
    if (!leadId) return;
    irAoFunil();
    store.dispatch('leads/select', leadId);
  };
  const abrirConversa = conversationId => {
    if (!dockAqui) irAoFunil();
    store.dispatch('leads/openDock', conversationId);
  };
  if (dockAqui) onScopeDispose(() => store.dispatch('leads/closeDock'));
  const abrir = item => {
    if (item?.conversation_id) abrirConversa(item.conversation_id);
    else abrirLead(item?.lead_id);
  };
  const abrirNaCaixa = displayId =>
    router.push(
      accountScopedRoute('inbox_conversation', { conversation_id: displayId })
    );
  return { abrir, abrirLead, abrirConversa, abrirNaCaixa };
}
