import { dataCurta } from './dataLocal';

const SOLO = /^\d{4}-\d{2}-\d{2}$/;
const SEM_FUSO = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(:\d{2})?)$/;

const PARTES = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const partes = d =>
  Object.fromEntries(PARTES.formatToParts(d).map(x => [x.type, x.value]));

// ponytail: hora do ADVBOX sem fuso é lida como -03:00 fixo (o Brasil está sem
// horário de verão desde 2019); se ele voltar, ler com Intl no fuso.
const lerData = valor => {
  if (SOLO.test(valor)) return new Date(`${valor}T12:00:00-03:00`);
  const m = SEM_FUSO.exec(valor);
  return new Date(m ? `${m[1]}T${m[2]}-03:00` : valor);
};

// Dia civil: meio-dia de SP não escorrega de dia.
export const diaMesAno = dia =>
  dia ? dataCurta(`${dia}T12:00:00-03:00`) : null;

const MES_ANO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  month: 'short',
  year: 'numeric',
});
// "mar 2024": mês e ano pedidos ao Intl (o ponto da abreviação sai).
export const mesAno = dia => {
  if (!dia) return null;
  const p = Object.fromEntries(
    MES_ANO.formatToParts(new Date(`${dia}T12:00:00-03:00`)).map(x => [
      x.type,
      x.value,
    ])
  );
  return `${p.month.replace('.', '')} ${p.year}`;
};

// Vazio, nulo ou ilegível: null (Invalid Date lançaria RangeError no Intl).
const lerPartes = valor => {
  const d = valor ? lerData(valor) : null;
  return d && !Number.isNaN(d.getTime()) ? partes(d) : null;
};

export const quando = (valor, agora) => {
  const p = lerPartes(valor);
  if (!p) return null;
  const a = partes(agora);
  const dia = `${p.day}/${p.month}`;
  return {
    hoje: dia === `${a.day}/${a.month}` && p.year === a.year,
    dia,
    hora: SOLO.test(valor) ? null : `${p.hour}:${p.minute}`,
  };
};

export const dataHoraCompromisso = valor => {
  const p = lerPartes(valor);
  if (!p) return null;
  const data = `${p.day}/${p.month}/${p.year}`;
  if (SOLO.test(valor) || (p.hour === '00' && p.minute === '00')) {
    return { data, hora: null };
  }
  const h = String(Number(p.hour));
  return { data, hora: p.minute === '00' ? `${h}h` : `${h}h${p.minute}` };
};

const MIUDAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
const capitaliza = w => w.charAt(0) + w.slice(1).toLowerCase();

// Só mexe em texto todo em MAIÚSCULAS; texto misto volta igual.
export const nomeProprio = texto => {
  if (!texto || texto !== texto.toUpperCase() || texto === texto.toLowerCase())
    return texto ?? null;
  return texto
    .split('/')
    .map((parte, i) =>
      i > 0 && /^[A-Z]{2}$/.test(parte)
        ? parte
        : parte
            .split(' ')
            .map((w, j) =>
              j > 0 && MIUDAS.has(w.toLowerCase())
                ? w.toLowerCase()
                : capitaliza(w)
            )
            .join(' ')
    )
    .join('/');
};

// Mesma regra do LeadConversationPanel (ADR 0004): sem time e sem responsável.
export const naTriagem = meta => !meta?.team && !meta?.assignee;

export const mostraSugestao = (advogada, assignee) =>
  !!advogada?.user_id && advogada.user_id !== assignee?.id;

export const tituloProcesso = processo =>
  processo.numero
    ? { tipo: 'numero', valor: processo.numero }
    : { tipo: 'requerimento', valor: processo.protocolo };
