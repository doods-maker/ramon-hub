import {
  mesAno,
  diaMesAno,
  quando,
  dataHoraCompromisso,
  nomeProprio,
  naTriagem,
  mostraSugestao,
  tituloProcesso,
} from '../clienteAdvbox';

const AGORA = new Date('2026-12-07T17:00:00Z'); // 14:00 em SP

describe('clienteAdvbox', () => {
  it('mês e ano sem ponto', () =>
    expect(mesAno('2024-03-12')).toBe('mar 2024'));
  it('dia, mês e ano sem ponto', () =>
    expect(diaMesAno('2024-03-12')).toBe('12 mar 2024'));
  it('mês abreviado sem ponto e sem escorregar de mês', () => {
    expect(mesAno('2024-09-01')).toBe('set 2024');
    expect(mesAno('2024-01-01')).toBe('jan 2024');
  });
  it('data vazia volta null', () => {
    expect(mesAno(null)).toBeNull();
    expect(diaMesAno(null)).toBeNull();
  });
  it('ISO em UTC: hoje, hora de SP', () =>
    expect(quando('2026-12-07T16:59:00Z', AGORA)).toEqual({
      hoje: true,
      dia: '07/12',
      hora: '13:59',
    }));
  it('data e hora do ADVBOX sem fuso são hora de SP', () =>
    expect(quando('2026-12-07 13:59:00', AGORA)).toEqual({
      hoje: true,
      dia: '07/12',
      hora: '13:59',
    }));
  it('com "T" e sem fuso (formato do spec do P10) também é hora de SP', () =>
    expect(quando('2026-12-07T10:00:00', AGORA)).toEqual({
      hoje: true,
      dia: '07/12',
      hora: '10:00',
    }));
  it('só data: outro dia, sem hora', () =>
    expect(quando('2026-12-02', AGORA)).toEqual({
      hoje: false,
      dia: '02/12',
      hora: null,
    }));
  it('23:30 de ontem em SP (02:30 UTC de hoje) não é "hoje"', () =>
    expect(quando('2026-12-07T02:30:00Z', AGORA)).toEqual({
      hoje: false,
      dia: '06/12',
      hora: '23:30',
    }));
  it.each([
    ['2027-01-12 09:00:00', { data: '12/01/2027', hora: '9h' }],
    ['2027-01-12T09:00:00', { data: '12/01/2027', hora: '9h' }],
    ['2027-01-12 14:30:00', { data: '12/01/2027', hora: '14h30' }],
    ['2027-01-12 00:00:00', { data: '12/01/2027', hora: null }],
    ['2027-01-12', { data: '12/01/2027', hora: null }],
  ])('compromisso %s', (valor, esperado) =>
    expect(dataHoraCompromisso(valor)).toEqual(esperado)
  );
  it.each([[null], [undefined], [''], ['lixo']])(
    'entrada inválida (%s) volta null, sem lançar',
    valor => {
      expect(quando(valor, AGORA)).toBeNull();
      expect(dataHoraCompromisso(valor)).toBeNull();
    }
  );
  it.each([
    ['ROSÂNGELA BECKER', 'Rosângela Becker'],
    ['JOAO DA SILVA', 'Joao da Silva'],
    ['TUBARÃO/SC', 'Tubarão/SC'],
    ['Dra. Camila Rocha', 'Dra. Camila Rocha'],
    [null, null],
  ])('nome próprio %s', (entrada, saida) =>
    expect(nomeProprio(entrada)).toBe(saida)
  );
  it('triagem = sem time e sem responsável', () => {
    expect(naTriagem({})).toBe(true);
    expect(naTriagem({ assignee: { id: 9 } })).toBe(false);
    expect(naTriagem({ team: { id: 3 } })).toBe(false);
  });
  it('sugestão só quando a advogada do processo não é a responsável', () => {
    expect(
      mostraSugestao({ nome: 'Dra. Camila Rocha', user_id: 7 }, { id: 9 })
    ).toBe(true);
    expect(
      mostraSugestao({ nome: 'Dra. Camila Rocha', user_id: 7 }, { id: 7 })
    ).toBe(false);
    expect(mostraSugestao({ nome: 'CAMILA ROCHA', user_id: null }, null)).toBe(
      false
    );
    expect(mostraSugestao(null, null)).toBe(false);
  });
  it('título: número do processo ou protocolo do requerimento', () => {
    expect(tituloProcesso({ numero: '5004321-18.2025.4.04.7207' })).toEqual({
      tipo: 'numero',
      valor: '5004321-18.2025.4.04.7207',
    });
    expect(tituloProcesso({ numero: null, protocolo: '2026/118.204' })).toEqual(
      { tipo: 'requerimento', valor: '2026/118.204' }
    );
  });
});
