// Export do funil (item 14 do 4b). Separador ';' + BOM = abre certo no
// Excel pt-BR sem assistente de importacao.
import { ROTULO_PRIORIDADE } from './prioridade';

// BOM: o Excel abre o CSV em UTF-8.
const BOM = String.fromCharCode(0xfeff);

// Excel pt-BR: vírgula decimal, sem milhar (a coluna soma).
const valorBr = v =>
  v == null || v === '' || Number.isNaN(Number(v))
    ? ''
    : Number(v).toFixed(2).replace('.', ',');

// dd/mm/aaaa no dia de São Paulo (o Excel pt-BR reconhece como data).
const DATA_BR = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});
const dataBr = iso => (iso ? DATA_BR.format(new Date(iso)) : '');

const buildColumns = channelLabels => [
  ['nome', l => l.name],
  ['telefone', l => l.contact_phone],
  ['etapa', l => l.stage_name],
  ['tese', l => l.thesis_name],
  ['prioridade', l => ROTULO_PRIORIDADE[l.priority]],
  ['valor', l => valorBr(l.value)],
  ['origem', l => l.source],
  ['canal', l => channelLabels[l.channel] || l.channel || ''],
  ['sdr', l => l.sdr_name],
  ['closer', l => l.closer_name],
  ['motivo_perda', l => l.lost_reason],
  ['entrou_na_etapa', l => dataBr(l.stage_entered_at)],
  ['ganho_em', l => dataBr(l.won_at)],
  ['perdido_em', l => dataBr(l.lost_at)],
];

// O nome vem do contato do WhatsApp (de fora): texto que começa com = + - @
// (ou tab/CR) viraria fórmula no Excel; o apóstrofo o deixa como texto (FU-16).
// Número que a própria tela formatou ("-10,00") fica como número.
const semFormula = s =>
  /^[=+\-@\t\r]/.test(s) && !/^-?\d+(,\d+)?$/.test(s) ? `'${s}` : s;

const cell = value => {
  const s = semFormula(value == null ? '' : String(value));
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// channels = catálogo do leadConfig store ([{ key, label }]) para traduzir a
// chave crua do lead na coluna legível.
export const leadsToCsv = (leads, channels = []) => {
  const channelLabels = Object.fromEntries(channels.map(c => [c.key, c.label]));
  const columns = buildColumns(channelLabels);
  const header = columns.map(([label]) => label).join(';');
  const rows = leads.map(lead =>
    columns.map(([, pick]) => cell(pick(lead))).join(';')
  );
  return `${BOM}${[header, ...rows].join('\n')}`;
};
