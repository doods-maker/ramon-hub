<script setup>
import { computed, nextTick } from 'vue';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { ICONE_CABECALHO } from '../../helpers/ui';

defineProps({
  // caixa do escritório: o painel se chama "do cliente"
  escritorio: { type: Boolean, default: false },
});

defineOptions({ name: 'LeadPanelToggle' });

const { uiSettings, updateUISettings } = useUISettings();

const isOpen = computed(() =>
  Boolean(uiSettings.value.is_contact_sidebar_open)
);

// Só abre: com o painel aberto quem fecha é o X da barra do painel, que leva o
// foco (este botão some ao abrir).
const abrir = async () => {
  updateUISettings({
    is_contact_sidebar_open: true,
    is_copilot_panel_open: false,
  });
  await nextTick();
  document.querySelector('[data-testid="lead-panel-close"]')?.focus();
};
</script>

<template>
  <button
    v-if="!isOpen"
    type="button"
    data-testid="lead-panel-toggle"
    :class="ICONE_CABECALHO"
    :aria-label="
      $t(
        escritorio
          ? 'RAMON.CABECALHO.PAINEL.ABRIR_CLIENTE'
          : 'RAMON.CABECALHO.PAINEL.ABRIR_LEAD'
      )
    "
    :title="
      $t(
        escritorio
          ? 'RAMON.CABECALHO.PAINEL.TITULO_CLIENTE'
          : 'RAMON.CABECALHO.PAINEL.TITULO_LEAD'
      )
    "
    @click="abrir"
  >
    <span class="i-lucide-panel-right size-4" />
  </button>
</template>
