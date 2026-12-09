// Dados do Placar de TV, de uma de duas fontes (a tela é a mesma):
// - admin logado: store ramonDashboard, re-fetch por evento de lead (cable) e a cada 2 min;
// - link só de leitura (RS-22): GET /ramon_tv com o token no cabeçalho X-Tv-Token (nunca no caminho:
//   iria para o log), sem cookie de sessão nenhuma, a cada 1 min (não há cable sem login). 404 = link
//   revogado: esquece o token guardado, apaga os números e para de pedir.
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { esquecerTokenTv } from '../helpers/linkTv';

export const useDadosTv = ({ publica = false, token = '' } = {}) => {
  const store = useStore();
  const getters = useStoreGetters();
  const dadosPublicos = ref(null);
  const erroPublico = ref(false);
  const revogado = ref(false);
  let tokenAtual = token;

  const data = computed(() =>
    publica ? dadosPublicos.value : getters['ramonDashboard/getData'].value
  );
  const hasError = computed(() =>
    publica
      ? erroPublico.value
      : !!getters['ramonDashboard/getUIFlags'].value?.hasError
  );

  const buscarPublico = async () => {
    try {
      if (!tokenAtual) throw new Error('sem token');
      const resposta = await fetch('/ramon_tv', {
        credentials: 'omit',
        headers: { Accept: 'application/json', 'X-Tv-Token': tokenAtual },
      });
      if (resposta.status === 404) {
        esquecerTokenTv();
        tokenAtual = '';
        revogado.value = true;
        dadosPublicos.value = null;
      }
      if (!resposta.ok) throw new Error(String(resposta.status));
      dadosPublicos.value = await resposta.json();
      erroPublico.value = false;
    } catch {
      erroPublico.value = true;
    }
  };
  const refetch = () =>
    publica ? buscarPublico() : store.dispatch('ramonDashboard/fetch');

  let fallbackTimer;
  let debounceTimer;
  let unsubscribe;
  onMounted(() => {
    refetch();
    fallbackTimer = setInterval(refetch, (publica ? 60 : 120) * 1000);
    if (publica) return;
    // Broadcast lead.created/updated vira leads/created e leads/upsert: qualquer
    // mexida em lead agenda um re-fetch com debounce de 5s. Escuta a ação, não a
    // mutação: o lead que não cabe no quadro filtrado não gera mutação.
    unsubscribe = store.subscribeAction(action => {
      // módulo leads é namespaced: o type chega prefixado
      if (!['leads/upsert', 'leads/created'].includes(action.type)) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(refetch, 5000);
    });
  });
  onUnmounted(() => {
    clearInterval(fallbackTimer);
    clearTimeout(debounceTimer);
    if (unsubscribe) unsubscribe();
  });

  return { data, hasError, revogado };
};
