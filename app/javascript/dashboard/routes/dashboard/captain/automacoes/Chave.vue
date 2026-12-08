<script setup>
// Chave liga/desliga (36×20) do cabeçalho do editor e da lista de automações.
import { FOCO_ANEL } from 'dashboard/routes/dashboard/ramon/helpers/ui';

defineProps({
  modelValue: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  rotulo: { type: String, default: '' },
  descritaPor: { type: String, default: undefined },
});
defineEmits(['update:modelValue']);
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="rotulo"
    :aria-describedby="descritaPor"
    :disabled="disabled"
    :class="[
      FOCO_ANEL,
      modelValue ? 'bg-n-brand' : 'bg-[rgb(var(--ramon-switch-off))]',
    ]"
    class="relative h-5 w-9 shrink-0 rounded-full transition-colors duration-[var(--ramon-dur-xs)] disabled:cursor-not-allowed disabled:opacity-50"
    @click="$emit('update:modelValue', !modelValue)"
  >
    <span
      class="absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)] transition-transform duration-[var(--ramon-dur-sm)]"
      :class="modelValue ? 'translate-x-4' : ''"
    />
  </button>
</template>
