import wootConstants from 'dashboard/constants/globals';
import { dia } from './equipe';
import { estadoQuemAtende } from '../composables/useQuemAtende';
import { semAcento } from './texto';
import { ehEscritorio } from './escritorio';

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

// Dias de calendário (fuso de SP) entre a mensagem e agora; <= 0 = hoje ou relógio adiantado.
// Um lugar só para a hora da lista e o separador de dia do fio.
const diasAtras = (segundos, agoraMs) => {
  const [a, m, d] = dia(segundos * 1000).split('-');
  const [ha, hm, hd] = dia(agoraMs).split('-');
  return Math.round(
    (Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 86400000
  );
};

// Dia da mensagem visto de agora (SP): { tipo: 'hoje' | 'ontem' } | { tipo: 'semana', valor: 0–6 }
// (2 a 6 dias atrás) | { tipo: 'data', valor: 'dd/MM' } (7+). Lista e separador do fio.
// ponytail: "Seg" = últimos 6 dias, como o WhatsApp (Eduardo confirma no print)
export const diaRelativo = (segundos, agoraMs) => {
  const [a, m, d] = dia(segundos * 1000).split('-');
  const atras = diasAtras(segundos, agoraMs);
  if (atras <= 0) return { tipo: 'hoje' };
  if (atras === 1) return { tipo: 'ontem' };
  if (atras < 7)
    return {
      tipo: 'semana',
      valor: new Date(Date.UTC(a, m - 1, d)).getUTCDay(),
    };
  return { tipo: 'data', valor: `${d}/${m}` };
};

// Hora da linha: hoje "HH:mm"; ontem; 2 a 6 dias atrás o dia da semana; 7+ "dd/MM".
export const horaDaLista = (segundos, agoraMs, nomes) => {
  const { tipo, valor } = diaRelativo(segundos, agoraMs);
  if (tipo === 'hoje') return HORA.format(new Date(segundos * 1000));
  if (tipo === 'ontem') return nomes.ontem;
  return tipo === 'semana' ? nomes.dias[valor] : valor;
};

// Hora da última carga boa no aviso de falha: hoje "HH:mm"; outro dia "dd/MM HH:mm".
export const horaDaCarga = (ms, agoraMs) => {
  const hora = HORA.format(new Date(ms));
  const [, m, d] = dia(ms).split('-');
  return dia(ms) === dia(agoraMs) ? hora : `${d}/${m} ${hora}`;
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
  return ehEscritorio(inbox) && ['meu_processo', 'recepcao'].includes(a)
    ? a
    : null;
};

export const quemAtendeNaLinha = (chat, inbox) => {
  const nome = chat?.meta?.assignee?.name;
  if (ehEscritorio(inbox)) {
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
export const fraseDoVazio = (
  { status, segmento, avancado, caixaComIa, busca },
  t
) => {
  if (busca?.trim())
    return t('RAMON.LISTA.VAZIO.BUSCA', { texto: busca.trim() });
  if (avancado) return t('RAMON.LISTA.VAZIO.AVANCADO');
  const nomeStatus = t(`CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.${status}.TEXT`);
  const frase = segmento
    ? t('RAMON.LISTA.VAZIO.FILTROS_SEGMENTO', {
        status: nomeStatus,
        segmento: t(`RAMON.LISTA.SEGMENTO.${segmento}`),
      })
    : t('RAMON.LISTA.VAZIO.FILTROS', { status: nomeStatus });
  return status === 'pending' && caixaComIa
    ? t('RAMON.LISTA.VAZIO.IA', { frase, caixa: caixaComIa })
    : frase;
};

// "Limpar filtros" do vazio: só quando há o que limpar (segmento fora de Todas ou filtro avançado); pasta e
// Equipe não têm o que limpar ali.
export const podeLimparFiltros = ({ pasta, equipe, avancado, segmento }) =>
  !pasta &&
  !equipe &&
  (avancado || segmento !== wootConstants.ASSIGNEE_TYPE.ALL);

// Busca da lista (CV-16): filtra só as conversas já carregadas. Cada termo vale: o de texto no nome (sem acento),
// o numérico no telefone (só dígitos) — "Maria 48" acha a Maria do 48. Enter continua indo à busca completa.
// Texto vazio devolve a mesma lista.
const NUMERICO = /^[\d()+-]+$/;
const digitosDe = valor => String(valor || '').replace(/\D/g, '');
export const filtrarConversas = (lista, texto) => {
  const termos = (texto || '').trim().split(/\s+/).filter(Boolean);
  if (!termos.length) return lista;
  const nomes = termos.filter(t => !NUMERICO.test(t)).map(semAcento);
  const numeros = termos
    .filter(t => NUMERICO.test(t))
    .map(digitosDe)
    .filter(Boolean);
  return lista.filter(({ meta }) => {
    const nome = semAcento(meta?.sender?.name);
    const fone = digitosDe(meta?.sender?.phone_number);
    return (
      nomes.every(n => nome.includes(n)) && numeros.every(d => fone.includes(d))
    );
  });
};
