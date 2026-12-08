/* global axios */
import ApiClient from './ApiClient';

class RamonIgComentariosAPI extends ApiClient {
  constructor() {
    super('ramon_ig_comentarios', { accountScoped: true });
  }

  // As regras de Direct ficam em recurso irmão, na mesma base da conta.
  get urlRegras() {
    return `${this.baseUrl()}/ramon_ig_regras_dm`;
  }

  listar(filtro) {
    return axios.get(this.url, { params: { filtro } });
  }

  responder(id, texto) {
    return axios.post(`${this.url}/${id}/responder`, { texto });
  }

  direct(id, texto) {
    return axios.post(`${this.url}/${id}/direct`, { texto });
  }

  esconder(id, escondido) {
    return axios.post(`${this.url}/${id}/esconder`, { escondido });
  }

  criarRegra(dados) {
    return axios.post(this.urlRegras, dados);
  }

  atualizarRegra(id, dados) {
    return axios.patch(`${this.urlRegras}/${id}`, dados);
  }

  apagarRegra(id) {
    return axios.delete(`${this.urlRegras}/${id}`);
  }
}

export default new RamonIgComentariosAPI();
