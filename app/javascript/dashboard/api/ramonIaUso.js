/* global axios */
import ApiClient from './ApiClient';

// Tela Uso e custo (Inteligência): números do período. O teto do alerta se muda em Como a IA atende (IA-06).
class RamonIaUsoAPI extends ApiClient {
  constructor() {
    super('ramon_ia_uso', { accountScoped: true });
  }

  get(params = {}) {
    return axios.get(this.url, { params });
  }
}

export default new RamonIaUsoAPI();
