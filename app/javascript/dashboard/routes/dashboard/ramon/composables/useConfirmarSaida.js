import { ref } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

// Sair da tela com algo a perder: o guard espera a resposta da Janela do kit
// (o vue-router aceita Promise). Quem usa mostra um ConfirmModal com
// v-if="perguntandoSaida" e chama responderSaida(true | false).
// Uma 2ª navegação com a janela aberta deixa a 1ª onde está (false).
export function useConfirmarSaida(precisaPerguntar) {
  const perguntandoSaida = ref(false);
  let resolver = null;

  const responderSaida = sair => {
    resolver?.(sair);
    resolver = null;
    perguntandoSaida.value = false;
  };

  onBeforeRouteLeave(() => {
    if (!precisaPerguntar()) return true;
    resolver?.(false);
    perguntandoSaida.value = true;
    return new Promise(resolve => {
      resolver = resolve;
    });
  });

  return { perguntandoSaida, responderSaida };
}
