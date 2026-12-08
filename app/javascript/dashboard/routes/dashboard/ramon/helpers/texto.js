// Busca sem acento (menus de etapa e macros, chegada do cliente).
export const semAcento = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
