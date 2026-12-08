/* global axios */
import ApiClient from './ApiClient';

class RamonPlannerAPI extends ApiClient {
  constructor() {
    super('ramon_planner', { accountScoped: true });
  }

  periodo(de, ate) {
    return axios.get(this.url, { params: { de, ate } });
  }

  instagram() {
    return axios.get(`${this.url}/instagram`);
  }

  vincular(pecaId, slotId) {
    return axios.post(`${this.url}/vincular`, {
      peca_id: pecaId,
      slot_id: slotId,
    });
  }

  desvincular(pecaId) {
    return axios.post(`${this.url}/desvincular`, { peca_id: pecaId });
  }

  criarEvento({ data, titulo, nota }) {
    return axios.post(`${this.url}/eventos`, { data, titulo, nota });
  }

  atualizarEvento(id, dados) {
    return axios.patch(`${this.url}/eventos/${id}`, dados);
  }

  apagarEvento(id) {
    return axios.delete(`${this.url}/eventos/${id}`);
  }
}

export default new RamonPlannerAPI();
