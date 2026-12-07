<script setup>
// Selo de notas no cartão: "💬 n" + "nova" quando há nota de link/agente ainda não lida.
import { useI18n } from 'vue-i18n';
import { CHIP, TOM } from '../../helpers/ui';

defineProps({
  notas: { type: Number, default: 0 },
  novas: { type: Number, default: 0 },
});
const { t } = useI18n();
</script>

<template>
  <span v-if="notas" data-testid="cartao-notas" :class="[CHIP, TOM.slate]">
    <span class="i-lucide-message-circle size-3" />
    {{ notas }}
  </span>
  <span v-if="novas" data-testid="cartao-nota-nova" :class="[CHIP, TOM.blue]">
    {{ t('RAMON.PLANNER.QUADRO.NOTA_NOVA') }}
  </span>
</template>
