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
  if (fila.sem_plano) {
    return fila.proximo
      ? t('RAMON.PLANNER.FILA.SEM_PAUTA_ATE', { ate: ddmm(fila.proximo) })
      : t('RAMON.PLANNER.FILA.SEM_PLANO');
  }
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

// Classes literais (o Tailwind só gera o que lê inteiro no código). `capa` = fundo da capa prevista (escuro nos
// dois temas, texto branco); `icone` = ícone do formato.
export const TOM_FORMATO = {
  carrossel: {
    cheio: 'bg-n-blue-9/10 text-n-blue-11',
    vazio: 'border border-dashed border-n-blue-9 text-n-blue-11',
    alvo: 'bg-n-blue-9/20 ring-2 ring-n-blue-9',
    capa: 'bg-[linear-gradient(160deg,#1e3a8a_0%,#0b1733_100%)]',
    icone: 'i-lucide-gallery-horizontal',
  },
  estatico: {
    cheio: 'bg-n-slate-9/10 text-n-slate-11',
    vazio: 'border border-dashed border-n-slate-9 text-n-slate-11',
    alvo: 'bg-n-slate-9/20 ring-2 ring-n-slate-9',
    capa: 'bg-[linear-gradient(160deg,#334155_0%,#0f172a_100%)]',
    icone: 'i-lucide-image',
  },
  reel: {
    cheio: 'bg-n-violet-9/10 text-n-violet-11',
    vazio: 'border border-dashed border-n-violet-9 text-n-violet-11',
    alvo: 'bg-n-violet-9/20 ring-2 ring-n-violet-9',
    capa: 'bg-[linear-gradient(160deg,#6d28d9_0%,#2e1065_100%)]',
    icone: 'i-lucide-clapperboard',
  },
  trial_reel: {
    cheio: 'bg-n-amber-9/10 text-n-amber-11',
    vazio: 'border border-dashed border-n-amber-9 text-n-amber-11',
    alvo: 'bg-n-amber-9/20 ring-2 ring-n-amber-9',
    capa: 'bg-[linear-gradient(160deg,#b45309_0%,#451a03_100%)]',
    icone: 'i-lucide-flask-conical',
  },
  story: {
    cheio: 'bg-n-teal-9/10 text-n-teal-11',
    vazio: 'border border-dashed border-n-teal-9 text-n-teal-11',
    alvo: 'bg-n-teal-9/20 ring-2 ring-n-teal-9',
    icone: 'i-lucide-circle-dashed',
  },
};

