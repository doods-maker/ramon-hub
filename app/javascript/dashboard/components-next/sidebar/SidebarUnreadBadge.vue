<script setup>
import { computed } from 'vue';
import { CONTADOR_LATERAL } from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)

const props = defineProps({
  // null/undefined/'' = item sem contagem (não mostra); número (inclusive 0) mostra
  count: { type: [Number, String], default: null },
});

// Só número finito mostra ('abc', '', null, undefined escondem); negativo vira 0.
const numero = computed(() =>
  props.count === null || props.count === undefined || props.count === ''
    ? NaN
    : Number(props.count)
);
const isCounted = computed(() => Number.isFinite(numero.value));

const displayCount = computed(() => {
  const normalized = Math.max(numero.value, 0);
  return normalized > 99 ? '99+' : String(normalized);
});
</script>

<template>
  <span
    v-if="isCounted"
    data-test-id="sidebar-unread-badge"
    :class="CONTADOR_LATERAL"
  >
    {{ displayCount }}
  </span>
  <span v-else class="hidden" />
</template>
