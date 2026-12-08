/* global axios */
import ApiClient from './ApiClient';

class RamonConteudoTesesAPI extends ApiClient {
  constructor() {
    super('ramon_conteudo_teses', { accountScoped: true });
  }

  lista() {
    return axios.get(this.url);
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

export default new RamonConteudoTesesAPI();
