<script setup>
import { ITEM_MENU } from '../../helpers/ui';

// Item do popover de uma LinhaDado (Atendente, Time, Prioridade, Etiquetas): rótulo truncado e
// check no marcado. Slot = o que vem antes do rótulo (bolinha da prioridade/etiqueta).
defineProps({
  rotulo: { type: String, required: true },
  marcado: { type: Boolean, default: false },
  papel: { type: String, default: 'menuitemradio' },
});
</script>

<template>
  <button
    type="button"
    :role="papel"
    :aria-checked="marcado"
    :class="ITEM_MENU"
  >
    <slot />
    <span class="min-w-0 flex-1 truncate">{{ rotulo }}</span>
    <span
      v-if="marcado"
      class="i-lucide-check size-4 shrink-0"
      aria-hidden="true"
    />
  </button>
</template>
