// Regras puras do Planner. Datas ISO (YYYY-MM-DD) via Date.UTC, sem fuso nem lib.
// ponytail: 'quadro' e 'grid' entram em VISOES nas tarefas 17/18.
import { TOM } from './ui';

export const VISOES = ['mes', 'semana', 'lista'];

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

const ddmm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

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
  },
  estatico: {
    cheio: 'bg-n-slate-9/10 text-n-slate-11',
    vazio: 'border border-dashed border-n-slate-9 text-n-slate-11',
  },
  reel: {
    cheio: 'bg-n-violet-9/10 text-n-violet-11',
    vazio: 'border border-dashed border-n-violet-9 text-n-violet-11',
  },
  trial_reel: {
    cheio: 'bg-n-amber-9/10 text-n-amber-11',
    vazio: 'border border-dashed border-n-amber-9 text-n-amber-11',
  },
  story: {
    cheio: 'bg-n-teal-9/10 text-n-teal-11',
    vazio: 'border border-dashed border-n-teal-9 text-n-teal-11',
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

export const textoStory = (t, slot) => {
  const st = slot.peca?.story?.status;
  return t('RAMON.PLANNER.STORY', {
    status: st ? t(`RAMON.PLANNER.STATUS.${st.toUpperCase()}`) : '—',
  });
};

// Soltar peça do "Sem data" num buraco: só vale se o formato for o mesmo do horário.
export const soltarNoSlot = (evento, slot, emit) => {
  try {
    const { pecaId, formato } = JSON.parse(
      evento.dataTransfer.getData('text/plain')
    );
    if (formato === slot.formato) emit('vincular', { pecaId, slotId: slot.id });
  } catch {
    // arrastou outra coisa: ignora
  }
};
