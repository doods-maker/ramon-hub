import { PRIORIDADES, chavePrioridade, ROTULO_PRIORIDADE } from '../prioridade';

describe('prioridade', () => {
  it('a escala e a ordem da tela: Urgente → Baixa', () => {
    expect(PRIORIDADES).toEqual(['urgent', 'high', 'medium', 'low']);
  });

  it('rótulo de tela pela chave nativa do Chatwoot', () => {
    expect(chavePrioridade('high')).toBe('CONVERSATION.PRIORITY.OPTIONS.HIGH');
  });

  it('rótulo gravado igual ao do backend (Ramon::PrioridadeUnica::ROTULO)', () => {
    expect(ROTULO_PRIORIDADE).toEqual({
      urgent: 'Urgente',
      high: 'Alta',
      medium: 'M\u00E9dia',
      low: 'Baixa',
    });
  });
});
