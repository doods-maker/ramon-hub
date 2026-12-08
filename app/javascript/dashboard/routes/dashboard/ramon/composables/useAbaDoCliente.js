import { ref } from 'vue';

// Pedido para o painel do cliente abrir numa aba (ex.: "Ver andamentos" no rastro da IA → Processos).
// Vale para uma conversa só e é consumido uma vez; o painel pode montar depois do pedido.
// ponytail: em memória, sem store (mesmo padrão do useDescarteDoLead).
const pedido = ref(null); // { conversationId, aba }

export const useAbaDoCliente = () => ({
  pedido,
  pedirAba: (conversationId, aba) => {
    pedido.value = { conversationId: Number(conversationId), aba };
  },
  consumir: conversationId => {
    if (pedido.value?.conversationId !== Number(conversationId))
      return undefined;
    const { aba } = pedido.value;
    pedido.value = null;
    return aba;
  },
});
