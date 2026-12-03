import { mount } from '@vue/test-utils';
import { useJuridico } from '../useJuridico';

const dispatch = vi.fn();
let times = [];
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useMapGetter: () => ({
    get value() {
      return times;
    },
  }),
}));

const montar = () => {
  let juridico;
  mount({
    setup() {
      juridico = useJuridico();
      return () => null;
    },
  });
  return juridico;
};

describe('useJuridico', () => {
  beforeEach(() => dispatch.mockClear());

  it('sem times carregados, busca teams/get ao montar', () => {
    times = [];
    expect(montar().value).toBe(false);
    expect(dispatch).toHaveBeenCalledWith('teams/get');
  });

  it('com times já carregados não busca de novo; true só no time advogados', () => {
    times = [{ name: 'advogados' }];
    expect(montar().value).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
    times = [{ name: 'recepção' }];
    expect(montar().value).toBe(false);
  });
});
