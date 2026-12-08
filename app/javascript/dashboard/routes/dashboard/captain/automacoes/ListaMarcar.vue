<script setup>
// Lista de caixinhas (caixas, etapas, pessoas, etiquetas, times) — pele .marcas do mockup.
const props = defineProps({
  opcoes: { type: Array, required: true },
  modelValue: { type: Array, default: () => [] },
  icone: { type: String, default: '' }, // classe de ícone Lucide; vazio = sem ícone
});
const emit = defineEmits(['update:modelValue']);

const alterna = id =>
  emit(
    'update:modelValue',
    props.modelValue.includes(id)
      ? props.modelValue.filter(x => x !== id)
      : [...props.modelValue, id]
  );
</script>

<template>
  <div class="-mx-2 flex max-h-40 flex-col gap-0.5 overflow-y-auto">
    <label
      v-for="opcao in opcoes"
      :key="opcao.id"
      :data-testid="`marca-${opcao.id}`"
      class="flex h-8 shrink-0 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] text-n-slate-12 hover:bg-n-alpha-1"
    >
      <input
        type="checkbox"
        class="reset-base size-4 accent-n-brand"
        :checked="modelValue.includes(opcao.id)"
        @change="alterna(opcao.id)"
      />
      <i
        v-if="icone"
        :class="icone"
        class="size-3.5 shrink-0 text-n-slate-10"
      />
      {{ opcao.nome }}
    </label>
  </div>
</template>
