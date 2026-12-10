// <input type="datetime-local"> quer 'YYYY-MM-DDTHH:mm' no fuso do navegador.
export const paraInputLocal = iso => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// "05 dez 2026" no fuso da banca. Número = segundos Unix (created_at do contato).
const FORMATO_CURTO = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});
export const dataCurta = valor => {
  if (valor == null || valor === '') return '';
  const d = new Date(typeof valor === 'number' ? valor * 1000 : valor);
  if (Number.isNaN(d.getTime())) return '';
  const p = Object.fromEntries(
    FORMATO_CURTO.formatToParts(d).map(x => [x.type, x.value])
  );
  return `${p.day} ${p.month.replace('.', '')} ${p.year}`;
};

// 'AAAA-MM-DD' do dia em São Paulo de um horário (às 22h30 daqui o UTC já virou o dia).
export const diaSp = valor =>
  new Date(valor).toLocaleDateString('en-CA', {
    timeZone: 'America/Sao_Paulo',
  });

// 'DD/MM' de um dia 'AAAA-MM-DD' (o formatador único de dia e mês do hub).
export const diaCurto = dia => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

// 'AAAA-MM-DD' de hoje em São Paulo.
export const hojeBr = () => diaSp(Date.now());

// "quarta-feira, 9 de dezembro" no fuso da banca: a data do cabeçalho do Hoje (Centro e Esteira).
const FORMATO_EXTENSO = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
});
export const dataPorExtenso = (agora = new Date()) =>
  FORMATO_EXTENSO.format(agora);
