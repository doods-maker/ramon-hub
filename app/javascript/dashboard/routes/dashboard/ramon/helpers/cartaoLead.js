import { chavePrioridade } from './prioridade';
import { slaApplies } from './stage';
import { prescriptionInfo } from './prescription';
import { contratoLimpoStatus } from './contratoLimpo';
import { formatBrl } from './currency';
import { dataCurta } from './nextAction';

// Prescrição já comendo parcela: um lugar só para filete, sinal e alerta da coluna.
export const prescrevendo = (lead, agora) =>
  prescriptionInfo(lead, new Date(agora))?.lostInstallments > 0;

// Closer antes do SDR (mesma regra de leadNaConversa.partesDaLinha); ninguém = IA.
export const responsavelDoLead = lead => {
  const nome = lead?.closer_name || lead?.sdr_name;
  return nome ? { ia: false, nome } : { ia: true };
};

export const diasNaEtapa = (lead, agora) => {
  const desde = new Date(lead?.stage_entered_at).getTime();
  if (!lead?.stage_entered_at || Number.isNaN(desde)) return null;
  return Math.max(Math.floor((agora - desde) / 86400000), 0);
};

// Único lugar que lê `priority` no cartão: só Alta e Urgente aparecem.
export const prioridadeNoCartao = lead =>
  ['urgent', 'high'].includes(lead?.priority)
    ? {
        rotulo: chavePrioridade(lead.priority),
        urgente: lead.priority === 'urgent',
      }
    : null;

// SLA de 1º contato: só na etapa de entrada, e some depois de respondido.
export const estadoSla = (lead, etapas, agora) => {
  if (!lead?.sla?.due_at || lead.sla.replied_at) return null;
  if (!slaApplies(lead.lead_stage_id, etapas)) return null;
  const restante = new Date(lead.sla.due_at).getTime() - agora;
  return restante >= 0
    ? { tipo: 'restam', ms: restante }
    : { tipo: 'estourado', ms: -restante };
};

// Filete do cartão: perigo (prescrevendo, apodrecido = mais de 2× o prazo de
// parado da etapa, SLA estourado) vence alerta (parado).
export const riscoDoCartao = (lead, etapas, agora) => {
  const etapa = etapas?.find(e => e.id === lead.lead_stage_id);
  const limite = etapa?.stalled_after_days;
  const dias = diasNaEtapa(lead, agora);
  const apodrecido = limite != null && dias != null && dias > 2 * limite;
  if (
    prescrevendo(lead, agora) ||
    apodrecido ||
    estadoSla(lead, etapas, agora)?.tipo === 'estourado'
  )
    return 'perigo';
  return lead.stalled ? 'alerta' : null;
};

export const duracaoCurta = ms =>
  ms < 3600000
    ? { n: Math.round(ms / 60000), unidade: 'min' }
    : { n: Math.floor(ms / 3600000), unidade: 'h' };

// Decisão 1a (A): apoio = Closer sem reunião registrada nem tarefa `meeting`
// aberta. Borda conhecida: o `next_task_kind` é o da tarefa mais próxima.
// Etapa nula (cartão sem store) vale como aberta; Perdido não tem apoio.
export const closerDeApoio = (lead, etapa) => {
  if (
    etapa?.is_lost ||
    !lead?.closer_name ||
    lead.reuniao_registrada_em ||
    lead.next_task_kind === 'meeting'
  )
    return null;
  return etapa?.is_won ? 'gov_br' : 'contrato';
};

const sinalDocs = lead => {
  const total = Number(lead.docs_total) || 0;
  const pendencias = lead.pendencias_docs || [];
  if (!total && !pendencias.length) return null;
  return {
    chave: 'docs',
    icone: 'i-lucide-file-check',
    ...(total && { numero: `${lead.docs_received || 0}/${total}` }),
    rotulo: {
      key: 'RAMON.DOCS.CARD_TITLE',
      params: { received: lead.docs_received || 0, total },
    },
    ...(pendencias.length && {
      complemento: {
        key: 'RAMON.FUNIL_AUTO.AGUARDANDO',
        params: { itens: pendencias.join(', ') },
      },
    }),
  };
};

const sinalFollowups = lead => {
  const count = Number(lead.follow_up_count) || 0;
  if (!count) return null;
  const ultimo = lead.follow_up_last_at;
  const valida = ultimo && !Number.isNaN(new Date(ultimo).getTime());
  return {
    chave: 'followups',
    icone: 'i-lucide-history',
    numero: String(count),
    rotulo: valida
      ? {
          key: 'RAMON.FOLLOW_UP.CARD_TITLE',
          params: { count, date: dataCurta(ultimo) },
        }
      : { key: 'RAMON.FOLLOW_UP.CARD_TITLE_NO_DATE', params: { count } },
  };
};

