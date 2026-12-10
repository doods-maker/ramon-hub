import { useAbrirNoFunil } from '../useAbrirNoFunil';

const push = vi.fn();
const dispatch = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params = {}) => ({ name, params }),
  }),
}));

describe('useAbrirNoFunil', () => {
  beforeEach(() => {
    push.mockClear();
    dispatch.mockClear();
  });

  it('abrir(item): com conversa, abre a conversa no dock do Funil (só abre, HJ-02)', () => {
    useAbrirNoFunil().abrir({ conversation_id: 9, lead_id: 4 });
    expect(push).toHaveBeenCalledWith({ name: 'ramon_funil', params: {} });
    expect(dispatch).toHaveBeenCalledWith('leads/openDock', 9);
    expect(dispatch).not.toHaveBeenCalledWith('leads/select', 4);
  });

  // Revisão do #463: o dock da Esteira/Agenda espera a ida ao Funil para reabrir a conversa.
  it('abrirLead devolve a navegação (quem chama pode esperar chegar ao Funil)', async () => {
    const ida = Promise.resolve('chegou');
    push.mockReturnValueOnce(ida);
    await expect(useAbrirNoFunil().abrirLead(4)).resolves.toBe('chegou');
    expect(dispatch).toHaveBeenCalledWith('leads/select', 4);
  });

  it('abrir(item): sem conversa, abre a ficha do lead', () => {
    useAbrirNoFunil().abrir({ lead_id: 4 });
    expect(dispatch).toHaveBeenCalledWith('leads/select', 4);
  });

  it('sem item ou sem lead (compromisso do Google): não sai da tela', () => {
    const { abrir, abrirLead } = useAbrirNoFunil();
    abrir(null);
    abrir({});
    abrirLead(null);
    expect(push).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('abrirNaCaixa: só com o número da conversa, abre em Conversas', () => {
    useAbrirNoFunil().abrirNaCaixa(321);
    expect(push).toHaveBeenCalledWith({
      name: 'inbox_conversation',
      params: { conversation_id: 321 },
    });
  });

  describe('no celular (abaixo de 768, 7.9)', () => {
    const largura = window.innerWidth;
    beforeEach(() => {
      window.innerWidth = 390;
    });
    afterEach(() => {
      window.innerWidth = largura;
    });

    it('"Abrir conversa" vai direto à conversa, sem passar pelo Funil', () => {
      useAbrirNoFunil().abrir({ conversation_id: 9, lead_id: 4 });
      expect(push).toHaveBeenCalledWith({
        name: 'inbox_conversation',
        params: { conversation_id: 9 },
      });
      expect(push).not.toHaveBeenCalledWith({
        name: 'ramon_funil',
        params: {},
      });
      expect(dispatch).not.toHaveBeenCalled();
    });

    it('sem conversa, a ficha continua no Funil', () => {
      useAbrirNoFunil().abrir({ lead_id: 4 });
      expect(dispatch).toHaveBeenCalledWith('leads/select', 4);
    });
  });
});
