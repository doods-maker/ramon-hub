export const formatBrl = value => {
  if (value === null || value === undefined || value === '') return '';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value));
};

// Forma compacta ("R$ 38 mil") para cards e headers de coluna do Kanban.
export const brlCompact = value =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);

// pt-BR: com vírgula, pontos são milhar ("1.234,56" → 1234.56); sem vírgula,
// pontos em grupos de 3 também são milhar ("1.500" → 1500, nunca R$ 1,50);
// fora disso, número JS padrão ("1234.56" → 1234.56). Campo de valor não
// aceita negativo: "-1.500" é inválido (null), como texto qualquer.
const SO_MILHAR = /^[1-9]\d{0,2}(\.\d{3})+$/;
export const parseBrlInput = raw => {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).replace(/[R$\s ]/g, '');
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(','))
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else if (SO_MILHAR.test(cleaned)) normalized = cleaned.replace(/\./g, '');
  const number = Number(normalized);
  return Number.isNaN(number) || number < 0 ? null : number;
};

// Campo preenchido que não é valor: o campo mostra o erro e trava o envio.
export const valorInvalido = raw =>
  String(raw ?? '').trim() !== '' && parseBrlInput(raw) === null;

// Borda vermelha do campo de valor, pela mesma regra da frase do ErroValor (Liquidação, Pensão,
// Planejamento, valor do ganho, lead novo): a regra fica num lugar só.
export const bordaDoValor = raw =>
  valorInvalido(raw) ? '!outline-n-ruby-8' : '';

// Valor para o motor de cálculos, em texto ("1.500,00" → "1500"); vazio → ''.
export const valorTexto = raw => {
  const number = parseBrlInput(raw);
  return number === null ? '' : String(number);
};

// "R$ 7.200": sem centavos, para o valor do cartão do Funil.
export const brlInteiro = value =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
