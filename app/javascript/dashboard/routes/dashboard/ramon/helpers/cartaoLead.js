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

// Dias na etapa contra o limite dela. No limite já passou, como o "parado" do servidor (Ramon::Cadencia).
export const prazoNaEtapa = (lead, etapas, agora) => {
  const dias = diasNaEtapa(lead, agora);
  if (dias === null) return null;
  const limite =
    etapas?.find(e => e.id === lead.lead_stage_id)?.stalled_after_days ?? null;
  return { dias, limite, passou: limite !== null && dias >= limite };
};

const validacaoAtrasada = lead =>
  lead.apto_situacao === 'aguardando' && lead.apto_dias_restantes < 0;

const passoVencido = (lead, agora) =>
  Boolean(lead.next_task_due_at) &&
  new Date(lead.next_task_due_at).getTime() < agora;

// Filete do cartão: perigo (SLA estourado, validação atrasada, prescrevendo, limite da etapa)
// vence alerta (próximo passo vencido).
export const riscoDoCartao = (lead, etapas, agora) => {
  if (
    prescrevendo(lead, agora) ||
    validacaoAtrasada(lead) ||
    prazoNaEtapa(lead, etapas, agora)?.passou ||
    estadoSla(lead, etapas, agora)?.tipo === 'estourado'
  )
    return 'perigo';
  return passoVencido(lead, agora) ? 'alerta' : null;
};

// A pílula do pé do cartão: uma só, a primeira que valer (spec 2026-12-25-funil-cartao-e-colunas).
export const pilulaDoCartao = (lead, etapas, agora) => {
  const sla = estadoSla(lead, etapas, agora);
  if (sla?.tipo === 'estourado')
    // a espera do cliente começa antes: o prazo venceu `minutes` depois da mensagem
    return {
      chave: 'ESPERA',
      tom: 'ruby',
      ms: sla.ms + (lead.sla.minutes || 0) * 60000,
    };
  if (validacaoAtrasada(lead)) return { chave: 'VALIDACAO', tom: 'ruby' };
  if (lead.next_task_title || lead.next_task_due_at)
    return {
      chave: 'PASSO',
      tom: passoVencido(lead, agora) ? 'amber' : 'slate',
    };
  if (prescrevendo(lead, agora)) return { chave: 'PRESCREVENDO', tom: 'ruby' };
  if (prazoNaEtapa(lead, etapas, agora)?.passou)
    return { chave: 'LIMITE', tom: 'ruby' };
  // lead perdido não tem próximo passo a marcar
  const etapa = etapas?.find(e => e.id === lead.lead_stage_id);
  return etapa?.is_lost ? null : { chave: 'MARCAR', tom: null };
};

export const duracaoCurta = ms =>
  ms < 3600000
    ? { n: Math.round(ms / 60000), unidade: 'min' }
    : { n: Math.floor(ms / 3600000), unidade: 'h' };

// Decisão Q4 08/12: o sinal acende sempre que o lead tem Closer, sem olhar
// reunião nem tarefa. Etapa nula (cartão sem store) vale como aberta; Perdido
// continua sem o sinal (ruling do 1a/#409).
export const closerNoCartao = (lead, etapa) =>
  (!etapa?.is_lost && lead?.closer_name) || null;

// Documentos do lead, para a barra do cartão: { recebidos, total } + rótulo (textoDoRotulo).
export const docsDoCartao = lead => {
  const total = Number(lead.docs_total) || 0;
  const recebidos = Number(lead.docs_received) || 0;
  const pendencias = lead.pendencias_docs || [];
  if (!total) return null;
  return {
    recebidos,
    total,
    rotulo: {
      key: 'RAMON.DOCS.CARD_TITLE',
      params: { received: recebidos, total },
    },
    ...(pendencias.length && {
      complemento: {
        key: 'RAMON.FUNIL_AUTO.AGUARDANDO',
        params: { itens: pendencias.join(', ') },
      },
    }),
  };
};

// Pendência pedida ao cliente sem lista de documentos da tese: não há barra, fica o ícone.
const sinalPendencias = lead =>
  !Number(lead.docs_total) &&
  lead.pendencias_docs?.length > 0 && {
    chave: 'docs',
    icone: 'i-lucide-file-check',
    rotulo: {
      key: 'RAMON.FUNIL_AUTO.AGUARDANDO',
      params: { itens: lead.pendencias_docs.join(', ') },
    },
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

const sinalCloser = (lead, etapa) => {
  const nome = closerNoCartao(lead, etapa);
  return (
    nome && {
      chave: 'closer',
      icone: 'i-lucide-user-round-check',
      rotulo: { key: 'RAMON.KANBAN.CARD.SINAL_CLOSER', params: { nome } },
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

// Selo da validação do jurídico (Ramon::ContratoApto): RAMON.APTO.SELO.<chave>.
// apto_dias_restantes em dias úteis: positivo = faltam, 0 = vence hoje, negativo = atrasado.
export const seloValidacao = lead => {
  if (lead?.apto_situacao === 'devolvido')
    return {
      chave: 'DEVOLVIDO',
      count: 0,
      tom: 'amber',
      titulo: lead.devolvido_motivo,
    };
  const dias = lead?.apto_dias_restantes;
  if (lead?.apto_situacao !== 'aguardando' || dias == null) return null;
  if (dias < 0) return { chave: 'ATRASADO', count: -dias, tom: 'ruby' };
  if (dias === 0) return { chave: 'HOJE', count: 0, tom: 'amber' };
  return { chave: 'FALTAM', count: dias, tom: 'slate' };
};

// Ordem fixa do mockup; os 3 primeiros ficam no cartão, o resto vira "+N".
export const sinaisDoCartao = (lead, { etapa, agora }) => {
  const todos = [
    sinalPendencias(lead),
    sinalFollowups(lead),
    sinalZapsign(lead),
    sinalContrato(lead, agora),
    sinalPrescricao(lead, agora),
    sinalReuniao(lead),
    sinalCloser(lead, etapa),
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
