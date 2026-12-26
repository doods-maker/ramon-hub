import {
  assuntoDe,
  diaIso,
  sinalDoCompromisso,
  tipoDoCompromisso,
} from '../agenda';

const AGORA = new Date('2026-12-23T10:20:00-03:00').getTime();
const em = min => new Date(AGORA + min * 60000).toISOString();
const reuniao = (min, extra) => ({
  kind: 'meeting',
  due_at: em(min),
  ...extra,
});
const followup = (min, extra) => ({
  kind: 'follow_up',
  due_at: em(min),
  ...extra,
});

describe('tipoDoCompromisso', () => {
  it.each([
    [{ kind: 'meeting', formato: 'video' }, 'video'],
    [{ kind: 'meeting', formato: 'whatsapp' }, 'ligacao'],
    [{ kind: 'follow_up' }, 'followup'],
    [{ kind: 'meeting', completed_at: em(0) }, 'feito'],
    [{ kind: 'google', google: true }, 'google'],
  ])('%o é %s', (task, tipo) => {
    expect(tipoDoCompromisso(task)).toBe(tipo);
  });
});

describe('sinalDoCompromisso', () => {
  it('avisa na última hora, com os minutos que faltam', () => {
    expect(sinalDoCompromisso(reuniao(40), AGORA)).toEqual({
      tipo: 'breve',
      minutos: 40,
    });
    expect(sinalDoCompromisso(reuniao(61), AGORA)).toBeNull();
  });

  it('reunião em andamento é "agora" e só vence depois de uma hora', () => {
    expect(sinalDoCompromisso(reuniao(-20), AGORA)).toEqual({ tipo: 'agora' });
    expect(sinalDoCompromisso(reuniao(-60), AGORA)).toEqual({
      tipo: 'vencida',
    });
  });

  it('follow-up vence na hora marcada', () => {
    expect(sinalDoCompromisso(followup(-1), AGORA)).toEqual({
      tipo: 'vencida',
    });
  });

  it('feito e Google não têm aviso', () => {
    expect(
      sinalDoCompromisso(followup(-90, { completed_at: em(-80) }), AGORA)
    ).toBeNull();
    expect(
      sinalDoCompromisso(reuniao(-90, { google: true }), AGORA)
    ).toBeNull();
  });
});

it('diaIso usa o dia da tela, com zeros', () => {
  expect(diaIso(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
});

it('assuntoDe tira o prefixo do Cal.com e soma a tese só na reunião', () => {
  expect(
    assuntoDe({
      kind: 'meeting',
      title: 'Reunião Cal.com: Primeiro atendimento',
      thesis_name: 'Auxílio-acidente',
    })
  ).toBe('Primeiro atendimento · Auxílio-acidente');
  expect(
    assuntoDe({ kind: 'task', title: 'Cobrar CNIS', thesis_name: 'BPC' })
  ).toBe('Cobrar CNIS');
  expect(
    assuntoDe({
      kind: 'meeting',
      title: 'Avaliação de auxílio-acidente',
      thesis_name: 'Auxílio-acidente',
    })
  ).toBe('Avaliação de auxílio-acidente');
});
