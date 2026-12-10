// Helpers puros do cabeçalho da conversa (P05): rótulos de adiar, a tabela
// única de aparência do status (pílula e linha de status do ⋯), o botão
// principal (Resolver/Abrir/Reabrir, na barra e no ⋯) e o recolhimento.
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

// Texto do status (pílula e linha "Status: …" do ⋯): { chave, params? } do i18n.
export const textoDoStatus = (status, snoozedUntil, agora = new Date()) => {
  if (status !== 'snoozed') return { chave: aparenciaDoStatus(status).chave };
  const quando = quandoAdiada(snoozedUntil, agora);
  return quando
    ? { chave: 'RAMON.CABECALHO.STATUS.ADIADA', params: { quando } }
    : { chave: 'RAMON.CABECALHO.STATUS.ADIADA_SEM_DATA' };
};

// Botão principal: Pendente do escritório resolve (decisão 03/12); Pendente do
// comercial e Adiada abrem. resolve=false → abrir/reabrir (CMD_REOPEN_CONVERSATION).
export const acaoPrincipal = (status, escritorio) => {
  if (status === 'open' || (status === 'pending' && escritorio))
    return {
      chave: 'CONVERSATION.HEADER.RESOLVE_ACTION',
      icone: 'i-lucide-circle-check',
      resolve: true,
    };
  if (status === 'resolved')
    return {
      chave: 'CONVERSATION.HEADER.REOPEN_ACTION',
      icone: 'i-lucide-rotate-ccw',
      resolve: false,
    };
  return {
    chave: 'CONVERSATION.HEADER.OPEN_ACTION',
    icone: 'i-lucide-circle-dot',
    resolve: false,
  };
};

// "Marcar como pendente" e "Adiar até" do ⌄ e do ⋯ passam por um caminho só: o
// toggleStatus do ResolveAction (payload { status, snoozedUntil }).
export const CMD_MUDAR_STATUS = 'RAMON_CMD_MUDAR_STATUS';

// provide/inject do ConversationDock: { compacto: true, abrirFicha } (abrirFicha =
// ref de função ou null). compacto: cabeçalho no degrau mais estreito, sem o
// "Anterior" (o dock tem o ✕); abrirFicha: o item "Painel do lead" do ⋯.
export const CONVERSA_NO_DOCK = Symbol('conversaNoDock');

// Botão do painel (barra) e item do ⋯ (dock): o mesmo ícone e rótulo por caixa.
export const painelDaCaixa = escritorio => ({
  icone: 'i-lucide-panel-right',
  chave: escritorio
    ? 'RAMON.CABECALHO.PAINEL.TITULO_CLIENTE'
    : 'RAMON.CABECALHO.PAINEL.TITULO_LEAD',
});

// Degraus do recolhimento pela largura da coluna da conversa ("menor que").
// largura 0 = ainda sem medida (ou jsdom): nenhum degrau. Banner, SLA e ligação ficam de fora.
// Escritório em Pendente abaixo de 780 com o painel fechado: o motivo sai da
// pílula e vai ao subtítulo; com o painel aberto (sem subtítulo) fica na pílula.
// compacto (conversa no dock do Funil, ~440): o degrau mais estreito, sempre.
export const recolhimento = (
  largura,
  { escritorio, painelAberto, status, compacto }
) => {
  const abaixo = limite => !!compacto || (largura > 0 && largura < limite);
  return {
    // 980 (era 900): com o botão do painel sempre na barra (09/12) a fila cheia
    // pede ~970; em 904 (1920 com o painel aberto) o botão ia para baixo do painel.
    iaSoIcone: abaixo(980) || (!!escritorio && abaixo(1040)),
    resolverSemMenu: abaixo(980),
    // lead parado: só o ícone (texto no title), para ⋯ e painel caberem
    bannerCompacto: abaixo(980),
    motivoNoSubtitulo:
      !!escritorio && status === 'pending' && !painelAberto && abaixo(780),
    macrosSoIcone: abaixo(720),
    pilulaSoIcone: abaixo(680),
    resolverSoIcone: abaixo(640),
    semAvatar: abaixo(560),
    pilulaEMacrosNoMais: abaixo(480),
    resolverNoMais: abaixo(420),
    etapaCompacta: abaixo(420),
    subtitulo: !painelAberto,
  };
};
