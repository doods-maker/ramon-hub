/* global axios */
import ApiClient from './ApiClient';

// IA-08: rascunhos da IA editados ou descartados (?desfecho, ?periodo).
class RamonIaRascunhosAPI extends ApiClient {
  constructor() {
    super('ramon_ia_rascunhos', { accountScoped: true });
  }

  list(params = {}) {
    return axios.get(this.url, { params });
  }
}

export default new RamonIaRascunhosAPI();
