import { proximoPasso } from '../nextAction';

const t = (k, p) => `${k}|${JSON.stringify(p ?? {})}`;
const agora = new Date(2026, 11, 6, 10, 0).getTime();
const em = (d, h = 9, m = 0) => new Date(2026, 11, d, h, m).toISOString();

describe('proximoPasso', () => {
  it('tarefa futura: "Retomar 09/12"', () => {
    const r = proximoPasso(
      { next_task_title: 'Retomar', next_task_due_at: em(9) },
      t,
      agora
    );
    expect(r).toEqual({
      texto: 'Retomar 09/12',
      atrasado: false,
      vazio: false,
    });
  });
  it('vencida: sufixo "· atrasado" pela chave PASSO_ATRASADO', () => {
    const r = proximoPasso(
      { next_task_title: 'Retomar', next_task_due_at: em(5) },
      t,
      agora
    );
    expect(r.atrasado).toBe(true);
    expect(r.vazio).toBe(false);
    expect(r.texto).toBe(
      'RAMON.KANBAN.CARD.PASSO_ATRASADO|{"passo":"Retomar 05/12"}'
    );
  });
  it('reunião marcada: data, hora e primeiro nome do Closer', () => {
    const r = proximoPasso(
      {
        next_task_kind: 'meeting',
        next_task_due_at: em(10, 14),
        closer_name: 'Bruno Teixeira',
      },
      t,
      agora
    );
    expect(r).toEqual({
      texto:
        'RAMON.KANBAN.CARD.PASSO_REUNIAO|{"data":"10/12","hora":"14h","closer":"Bruno"}',
      atrasado: false,
      vazio: false,
    });
  });
  it('reunião às 14h30 → hora "14h30"; sem Closer → PASSO_REUNIAO_SO', () => {
    const r = proximoPasso(
      { next_task_kind: 'meeting', next_task_due_at: em(10, 14, 30) },
      t,
      agora
    );
    expect(r.texto).toBe(
      'RAMON.KANBAN.CARD.PASSO_REUNIAO_SO|{"data":"10/12","hora":"14h30"}'
    );
  });
  it('reunião que passou sem registro também fica atrasada', () => {
    const r = proximoPasso(
      { next_task_kind: 'meeting', next_task_due_at: em(5, 14) },
      t,
      agora
    );
    expect(r.atrasado).toBe(true);
    expect(r.texto).toContain('PASSO_ATRASADO');
    expect(r.texto).toContain('PASSO_REUNIAO_SO');
  });
  it('tarefa sem data: só o título', () => {
    const r = proximoPasso(
      { next_task_title: 'Assinatura no ZapSign' },
      t,
      agora
    );
    expect(r).toEqual({
      texto: 'Assinatura no ZapSign',
      atrasado: false,
      vazio: false,
    });
  });
  it('sem tarefa: vazio, com SEM_PROXIMO_PASSO', () => {
    expect(proximoPasso({}, t, agora)).toEqual({
      texto: 'RAMON.KANBAN.CARD.SEM_PROXIMO_PASSO|{}',
      atrasado: false,
      vazio: true,
    });
  });
});
