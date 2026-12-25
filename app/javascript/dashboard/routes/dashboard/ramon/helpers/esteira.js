import { formatDistance } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { brlCompact } from './currency';

// A fila do dia na tela Hoje: grupos, motivo por extenso e o lembrete.

// Uma cor por motivo, em todo o hub (7.5): o número de parados e o Risco de esfriar do painel do lead.
export const TOM_DO_MOTIVO = {
  prescricao: 'ruby',
  tarefa: 'amber',
  parado: 'amber',
};

// Os quatro tipos de trabalho do Hoje, na ordem dos blocos. O servidor diz o grupo de cada lead (Ramon::EsteiraBuilder);
// "decisao" não vem da fila: são contratos, peças e sugestões. A cor mora em .ramon-grupo-<nome> (_ramon-brand.scss).
export const GRUPOS = [
  { nome: 'responder', icone: 'i-lucide-message-square' },
  { nome: 'retomar', icone: 'i-lucide-clock' },
  { nome: 'reuniao', icone: 'i-lucide-calendar' },
  { nome: 'decisao', icone: 'i-lucide-shield-check' },
];
export const iconeDoGrupo = nome => GRUPOS.find(g => g.nome === nome)?.icone;

const PRIMEIRO_CONTATO = ['SLA_BREACH', 'NEW_FROM_LP'];

const textoDoMotivo = (t, { key, params }, item) => {
  if (item.task_kind === 'meeting' && key.startsWith('TASK'))
    return t(`RAMON.HOJE.MOTIVO.REUNIAO_${key.slice(5)}`);
  if (key === 'PRESCRIPTION_BLEEDING')
    return t('RAMON.HOJE.MOTIVO.PRESCRIPTION_BLEEDING', {
      value: brlCompact(params.monthly),
    });
  const n = params?.count ?? params?.months ?? params?.days ?? 1;
  return t(`RAMON.HOJE.MOTIVO.${key}`, params || {}, n);
};

// O motivo que abre o cartão. Quem espera resposta mostra há quanto tempo, na hora de `agora`.
export const motivoDoItem = (t, item, agora) => {
  if (item.grupo !== 'responder' || !item.esperando_desde)
    return textoDoMotivo(t, item.reasons[0], item);
  const tempo = formatDistance(item.esperando_desde * 1000, agora, {
    addSuffix: true,
    locale: ptBR,
  });
  const novo = item.reasons.some(r => PRIMEIRO_CONTATO.includes(r.key));
  return t(`RAMON.HOJE.MOTIVO.${novo ? 'CHEGOU' : 'ESPERA'}`, { tempo });
};

// Os outros motivos do mesmo lead, para a linha cinza embaixo do nome.
export const outrosMotivos = (t, item) =>
  item.grupo === 'responder' && item.esperando_desde
    ? item.reasons
        .filter(r => ![...PRIMEIRO_CONTATO, 'CLIENT_WAITING'].includes(r.key))
        .map(r => textoDoMotivo(t, r, item))
    : item.reasons.slice(1).map(r => textoDoMotivo(t, r, item));

// "Se não responder, me lembra": as três datas, no dia local. `ate` = YYYY-MM-DD (o servidor volta o lead nele).
const doisDigitos = n => String(n).padStart(2, '0');
export const opcoesDeLembrete = (hoje = new Date()) =>
  [
    ['AMANHA', 1],
    ['TRES_DIAS', 3],
    ['UMA_SEMANA', 7],
  ].map(([nome, dias]) => {
    const dia = new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      hoje.getDate() + dias
    );
    return {
      nome,
      ate: `${dia.getFullYear()}-${doisDigitos(dia.getMonth() + 1)}-${doisDigitos(dia.getDate())}`,
      rotulo: new Intl.DateTimeFormat('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
      }).format(dia),
    };
  });

// Recarregou a fila (voltou à aba, trocou de fila): o lead que estava na frente continua na frente,
// se ainda está na fila. A pessoa não perde o lead em que estava (HJ-22, HJ-11).
export const manterNaFrente = (itens, leadId) => {
  const i = leadId ? itens.findIndex(item => item.lead_id === leadId) : -1;
  return i > 0
    ? [itens[i], ...itens.slice(0, i), ...itens.slice(i + 1)]
    : itens;
};
