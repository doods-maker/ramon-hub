import { ref } from 'vue';

// Pedido para o painel do cliente abrir numa aba (ex.: "Ver andamentos" no rastro da IA → Processos).
// Vale para uma conversa só e é consumido uma vez; o painel pode montar depois do pedido.
// ponytail: em memória, sem store (mesmo padrão do useDescarteDoLead).
const pedido = ref(null); // { conversationId, aba, em }
// O painel monta logo depois do clique; pedido feito onde ele não monta (conversa com lead, outra caixa) caduca
// em vez de abrir Processos mais tarde sem ninguém pedir.
const VALIDADE_MS = 2000;

export const useAbaDoCliente = () => ({
  pedido,
  pedirAba: (conversationId, aba) => {
    pedido.value = {
      conversationId: Number(conversationId),
      aba,
      em: Date.now(),
    };
  },
  consumir: conversationId => {
    if (pedido.value?.conversationId !== Number(conversationId))
      return undefined;
    const { aba, em } = pedido.value;
    pedido.value = null;
    return Date.now() - em <= VALIDADE_MS ? aba : undefined;
  },
});
