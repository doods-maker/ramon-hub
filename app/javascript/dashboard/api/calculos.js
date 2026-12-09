/* global axios */
import ApiClient from './ApiClient';

class CalculosAPI extends ApiClient {
  constructor() {
    super('calculos', { accountScoped: true });
  }

  // leadId: só os cálculos daquele caso ("Cálculos deste cliente").
  historico(q, leadId) {
    return axios.get(this.url, {
      params: { ...(q ? { q } : {}), ...(leadId ? { lead_id: leadId } : {}) },
    });
  }

  // destino: 'rascunho' copia pro rascunho de quem abre (lead intacto).
  // substituir: troca um CNIS diferente do lead (sem ele o servidor dá 409).
  reabrir(id, destino, substituir = false) {
    return axios.post(`${this.url}/${id}/reabrir`, {
      ...(destino ? { destino } : {}),
      ...(substituir ? { substituir } : {}),
    });
  }

  vincular(id, leadId, substituir = false) {
    return axios.post(`${this.url}/${id}/vincular`, {
      lead_id: leadId,
      substituir,
    });
  }
}

export default new CalculosAPI();
