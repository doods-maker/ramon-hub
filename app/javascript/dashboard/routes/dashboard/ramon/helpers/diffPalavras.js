// Diff por palavra (LCS). ponytail: quebra de linha vira espaço no diff.
// Devolve blocos { tipo: 'igual' | 'saiu' | 'entrou', texto }; saiu vem antes de entrou.
export const diffPalavras = (antes, depois) => {
  const a = (antes || '').split(/\s+/).filter(Boolean);
  const b = (depois || '').split(/\s+/).filter(Boolean);
  const lcs = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] =
        a[i] === b[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const blocos = [];
  let saiu = [];
  let entrou = [];
  const fechar = () => {
    if (saiu.length) blocos.push({ tipo: 'saiu', texto: saiu.join(' ') });
    if (entrou.length) blocos.push({ tipo: 'entrou', texto: entrou.join(' ') });
    saiu = [];
    entrou = [];
  };
  const igual = palavra => {
    fechar();
    const ult = blocos[blocos.length - 1];
    if (ult?.tipo === 'igual') ult.texto += ` ${palavra}`;
    else blocos.push({ tipo: 'igual', texto: palavra });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      igual(a[i]);
      i += 1;
      j += 1;
    } else if (
      j >= b.length ||
      (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])
    ) {
      saiu.push(a[i]);
      i += 1;
    } else {
      entrou.push(b[j]);
      j += 1;
    }
  }
  fechar();
  return blocos;
};
