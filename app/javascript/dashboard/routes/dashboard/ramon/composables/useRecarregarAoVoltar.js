import { onScopeDispose } from 'vue';

// Tela que fica aberta o dia todo (Centro de Comando, Esteira) atualiza quando a pessoa volta à aba,
// sem polling (HJ-22). Devolve `carregar`: a tela usa ela em toda carga (abrir, botão, tentar de novo),
// e a volta à aba só pede de novo se a última carga tem pelo menos `minimoMs`.
// Escuta nativa, sem o vueuse: o @vueuse/core 12 traz outra cópia do vue, e com ela o
// watch(useDocumentVisibility()) não dispara e a escuta não sai quando a tela desmonta.
export function useRecarregarAoVoltar(buscar, minimoMs = 2 * 60 * 1000) {
  // A tela nasce carregando: abrir conta como a primeira carga.
  let ultima = Date.now();
  const carregar = (...args) => {
    ultima = Date.now();
    return buscar(...args);
  };
  const aoVoltar = () => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - ultima >= minimoMs) carregar();
  };
  document.addEventListener('visibilitychange', aoVoltar);
  onScopeDispose(() =>
    document.removeEventListener('visibilitychange', aoVoltar)
  );
  return carregar;
}
