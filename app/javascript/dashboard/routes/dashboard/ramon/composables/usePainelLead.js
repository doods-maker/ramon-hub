import { computed } from 'vue';
import { useUISettings } from 'dashboard/composables/useUISettings';

// Abre/fecha o painel do lead (o mesmo is_contact_sidebar_open do X do painel).
// Abrir fecha o Copilot; fechar também, como o closeSidebar do ConversationSidebar.
export function usePainelLead() {
  const { uiSettings, updateUISettings } = useUISettings();
  const aberto = computed(() =>
    Boolean(uiSettings.value.is_contact_sidebar_open)
  );
  const alternar = () =>
    updateUISettings({
      is_contact_sidebar_open: !aberto.value,
      is_copilot_panel_open: false,
    });
  return { aberto, alternar };
}
