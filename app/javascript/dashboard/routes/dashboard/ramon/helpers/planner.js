// Regras puras do Planner. Datas ISO (YYYY-MM-DD) via Date.UTC, sem fuso nem lib.
import { TOM } from './ui';

export const VISOES = ['mes', 'semana', 'lista', 'quadro', 'grid'];

const DIA = 86400000;
const toMs = iso => {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
};
const toIso = ms => new Date(ms).toISOString().slice(0, 10);
const somar = (iso, dias) => toIso(toMs(iso) + dias * DIA);
const segunda = iso => somar(iso, -((new Date(toMs(iso)).getUTCDay() + 6) % 7));
const domingo = iso => somar(segunda(iso), 6);

export const visaoInicial = (visaoDaUrl, largura) => {
  if (VISOES.includes(visaoDaUrl)) return visaoDaUrl;
  return largura < 768 ? 'lista' : 'mes';
};

export const periodoDaVisao = (visao, ancoraIso) => {
  if (visao === 'semana') {
    return { de: segunda(ancoraIso), ate: domingo(ancoraIso) };
  }
  if (visao === 'grid') {
    return { de: somar(ancoraIso, -45), ate: somar(ancoraIso, 30) };
  }
  const primeiro = `${ancoraIso.slice(0, 7)}-01`;
  const [a, m] = ancoraIso.split('-').map(Number);
  const ultimo = toIso(Date.UTC(a, m, 0));
  return { de: segunda(primeiro), ate: domingo(ultimo) };
};

export const deslocar = (visao, ancoraIso, delta) => {
  if (visao === 'semana') return somar(ancoraIso, 7 * delta);
  const [a, m, d] = ancoraIso.split('-').map(Number);
  const ultimoDia = new Date(Date.UTC(a, m - 1 + delta + 1, 0)).getUTCDate();
  return toIso(Date.UTC(a, m - 1 + delta, Math.min(d, ultimoDia)));
};

export const semanas = (de, ate) => {
  const linhas = [];
  for (let ini = de; ini <= ate; ini = somar(ini, 7)) {
    linhas.push(Array.from({ length: 7 }, (_, i) => somar(ini, i)));
  }
  return linhas;
};

export const ddmm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export const textoFila = (t, fila, rotuloFormato = f => f) => {
  if (!fila || !fila.aviso) return null;
  if (fila.sem_plano) return t('RAMON.PLANNER.FILA.SEM_PLANO');
  if (!fila.dias_cobertos || !fila.ate) {
    return t('RAMON.PLANNER.FILA.NADA_COBERTO');
  }
  const acabando = t('RAMON.PLANNER.FILA.ACABANDO', {
    n: fila.dias_cobertos,
    ate: ddmm(fila.ate),
  });
  const lista = Object.entries(fila.faltam || {})
    .filter(([, n]) => n > 0)
    .map(([f, n]) => `${n} × ${rotuloFormato(f)}`)
    .join(' · ');
  return lista
    ? `${acabando} ${t('RAMON.PLANNER.FILA.FALTAM', { lista })}`
    : acabando;
};

// Classes literais (o Tailwind só gera o que lê inteiro no código).
export const TOM_FORMATO = {
  carrossel: {
    cheio: 'bg-n-blue-9/10 text-n-blue-11',
    vazio: 'border border-dashed border-n-blue-9 text-n-blue-11',
    alvo: 'bg-n-blue-9/20 ring-2 ring-n-blue-9',
  },
  estatico: {
    cheio: 'bg-n-slate-9/10 text-n-slate-11',
    vazio: 'border border-dashed border-n-slate-9 text-n-slate-11',
    alvo: 'bg-n-slate-9/20 ring-2 ring-n-slate-9',
  },
  reel: {
    cheio: 'bg-n-violet-9/10 text-n-violet-11',
    vazio: 'border border-dashed border-n-violet-9 text-n-violet-11',
    alvo: 'bg-n-violet-9/20 ring-2 ring-n-violet-9',
  },
  trial_reel: {
    cheio: 'bg-n-amber-9/10 text-n-amber-11',
    vazio: 'border border-dashed border-n-amber-9 text-n-amber-11',
    alvo: 'bg-n-amber-9/20 ring-2 ring-n-amber-9',
  },
  story: {
    cheio: 'bg-n-teal-9/10 text-n-teal-11',
    vazio: 'border border-dashed border-n-teal-9 text-n-teal-11',
    alvo: 'bg-n-teal-9/20 ring-2 ring-n-teal-9',
  },
};

