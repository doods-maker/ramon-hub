import { dia } from './equipe';
import { diasAtras } from './listaConversas';
import {
  MESSAGE_STATUS,
  MESSAGE_TYPES,
  SENDER_TYPES,
} from 'dashboard/components-next/message/constants';

// Rótulo do separador de dia: HOJE, ONTEM, SEMANA_<0-6>, 'dd/MM' ou 'dd/MM/aaaa'.
const tokenDoDia = (segundos, agoraMs) => {
  const atras = diasAtras(segundos, agoraMs);
  if (atras <= 0) return 'HOJE';
  if (atras === 1) return 'ONTEM';
  const [a, m, d] = dia(segundos * 1000).split('-');
  // ponytail: 2 a 6 dias, regra do WhatsApp, a mesma do horaDaLista da lista
  if (atras < 7) return `SEMANA_${new Date(Date.UTC(a, m - 1, d)).getUTCDay()}`;
  return a === dia(agoraMs).slice(0, 4) ? `${d}/${m}` : `${d}/${m}/${a}`;
};

const AUTOR_IA = [SENDER_TYPES.AGENT_BOT, SENDER_TYPES.CAPTAIN_ASSISTANT];

// A pendente do createPendingMessage (em envio ou falha local): sem autor gravado e sem
// externalError. É do usuário atual. Falha do canal (externalError) fica com o autor real.
export const pendenteLocal = ({ sender, status, contentAttributes }) =>
  !sender &&
  [MESSAGE_STATUS.PROGRESS, MESSAGE_STATUS.FAILED].includes(status) &&
  !contentAttributes?.externalError;

// 'contato' | 'pessoa' | 'ia'.
export const tipoDoAutor = mensagem => {
  const { messageType, sender, senderType, additionalAttributes } = mensagem;
  if (messageType === MESSAGE_TYPES.INCOMING) return 'contato';
  if (mensagem.contentAttributes?.externalEcho) return 'pessoa';
  if (AUTOR_IA.includes(sender?.type ?? senderType)) return 'ia';
  if (pendenteLocal(mensagem)) return 'pessoa';
  if (!sender && !additionalAttributes?.senderName) return 'ia';
  return 'pessoa';
};

// Quem digita (payload do typing_on: `type` 'contact' | 'user' | 'agent_bot'…).
export const tipoDaPessoa = ({ type }) => {
  if (type === SENDER_TYPES.CONTACT.toLowerCase()) return 'contato';
  return AUTOR_IA.includes(type) ? 'ia' : 'pessoa';
};

const chaveDoBloco = (m, d) =>
  [
    m.messageType,
    tipoDoAutor(m),
    m.senderId ?? m.sender?.id,
    !!m.private,
    d,
  ].join('|');

// Uma regra de bloco e de dia para todas as caixas. Mesmo tamanho e ordem de `mensagens`.
export const blocosDoFio = (mensagens, agoraMs) => {
  const dias = mensagens.map(m => dia(m.createdAt * 1000));
  const junta = i => {
    const [a, b] = [mensagens[i], mensagens[i + 1]];
    const { ACTIVITY, TEMPLATE } = MESSAGE_TYPES;
    if (!b || a.messageType === ACTIVITY || b.messageType === ACTIVITY)
      return false;
    if (b.status === MESSAGE_STATUS.FAILED) return false;
    if (a.messageType === TEMPLATE && b.messageType === TEMPLATE) return false;
    return chaveDoBloco(a, dias[i]) === chaveDoBloco(b, dias[i + 1]);
  };
  return mensagens.map((m, i) => ({
    dia:
      i === 0 || dias[i] !== dias[i - 1]
        ? tokenDoDia(m.createdAt, agoraMs)
        : null,
    agruparComProxima: junta(i),
    primeiroDoAutor: i === 0 || !junta(i - 1),
  }));
};
