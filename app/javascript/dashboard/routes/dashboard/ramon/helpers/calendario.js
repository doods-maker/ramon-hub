// Rótulo do formato de um horário do Calendário (carrossel, estatico, reel, trial_reel).
export const rotuloFormato = (t, formato) =>
  t(`RAMON.CALENDARIO.FORMATO.${formato.toUpperCase()}`);
