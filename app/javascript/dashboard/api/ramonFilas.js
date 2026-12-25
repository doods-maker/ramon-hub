import ApiClient from './ApiClient';

// Contadores das filas do Funil (Ramon::FilasDoFunil). Os leads vêm de leads?fila=.
class RamonFilasAPI extends ApiClient {
  constructor() {
    super('ramon_filas', { accountScoped: true });
  }
}

export default new RamonFilasAPI();
