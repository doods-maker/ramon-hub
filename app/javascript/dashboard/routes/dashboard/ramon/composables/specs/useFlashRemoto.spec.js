import { defineComponent, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { useFlashRemoto } from '../useFlashRemoto';

const montarComposable = (fontes, chave) => {
  let out;
  mount(
    defineComponent({
      setup() {
        out = useFlashRemoto(fontes, chave);
        return () => null;
      },
    })
  );
  return out;
};

describe('useFlashRemoto', () => {
  let time;
  let chave;
  let piscando;
  beforeEach(() => {
    vi.useFakeTimers();
    time = ref(1);
    chave = ref(42);
    ({ piscando } = montarComposable(
      { time: () => time.value },
      () => chave.value
    ));
  });
  afterEach(() => vi.useRealTimers());

  it('mudança remota acende por 360 ms', async () => {
    vi.advanceTimersByTime(2100);
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(true);
    vi.advanceTimersByTime(360);
    expect(piscando('time')).toBe(false);
  });

  it('com clique do usuário nos 2 s anteriores não pisca', async () => {
    vi.advanceTimersByTime(2100);
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(false);
  });

  it('troca no select (change) também conta como local', async () => {
    vi.advanceTimersByTime(2100);
    document.body.dispatchEvent(new Event('change', { bubbles: true }));
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(false);
  });

  it('pointerup (soltar do arrasto) também conta como local', async () => {
    vi.advanceTimersByTime(2100);
    document.body.dispatchEvent(new Event('pointerup', { bubbles: true }));
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(false);
  });

  it('keydown (digitar) NÃO conta como local: mudança remota ainda pisca', async () => {
    vi.advanceTimersByTime(2100);
    document.body.dispatchEvent(new Event('keydown', { bubbles: true }));
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(true);
  });

  it('2,1 s depois do clique volta a piscar', async () => {
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    vi.advanceTimersByTime(2100);
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(true);
  });

  it('troca de conversa/lead (chave muda junto) não pisca', async () => {
    vi.advanceTimersByTime(2100);
    chave.value = 43;
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(false);
  });

  it('carga inicial: valor que chega até 2 s depois de montar não pisca', async () => {
    vi.advanceTimersByTime(500);
    time.value = 2;
    await nextTick();
    expect(piscando('time')).toBe(false);
  });

  it('etiquetas: mesma lista não pisca; lista nova pisca', async () => {
    const et = ref(['a']);
    const { piscando: p } = montarComposable({ et: () => et.value }, () => 42);
    vi.advanceTimersByTime(2100);
    et.value = ['a'];
    await nextTick();
    expect(p('et')).toBe(false);
    et.value = ['a', 'b'];
    await nextTick();
    expect(p('et')).toBe(true);
  });
});
