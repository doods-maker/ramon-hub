import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import { prescriptionInfo } from './prescription';

// Esqueletos por coluna enquanto o quadro carrega (índice da coluna; fora = 1).
export const ESQUELETOS_POR_COLUNA = [3, 2, 3, 2, 2, 2, 2, 1, 1];

// "4 · 62%": contagem + conversão da etapa. Sem leads ou sem taxa, só a contagem.
export const rotuloContagem = (n, taxa) => {
  const comTaxa = n > 0 && taxa != null;
  return { texto: comTaxa ? `${n} · ${taxa}%` : String(n), comTaxa };
};

// Alertas do cabeçalho da coluna: prescrevendo > SLA > parado, até 2.
export const alertasDaColuna = (leads, { aplicaSla, agora }) => {
  const conta = fn => leads.filter(fn).length;
  const prescribing = conta(
    l => prescriptionInfo(l, new Date(agora))?.lostInstallments > 0
  );
  const sla = aplicaSla
    ? conta(
        l =>
          l.sla?.due_at &&
          !l.sla.replied_at &&
          new Date(l.sla.due_at).getTime() < agora
      )
    : 0;
  const stalled = conta(l => l.stalled);
  return [
    {
      chave: 'prescribing',
      icone: 'i-lucide-hourglass',
      perigo: true,
      n: prescribing,
    },
    { chave: 'sla', icone: 'i-lucide-timer', perigo: true, n: sla },
    { chave: 'stalled', icone: 'i-lucide-clock', perigo: false, n: stalled },
  ]
    .filter(a => a.n > 0)
    .slice(0, 2);
};

// Resumo do topo: todos os cartões carregados (ganho e perda entram).
export const resumoDoQuadro = leads => ({
  n: leads.length,
  soma: leads.reduce((s, l) => s + (Number(l.value) || 0), 0),
});

// Largura 0 = ainda não medida (jsdom, 1º quadro): busca inteira.
export const buscaCompacta = largura => largura > 0 && largura < 1050;

// Há filtro ativo? Todas as chaves do EMPTY_FILTERS (store `leads`).
export const temFiltro = filters =>
  Object.keys(EMPTY_FILTERS).some(k => Boolean(filters?.[k]));
