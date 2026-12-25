import { EMPTY_FILTERS, temFiltro } from 'dashboard/store/modules/leads';
import { estadoSla, prescrevendo } from './cartaoLead';
import { FOCO_ANEL } from './ui';

// Filas do Funil, na ordem dos botões (= Ramon::FilasDoFunil no servidor).
export const FILAS_DO_FUNIL = [
  'prescrevendo',
  'falta_documento',
  'para_validar',
];

// Esqueletos por coluna enquanto o quadro carrega (índice da coluna; fora = 1).
export const ESQUELETOS_POR_COLUNA = [3, 2, 3, 2, 2, 2, 2, 1, 1];

// Colunas do carregando: as etapas; se elas ainda não vieram, colunas-esqueleto
// sem nome (uma por entrada de ESQUELETOS_POR_COLUNA), nunca a área em branco.
export const colunasDoCarregando = etapas =>
  etapas.length
    ? etapas
    : ESQUELETOS_POR_COLUNA.map((_, i) => ({ id: `esqueleto-${i}` }));

// "4 · 62%": contagem + conversão da etapa. Sem leads ou sem taxa, só a contagem.
export const rotuloContagem = (n, taxa) => {
  const comTaxa = n > 0 && taxa != null;
  return { texto: comTaxa ? `${n} · ${taxa}%` : String(n), comTaxa };
};

// Alertas do cabeçalho da coluna: prescrevendo > SLA > parado, até 2.
export const alertasDaColuna = (leads, { aplicaSla, agora }) => {
  const conta = fn => leads.filter(fn).length;
  const prescribing = conta(l => prescrevendo(l, agora));
  // `aplicaSla` já decidiu pela etapa da coluna: etapas nulas = SLA vale.
  const sla = aplicaSla
    ? conta(l => estadoSla(l, null, agora)?.tipo === 'estourado')
    : 0;
  const stalled = conta(l => l.stalled);
  const K = 'RAMON.KANBAN.COLUMN';
  return [
    {
      chave: 'prescribing',
      icone: 'i-lucide-hourglass',
      perigo: true,
      n: prescribing,
      rotulo: `${K}.ALERTA_PRESCREVENDO`,
    },
    {
      chave: 'sla',
      icone: 'i-lucide-timer',
      perigo: true,
      n: sla,
      rotulo: `${K}.ALERTA_SLA`,
    },
    {
      chave: 'stalled',
      icone: 'i-lucide-clock',
      perigo: false,
      n: stalled,
      rotulo: `${K}.ALERTA_PARADO`,
    },
  ]
    .filter(a => a.n > 0)
    .slice(0, 2);
};

// Soma dos valores (resumo do topo e rodapé da coluna); vazio ou inválido = 0.
export const somaDosValores = leads =>
  leads.reduce((s, l) => s + (Number(l.value) || 0), 0);

// Resumo do topo: todos os cartões carregados (ganho e perda entram).
export const resumoDoQuadro = leads => ({
  n: leads.length,
  soma: somaDosValores(leads),
});

// Largura 0 = ainda não medida (jsdom, 1º quadro): busca inteira.
export const buscaCompacta = largura => largura > 0 && largura < 1050;

// Há filtro ativo? Mora no store `leads` (o tempo real também usa).
export { temFiltro };

// Contador do botão Filtros: as mesmas chaves, menos a busca (já está no campo).
export const contaFiltros = filters =>
  Object.keys(EMPTY_FILTERS).filter(k => k !== 'q' && filters?.[k]).length;

// "2026-11-05" → "05/11".
const diaMes = iso => String(iso).split('-').reverse().slice(0, 2).join('/');

// Chip de período do cabeçalho (decisão 1b): chave i18n sob RAMON.FUNIL + parâmetros.
export const periodoDoFiltro = ({
  createdAfter: de,
  createdBefore: ate,
} = {}) => {
  if (de && ate) {
    return {
      chave: 'PERIODO_ENTRE',
      params: { de: diaMes(de), ate: diaMes(ate) },
    };
  }
  if (de) return { chave: 'PERIODO_DESDE', params: { data: diaMes(de) } };
  if (ate) return { chave: 'PERIODO_ATE', params: { data: diaMes(ate) } };
  return { chave: 'PERIODO_QUALQUER', params: {} };
};

// Aba da faixa de quadros do Funil (P12): "Todos", os quadros e "Agrupar por". Peça só do Funil
// (KanbanBoard e SavedViews): mora aqui, não no kit (7.4, GL-11 item 9).
export const ABA_QUADRO = `h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium ${FOCO_ANEL}`;
export const ABA_QUADRO_INATIVA =
  'text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12';
export const ABA_QUADRO_ATIVA = 'bg-n-alpha-2 font-semibold text-n-slate-12';
