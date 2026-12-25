import { casaComBusca, nomeCurto, porFamilia, visualDaTese } from '../teses';

// Os nomes como estão cadastrados no hub (25/12/2026).
const NOMES = {
  'Auxílio por incapacidade temporária (auxílio-doença / B31)': [
    'incapacidade',
    'AUXILIO_DOENCA',
  ],
  'Aposentadoria por incapacidade permanente (invalidez / B32)': [
    'incapacidade',
    'INVALIDEZ',
  ],
  'Auxílio-acidente (B36)': ['incapacidade', 'AUXILIO_ACIDENTE'],
  'BPC/LOAS (idoso ou pessoa com deficiência)': ['familia', 'BPC'],
  'Acréscimo de 25% (grande invalidez)': ['incapacidade', 'ACRESCIMO'],
  'Salário-maternidade': ['familia', 'MATERNIDADE'],
  'Trabalhista — acidente ou doença do trabalho': [
    'trabalho',
    'ACIDENTE_TRABALHO',
  ],
  'Trabalhista — rescisão indireta': ['trabalho', 'RESCISAO'],
  'Trabalhista — reconhecimento de vínculo': ['trabalho', 'VINCULO'],
  'Trabalhista — direito suprimido': ['trabalho', 'SUPRIMIDO'],
  'Isenção de IR por doença grave': ['trabalho', 'ISENCAO'],
  'Aposentadoria (idade, tempo, especial, rural e PcD)': [
    'aposentadoria',
    'APOSENTADORIA',
  ],
  'Planejamento previdenciário': ['aposentadoria', 'PLANEJAMENTO'],
};

describe('teses', () => {
  it.each(Object.entries(NOMES))('%s', (name, [familia, resumo]) => {
    expect(visualDaTese({ name })).toMatchObject({ familia, resumo });
  });

  it('tese nova: família pela área, ou "outras", com a descrição dela', () => {
    expect(visualDaTese({ name: 'Horas extras', area: 'trabalhista' })).toEqual(
      {
        familia: 'trabalho',
        icone: 'i-lucide-file-text',
        resumo: '',
      }
    );
    expect(visualDaTese({ name: 'Pensão por morte' }).familia).toBe('outras');
  });

  it('nome curto tira o código e o "Trabalhista —"', () => {
    expect(nomeCurto('Auxílio-acidente (B36)')).toBe('Auxílio-acidente');
    expect(nomeCurto('Trabalhista — rescisão indireta')).toBe(
      'Rescisão indireta'
    );
  });

  it('busca sem acento no nome, na descrição e nas palavras-chave', () => {
    const tese = { name: 'Salário-maternidade', palavras_chave: ['parto'] };
    expect(casaComBusca(tese, 'salario')).toBe(true);
    expect(casaComBusca(tese, ' PARTO ')).toBe(true);
    expect(casaComBusca(tese, 'bpc')).toBe(false);
  });

  it('só as famílias que têm tese, na ordem da tela', () => {
    const teses = [{ name: 'Isenção de IR' }, { name: 'BPC/LOAS' }];
    expect(porFamilia(teses).map(g => g.familia)).toEqual([
      'familia',
      'trabalho',
    ]);
  });
});
