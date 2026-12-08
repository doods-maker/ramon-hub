import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useWindowSize } from '@vueuse/core';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { estadoMenuConversas } from 'dashboard/routes/dashboard/ramon/helpers/menuConversas';

export function useMenuConversas() {
  const { uiSettings, updateUISettings } = useUISettings();
  const route = useRoute();
  const { width } = useWindowSize();

  const estado = computed(() =>
    estadoMenuConversas({
      uiSettings: uiSettings.value,
      temConversa: Boolean(route.params.conversation_id),
      larguraJanela: width.value,
    })
  );
  const mostrarBotao = computed(() => estado.value.mostrarBotao);
  const recolhido = computed(() => estado.value.recolhido);

  const alternar = () =>
    updateUISettings({
      ramon_menu_conversas_recolhido:
        uiSettings.value.ramon_menu_conversas_recolhido !== true,
    });

  return { mostrarBotao, recolhido, alternar };
}
