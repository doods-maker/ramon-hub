import { onBeforeRouteLeave } from 'vue-router';
import { useConfirmarSaida } from '../useConfirmarSaida';

vi.mock('vue-router', () => ({ onBeforeRouteLeave: vi.fn() }));

const montar = precisa => {
  onBeforeRouteLeave.mockClear();
  const saida = useConfirmarSaida(precisa);
  return { ...saida, guard: onBeforeRouteLeave.mock.calls[0][0] };
};

describe('useConfirmarSaida', () => {
  it('sem nada a perder, deixa sair na hora', () => {
    const { guard, perguntandoSaida } = montar(() => false);
    expect(guard()).toBe(true);
    expect(perguntandoSaida.value).toBe(false);
  });

  it('com algo a perder, segura a navegação até a resposta da janela', async () => {
    const { guard, perguntandoSaida, responderSaida } = montar(() => true);
    const ficar = guard();
    expect(perguntandoSaida.value).toBe(true);
    responderSaida(false);
    await expect(ficar).resolves.toBe(false);
    expect(perguntandoSaida.value).toBe(false);

    const sair = guard();
    responderSaida(true);
    await expect(sair).resolves.toBe(true);
  });

  it('2ª navegação com a janela aberta resolve a 1ª com false', async () => {
    const { guard, perguntandoSaida, responderSaida } = montar(() => true);
    const primeira = guard();
    const segunda = guard();
    await expect(primeira).resolves.toBe(false);
    expect(perguntandoSaida.value).toBe(true);
    responderSaida(true);
    await expect(segunda).resolves.toBe(true);
  });
});
