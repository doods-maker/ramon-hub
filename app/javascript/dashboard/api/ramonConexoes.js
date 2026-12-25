/* global axios */
import ApiClient from './ApiClient';

// Conexões do hub (só administrador): o que está ligado e o teste de cada uma.
class RamonConexoesAPI extends ApiClient {
  constructor() {
    super('ramon_conexoes', { accountScoped: true });
  }

  carregar() {
    return axios.get(this.url);
  }

  testar(chave) {
    return axios.post(`${this.url}/testar`, { chave });
  }
}

export default new RamonConexoesAPI();
