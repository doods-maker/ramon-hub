/* global axios */
import ApiClient from './ApiClient';

// Botão "Andamento" da caixa de escrever e o painel de cliente ADVBOX (caixa do escritório). O id é o display_id da conversa.
class RamonAndamentoAPI extends ApiClient {
  constructor() {
    super('ramon_andamento', { accountScoped: true });
  }

  get(conversationId, customerId) {
    return axios.get(`${this.url}/${conversationId}`, {
      params: customerId ? { customer_id: customerId } : {},
    });
  }

  cliente(conversationId, customerId) {
    return axios.get(`${this.url}/${conversationId}/cliente`, {
      params: customerId ? { customer_id: customerId } : {},
    });
  }

  clientes(conversationId, q) {
    return axios.get(`${this.url}/${conversationId}/clientes`, {
      params: { q },
    });
  }
}

export default new RamonAndamentoAPI();
