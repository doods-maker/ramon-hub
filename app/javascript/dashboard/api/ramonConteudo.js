/* global axios */
import ApiClient from './ApiClient';

class RamonConteudoAPI extends ApiClient {
  constructor() {
    super('ramon_conteudo', { accountScoped: true });
  }

  aprovar(id) {
    return axios.post(`${this.url}/${id}/aprovar`);
  }

  reprovar(id, nota) {
    return axios.post(`${this.url}/${id}/reprovar`, { nota });
  }

  atualizarLegenda(id, legenda) {
    return axios.patch(`${this.url}/${id}/atualizar_legenda`, { legenda });
  }

  refazer(id, cards) {
    return axios.post(`${this.url}/${id}/refazer`, { cards });
  }

  agendar(id, agendadoPara) {
    return axios.post(`${this.url}/${id}/agendar`, {
      agendado_para: agendadoPara,
    });
  }

  publicarAgora(id) {
    return axios.post(`${this.url}/${id}/publicar_agora`);
  }

  cancelarAgendamento(id) {
    return axios.post(`${this.url}/${id}/cancelar_agendamento`);
  }

  voltarProntas(id, conferido = false) {
    return axios.post(`${this.url}/${id}/voltar_prontas`, { conferido });
  }

  marcarPublicada(id, permalink) {
    return axios.post(`${this.url}/${id}/marcar_publicada`, { permalink });
  }

  tentarDeNovo(id, conferido = false) {
    return axios.post(`${this.url}/${id}/tentar_de_novo`, { conferido });
  }

  pedirBlog(id) {
    return axios.post(`${this.url}/${id}/pedir_blog`);
  }

  cancelarBlog(id) {
    return axios.delete(`${this.url}/${id}/pedir_blog`);
  }

  facebook(id, ativo) {
    return axios.patch(`${this.url}/${id}/facebook`, { ativo });
  }

  facebookTentar(id) {
    return axios.post(`${this.url}/${id}/facebook_tentar`);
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

export default new RamonConteudoAPI();
