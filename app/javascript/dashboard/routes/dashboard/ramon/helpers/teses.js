// Galeria de Teses (modelo aprovado em 25/12/2026): família (cor), ícone e resumo curto de cada tese, pelo nome dela.
// ponytail: tabela no código; tese nova que não casa cai em OUTRAS com a descrição dela. Vira campo da tese se ele
// quiser mudar família ou ícone pela tela.

import { semAcento } from './texto';

// Ordem da tela. A cor sai de .ramon-tese-<nome> (_ramon-brand.scss).
export const FAMILIAS = [
  'incapacidade',
  'familia',
  'aposentadoria',
  'trabalho',
  'outras',
];

// A primeira que casa vale: "grande invalidez" (25%) antes de invalidez; planejamento antes de aposentadoria.
const CONHECIDAS = [
  [
    /acidente ou doenca do trabalho|acidente do trabalho/,
    'trabalho',
    'i-lucide-hard-hat',
    'ACIDENTE_TRABALHO',
  ],
  [/rescisao indireta/, 'trabalho', 'i-lucide-door-open', 'RESCISAO'],
  [/vinculo/, 'trabalho', 'i-lucide-id-card', 'VINCULO'],
  [/direito suprimido/, 'trabalho', 'i-lucide-receipt', 'SUPRIMIDO'],
  [/isencao/, 'trabalho', 'i-lucide-circle-dollar-sign', 'ISENCAO'],
  [/auxilio-acidente/, 'incapacidade', 'i-lucide-bandage', 'AUXILIO_ACIDENTE'],
  [
    /auxilio-doenca|incapacidade temporaria/,
    'incapacidade',
    'i-lucide-bed',
    'AUXILIO_DOENCA',
  ],
  [/25 ?%/, 'incapacidade', 'i-lucide-hand-helping', 'ACRESCIMO'],
  [
    /invalidez|incapacidade permanente/,
    'incapacidade',
    'i-lucide-accessibility',
    'INVALIDEZ',
  ],
  [/bpc|loas/, 'familia', 'i-lucide-hand-heart', 'BPC'],
  [/maternidade/, 'familia', 'i-lucide-baby', 'MATERNIDADE'],
  [/planejamento/, 'aposentadoria', 'i-lucide-chart-line', 'PLANEJAMENTO'],
  [/aposentadoria/, 'aposentadoria', 'i-lucide-clock', 'APOSENTADORIA'],
];
const FAMILIA_DA_AREA = { trabalhista: 'trabalho', tributario: 'trabalho' };

// resumo = chave de RAMON.TESES.RESUMO; '' = usar a descrição da tese.
export const visualDaTese = tese => {
  const nome = semAcento(tese?.name);
  const achada = CONHECIDAS.find(([regra]) => regra.test(nome));
  if (achada) {
    const [, familia, icone, resumo] = achada;
    return { familia, icone, resumo };
  }
  return {
    familia: FAMILIA_DA_AREA[semAcento(tese?.area)] || 'outras',
    icone: 'i-lucide-file-text',
    resumo: '',
  };
};

// t = o do useI18n
export const resumoDaTese = (tese, t) => {
  const { resumo } = visualDaTese(tese);
  return resumo ? t(`RAMON.TESES.RESUMO.${resumo}`) : tese?.description || '';
};

export const estaAtiva = tese => tese.active !== false;

// "Trabalhista — rescisão indireta" → "Rescisão indireta"; "Auxílio-acidente (B36)" → "Auxílio-acidente".
export const nomeCurto = nome => {
  const curto = (nome || '')
    .replace(/^trabalhista\s*[—–-]\s*/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim();
  return curto ? curto[0].toUpperCase() + curto.slice(1) : nome || '';
};

export const casaComBusca = (tese, busca) =>
  semAcento(
    [tese.name, tese.description, ...(tese.palavras_chave || [])].join(' ')
  ).includes(semAcento(busca).trim());

// [{ familia, teses }], só as famílias que têm tese, na ordem da tela.
export const porFamilia = teses =>
  FAMILIAS.map(familia => ({
    familia,
    teses: teses.filter(tese => visualDaTese(tese).familia === familia),
  })).filter(grupo => grupo.teses.length);
