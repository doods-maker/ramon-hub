/* global axios */
import ApiClient from './ApiClient';

// Link só de leitura da TV (RS-22): só o admin. O link inteiro volta só no gerar.
class RamonTvLinkAPI extends ApiClient {
  constructor() {
    super('ramon_tv_link', { accountScoped: true });
  }

  get() {
    return axios.get(this.url);
  }

  gerar() {
    return axios.post(this.url);
  }

  revogar() {
    return axios.delete(this.url);
  }
}

export default new RamonTvLinkAPI();
