/* global axios */
import ApiClient from './ApiClient';

// Motivos de perda (Configurações, só admin). DELETE devolve { resultado: 'excluido' | 'arquivado' }.
class LostReasonsAPI extends ApiClient {
  constructor() {
    super('lost_reasons', { accountScoped: true });
  }

  reorder(ids) {
    return axios.post(`${this.url}/reorder`, { ids });
  }
}

export default new LostReasonsAPI();
