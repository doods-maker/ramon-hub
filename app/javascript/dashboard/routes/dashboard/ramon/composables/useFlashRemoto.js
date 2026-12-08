import { reactive, watch } from 'vue';

const JANELA_LOCAL = 2000;
const DURACAO_FLASH = 360;

// ponytail: "local" = houve clique, troca, tecla ou soltar do ponteiro nos últimos 2 s (relógio de
// módulo: um ouvinte por tipo para o app inteiro). Tetos: (1) mudança remota que chega nesses 2 s
// não pisca (e quem digita sem parar não vê flash); (2) a própria edição pisca se a gravação voltar
// depois de 2 s do último gesto (servidor lento) ou se nenhum desses eventos a acompanhar (edição
// lenta sem tecla/clique no fim). keydown cobre o Enter que grava; pointerup, o soltar do arrasto.
// Se incomodar: marcar a origem no mutation do actionCable.
let ultimoLocal = 0;
const marcarLocal = () => {
  ultimoLocal = Date.now();
};
if (typeof document !== 'undefined') {
  ['click', 'change', 'keydown', 'pointerup'].forEach(tipo =>
    document.addEventListener(tipo, marcarLocal, { capture: true })
  );
}

// Pisca `campo` por 360 ms quando o valor de `fontes[campo]()` muda por fora. Montar e trocar a `chave`
// (id da conversa/lead) também contam como local: a carga inicial do painel não pisca.
export function useFlashRemoto(fontes, chave) {
  const acesos = reactive({});
  const timers = {};
  marcarLocal();
  watch(chave, marcarLocal, { flush: 'sync' });

  Object.entries(fontes).forEach(([campo, fonte]) => {
    watch(
      () => JSON.stringify(fonte()),
      () => {
        if (Date.now() - ultimoLocal < JANELA_LOCAL) return;
        clearTimeout(timers[campo]);
        acesos[campo] = true;
        timers[campo] = setTimeout(() => {
          acesos[campo] = false;
        }, DURACAO_FLASH);
      }
    );
  });

  return { piscando: campo => Boolean(acesos[campo]) };
}
