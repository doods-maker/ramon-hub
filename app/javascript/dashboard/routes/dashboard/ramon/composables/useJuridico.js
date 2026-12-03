// Jurídico = time `advogados` (Ramon::Papeis::JURIDICO, mesma fonte do CommandCenter).
// Na Intranet o NextSidebar não monta, então ninguém carregou os times: busca aqui.
import { computed, onMounted } from 'vue';
import { useMapGetter, useStore } from 'dashboard/composables/store';

export const useJuridico = () => {
  const store = useStore();
  const meusTimes = useMapGetter('teams/getMyTeams');
  onMounted(() => {
    if (!(meusTimes.value || []).length) store.dispatch('teams/get');
  });
  return computed(() =>
    (meusTimes.value || []).some(time => time.name === 'advogados')
  );
};
