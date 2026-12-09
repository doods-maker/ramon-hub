// Período de filtro do Funil "AAAA-MM-DD..AAAA-MM-DD" (fim exclusivo, dias de SP), como o painel manda e o
// backend lê (Ramon::LeadRadar.periodo_do_parametro). Data única ou malformada = sem filtro (null).
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const meioDia = dia => new Date(`${dia}T12:00:00Z`);
// dia de calendário que existe (2026-02-30 e 2026-13-01 não)
const diaReal = dia => {
  const data = meioDia(dia);
  return (
    DIA.test(dia) &&
    !Number.isNaN(data.getTime()) &&
    data.toISOString().slice(0, 10) === dia
  );
};

// inicio/fim ISO do backend (fim exclusivo) → "2026-12-01..2027-01-01"
export const montarPeriodo = (inicio, fim) =>
  `${String(inicio).slice(0, 10)}..${String(fim).slice(0, 10)}`;

// "2026-12-01..2027-01-01" → { de, ate, ultimo: '2026-12-31' } | null
export const lerPeriodo = valor => {
  const [de, ate, ...resto] = String(valor ?? '').split('..');
  if (resto.length || !diaReal(de) || !diaReal(ate) || de >= ate) return null;
  const ultimo = meioDia(ate);
  ultimo.setUTCDate(ultimo.getUTCDate() - 1);
  return { de, ate, ultimo: ultimo.toISOString().slice(0, 10) };
};
