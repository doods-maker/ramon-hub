import { useUltimoPedido } from '../useUltimoPedido';

describe('useUltimoPedido', () => {
  it('só o pedido mais novo vale; o anterior fica velho', () => {
    const pedidos = useUltimoPedido();
    const primeiro = pedidos.novo();
    expect(primeiro()).toBe(true);

    const segundo = pedidos.novo();
    expect(primeiro()).toBe(false);
    expect(segundo()).toBe(true);
  });

  it('vigente() acompanha o pedido do momento sem derrubá-lo', () => {
    const pedidos = useUltimoPedido();
    const lead = pedidos.novo();
    const reabrir = pedidos.vigente();
    expect(lead()).toBe(true);
    expect(reabrir()).toBe(true);

    pedidos.novo();
    expect(reabrir()).toBe(false);
  });

  it('cada tela tem a sua contagem', () => {
    const a = useUltimoPedido();
    const b = useUltimoPedido();
    const deA = a.novo();
    b.novo();
    expect(deA()).toBe(true);
  });

  it('descartar() deixa velho o pedido no ar sem abrir outro (desmontou, estado novo por fora)', () => {
    const pedidos = useUltimoPedido();
    const noAr = pedidos.novo();
    pedidos.descartar();
    expect(noAr()).toBe(false);
    expect(pedidos.vigente()()).toBe(true);
  });
});
