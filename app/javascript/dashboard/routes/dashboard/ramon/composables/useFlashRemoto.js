import { reactive, watch } from 'vue';

const JANELA_LOCAL = 2000;
const DURACAO_FLASH = 360;

// ponytail: "local" = houve clique/troca do usuário nos últimos 2 s. Teto: mudança remota que chega
// nesses 2 s não pisca. Se incomodar, marcar a origem no mutation do actionCable.
// Relógio de módulo (um par de ouvintes para o app inteiro): clique em qualquer lugar conta como local.
let ultimoLocal = 0;
const marcarLocal = () => {
  ultimoLocal = Date.now();
};
if (typeof document !== 'undefined') {
  ['click', 'change'].forEach(tipo =>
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
