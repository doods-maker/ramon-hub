import { useAbaDoCliente } from '../useAbaDoCliente';

describe('useAbaDoCliente', () => {
  it('consumir devolve a aba só para a mesma conversa e zera o pedido', () => {
    const { pedirAba, consumir, pedido } = useAbaDoCliente();
    pedirAba('7', 'processos');
    expect(pedido.value).toEqual({ conversationId: 7, aba: 'processos' });
    expect(consumir(8)).toBeUndefined();
    expect(pedido.value).not.toBeNull();
    expect(consumir(7)).toBe('processos');
    expect(pedido.value).toBeNull();
    expect(consumir(7)).toBeUndefined();
  });
});
