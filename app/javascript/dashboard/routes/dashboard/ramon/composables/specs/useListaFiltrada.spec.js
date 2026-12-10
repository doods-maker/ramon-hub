import { ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { useListaFiltrada } from '../useListaFiltrada';

const pagina = (items, extra = {}) => ({
  data: { items, mais: false, ...extra },
});

describe('useListaFiltrada', () => {
  it('manda só os filtros preenchidos e guarda as linhas e o resto da resposta', async () => {
    const status = ref('erro');
    const periodo = ref('');
    const buscar = vi
      .fn()
      .mockResolvedValue(pagina([{ id: 3 }], { resumo: { total: 1 } }));
    const lista = useListaFiltrada({ filtros: { status, periodo }, buscar });

    await lista.carregar();

    expect(buscar).toHaveBeenCalledWith({ status: 'erro' });
    expect(lista.linhas.value).toEqual([{ id: 3 }]);
    expect(lista.dados.value.resumo).toEqual({ total: 1 });
    expect(lista.carregado.value).toBe(true);
    expect(lista.temFiltro.value).toBe(true);
  });

  it('carregar mais pede antes_de da última linha com os mesmos filtros e soma', async () => {
    const periodo = ref('7d');
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(pagina([{ id: 9 }, { id: 8 }], { mais: true }))
      .mockResolvedValueOnce(pagina([{ id: 7 }]));
    const lista = useListaFiltrada({ filtros: { periodo }, buscar });

    await lista.carregar();
    expect(lista.mais.value).toBe(true);
    await lista.carregarMais();

    expect(buscar).toHaveBeenLastCalledWith({ periodo: '7d', antes_de: 8 });
    expect(lista.linhas.value.map(l => l.id)).toEqual([9, 8, 7]);
    expect(lista.mais.value).toBe(false);
  });

  it('limpar filtros zera todos e busca de novo; erro fica marcado e a lista anterior fica', async () => {
    const status = ref('erro');
    const buscar = vi.fn().mockResolvedValueOnce(pagina([{ id: 1 }]));
    const lista = useListaFiltrada({ filtros: { status }, buscar });
    await lista.carregar();

    buscar.mockRejectedValueOnce(new Error('rede'));
    lista.limparFiltros();
    await flushPromises();

    expect(status.value).toBe('');
    expect(buscar).toHaveBeenLastCalledWith({});
    expect(lista.erro.value).toBe(true);
    expect(lista.linhas.value).toEqual([{ id: 1 }]);
  });

  it('itensDe lê a lista de outra chave (payload)', async () => {
    const buscar = vi
      .fn()
      .mockResolvedValue({ data: { payload: [{ id: 2 }] } });
    const lista = useListaFiltrada({
      filtros: {},
      buscar,
      itensDe: data => data.payload,
    });
    await lista.carregar();
    expect(lista.linhas.value).toEqual([{ id: 2 }]);
  });
});

describe('useListaFiltrada.tirarFiltro (7.4)', () => {
  it('zera só aquele filtro e busca de novo', async () => {
    const status = ref('falhou');
    const periodo = ref('7d');
    const buscar = vi.fn(() => Promise.resolve(pagina([])));
    const lista = useListaFiltrada({ filtros: { status, periodo }, buscar });
    await lista.tirarFiltro('status');
    expect(status.value).toBe('');
    expect(periodo.value).toBe('7d');
    expect(buscar).toHaveBeenLastCalledWith({ periodo: '7d' });
  });
});
