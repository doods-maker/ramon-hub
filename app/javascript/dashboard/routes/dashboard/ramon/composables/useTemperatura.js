import { computed } from 'vue';

// ponytail: heurística local (reserva quando a IA não avaliou, CV-11) sobre as mensagens JÁ carregadas da conversa —
// sem LLM, sem backend. Régua: última incoming <1h = quente; <24h = morna;
// senão fria. Sinal de hesitação ("vou pensar" etc.) numa incoming recente
// rebaixa quente→morna. Upgrade path: janela maior via endpoint se precisar.
const HESITACAO =
  /vou pensar|depois eu vejo|vou conversar|mais pra frente|qualquer coisa eu chamo/i;

export function useTemperatura(messages) {
  const incoming = computed(() =>
    (messages.value || []).filter(m => m.message_type === 0 && !m.private)
  );

  const nivel = computed(() => {
    const last = incoming.value[incoming.value.length - 1];
    if (!last) return null;
    const horas = (Date.now() / 1000 - last.created_at) / 3600;
    let n = 'fria';
    if (horas < 1) n = 'quente';
    else if (horas < 24) n = 'morna';
    const recentes = incoming.value.slice(-3);
    if (n === 'quente' && recentes.some(m => HESITACAO.test(m.content || '')))
      n = 'morna';
    return n;
  });

  const hesitando = computed(() =>
    incoming.value.slice(-3).some(m => HESITACAO.test(m.content || ''))
  );

  return { nivel, hesitando };
}

// Temperatura do painel (CV-11): vale a da IA (lead.temperatura, a mesma do chip do Funil), com o motivo; avaliação
// com mais de 7 dias mostra a data. Sem avaliação da IA, a conta local acima fica de reserva, na régua do Funil.
const NIVEIS_IA = ['quente', 'morno', 'frio'];
const RESERVA = { quente: 'quente', morna: 'morno', fria: 'frio' };
const SETE_DIAS_MS = 7 * 86400000;
const DIA_MES = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
});

export const temperaturaDoPainel = (lead, local, agoraMs = Date.now()) => {
  if (NIVEIS_IA.includes(lead?.temperatura)) {
    const info = lead.custom_attributes?.temperatura || {};
    const em = Date.parse(info.em);
    return {
      nivel: lead.temperatura,
      fonte: 'ia',
      motivo: info.motivo || '',
      avaliadaEm: agoraMs - em > SETE_DIAS_MS ? DIA_MES.format(em) : null,
    };
  }
  if (!RESERVA[local]) return null;
  return {
    nivel: RESERVA[local],
    fonte: 'local',
    motivo: '',
    avaliadaEm: null,
  };
};