const TONS_STATUS = {
  publicado: TOM.teal,
  agendado: TOM.blue,
  montado: TOM.amber,
  publicando: TOM.amber,
  montando: TOM.iris,
  falhou: TOM.ruby,
};
export const tomStatus = s => TONS_STATUS[s] || TOM.slate;

export const horaBr = iso =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });

export const formatarQuando = iso =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });

export const rotuloStatus = (t, status) =>
  status ? t(`RAMON.PLANNER.STATUS.${status.toUpperCase()}`) : '—';

// O Story de chamada sai 30 min depois da peça (horário de São Paulo).
export const horaStory = inicio =>
  horaBr(new Date(Date.parse(inicio) + 30 * 60000).toISOString()).replace(
    ':',
    'h'
  );

export const textoStory = (t, slot) =>
  t('RAMON.PLANNER.STORY', {
    hora: horaStory(slot.inicio),
    status: rotuloStatus(t, slot.peca?.story?.status),
  });

// Trial reel não tem Story de chamada.
export const mostraStory = slot => slot.formato !== 'trial_reel';

export const alvoDoSlot = s =>
  s.peca ? { tipo: 'peca', id: s.peca.id } : { tipo: 'slot', id: s.id };

// Notas do cartão do horário: as do roteiro (slot) + as da peça ligada.
export const notasDoSlot = s => ({
  notas: (s.notas || 0) + (s.peca?.notas || 0),
  novas: (s.notas_novas || 0) + (s.peca?.notas_novas || 0),
});

// Opções do horário (rascunhos concorrentes): 0 quando há menos de 2.
export const opcoesDoSlot = s => (s.opcoes?.length >= 2 ? s.opcoes.length : 0);

export const slotsDoFiltro = (dia, filtro) =>
  dia.slots.filter(s => !filtro || s.formato === filtro);

// Pedaço depois do "@" sob o cursor ('oi @Tam', 7 -> 'Tam'); sem menção, null.
export const mencaoAtual = (texto, cursor) =>
  /(?:^|\s)@(\S*)$/.exec(texto.slice(0, cursor))?.[1] ?? null;

export const hojeBr = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

// Prévia do grid do Instagram, data mais nova primeiro: publicadas + planejadas (o que vem: data de hoje em diante
// e fora de rascunho/reprovada/falhou). Sem trial reel, que só não seguidores veem.
// A data é a do agendamento (dia de São Paulo); sem ela, a do dia em que a peça está.
const FORA_DO_GRID = ['rascunho', 'reprovado', 'falhou'];
export const gradeInstagram = (dias, hoje = hojeBr()) =>
  dias
    .flatMap(d =>
      [...d.slots.map(s => s.peca), ...d.avulsas]
        .filter(
          p =>
            p && p.formato !== 'trial_reel' && !(p.tipo === 'reel' && p.trial)
        )
        .map(peca => ({
          peca,
          quando: peca.agendado_para || d.data,
          dia: peca.agendado_para
            ? new Date(peca.agendado_para).toLocaleDateString('en-CA', {
                timeZone: 'America/Sao_Paulo',
              })
            : d.data,
        }))
        .filter(
          ({ peca, dia }) =>
            peca.status === 'publicado' ||
            (!FORA_DO_GRID.includes(peca.status) && dia >= hoje)
        )
    )
    .sort((a, b) => (a.quando < b.quando ? 1 : -1))
    .map(({ peca }) => ({ peca, planejada: peca.status !== 'publicado' }));

// Horário sem peça: o tema vira título do cartão (a "Pauta livre" não diz nada).
export const tituloDoSlot = slot => {
  const tema = (slot?.tema || '').trim();
  return tema && tema !== 'Pauta livre' ? tema : null;
};

export const estadoRoteiro = slot => {
  if (slot?.gravado) return 'gravado';
  if (!slot?.roteiro?.trim()) return null;
  return slot.roteiro_aprovado ? 'aprovado' : 'a_aprovar';
};

// Horário sem peça que já diz o que vem (tema próprio ou roteiro): sai o "vazio".
export const temTemaOuRoteiro = slot =>
  Boolean(tituloDoSlot(slot) || estadoRoteiro(slot));
