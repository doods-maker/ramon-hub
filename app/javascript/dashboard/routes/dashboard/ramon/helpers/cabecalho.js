// Helpers puros do cabeçalho da conversa (P05): rótulos de adiar e a tabela
// única de aparência do status (pílula e linha de status do ⋯).
import { findSnoozeTime } from 'dashboard/helper/snoozeHelpers';
import wootConstants from 'dashboard/constants/globals';

const { SNOOZE_OPTIONS } = wootConstants;
const dois = n => String(n).padStart(2, '0');
const hhmm = d => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
const diaMes = d => `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`;
const mesmoDia = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();
const semana = d =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(d)
    .replace('.', '');

// "14h" / "14h30" se for hoje; "14/12" em outro dia; null sem data.
export const quandoAdiada = (snoozedUntil, agora = new Date()) => {
  if (!snoozedUntil) return null;
  const d = new Date(snoozedUntil);
  if (Number.isNaN(d.getTime())) return null;
  if (!mesmoDia(d, agora)) return diaMes(d);
  const min = d.getMinutes();
  return min ? `${d.getHours()}h${dois(min)}` : `${d.getHours()}h`;
};

// Rótulos dos atalhos de adiar, a partir do mesmo cálculo do core.
export const rotulosAdiar = (agora = new Date()) => {
  const quando = tipo => new Date(findSnoozeTime(tipo, agora) * 1000);
  const amanha = quando(SNOOZE_OPTIONS.UNTIL_TOMORROW);
  const semanaQueVem = quando(SNOOZE_OPTIONS.UNTIL_NEXT_WEEK);
  return {
    umaHora: hhmm(quando(SNOOZE_OPTIONS.AN_HOUR_FROM_NOW)),
    amanha: `${semana(amanha)}, ${hhmm(amanha)}`,
    proximaSemana: `${semana(semanaQueVem)}, ${diaMes(semanaQueVem)}`,
  };
};

const ATENCAO = 'text-[rgb(var(--ramon-atencao-texto))]';
const SUCESSO = 'text-[rgb(var(--ramon-sucesso-texto))]';

// Pendente é neutra no comercial; no escritório vira âmbar e leva o motivo.
export const aparenciaDoStatus = (status, escritorio) => {
  switch (status) {
    case 'pending':
      return {
        icone: 'i-lucide-clock',
        corIcone: escritorio ? ATENCAO : 'text-n-slate-11',
        chave: 'RAMON.CABECALHO.STATUS.PENDENTE',
        motivo: !!escritorio,
      };
    case 'snoozed':
      return {
        icone: 'i-lucide-alarm-clock',
        corIcone: 'text-n-slate-10',
        chave: 'RAMON.CABECALHO.STATUS.ADIADA',
        motivo: false,
      };
    case 'resolved':
      return {
        icone: 'i-lucide-circle-check',
        corIcone: SUCESSO,
        chave: 'RAMON.CABECALHO.STATUS.RESOLVIDA',
        motivo: false,
      };
    default:
      return {
        icone: 'i-lucide-circle-dot',
        corIcone: 'text-n-blue-11',
        chave: 'RAMON.CABECALHO.STATUS.ABERTA',
        motivo: false,
      };
  }
};
