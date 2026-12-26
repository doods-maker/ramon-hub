// Agenda: o tipo de cada compromisso (ícone e cor) e o aviso dele (vencida, agora, em N min).

const HORA = 60;

// `cor` = .ramon-grupo-* (as mesmas da tela Hoje); sem cor = ícone neutro (Google e feito).
export const TIPOS = {
  video: { icone: 'i-lucide-video', cor: 'ramon-grupo-reuniao' },
  ligacao: { icone: 'i-lucide-phone', cor: 'ramon-grupo-reuniao' },
  followup: { icone: 'i-lucide-bell', cor: 'ramon-grupo-retomar' },
  google: { icone: 'i-lucide-calendar', cor: '' },
  feito: { icone: 'i-lucide-check', cor: '' },
};

export const tipoDoCompromisso = task => {
  if (task.google) return 'google';
  if (task.completed_at) return 'feito';
  if (task.kind !== 'meeting') return 'followup';
  return task.formato === 'whatsapp' ? 'ligacao' : 'video';
};

// Reunião tem uma hora de "agora" antes de vencer; follow-up vence na hora marcada.
export const sinalDoCompromisso = (task, agora) => {
  if (task.google || task.completed_at) return null;
  const minutos = Math.ceil((new Date(task.due_at).getTime() - agora) / 60000);
  if (minutos > HORA) return null;
  if (minutos > 0) return { tipo: 'breve', minutos };
  if (task.kind === 'meeting' && minutos > -HORA) return { tipo: 'agora' };
  return { tipo: 'vencida' };
};

// Dia no fuso da tela como AAAA-MM-DD (a chave dos feriados que vêm do servidor).
export const diaIso = d =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('-');

// O assunto, com a tese da reunião quando ele ainda não a diz.
// ponytail: o prefixo é legado do Cal.com, sai junto com o CALCOM_PREFIX do servidor
export const assuntoDe = task => {
  const titulo = (task.title || '').replace(/^Reunião Cal\.com:\s*/, '');
  const tese = (task.kind === 'meeting' && task.thesis_name) || '';
  const repete = titulo.toLowerCase().includes(tese.toLowerCase());
  return repete ? titulo : `${titulo} · ${tese}`;
};
