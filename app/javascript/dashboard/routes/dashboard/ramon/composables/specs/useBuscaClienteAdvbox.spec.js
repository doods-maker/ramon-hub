import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import { useBuscaClienteAdvbox } from '../useBuscaClienteAdvbox';

vi.mock('dashboard/api/ramonAndamento', () => ({
  default: { clientes: vi.fn() },
}));

const MARIA = { id: 1, nome: 'Maria', cidade: 'Tubarão' };

describe('useBuscaClienteAdvbox', () => {
  let busca;
  let aoFalhar;
  let wrapper;

  beforeEach(() => {
    vi.useFakeTimers();
    AndamentoAPI.clientes.mockReset();
    aoFalhar = vi.fn();
    wrapper = mount(
      defineComponent({
        setup() {
          busca = useBuscaClienteAdvbox(() => 318, { aoFalhar });
          return () => h('div');
        },
      })
    );
  });
  afterEach(() => vi.useRealTimers());

  const digita = async valor => {
    busca.termo.value = valor;
    await Promise.resolve();
  };

  it('não busca com menos de 3 letras', async () => {
    await digita('ab');
    await vi.advanceTimersByTimeAsync(400);
    expect(AndamentoAPI.clientes).not.toHaveBeenCalled();
    expect(busca.buscou.value).toBe(false);
  });

  it('espera 400 ms parado e busca com o termo aparado', async () => {
    AndamentoAPI.clientes.mockResolvedValue({ data: { clientes: [MARIA] } });
    await digita(' maria ');
    await vi.advanceTimersByTimeAsync(399);
    expect(AndamentoAPI.clientes).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(AndamentoAPI.clientes).toHaveBeenCalledWith(318, 'maria');
    expect(busca.clientes.value).toEqual([MARIA]);
    expect(busca.buscou.value).toBe(true);
  });

  it('resposta de busca velha é descartada', async () => {
    let resolveVelha;
    AndamentoAPI.clientes
      .mockReturnValueOnce(
        new Promise(r => {
          resolveVelha = r;
        })
      )
      .mockResolvedValueOnce({ data: { clientes: [MARIA] } });
    await digita('mar');
    await vi.advanceTimersByTimeAsync(400);
    await digita('maria');
    await vi.advanceTimersByTimeAsync(400);
    resolveVelha({
      data: { clientes: [{ id: 2, nome: 'Marta', cidade: '' }] },
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(busca.clientes.value).toEqual([MARIA]);
  });

  it('ADVBOX fora chama aoFalhar("advbox_fora") e não lista', async () => {
    AndamentoAPI.clientes.mockResolvedValue({
      data: { situacao: 'advbox_fora' },
    });
    await digita('maria');
    await vi.advanceTimersByTimeAsync(400);
    expect(aoFalhar).toHaveBeenCalledWith('advbox_fora');
    expect(busca.clientes.value).toEqual([]);
  });

  it('erro de rede chama aoFalhar("erro")', async () => {
    AndamentoAPI.clientes.mockRejectedValue(new Error('rede'));
    await digita('maria');
    await vi.advanceTimersByTimeAsync(400);
    expect(aoFalhar).toHaveBeenCalledWith('erro');
  });

  it('limpar zera termo, lista e buscou', async () => {
    AndamentoAPI.clientes.mockResolvedValue({ data: { clientes: [MARIA] } });
    await digita('maria');
    await vi.advanceTimersByTimeAsync(400);
    busca.limpar();
    expect(busca.termo.value).toBe('');
    expect(busca.clientes.value).toEqual([]);
    expect(busca.buscou.value).toBe(false);
  });

  it('limpar com busca pendente não busca', async () => {
    await digita('maria');
    busca.limpar();
    await vi.advanceTimersByTimeAsync(400);
    expect(AndamentoAPI.clientes).not.toHaveBeenCalled();
  });

  it('desmontar com busca pendente não busca nem avisa', async () => {
    AndamentoAPI.clientes.mockRejectedValue(new Error('rede'));
    await digita('maria');
    wrapper.unmount();
    await vi.advanceTimersByTimeAsync(400);
    expect(AndamentoAPI.clientes).not.toHaveBeenCalled();
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it('desmontar com busca em voo ignora a resposta e o erro', async () => {
    let rejeita;
    AndamentoAPI.clientes.mockReturnValue(
      new Promise((_, r) => {
        rejeita = r;
      })
    );
    await digita('maria');
    await vi.advanceTimersByTimeAsync(400);
    expect(AndamentoAPI.clientes).toHaveBeenCalled();
    wrapper.unmount();
    rejeita(new Error('rede'));
    await vi.advanceTimersByTimeAsync(0);
    expect(aoFalhar).not.toHaveBeenCalled();
  });
});
