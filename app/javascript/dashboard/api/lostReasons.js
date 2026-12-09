/* global axios */
import ApiClient from './ApiClient';

// Motivos de perda (Configurações, só admin). DELETE devolve { resultado: 'excluido' | 'arquivado' }.
class LostReasonsAPI extends ApiClient {
  constructor() {
    super('lost_reasons', { accountScoped: true });
  }

  // renomear para um nome que já existe: os leads vão para o destino e este some
  fundir(id, destinoId) {
    return axios.post(`${this.url}/${id}/fundir`, { destino_id: destinoId });
  }

  reorder(ids) {
    return axios.post(`${this.url}/reorder`, { ids });
  }
}

export default new LostReasonsAPI();
