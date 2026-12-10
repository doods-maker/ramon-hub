/* global axios */
import ApiClient from './ApiClient';

class RamonInteligenciaAPI extends ApiClient {
  constructor() {
    super('ramon_inteligencia', { accountScoped: true });
  }

  // IA-09: ?periodo=hoje|7d|30d|mes (o JSON traz `anterior` para a variação)
  visao(params = {}) {
    return axios.get(this.url, { params });
  }
}

export default new RamonInteligenciaAPI();
