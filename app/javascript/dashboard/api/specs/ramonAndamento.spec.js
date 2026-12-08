import ramonAndamentoAPI from '../ramonAndamento';

describe('#RamonAndamentoAPI', () => {
  const originalAxios = window.axios;
  const axiosMock = { get: vi.fn(() => Promise.resolve()) };

  beforeEach(() => {
    window.axios = axiosMock;
    Object.defineProperty(ramonAndamentoAPI, 'accountIdFromRoute', {
      get: () => '1',
      configurable: true,
    });
  });

  afterEach(() => {
    window.axios = originalAxios;
  });

  it('#cliente sem customer_id', () => {
    ramonAndamentoAPI.cliente(12);
    expect(axiosMock.get).toHaveBeenCalledWith(
      '/api/v1/accounts/1/ramon_andamento/12/cliente',
      { params: {} }
    );
  });

  it('#cliente com customer_id', () => {
    ramonAndamentoAPI.cliente(12, 345);
    expect(axiosMock.get).toHaveBeenCalledWith(
      '/api/v1/accounts/1/ramon_andamento/12/cliente',
      { params: { customer_id: 345 } }
    );
  });

  it('#clientes continua igual', () => {
    ramonAndamentoAPI.clientes(12, 'maria');
    expect(axiosMock.get).toHaveBeenCalledWith(
      '/api/v1/accounts/1/ramon_andamento/12/clientes',
      { params: { q: 'maria' } }
    );
  });
});
