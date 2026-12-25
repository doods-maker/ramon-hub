import {
  manterNaFrente,
  motivoDoItem,
  opcoesDeLembrete,
  outrosMotivos,
} from '../esteira';

const t = (k, params = {}) =>
  [k.replace('RAMON.HOJE.MOTIVO.', ''), ...Object.values(params)].join(' ');
const AGORA = new Date(2026, 11, 28, 10, 0).getTime();
const haMinutos = n => (AGORA - n * 60000) / 1000;

describe('motivoDoItem', () => {
  it('cliente que respondeu: há quanto tempo espera', () => {
    const item = {
      grupo: 'responder',
      esperando_desde: haMinutos(40),
      reasons: [
        { key: 'CLIENT_WAITING' },
        { key: 'STALLED', params: { days: 6 } },
      ],
    };
    expect(motivoDoItem(t, item, AGORA)).toBe('ESPERA há 40 minutos');
    expect(outrosMotivos(t, item)).toEqual(['STALLED 6']);
  });

  it('lead novo: chegou e ninguém respondeu; os dois motivos de chegada não repetem', () => {
    const item = {
      grupo: 'responder',
      esperando_desde: haMinutos(60),
      reasons: [
        { key: 'SLA_BREACH', params: {} },
        { key: 'NEW_FROM_LP', params: {} },
      ],
    };
    expect(motivoDoItem(t, item, AGORA)).toBe('CHEGOU há cerca de 1 hora');
    expect(outrosMotivos(t, item)).toEqual([]);
  });

  it('responder sem o horário: a frase sem tempo', () => {
    const item = { grupo: 'responder', reasons: [{ key: 'SLA_BREACH' }] };
    expect(motivoDoItem(t, item, AGORA)).toBe('SLA_BREACH');
  });

  it('reunião fala de reunião, não de tarefa', () => {
    const item = {
      grupo: 'reuniao',
      task_kind: 'meeting',
      reasons: [{ key: 'TASK_TODAY', params: {} }],
    };
    expect(motivoDoItem(t, item, AGORA)).toBe('REUNIAO_TODAY');
  });
});

describe('opcoesDeLembrete', () => {
  // 30/12, 22h: vira o ano e usa o dia local, não o UTC
  it('amanhã, 3 dias e 1 semana, no dia local', () => {
    const opcoes = opcoesDeLembrete(new Date(2026, 11, 30, 22, 0));
    expect(opcoes.map(o => o.ate)).toEqual([
      '2026-12-31',
      '2027-01-02',
      '2027-01-06',
    ]);
    expect(opcoes[0].rotulo).toContain('31/12');
  });
});

describe('manterNaFrente', () => {
  const itens = [{ lead_id: 1 }, { lead_id: 2 }, { lead_id: 3 }];
  it('o lead da vez continua na frente; se saiu da fila, vale a ordem nova', () => {
    expect(manterNaFrente(itens, 2).map(i => i.lead_id)).toEqual([2, 1, 3]);
    expect(manterNaFrente(itens, 9)).toEqual(itens);
  });
});
