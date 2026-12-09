// Guarda de "resposta velha": trocou de filtro, de lead ou de assistente com um pedido no ar,
// só a resposta do último vale. `novo()` abre um pedido (e derruba os anteriores); `vigente()`
// acompanha o pedido do momento sem abrir outro (ex.: reabrir um cálculo do lead já aberto).
// Os dois devolvem `vale()`: true enquanto nenhum pedido mais novo começou.
export function useUltimoPedido() {
  let atual = 0;
  const vigente = () => {
    const meu = atual;
    return () => meu === atual;
  };
  const novo = () => {
    atual += 1;
    return vigente();
  };
  return { novo, vigente };
}
