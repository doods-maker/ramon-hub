import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useMapGetter } from 'dashboard/composables/store';
import { FEATURE_FLAGS } from 'dashboard/featureFlags';
import { isAConversationRoute } from 'dashboard/helper/routeHelpers';
import { menuDoEscritorio } from 'dashboard/routes/dashboard/ramon/helpers/menuConversas';
import { useEquipeStore } from 'dashboard/stores/equipe';

// Recebe o menu do Chatwoot (computed) e devolve o do escritório.
export function useMenuDoEscritorio(menuDoChatwoot) {
  const { t } = useI18n();
  const route = useRoute();
  const { accountId, accountScopedRoute } = useAccount();
  const { isAdmin } = useAdmin();
  const temRecurso = useMapGetter('accounts/isFeatureEnabledonAccount');
  const inboxes = useMapGetter('inboxes/getInboxes');
  const labels = useMapGetter('labels/getLabelsOnSidebar');
  const equipe = useEquipeStore();

  onMounted(() => equipe.carregar().catch(() => {}));

  const menu = computed(() =>
    menuDoEscritorio(menuDoChatwoot.value, {
      temContagem: temRecurso.value(
        accountId.value,
        FEATURE_FLAGS.CONVERSATION_UNREAD_COUNTS
      ),
      temContagemDeFiltros: temRecurso.value(
        accountId.value,
        FEATURE_FLAGS.UNREAD_COUNT_FOR_FILTERS
      ),
      inboxes: inboxes.value,
      labels: labels.value,
      naoLidasDaEquipe: equipe.naoLidas,
      isAdmin: isAdmin.value,
      rota: accountScopedRoute,
      t,
    })
  );
  // Nas listas, a busca e o "+" ficam no topo da lista (visual LiderHub P04).
  const naListaDeConversas = computed(() =>
    isAConversationRoute(route.name, true)
  );

  return { menu, naListaDeConversas };
}
