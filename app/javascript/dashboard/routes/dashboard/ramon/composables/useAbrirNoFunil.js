import { useRouter } from 'vue-router';
import { useStore } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import wootConstants from 'dashboard/constants/globals';

// Abrir um caso de qualquer tela (Centro de Comando, Esteira, Pós-venda, Agenda, Radar, Dossiê, IA):
// abrir(item) decide sozinho: com conversation_id, a conversa no dock do Funil; sem, a ficha do lead.
// abrirLead e abrirConversa fazem só um dos dois. A conversa só abre, nunca alterna: o dock pode ter
// ficado aberto nela (HJ-02). abrirNaCaixa é para quem só tem o número da conversa (display_id, telas
// da IA): abre em Conversas. Sem lead (compromisso do Google), não sai da tela.
// Celular (7.9): o Funil não é tela de celular; abaixo de 768 a conversa abre direto em Conversas.
export function useAbrirNoFunil() {
  const router = useRouter();
  const store = useStore();
  const { accountScopedRoute } = useAccount();

  const irAoFunil = () => router.push(accountScopedRoute('ramon_funil'));
  // Devolve a navegação: o dock da Esteira/Agenda espera chegar ao Funil para reabrir a conversa.
  const abrirLead = leadId => {
    if (!leadId) return undefined;
    const ida = irAoFunil();
    store.dispatch('leads/select', leadId);
    return ida;
  };
  const abrirNaCaixa = displayId =>
    router.push(
      accountScopedRoute('inbox_conversation', { conversation_id: displayId })
    );
  const abrirConversa = conversationId => {
    // ponytail: largura lida no clique (como o Dashboard). O conversation_id do lead é a PK da conversa;
    // a rota da caixa (e o dock do Funil) pedem o display_id. São iguais só enquanto houver uma conta
    // (bug latente registrado no FORK-PONTOS-DE-REGISTRO, "for_conversation"); com a 2ª conta, o
    // serializador do lead passa a mandar o display_id e quem abre conversa usa esse campo.
    if (window.innerWidth < wootConstants.SMALL_SCREEN_BREAKPOINT) {
      abrirNaCaixa(conversationId);
      return;
    }
    irAoFunil();
    store.dispatch('leads/openDock', conversationId);
  };
  const abrir = item => {
    if (item?.conversation_id) abrirConversa(item.conversation_id);
    else abrirLead(item?.lead_id);
  };
  return { abrir, abrirLead, abrirConversa, abrirNaCaixa };
}
