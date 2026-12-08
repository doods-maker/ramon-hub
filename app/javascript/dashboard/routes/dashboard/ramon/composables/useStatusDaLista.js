import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useUISettings } from 'dashboard/composables/useUISettings';
import wootConstants from 'dashboard/constants/globals';

// Troca de status pelos chips do topo da lista: mesmo efeito do select do core (ConversationBasicFilter), que
// guarda status e ordem juntos em conversations_filter_by.
export const useStatusDaLista = () => {
  const store = useStore();
  const { updateUISettings } = useUISettings();
  const ordem = useMapGetter('getChatSortFilter');

  const trocarStatus = status => {
    store.dispatch('setChatStatusFilter', status);
    updateUISettings({
      conversations_filter_by: {
        status,
        order_by:
          ordem.value || wootConstants.SORT_BY_TYPE.LAST_ACTIVITY_AT_DESC,
      },
    });
  };

  return { trocarStatus };
};
