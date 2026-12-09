import { effectScope, ref } from 'vue';
import { useDockNaTela } from '../useDockNaTela';

const dispatch = vi.fn();
const dockId = ref(null);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useMapGetter: () => dockId,
}));

describe('useDockNaTela', () => {
  beforeEach(() => {
    dispatch.mockClear();
    dockId.value = null;
  });

  it('abre e fecha a conversa ao lado e diz se ela está aberta (HJ-11)', () => {
    const escopo = effectScope();
    const dock = escopo.run(() => useDockNaTela());
    expect(dock.conversaAberta.value).toBe(false);
    dock.abrirConversa(9);
    expect(dispatch).toHaveBeenCalledWith('leads/openDock', 9);
    dockId.value = 9;
    expect(dock.conversaAberta.value).toBe(true);
    dock.fecharConversa();
    expect(dispatch).toHaveBeenLastCalledWith('leads/closeDock');
    escopo.stop();
  });

  it('a tela saiu: a conversa fecha (não reaparece aberta no Funil)', () => {
    const escopo = effectScope();
    escopo.run(() => useDockNaTela());
    escopo.stop();
    expect(dispatch).toHaveBeenCalledWith('leads/closeDock');
  });
});