const sinalZapsign = lead => {
  if (lead.zapsign_status === 'refused')
    return {
      chave: 'zapsign',
      icone: 'i-lucide-pen-line',
      perigo: true,
      rotulo: { key: 'RAMON.ZAPSIGN.SEAL_REFUSED' },
    };
  if (lead.zapsign_status !== 'pending') return null;
  return {
    chave: 'zapsign',
    icone: 'i-lucide-pen-line',
    rotulo: { key: 'RAMON.KANBAN.CARD.SINAL_ZAPSIGN_ENVIADO' },
  };
};

// Contrato: o texto do contrato limpo tem prioridade sobre "Assinado em".
const sinalContrato = (lead, agora) => {
  const limpo = contratoLimpoStatus(lead, agora);
  const base = { chave: 'contrato', icone: 'i-lucide-badge-check' };
  if (limpo)
    return {
      ...base,
      rotulo: {
        key: `RAMON.CONTRATO.${limpo.key}`,
        params: { count: limpo.count },
        plural: limpo.count,
      },
    };
  if (lead.zapsign_status !== 'signed') return null;
  const em = lead.zapsign_assinado_em;
  return {
    ...base,
    rotulo: em
      ? { key: 'RAMON.ZAPSIGN.SEAL_SIGNED_AT', params: { date: dataCurta(em) } }
      : { key: 'RAMON.ZAPSIGN.SEAL_SIGNED' },
  };
};

const sinalPrescricao = (lead, agora) => {
  const p = prescriptionInfo(lead, new Date(agora));
  if (!p) return null;
  const base = { chave: 'prescricao', icone: 'i-lucide-hourglass' };
  if (prescrevendo(lead, agora))
    return {
      ...base,
      perigo: true,
      rotulo: p.monthlyValue
        ? {
            key: 'RAMON.KANBAN.CARD.PRESCRIPTION_BLEEDING',
            params: { value: formatBrl(p.monthlyValue) },
          }
        : {
            key: 'RAMON.KANBAN.CARD.PRESCRIPTION_LOST',
            params: { count: p.lostInstallments },
          },
    };
  if (p.monthsToCliff > 6) return null;
  return {
    ...base,
    rotulo: {
      key: 'RAMON.KANBAN.CARD.PRESCRIPTION_SOON',
      params: { months: p.monthsToCliff },
      plural: p.monthsToCliff,
    },
  };
};

const sinalReuniao = lead =>
  lead.reuniao_registrada_em && {
    chave: 'reuniao',
    icone: 'i-lucide-users',
    rotulo: {
      key: 'RAMON.KANBAN.CARD.SINAL_REUNIAO',
      params: { data: dataCurta(lead.reuniao_registrada_em) },
    },
  };

const sinalApoio = (lead, etapa) => {
  const motivo = closerDeApoio(lead, etapa);
  return (
    motivo && {
      chave: 'apoio',
      icone: 'i-lucide-user-round-check',
      rotulo: {
        key:
          motivo === 'gov_br'
            ? 'RAMON.KANBAN.CARD.SINAL_APOIO_GOVBR'
            : 'RAMON.KANBAN.CARD.SINAL_APOIO_CONTRATO',
      },
    }
  );
};

const NIVEIS = ['quente', 'morno', 'frio'];
const sinalTemperatura = lead =>
  NIVEIS.includes(lead.temperatura) && {
    chave: 'temperatura',
    icone: 'i-lucide-thermometer',
    rotulo: {
      key: 'RAMON.KANBAN.CARD.SINAL_TEMPERATURA',
      params: {
        nivel: `RAMON.FUNIL_AUTO.TEMPERATURA.${lead.temperatura.toUpperCase()}`,
      },
      traduzir: ['nivel'],
    },
  };

// Ordem fixa do mockup; os 3 primeiros ficam no cartão, o resto vira "+N".
export const sinaisDoCartao = (lead, { etapa, agora }) => {
  const todos = [
    sinalDocs(lead),
    sinalFollowups(lead),
    sinalZapsign(lead),
    sinalContrato(lead, agora),
    sinalPrescricao(lead, agora),
    sinalReuniao(lead),
    sinalApoio(lead, etapa),
    sinalTemperatura(lead),
  ].filter(Boolean);
  return { itens: todos.slice(0, 3), extra: todos.slice(3) };
};

// Texto do tooltip/aria de um sinal: resolve plural, params que são chave i18n
// (`traduzir`) e o complemento ("· Aguardando: RG").
export const textoDoRotulo = (t, sinal) => {
  const { key, params = {}, plural, traduzir = [] } = sinal.rotulo;
  const resolvidos = { ...params };
  traduzir.forEach(p => {
    resolvidos[p] = t(params[p]);
  });
  const base =
    plural === undefined ? t(key, resolvidos) : t(key, resolvidos, plural);
  return sinal.complemento
    ? `${base} · ${t(sinal.complemento.key, sinal.complemento.params)}`
    : base;
};
