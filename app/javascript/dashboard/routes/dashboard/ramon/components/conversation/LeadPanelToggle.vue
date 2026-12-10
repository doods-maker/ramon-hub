<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePainelLead } from '../../composables/usePainelLead';
import { ICONE_CABECALHO, ABERTO_SECUNDARIO } from '../../helpers/ui';
import { painelDaCaixa } from '../../helpers/cabecalho';

const props = defineProps({
  // caixa do escritório: o painel se chama "do cliente"
  escritorio: { type: Boolean, default: false },
});

defineOptions({ name: 'LeadPanelToggle' });

// Fica sempre no topo e alterna: abre e fecha o painel (o X do painel continua).
const { aberto, alternar } = usePainelLead();
const { t } = useI18n();
const painel = computed(() => painelDaCaixa(props.escritorio));
const rotulo = computed(() => t(painel.value.chave));
</script>

<template>
  <button
    type="button"
    data-testid="lead-panel-toggle"
    :class="[ICONE_CABECALHO, aberto && `${ABERTO_SECUNDARIO} text-n-slate-12`]"
    :aria-pressed="aberto"
    :aria-label="rotulo"
    :title="rotulo"
    @click="alternar"
  >
    <span :class="painel.icone" class="size-4" />
  </button>
</template>
