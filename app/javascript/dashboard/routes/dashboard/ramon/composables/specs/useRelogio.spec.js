import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { provideRelogio, useRelogio } from '../useRelogio';

const Leitor = defineComponent({
  setup() {
    const agora = useRelogio();
    return () => h('i', agora.value);
  },
});

const montaProvedor = () =>
  defineComponent({
    setup() {
      provideRelogio();
      return () => h('div', [h(Leitor), h(Leitor), h(Leitor)]);
    },
  });

describe('useRelogio', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 10, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('um provedor, vários leitores, um setInterval só, que anda a cada 30 s', async () => {
    const spy = vi.spyOn(window, 'setInterval');
    const w = mount(montaProvedor());
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][1]).toBe(30000);
    const antes = w.findAll('i').map(i => i.text());
    vi.advanceTimersByTime(30000);
    await w.vm.$nextTick();
    const depois = w.findAll('i').map(i => i.text());
    expect(depois).toHaveLength(3);
    depois.forEach((v, n) => expect(Number(v)).toBe(Number(antes[n]) + 30000));
  });

  it('desmontar o provedor limpa o intervalo', () => {
    const spy = vi.spyOn(window, 'clearInterval');
    mount(montaProvedor()).unmount();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('sem provedor devolve a hora fixa (não cria intervalo)', () => {
    const spy = vi.spyOn(window, 'setInterval');
    const w = mount(Leitor);
    const v = w.text();
    vi.advanceTimersByTime(60000);
    expect(w.text()).toBe(v);
    expect(spy).not.toHaveBeenCalled();
  });
});
