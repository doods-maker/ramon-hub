import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import {
  rotuloContagem,
  alertasDaColuna,
  resumoDoQuadro,
  somaDosValores,
  contaFiltros,
  buscaCompacta,
  temFiltro,
  periodoDoFiltro,
  ESQUELETOS_POR_COLUNA,
  colunasDoCarregando,
} from '../quadroFunil';

const agora = new Date(2026, 11, 6, 10, 0).getTime();
const foraDoSla = { sla: { due_at: new Date(agora - 60000).toISOString() } };
const prescrevendo = { dcb_em: '2020-01-15' };
const parado = { stalled: true };

describe('rotuloContagem', () => {
  it('contagem · conversão: "4 · 62%"; 0 leads e etapa sem taxa = só a contagem', () => {
    expect(rotuloContagem(4, 62)).toEqual({ texto: '4 · 62%', comTaxa: true });
    expect(rotuloContagem(0, 72)).toEqual({ texto: '0', comTaxa: false });
    expect(rotuloContagem(1, null)).toEqual({ texto: '1', comTaxa: false });
  });
});

describe('alertasDaColuna', () => {
  const leads = [prescrevendo, foraDoSla, foraDoSla, parado];
  it('prescrevendo > SLA > parado, no máximo 2, com a contagem de leads', () => {
    const r = alertasDaColuna(leads, { aplicaSla: true, agora });
    expect(r.map(a => [a.chave, a.n, a.perigo])).toEqual([
      ['prescribing', 1, true],
      ['sla', 2, true],
    ]);
    expect(r.every(a => a.icone.startsWith('i-lucide-'))).toBe(true);
  });
  it('sem prescrição: SLA e parado', () => {
    const r = alertasDaColuna([foraDoSla, parado], { aplicaSla: true, agora });
    expect(r.map(a => [a.chave, a.perigo])).toEqual([
      ['sla', true],
      ['stalled', false],
    ]);
  });
  it('cada alerta traz a chave i18n do rótulo', () => {
    const r = alertasDaColuna([prescrevendo, foraDoSla, parado], {
      aplicaSla: true,
      agora,
    });
    expect(r.map(a => a.rotulo)).toEqual([
      'RAMON.KANBAN.COLUMN.ALERTA_PRESCREVENDO',
      'RAMON.KANBAN.COLUMN.ALERTA_SLA',
    ]);
    expect(
      alertasDaColuna([parado], { aplicaSla: true, agora })[0].rotulo
    ).toBe('RAMON.KANBAN.COLUMN.ALERTA_PARADO');
  });
  it('fora da etapa de entrada não conta SLA', () => {
    const r = alertasDaColuna(leads, { aplicaSla: false, agora });
    expect(r.map(a => a.chave)).toEqual(['prescribing', 'stalled']);
  });
  it('SLA respondido ou ainda no prazo não alerta; coluna calma = nada', () => {
    const respondido = {
      sla: { due_at: foraDoSla.sla.due_at, replied_at: foraDoSla.sla.due_at },
    };
    const noPrazo = { sla: { due_at: new Date(agora + 60000).toISOString() } };
    expect(
      alertasDaColuna([respondido, noPrazo, {}], { aplicaSla: true, agora })
    ).toEqual([]);
  });
});

describe('resumoDoQuadro', () => {
  it('soma todos os cartões, inclusive ganho e perda', () => {
    expect(
      resumoDoQuadro([{ value: 4800 }, { value: null }, { value: '7200' }])
    ).toEqual({ n: 3, soma: 12000 });
    expect(resumoDoQuadro([])).toEqual({ n: 0, soma: 0 });
  });
});

describe('somaDosValores', () => {
  it('soma value numérico ou texto; vazio e inválido valem 0', () => {
    expect(
      somaDosValores([{ value: 4800 }, { value: '7200' }, { value: 'x' }, {}])
    ).toBe(12000);
    expect(somaDosValores([])).toBe(0);
  });
});

describe('contaFiltros', () => {
  it('conta as chaves do EMPTY_FILTERS menos a busca', () => {
    expect(contaFiltros(EMPTY_FILTERS)).toBe(0);
    expect(contaFiltros({ ...EMPTY_FILTERS, q: 'Kowalski' })).toBe(0);
    expect(
      contaFiltros({ ...EMPTY_FILTERS, agentId: 3, overdueTask: true })
    ).toBe(2);
    expect(contaFiltros(undefined)).toBe(0);
  });
});

describe('buscaCompacta', () => {
  it('compacta abaixo de 1050 de área (1280 de tela); inteira a 1366', () => {
    expect(buscaCompacta(1049)).toBe(true);
    expect(buscaCompacta(1050)).toBe(false);
    expect(buscaCompacta(1088)).toBe(false);
  });
  it('largura 0 (ainda não medida / jsdom) fica inteira (A4)', () => {
    expect(buscaCompacta(0)).toBe(false);
  });
});

describe('temFiltro', () => {
  it('busca, responsável ou atalho do Centro contam; tudo vazio não', () => {
    expect(temFiltro(EMPTY_FILTERS)).toBe(false);
    expect(temFiltro({ ...EMPTY_FILTERS, q: 'Kowalski' })).toBe(true);
    expect(temFiltro({ ...EMPTY_FILTERS, agentId: 3 })).toBe(true);
    expect(temFiltro({ ...EMPTY_FILTERS, overdueTask: true })).toBe(true);
  });
});

describe('ESQUELETOS_POR_COLUNA', () => {
  it('9 colunas conhecidas; o resto usa 1 pelo índice', () => {
    expect(ESQUELETOS_POR_COLUNA).toEqual([3, 2, 3, 2, 2, 2, 2, 1, 1]);
  });
});

describe('colunasDoCarregando', () => {
  it('com etapas, as próprias; sem etapas, colunas-esqueleto sem nome', () => {
    const etapas = [{ id: 1, name: 'Novo' }];
    expect(colunasDoCarregando(etapas)).toBe(etapas);
    const esq = colunasDoCarregando([]);
    expect(esq).toHaveLength(ESQUELETOS_POR_COLUNA.length);
    expect(new Set(esq.map(e => e.id)).size).toBe(esq.length);
    expect(esq.every(e => !e.name)).toBe(true);
  });
});

describe('periodoDoFiltro', () => {
  it('Qualquer data, Desde dd/mm, Ate dd/mm e de a ate', () => {
    expect(periodoDoFiltro(EMPTY_FILTERS)).toEqual({
      chave: 'PERIODO_QUALQUER',
      params: {},
    });
    expect(periodoDoFiltro({ createdAfter: '2026-11-05' })).toEqual({
      chave: 'PERIODO_DESDE',
      params: { data: '05/11' },
    });
    expect(periodoDoFiltro({ createdBefore: '2026-11-20' })).toEqual({
      chave: 'PERIODO_ATE',
      params: { data: '20/11' },
    });
    expect(
      periodoDoFiltro({
        createdAfter: '2026-11-05',
        createdBefore: '2026-11-20',
      })
    ).toEqual({
      chave: 'PERIODO_ENTRE',
      params: { de: '05/11', ate: '20/11' },
    });
  });
});
