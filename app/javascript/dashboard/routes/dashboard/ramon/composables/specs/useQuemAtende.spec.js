import { estadoQuemAtende } from '../useQuemAtende';

describe('estadoQuemAtende', () => {
  it('responsável = pessoa', () =>
    expect(
      estadoQuemAtende({ meta: { assignee: { name: 'A' } }, status: 'pending' })
    ).toBe('pessoa'));
  it('aberta sem responsável = equipe', () =>
    expect(estadoQuemAtende({ status: 'open', meta: {} })).toBe('equipe'));
  it('pendente sem responsável = ia', () =>
    expect(estadoQuemAtende({ status: 'pending', meta: {} })).toBe('ia'));
  it('rascunho em pendente', () =>
    expect(
      estadoQuemAtende({
        status: 'pending',
        meta: {},
        custom_attributes: { ia_pausa: 'rascunho' },
      })
    ).toBe('rascunho'));
  it('pausa no chat ou no servidor = pausada', () => {
    expect(
      estadoQuemAtende({
        status: 'pending',
        meta: {},
        custom_attributes: { ia_pausa: 'pausada' },
      })
    ).toBe('pausada');
    expect(estadoQuemAtende({ status: 'pending', meta: {} }, 'pausada')).toBe(
      'pausada'
    );
  });
});
