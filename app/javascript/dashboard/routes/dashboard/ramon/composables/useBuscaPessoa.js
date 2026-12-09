import { onScopeDispose, ref, watch } from 'vue';
import ContactAPI from 'dashboard/api/contacts';

// Busca de pessoa (contatos do hub) enquanto digita: espera 300 ms, a partir
// de 2 letras, e resposta velha não sobrescreve a atual. Falha de rede ou do
// servidor ≠ "ninguém encontrado": vira `searchError`, com `retrySearch`.
// Usada na Linha da Vida, em Cálculos e no "Vincular a cliente".
export function useBuscaPessoa() {
  const query = ref('');
  const results = ref([]);
  const searching = ref(false);
  const searchError = ref(false);
  let searchTimer = null;
  let searchAbort = null;

  const buscar = async term => {
    searchAbort?.abort();
    const controller = new AbortController();
    searchAbort = controller;
    searching.value = true;
    searchError.value = false;
    try {
      // encodeURIComponent: telefone com "+" (e termos com &/#) chegam
      // intactos na query — o endpoint recebe o termo cru interpolado.
      const { data } = await ContactAPI.search(
        encodeURIComponent(term),
        1,
        'name',
        '',
        { signal: controller.signal }
      );
      results.value = data.payload || [];
    } catch (e) {
      if (!controller.signal.aborted) {
        results.value = [];
        searchError.value = true;
      }
    } finally {
      if (searchAbort === controller) searching.value = false;
    }
  };
  const retrySearch = () => buscar(query.value.trim());

  watch(query, value => {
    clearTimeout(searchTimer);
    const term = value.trim();
    searchError.value = false;
    if (term.length < 2) {
      searchAbort?.abort();
      results.value = [];
      searching.value = false;
      return;
    }
    searchTimer = setTimeout(() => buscar(term), 300);
  });

  onScopeDispose(() => {
    clearTimeout(searchTimer);
    searchAbort?.abort();
  });

  return { query, results, searching, searchError, retrySearch };
}
