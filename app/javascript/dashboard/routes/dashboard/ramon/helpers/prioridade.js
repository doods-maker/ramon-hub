import { CONVERSATION_PRIORITY_ORDER } from 'shared/constants/messages';

// Escala única de prioridade (lead e conversa): urgent | high | medium | low.
// Ordem da tela: Urgente → Baixa.
export const PRIORIDADES = Object.keys(CONVERSATION_PRIORITY_ORDER);

// Rótulo de tela: i18n nativa do Chatwoot.
export const chavePrioridade = p =>
  `CONVERSATION.PRIORITY.OPTIONS.${p.toUpperCase()}`;

// Rótulo GRAVADO (dado: CSV e condições dos fluxos), não depende do idioma.
// Espelho de Ramon::PrioridadeUnica::ROTULO.
export const ROTULO_PRIORIDADE = {
  urgent: 'Urgente',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
};
