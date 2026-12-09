import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { useAcompanhamento } from '../useAcompanhamento';

const montar = opcoes => {
  let acompanhamento;
  const wrapper = mount(
    defineComponent({
      setup() {
        acompanhamento = useAcompanhamento(opcoes);
        return () => h('div');
      },
    })
  );
  return { acompanhamento, wrapper };
};

describe('useAcompanhamento', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('seguir agenda uma volta só, depois do intervalo', () => {
    const { acompanhamento } = montar({ intervalo: 3000 });
    const volta = vi.fn();
    acompanhamento.seguir(volta);
    acompanhamento.seguir(volta);

    vi.advanceTimersByTime(2999);
    expect(volta).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(volta).toHaveBeenCalledTimes(1);
  });

  it('parar cancela a volta agendada', () => {
    const { acompanhamento } = montar({ intervalo: 3000 });
    const volta = vi.fn();
    acompanhamento.seguir(volta);
    acompanhamento.parar();

    vi.advanceTimersByTime(5000);
    expect(volta).not.toHaveBeenCalled();
  });

  it('desmontar a tela para o relógio e não agenda mais nada', () => {
    const { acompanhamento, wrapper } = montar({ intervalo: 3000 });
    const volta = vi.fn();
    acompanhamento.seguir(volta);
    wrapper.unmount();
    acompanhamento.seguir(volta);

    vi.advanceTimersByTime(10000);
    expect(volta).not.toHaveBeenCalled();
  });

  it('falhas seguidas tentam de novo até o teto; no teto desiste, sem nada agendado, e zera', () => {
    const { acompanhamento } = montar({ intervalo: 1000, teto: 3 });
    const volta = vi.fn();

    expect(acompanhamento.tentarDeNovo(volta)).toBe(true);
    expect(acompanhamento.tentarDeNovo(volta)).toBe(true);
    expect(acompanhamento.tentarDeNovo(volta)).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(volta).not.toHaveBeenCalled();

    // depois de desistir, a contagem recomeça
    expect(acompanhamento.tentarDeNovo(volta)).toBe(true);
  });

  it('uma volta boa zera as falhas', () => {
    const { acompanhamento } = montar({ intervalo: 1000, teto: 2 });
    const volta = vi.fn();
    acompanhamento.tentarDeNovo(volta);
    acompanhamento.seguir(volta);

    expect(acompanhamento.tentarDeNovo(volta)).toBe(true);
  });

  it('parar também zera as falhas', () => {
    const { acompanhamento } = montar({ intervalo: 1000, teto: 2 });
    const volta = vi.fn();
    acompanhamento.tentarDeNovo(volta);
    acompanhamento.parar();

    expect(acompanhamento.tentarDeNovo(volta)).toBe(true);
  });
});
