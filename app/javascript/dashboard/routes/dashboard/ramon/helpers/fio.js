import { dia } from './equipe';
import { diasAtras } from './listaConversas';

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

const AUTOR_IA = ['agent_bot', 'captain_assistant'];

// 'contato' | 'pessoa' | 'ia'. Sem autor e em envio/falha local = o usuário atual (createPendingMessage não grava autor).
export const tipoDoAutor = ({
  messageType,
  sender,
  senderType,
  status,
  additionalAttributes,
  contentAttributes,
}) => {
  if (messageType === 0) return 'contato';
  if (contentAttributes?.externalEcho) return 'pessoa';
  if (AUTOR_IA.includes(sender?.type ?? senderType)) return 'ia';
  if (!sender && ['progress', 'failed'].includes(status)) return 'pessoa';
  if (!sender && !additionalAttributes?.senderName) return 'ia';
  return 'pessoa';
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
    if (!b || a.messageType === 2 || b.messageType === 2) return false;
    if (b.status === 'failed') return false;
    if (a.messageType === 3 && b.messageType === 3) return false;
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
