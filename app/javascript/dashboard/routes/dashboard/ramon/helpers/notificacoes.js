import { format, isSameDay, subDays } from 'date-fns';

// Regras do painel do sino: visual por tipo, grupos Hoje/Ontem/Anteriores e
// nomes em negrito no título. Notificação incompleta nunca quebra o painel.

const ALERTA = { icone: 'i-lucide-hourglass', tom: 'alerta' };
const neutro = icone => ({ icone: `i-lucide-${icone}`, tom: 'neutro' });

const POR_TIPO = {
  conversation_assignment: neutro('user-round-plus'),
  ramon_lead_created: neutro('user-round-plus'),
  conversation_creation: neutro('message-circle'),
  assigned_conversation_new_message: neutro('message-circle'),
  participating_conversation_new_message: neutro('message-circle'),
  ramon_meeting_scheduled: neutro('calendar'),
  ramon_meeting_cancelled: neutro('calendar-x'),
  ramon_sla_breach: ALERTA,
  ramon_sla_proxima: ALERTA,
  sla_missed_first_response: ALERTA,
  sla_missed_next_response: ALERTA,
  sla_missed_resolution: ALERTA,
  ramon_fluxo_aviso: ALERTA,
  ramon_meeting_reminder: { icone: 'i-lucide-calendar-clock', tom: 'perigo' },
  ramon_fluxo_falhou: { icone: 'i-lucide-circle-alert', tom: 'perigo' },
  ramon_contract_status: { icone: 'i-lucide-file-signature', tom: 'ok' },
  ramon_pasta_pronta: { icone: 'i-lucide-file-check', tom: 'ok' },
};

export const visualDaNotificacao = n => {
  const tipo = n.notification_type;
  if (tipo === 'ramon_ia_gasto') return { tipo: 'ia' };
  if (tipo === 'conversation_mention') {
    const nome = n.secondary_actor?.sender?.name;
    return nome
      ? { tipo: 'pessoa', nome }
      : { tipo: 'icone', ...neutro('at-sign') };
  }
  return { tipo: 'icone', ...(POR_TIPO[tipo] || neutro('bell')) };
};

// Título do servidor (no cable vem igual ao corpo); hub: o label do meta.
export const tituloDaNotificacao = n =>
  n.push_message_title || n.meta?.label || '';

const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const trechosDoTitulo = n => {
  const titulo = tituloDaNotificacao(n);
  const nomes = [
    n.secondary_actor?.sender?.name,
    n.primary_actor?.meta?.sender?.name,
    n.primary_actor?.name,
  ]
    .map(s => s?.trim())
    .filter(Boolean)
    // mais longo primeiro: "Ana Paula" ganha de "Ana" na alternância
    .sort((a, b) => b.length - a.length);
  if (!titulo || !nomes.length) return [{ texto: titulo, nome: false }];
  const conhecidos = new Set(nomes);
  return titulo
    .split(new RegExp(`(${nomes.map(escapar).join('|')})`))
    .filter(Boolean)
    .map(texto => ({ texto, nome: conhecidos.has(texto) }));
};

const GRUPOS = ['hoje', 'ontem', 'anteriores'];

export const agruparNotificacoes = (lista, agora = new Date()) => {
  const ts = n => n.last_activity_at || n.created_at || 0;
  const ontem = subDays(agora, 1);
  const grupos = { hoje: [], ontem: [], anteriores: [] };
  [...lista]
    .sort((a, b) => ts(b) - ts(a))
    .forEach(notificacao => {
      const t = ts(notificacao);
      const data = t ? new Date(t * 1000) : null;
      let chave = 'anteriores';
      if (data && isSameDay(data, agora)) chave = 'hoje';
      else if (data && isSameDay(data, ontem)) chave = 'ontem';
      let hora = '';
      if (data) hora = format(data, chave === 'anteriores' ? 'dd/MM' : 'HH:mm');
      grupos[chave].push({
        notificacao,
        visual: visualDaNotificacao(notificacao),
        hora,
        trechos: trechosDoTitulo(notificacao),
      });
    });
  return GRUPOS.filter(chave => grupos[chave].length).map(chave => ({
    chave,
    itens: grupos[chave],
  }));
};
