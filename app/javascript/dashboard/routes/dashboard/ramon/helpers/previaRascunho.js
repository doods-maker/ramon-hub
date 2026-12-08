// Prévia legível do rascunho: junta os campos crus (prefixo_papel) em cards na ordem da peça.
const FAMILIA = {
  capa: 'capa',
  t: 'texto',
  l: 'lista',
  m: 'contraste',
  v: 'contraste',
  d: 'numeros',
  fim: 'fechamento',
  est: 'estatico',
};
const PAPEL = {
  kicker: 'kicker',
  rotulo: 'kicker',
  categoria: 'kicker',
  titulo: 'titulo',
  sub: 'texto',
  corpo: 'texto',
  texto: 'texto',
  callout: 'texto',
  nota: 'nota',
  num: 'nota',
  num_label: 'nota',
  base: 'nota',
};
const ORDEM = ['kicker', 'titulo', 'texto', 'item', 'nota'];
const PADRAO = ['texto', 'lista'];

// "t2_kicker" -> família texto, 2º card do tipo; "l_item3" -> papel item, nº 3.
const ler = chave => {
  const [, prefixo, n = '', sufixo] =
    chave.match(/^([a-z]+?)(\d?)_(.+)$/) || [];
  const item = /^item(\d+)$/.exec(sufixo || '');
  return {
    tipo: FAMILIA[prefixo] || 'outros',
    n,
    sufixo,
    papel: item ? 'item' : PAPEL[sufixo] || 'texto',
    num: item ? Number(item[1]) : 0,
    grupo: prefixo === 'v' ? 1 : 0, // contraste: bloco m_ antes do v_
  };
};

export const cardsDoRascunho = conteudo => {
  const grupos = {};
  Object.entries(conteudo?.fields || {}).forEach(([chave, valor]) => {
    const c = ler(chave);
    if (typeof valor !== 'string' || !valor.trim()) return;
    if (['marca', 'italico'].includes(c.sufixo)) return; // só para a arte
    const id = `${c.tipo}${c.n}`;
    (grupos[id] ||= { tipo: c.tipo, linhas: [] }).linhas.push({
      papel: c.papel,
      valor: valor.trim(),
      num: c.num,
      grupo: c.grupo,
    });
  });
  const tem = tipo => Object.values(grupos).some(g => g.tipo === tipo);
  const meio = conteudo?.cards || [
    ...PADRAO,
    tem('contraste') ? 'contraste' : 'numeros',
  ];
  const vistos = {};
  const ids = [
    'capa',
    ...meio.map(tipo => {
      vistos[tipo] = (vistos[tipo] || 0) + 1;
      return `${tipo}${vistos[tipo] > 1 ? vistos[tipo] : ''}`;
    }),
    'fechamento',
    'estatico',
    'outros',
  ];
  const usados = new Set(ids);
  // ponytail: tipo fora de `cards` (campo órfão) cai no fim, antes de nada se perder.
  const orfaos = Object.keys(grupos).filter(id => !usados.has(id));
  return [...ids, ...orfaos]
    .filter(id => grupos[id])
    .map(id => ({
      tipo: grupos[id].tipo,
      linhas: grupos[id].linhas
        .map((l, i) => ({ ...l, i }))
        .sort(
          (a, b) =>
            a.grupo - b.grupo ||
            ORDEM.indexOf(a.papel) - ORDEM.indexOf(b.papel) ||
            a.num - b.num ||
            a.i - b.i
        )
        .map(({ papel, valor }) => ({ papel, valor })),
    }));
};
