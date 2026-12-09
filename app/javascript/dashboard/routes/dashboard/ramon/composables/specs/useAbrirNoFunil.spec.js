import { effectScope } from 'vue';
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

  it('dockAqui: a conversa abre no dock da própria tela, sem ir ao Funil, e fecha ao sair (HJ-11)', () => {
    const escopo = effectScope();
    const { abrir } = escopo.run(() => useAbrirNoFunil({ dockAqui: true }));
    abrir({ conversation_id: 9, lead_id: 4 });
    expect(push).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith('leads/openDock', 9);
    escopo.stop();
    expect(dispatch).toHaveBeenLastCalledWith('leads/closeDock');
  });

  it('dockAqui: sem conversa, a ficha do lead continua no Funil', () => {
    const escopo = effectScope();
    escopo.run(() => useAbrirNoFunil({ dockAqui: true })).abrir({ lead_id: 4 });
    expect(push).toHaveBeenCalledWith({ name: 'ramon_funil', params: {} });
    expect(dispatch).toHaveBeenCalledWith('leads/select', 4);
    escopo.stop();
  });

  it('abrirNaCaixa: só com o número da conversa, abre em Conversas', () => {
    useAbrirNoFunil().abrirNaCaixa(321);
    expect(push).toHaveBeenCalledWith({
      name: 'inbox_conversation',
      params: { conversation_id: 321 },
    });
  });
});
