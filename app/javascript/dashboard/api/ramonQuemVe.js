/* global axios */
import ApiClient from './ApiClient';

// Quem vê o quê (só administrador): os fatos de acesso de cada pessoa.
class RamonQuemVeAPI extends ApiClient {
  constructor() {
    super('ramon_quem_ve', { accountScoped: true });
  }

  carregar() {
    return axios.get(this.url);
  }
}

export default new RamonQuemVeAPI();
