/* global axios */
import ApiClient from './ApiClient';

// IA-10: Histórico → Automações (execuções de todos os fluxos da conta).
class RamonAutomacoesExecucoesAPI extends ApiClient {
  constructor() {
    super('ramon_automacoes_execucoes', { accountScoped: true });
  }

  list(params = {}) {
    return axios.get(this.url, { params });
  }
}

export default new RamonAutomacoesExecucoesAPI();
