import { effectScope, nextTick } from 'vue';
import { useRecarregarAoVoltar } from '../useRecarregarAoVoltar';

let estado = 'visible';
Object.defineProperty(document, 'visibilityState', {
  configurable: true,
  get: () => estado,
});
const mudarAba = async novo => {
  estado = novo;
  document.dispatchEvent(new Event('visibilitychange'));
  await nextTick();
};

describe('useRecarregarAoVoltar', () => {
  let escopo;
  beforeEach(() => {
    estado = 'visible';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T10:00:00'));
    escopo = effectScope();
  });
  afterEach(() => {
    escopo.stop();
    vi.useRealTimers();
  });

  it('volta à aba depois de 2 minutos da última carga: recarrega uma vez (HJ-22)', async () => {
    const buscar = vi.fn();
    const carregar = escopo.run(() => useRecarregarAoVoltar(buscar));
    carregar();
    expect(buscar).toHaveBeenCalledTimes(1);

    await mudarAba('hidden');
    vi.advanceTimersByTime(2 * 60 * 1000);
    await mudarAba('visible');
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('volta antes de 2 minutos, ou só esconde a aba: não pede de novo', async () => {
    const buscar = vi.fn();
    const carregar = escopo.run(() => useRecarregarAoVoltar(buscar));
    carregar();
    await mudarAba('hidden');
    vi.advanceTimersByTime(60 * 1000);
    await mudarAba('visible');
    await mudarAba('hidden');
    vi.advanceTimersByTime(5 * 60 * 1000);
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('a tela acabou de abrir: voltar à aba antes de 2 minutos não pede de novo', async () => {
    const buscar = vi.fn();
    escopo.run(() => useRecarregarAoVoltar(buscar));
    vi.advanceTimersByTime(60 * 1000);
    await mudarAba('hidden');
    await mudarAba('visible');
    expect(buscar).not.toHaveBeenCalled();
  });

  it('a tela saiu: a volta à aba não pede mais nada', async () => {
    const buscar = vi.fn();
    escopo.run(() => useRecarregarAoVoltar(buscar))();
    escopo.stop();
    vi.advanceTimersByTime(5 * 60 * 1000);
    await mudarAba('visible');
    expect(buscar).toHaveBeenCalledTimes(1);
  });

  it('a carga pelo botão também conta como a última', async () => {
    const buscar = vi.fn();
    const carregar = escopo.run(() => useRecarregarAoVoltar(buscar));
    carregar();
    vi.advanceTimersByTime(3 * 60 * 1000);
    carregar();
    await mudarAba('hidden');
    vi.advanceTimersByTime(30 * 1000);
    await mudarAba('visible');
    expect(buscar).toHaveBeenCalledTimes(2);
  });
});
