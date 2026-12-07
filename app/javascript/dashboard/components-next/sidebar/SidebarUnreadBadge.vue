<script setup>
import { computed } from 'vue';
import { CONTADOR_LATERAL } from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)

const props = defineProps({
  // null/undefined/'' = item sem contagem (não mostra); número (inclusive 0) mostra
  count: { type: [Number, String], default: null },
});

const isCounted = computed(
  () => props.count !== null && props.count !== undefined && props.count !== ''
);

const displayCount = computed(() => {
  const count = Number(props.count);
  const normalized = Number.isFinite(count) && count > 0 ? count : 0;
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
