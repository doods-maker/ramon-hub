/* global axios */
import ApiClient from './ApiClient';

class RamonTemasAPI extends ApiClient {
  constructor() {
    super('ramon_temas', { accountScoped: true });
  }

  lista(dias) {
    return axios.get(this.url, { params: { dias } });
  }

  criar(dados) {
    return axios.post(this.url, dados);
  }

  atualizar(id, dados) {
    return axios.patch(`${this.url}/${id}`, dados);
  }

  remover(id) {
    return axios.delete(`${this.url}/${id}`);
  }
}

export default new RamonTemasAPI();
