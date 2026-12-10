import { brlCompact } from './currency';
import { PONTO } from './ui';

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

// Uma cor por motivo, em todo o hub (7.5): Esteira e Centro (chip, filete e ponto), o número de
// parados do Centro e o Risco de esfriar do painel do lead (risco = lead parado). Prescrição é
// perigo; tarefa e lead parado, atenção; o resto, neutro.
export const TOM_DO_MOTIVO = {
  prescricao: 'ruby',
  tarefa: 'amber',
  parado: 'amber',
};

export const tomMotivo = (key = '') => {
  if (key.startsWith('PRESCRIPTION')) return TOM_DO_MOTIVO.prescricao;
  if (key.startsWith('TASK')) return TOM_DO_MOTIVO.tarefa;
  if (key === 'STALLED') return TOM_DO_MOTIVO.parado;
  return 'slate';
};

// Ponto da lista dos próximos: o tom do 1º motivo (HJ-14).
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
