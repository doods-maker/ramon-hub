// Cor estável por nome: mesmo algoritmo do `cor` do mockup (mock.js).
export const MATIZES = [
  '#EC4899',
  '#F59E0B',
  '#0EA5E9',
  '#14B8A6',
  '#6366F1',
  '#F97316',
  '#8B5CF6',
  '#10B981',
  '#06B6D4',
  '#EA580C',
  '#3B82F6',
  '#D946EF',
];

export const corDoNome = nome => {
  const s = String(nome || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) % 4294967296;
  }
  return MATIZES[h % MATIZES.length];
};
