import { inject, onUnmounted, provide, ref } from 'vue';

const RELOGIO = Symbol('relogio');

// Um relógio só para o quadro: um setInterval no provedor, N leitores.
export const provideRelogio = (intervaloMs = 30000) => {
  const agora = ref(Date.now());
  const timer = setInterval(() => {
    agora.value = Date.now();
  }, intervaloMs);
  onUnmounted(() => clearInterval(timer));
  provide(RELOGIO, agora);
  return agora;
};

// Sem provedor (testes, telas fora do quadro): hora fixa, sem intervalo.
export const useRelogio = () => inject(RELOGIO, null) || ref(Date.now());
