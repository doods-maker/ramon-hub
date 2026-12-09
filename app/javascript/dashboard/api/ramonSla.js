/* global axios */
import ApiClient from './ApiClient';

class RamonSlaAPI extends ApiClient {
  constructor() {
    super('ramon_sla', { accountScoped: true });
  }

  // periodo: 'hoje' | 'semana' | 'mes' | 'mes_passado'
  get({ periodo }) {
    return axios.get(this.url, { params: { periodo } });
  }
}

export default new RamonSlaAPI();
