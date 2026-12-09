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

  describe('SDR do lead (a mesma regra do Ramon::IaFreio)', () => {
    const doSdr = (status, extra = {}) => ({
      status,
      meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
      ramon_lead: { sdr_id: 9 },
      ...extra,
    });

    it('pendente atribuída ao SDR do lead = ia (a IA atende na frente dele)', () =>
      expect(estadoQuemAtende(doSdr('pending'))).toBe('ia'));
    it('pendente com o SDR e Só rascunho = rascunho', () =>
      expect(
        estadoQuemAtende(
          doSdr('pending', { custom_attributes: { ia_pausa: 'rascunho' } })
        )
      ).toBe('rascunho'));
    it('aberta com o SDR (ele respondeu e assumiu) = pessoa', () =>
      expect(estadoQuemAtende(doSdr('open'))).toBe('pessoa'));
    it('pendente com outra pessoa que não é o SDR = pessoa', () =>
      expect(
        estadoQuemAtende(doSdr('pending', { ramon_lead: { sdr_id: 3 } }))
      ).toBe('pessoa'));
    it('lead sem SDR e responsável sem id não viram ia por engano', () =>
      expect(
        estadoQuemAtende({
          status: 'pending',
          meta: { assignee: { name: 'A' } },
          ramon_lead: {},
        })
      ).toBe('pessoa'));
  });
});
