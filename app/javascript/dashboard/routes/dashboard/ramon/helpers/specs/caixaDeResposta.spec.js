import { degrausDaCaixa, nomeNoPlaceholder } from '../caixaDeResposta';

describe('degrausDaCaixa', () => {
  it('1440 com painel aberto (conversa 502, caixa 470): ação e chave só com ícone', () => {
    expect(degrausDaCaixa(470)).toEqual({
      rotuloManterIa: false,
      rotuloAcao: false,
      modelosNoMais: false,
    });
  });
  it('painel fechado (conversa 842, caixa 728): "Manter a IA" e "Sugerir horários" com rótulo', () => {
    expect(degrausDaCaixa(728)).toEqual({
      rotuloManterIa: true,
      rotuloAcao: true,
      modelosNoMais: false,
    });
  });
  it('rótulo da ação a partir da conversa 560 (caixa 528)', () => {
    expect(degrausDaCaixa(528).rotuloAcao).toBe(true);
    expect(degrausDaCaixa(527).rotuloAcao).toBe(false);
  });
  it('rótulo "Manter a IA" a partir da conversa 640 (caixa 608)', () => {
    expect(degrausDaCaixa(608).rotuloManterIa).toBe(true);
    expect(degrausDaCaixa(607).rotuloManterIa).toBe(false);
  });
  it('1366 com painel aberto (conversa 428, caixa 396): Modelos fica na linha', () => {
    expect(degrausDaCaixa(396)).toEqual({
      rotuloManterIa: false,
      rotuloAcao: false,
      modelosNoMais: false,
    });
  });
  it('1280 com painel e menu (conversa 342, caixa 310): Modelos do WhatsApp vai para o ⋯', () => {
    expect(degrausDaCaixa(310).modelosNoMais).toBe(true);
    expect(degrausDaCaixa(347).modelosNoMais).toBe(true);
    expect(degrausDaCaixa(348).modelosNoMais).toBe(false);
  });
  it('antes de medir (0): nada vai para o ⋯', () => {
    expect(degrausDaCaixa(0).modelosNoMais).toBe(false);
  });
});

describe('nomeNoPlaceholder', () => {
  it('usa o primeiro nome', () => {
    expect(nomeNoPlaceholder('Valdir Rosa')).toBe('Valdir');
    expect(nomeNoPlaceholder('  Rosângela   Becker ')).toBe('Rosângela');
  });
  it('sem nome ou só telefone: null', () => {
    [null, undefined, '', '   ', '+55 47 99999-0000', '5547999990000'].forEach(
      nome => expect(nomeNoPlaceholder(nome)).toBeNull()
    );
  });
});
