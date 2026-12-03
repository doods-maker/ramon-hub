// Jurídico = time `advogados` (Ramon::Papeis::JURIDICO, mesma fonte do CommandCenter).
import { computed } from 'vue';
import { useMapGetter } from 'dashboard/composables/store';

export const useJuridico = () => {
  const meusTimes = useMapGetter('teams/getMyTeams');
  return computed(() =>
    (meusTimes.value || []).some(time => time.name === 'advogados')
  );
};
