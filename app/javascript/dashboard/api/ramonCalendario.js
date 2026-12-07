/* global axios */
import ApiClient from './ApiClient';

class RamonCalendarioAPI extends ApiClient {
  constructor() {
    super('ramon_calendario', { accountScoped: true });
  }

  mes(mes) {
    return axios.get(this.url, { params: { mes } });
  }

  atualizar(id, dados) {
    return axios.patch(`${this.url}/${id}`, dados);
  }

  // roteiro: o texto mostrado na tela; se mudou no servidor, 409.
  aprovarRoteiro(id, roteiro) {
    return axios.post(`${this.url}/${id}/aprovar_roteiro`, { roteiro });
  }

  marcarGravado(id, gravado) {
    return axios.post(`${this.url}/${id}/marcar_gravado`, { gravado });
  }

  // confirmar: sobe por cima de horário futuro editado à mão (sem ele, 409).
  importar(arquivo, confirmar = false) {
    return axios.post(`${this.url}/importar`, {
      arquivo,
      ...(confirmar ? { confirmar: true } : {}),
    });
  }

  notas(id) {
    return axios.get(`${this.url}/${id}/notas`);
  }

  criarNota(id, texto) {
    return axios.post(`${this.url}/${id}/notas`, { texto });
  }

  versoes(id) {
    return axios.get(`${this.url}/${id}/versoes`);
  }

  revisaoLink(id) {
    return axios.post(`${this.url}/${id}/revisao_link`);
  }
}

export default new RamonCalendarioAPI();
