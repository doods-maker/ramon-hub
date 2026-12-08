// Regras da caixa de resposta que dependem de medida. Larguras da moldura
// (= largura da conversa − 32 abaixo de 760); prompt §6.1.7.
export const CAIXA_LARGURA_ROTULO_MANTER_IA = 608; // conversa ≥ 640
export const CAIXA_LARGURA_ROTULO_ACAO = 528; // conversa ≥ 560
export const CAIXA_LARGURA_MODELOS_NO_MAIS = 348; // conversa < 380

// Largura 0 = ainda não medida: nada vai para o ⋯.
export const degrausDaCaixa = larguraDaCaixa => ({
  rotuloManterIa: larguraDaCaixa >= CAIXA_LARGURA_ROTULO_MANTER_IA,
  rotuloAcao: larguraDaCaixa >= CAIXA_LARGURA_ROTULO_ACAO,
  modelosNoMais:
    larguraDaCaixa > 0 && larguraDaCaixa < CAIXA_LARGURA_MODELOS_NO_MAIS,
});

// Primeira palavra do nome do contato; sem letra (só telefone) não serve.
export const nomeNoPlaceholder = nome => {
  const primeiro = String(nome ?? '')
    .trim()
    .split(/\s+/)[0];
  return /\p{L}/u.test(primeiro) ? primeiro : null;
};
