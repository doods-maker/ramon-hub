import { dia } from './equipe';
import { estadoQuemAtende } from '../composables/useQuemAtende';

const HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Nomes da hora da linha (Ontem, Dom…Sáb): um lugar só para LinhaConversa e ChatList.
export const nomesDaHora = t => ({
  ontem: t('RAMON.EQUIPE.ONTEM'),
  dias: [
    t('RAMON.LISTA.DIAS.0'),
    t('RAMON.LISTA.DIAS.1'),
    t('RAMON.LISTA.DIAS.2'),
    t('RAMON.LISTA.DIAS.3'),
    t('RAMON.LISTA.DIAS.4'),
    t('RAMON.LISTA.DIAS.5'),
    t('RAMON.LISTA.DIAS.6'),
  ],
});

// Hora da linha: hoje "HH:mm"; ontem; 2 a 6 dias atrás o dia da semana; 7+ "dd/MM".
// ponytail: "Seg" = últimos 6 dias, como o WhatsApp (Eduardo confirma no print)
export const horaDaLista = (segundos, agoraMs, nomes) => {
  const [a, m, d] = dia(segundos * 1000).split('-');
  const [ha, hm, hd] = dia(agoraMs).split('-');
  const atras = Math.round(
    (Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 86400000
  );
  if (atras <= 0) return HORA.format(new Date(segundos * 1000));
  if (atras === 1) return nomes.ontem;
  if (atras < 7) return nomes.dias[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  return `${d}/${m}`;
};

// Prazo da 1ª resposta humana (recuperado do #177). Só conversa aberta: a fila da IA (pendente) nunca tem
// "primeira resposta" humana e o selo viraria "+h:mm" vermelho falso.
export const prazoDaConversa = (chat, inbox, agoraMs = Date.now()) => {
  if (!inbox?.auto_create_lead || chat?.status !== 'open') return null;
  if (!chat.created_at || chat.first_reply_created_at) return null;
  const sla = inbox.first_response_sla_minutes || 5;
  const prazo = (chat.created_at + sla * 60) * 1000;
  return agoraMs - prazo > 86400000 ? null : prazo;
};

export const estadoDoPrazo = (prazoMs, agoraMs) => {
  const s = Math.round((prazoMs - agoraMs) / 1000);
  const abs = Math.abs(s);
  const minutos = Math.floor(abs / 60);
  const segundos = abs % 60;
  const mmss = `${minutos}:${String(segundos).padStart(2, '0')}`;
  if (s < 0) return { tom: 'vencido', texto: `+${mmss}`, minutos, segundos };
  return {
    tom: s <= 120 ? 'alerta' : 'normal',
    texto: mmss,
    minutos,
    segundos,
  };
};

export const assuntoDoEscritorio = (chat, inbox) => {
  const a = chat?.additional_attributes?.ramon_escritorio;
  return inbox?.portaria_enabled && ['meu_processo', 'recepcao'].includes(a)
    ? a
    : null;
};

export const quemAtendeNaLinha = (chat, inbox) => {
  const nome = chat?.meta?.assignee?.name;
  if (inbox?.portaria_enabled) {
    if (nome) return { tipo: 'pessoa', nome };
    return chat?.additional_attributes?.ramon_escritorio === 'meu_processo'
      ? { tipo: 'ia', rotulo: 'IA_ANDAMENTO' }
      : null;
  }
  if (['ia', 'rascunho'].includes(estadoQuemAtende(chat)))
    return { tipo: 'ia', rotulo: 'IA_ATENDENDO' };
  const quem =
    nome || chat?.ramon_lead?.closer_name || chat?.ramon_lead?.sdr_name;
  return quem ? { tipo: 'pessoa', nome: quem } : null;
};

// O que a lista mostra: linhas ficam enquanto houver (paginando ou falha ao atualizar); sem linhas, carregar
// vence a falha (o "Tentar de novo" liga o carregando com a falha ainda marcada).
export const estadoDaLista = ({ carregando, falhou, total }) => {
  if (total > 0) return falhou ? 'aviso' : 'lista';
  if (carregando) return 'carregando';
  return falhou ? 'erro' : 'vazio';
};

// "Pendentes · Minhas. As pendentes do Comercial estão com a IA."
export const fraseDoVazio = ({ status, segmento, avancado, caixaComIa }, t) => {
  if (avancado) return t('RAMON.LISTA.VAZIO.AVANCADO');
  const filtros = [
    t(`CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.${status}.TEXT`),
    segmento && t(`RAMON.LISTA.SEGMENTO.${segmento}`),
  ]
    .filter(Boolean)
    .join(' · ');
  const frase = t('RAMON.LISTA.VAZIO.FILTROS', { filtros });
  return status === 'pending' && caixaComIa
    ? `${frase} ${t('RAMON.LISTA.VAZIO.IA', { caixa: caixaComIa })}`
    : frase;
};
