import { brlCompact } from './currency';

// Item da Esteira na tela: compartilhado pela Esteira e pela fila do Centro de
// Comando, pra o motivo, o tom e o valor saírem iguais nas duas telas.

// Motivo legível: chaves i18n vindas do backend; moeda formatada aqui.
export const reasonLabel = (t, reason) =>
  t(
    `RAMON.ESTEIRA.REASON.${reason.key}`,
    reason.key === 'PRESCRIPTION_BLEEDING'
      ? { value: brlCompact(reason.params.monthly) }
      : reason.params
  );

// Tom do motivo: prescrição ruby, tarefa âmbar, resto neutro. Pinta o chip
// e o filete do cartão (pelo 1º motivo).
export const tomMotivo = (key = '') => {
  if (key.startsWith('PRESCRIPTION')) return 'ruby';
  if (key.startsWith('TASK')) return 'amber';
  return 'slate';
};

// Ponto da lista dos próximos: sai da mesma tabela do chip (tomMotivo), pra o
// mesmo motivo nunca ter duas cores na tela (HJ-14). Classes literais (Tailwind).
const PONTO = {
  ruby: 'bg-n-ruby-9',
  amber: 'bg-n-amber-9',
  slate: 'bg-n-slate-9',
};
export const severityDotClass = item => PONTO[tomMotivo(item.reasons[0]?.key)];

// Data de volta do "Adiar" (YYYY-MM-DD, dia local): amanhã, a segunda que vem
// ou a escolhida; sem data escolhida, null (o servidor usa amanhã).
const isoLocal = d =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
export const dataDeVolta = (opcao, escolhida, hoje = new Date()) => {
  if (opcao === 'data') return escolhida || null;
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = opcao === 'segunda' ? (8 - dia.getDay()) % 7 || 7 : 1;
  dia.setDate(dia.getDate() + dias);
  return isoLocal(dia);
};

// Recarregou a fila (voltou à aba, trocou de fila): o lead que estava na frente continua na frente,
// se ainda está na fila. A pessoa não perde o lead em que estava (HJ-22, HJ-11).
export const manterNaFrente = (itens, leadId) => {
  const i = leadId ? itens.findIndex(item => item.lead_id === leadId) : -1;
  return i > 0
    ? [itens[i], ...itens.slice(0, i), ...itens.slice(i + 1)]
    : itens;
};
