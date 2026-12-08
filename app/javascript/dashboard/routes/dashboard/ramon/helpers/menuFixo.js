// Menu teleportado para o body (position: fixed) ancorado num retângulo:
// 4 px abaixo, alinhado à direita do âncora; vira para cima se não couber
// (8 px de folga na janela). `altura` é estimativa: o menu real cresce sozinho.
export const posicaoDoMenu = (
  rect,
  { largura, altura },
  alturaJanela = window.innerHeight
) => {
  let top = rect.bottom + 4;
  if (top + altura > alturaJanela - 8) {
    top = Math.max(8, rect.top - 4 - altura);
  }
  return { top, left: Math.max(8, rect.right - largura) };
};