// Aprovada = verde com ✓ (decisão do Eduardo 08/12, igual à bolinha verde do Mês).
const TONS_STATUS = {
  aprovado: TOM.teal,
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

// Bolinha de status do Mês: âmbar = opções para escolher, verde (teal, o sucesso do hub) = aprovada/agendada/
// publicada; os demais pelo tom do status (tomStatus). Roteiro a aprovar (roxo) fica no SeloRoteiro.
// Bate com a legenda do Mês: âmbar = opções para escolher, roxo = roteiro a aprovar, verde = aprovada em diante
// (montando, montado, agendada, publicando, publicada); vermelho só para falhou.
const PONTO_STATUS = {
  aprovado: 'bg-n-teal-9',
  montando: 'bg-n-teal-9',
  montado: 'bg-n-teal-9',
  agendado: 'bg-n-teal-9',
  publicando: 'bg-n-teal-9',
  publicado: 'bg-n-teal-9',
  falhou: 'bg-n-ruby-9',
};
export const pontoDoSlot = s =>
  opcoesDoSlot(s)
    ? 'bg-n-amber-9'
    : PONTO_STATUS[s.peca?.status] || 'bg-n-slate-9';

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
// Grid: o que vem (horários de dia >= hoje, tracejados: rascunho com opções, peça em andamento ou horário vazio)
// sobre o feed (publicadas pelo hub + posts reais do Instagram, sem repetir o mesmo post). Trial Reel e Story não
// vão ao feed. Mais nova no topo. Cada célula: { id, tipo: 'peca'|'slot'|'post', quando, planejada, opcoes, ... }.
const FORA_DO_FEED = ['trial_reel', 'story'];
const AVULSA_FORA = ['rascunho', 'reprovado', 'falhou'];
const SLOT_VAZIO = ['reprovado', 'falhou']; // peça que não vai ao ar: o horário volta a ser buraco
// Mesmo post com link diferente (/p/ × /reel/, www, ?igsh=): compara pelo código do post.
const codigoDoPost = link =>
  (link || '').match(/\/(?:p|reel|tv)\/([^/?#]+)/)?.[1] || link || '';
export const diaSp = iso =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const meioDia = data => `${data}T12:00:00-03:00`; // data sem hora ordena como o horário da grade
const vaiAoFeed = p =>
  !FORA_DO_FEED.includes(p.formato) && !(p.tipo === 'reel' && p.trial);

export const gradeInstagram = (dias, hoje = hojeBr(), posts = []) => {
  const feed = new Map(posts.map(p => [codigoDoPost(p.permalink), p]));
  const casados = new Set();
  const celula = (tipo, quando, dados) => ({
    id: `${tipo}-${(dados.peca || dados.slot || dados.post).id}`,
    tipo,
    quando,
    planejada: tipo !== 'post' && dados.peca?.status !== 'publicado',
    opcoes: 0,
    ...dados,
  });
  const publicada = (peca, quando) => {
    const codigo = peca.permalink && codigoDoPost(peca.permalink);
    const post = codigo ? feed.get(codigo) : undefined;
    if (post) casados.add(post);
    return celula('peca', quando, { peca, post });
  };
  const doHorario = (dia, s) => {
    const peca =
      s.peca && !SLOT_VAZIO.includes(s.peca.status) && vaiAoFeed(s.peca)
        ? s.peca
        : null;
    const quando = peca?.agendado_para || s.inicio;
    if (peca?.status === 'publicado') return publicada(peca, quando);
    if (dia.data < hoje) return null;
    return peca
      ? celula('peca', quando, { peca, opcoes: opcoesDoSlot(s) })
      : celula('slot', quando, { slot: s });
  };
  const daAvulsa = (dia, peca) => {
    const quando = peca.agendado_para || meioDia(dia.data);
    if (peca.status === 'publicado') return publicada(peca, quando);
    const data = peca.agendado_para ? diaSp(peca.agendado_para) : dia.data;
    return AVULSA_FORA.includes(peca.status) || data < hoje
      ? null
      : celula('peca', quando, { peca });
  };
  const doHub = dias.flatMap(dia => [
    ...dia.slots
      .filter(s => !FORA_DO_FEED.includes(s.formato))
      .map(s => doHorario(dia, s)),
    ...dia.avulsas.filter(vaiAoFeed).map(p => daAvulsa(dia, p)),
  ]);
  const soNoInstagram = posts
    .filter(p => !casados.has(p))
    .map(post => celula('post', post.quando, { post }));
  return [...doHub.filter(Boolean), ...soNoInstagram].sort(
    (a, b) => new Date(b.quando) - new Date(a.quando)
  );
};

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

// Prazo para aprovar (spec 2026-12-08): horários dos próximos 7 dias perto de vencer.
// Carrossel/estático sem peça aprovada: prazo = dia do horário − 2 dias úteis. Reel com roteiro não aprovado
// (nem gravado): − 3 dias úteis. Entra quando o prazo já chegou (ou passou: atrasado) ou chega em até 2 dias úteis.
// ponytail: dia útil = seg–sex, sem feriados.
const PRAZO_UTEIS = { carrossel: 2, estatico: 2, reel: 3 };
const AVISO_UTEIS = 2;
const SEM_APROVACAO = ['rascunho', 'reprovado'];
const SEMANA_MS = 7 * DIA;
const fimDeSemana = iso => [0, 6].includes(new Date(toMs(iso)).getUTCDay());
const somarUteis = (iso, n) => {
  let dia = iso;
  for (let falta = Math.abs(n); falta > 0; ) {
    dia = somar(dia, Math.sign(n));
    if (!fimDeSemana(dia)) falta -= 1;
  }
  return dia;
};
const pecaAprovada = s => s.peca && !SEM_APROVACAO.includes(s.peca.status);
const tipoDoPrazo = s => {
  if (pecaAprovada(s)) return null;
  if (s.formato === 'reel')
    return s.roteiro_aprovado || s.gravado ? null : 'roteiro';
  return PRAZO_UTEIS[s.formato] ? 'opcao' : null;
};

export const prazosParaAprovar = (dias, agora = new Date()) => {
  const hoje = diaSp(agora);
  const limite = somarUteis(hoje, AVISO_UTEIS);
  const ini = new Date(agora).getTime();
  return (dias || [])
    .flatMap(d => d.slots || [])
    .filter(s => {
      const ms = Date.parse(s.inicio);
      return ms >= ini && ms < ini + SEMANA_MS;
    })
    .map(s => {
      const tipo = tipoDoPrazo(s);
      if (!tipo) return null;
      const prazo = somarUteis(diaSp(s.inicio), -PRAZO_UTEIS[s.formato]);
      return prazo > limite
        ? null
        : { tipo, slot: s, prazo, atrasado: prazo < hoje, alvo: alvoDoSlot(s) };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        a.prazo.localeCompare(b.prazo) ||
        Date.parse(a.slot.inicio) - Date.parse(b.slot.inicio)
    );
};

// "seg 11/01" e "12h" / "12h30" (São Paulo).
export const diaSemanaBr = iso =>
  `${new Date(toMs(iso)).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')} ${ddmm(iso)}`;
export const horaCurta = iso =>
  horaBr(iso).replace(':00', 'h').replace(':', 'h');
