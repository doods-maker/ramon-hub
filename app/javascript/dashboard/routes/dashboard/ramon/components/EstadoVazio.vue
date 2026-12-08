<script setup>
// Estado vazio do kit LiderHub: círculo 40 com ícone (ou o slot `visual`), título, texto e ação (slot padrão).
defineProps({
  icone: { type: String, default: '' },
  titulo: { type: String, required: true },
  texto: { type: String, default: '' },
  largo: { type: Boolean, default: false },
});
</script>

<template>
  <div class="flex flex-col items-center p-6 text-center">
    <slot name="visual">
      <span
        v-if="icone"
        class="mb-4 grid size-10 place-items-center rounded-full bg-n-sunken text-n-slate-10"
      >
        <span class="size-4" :class="icone" />
      </span>
    </slot>
    <p class="mb-2 text-sm font-semibold leading-5 text-n-slate-12">
      {{ titulo }}
    </p>
    <p
      v-if="texto"
      class="text-[13px] leading-5 text-n-slate-11"
      :class="largo ? 'max-w-[248px]' : 'max-w-[240px]'"
    >
      {{ texto }}
    </p>
    <slot />
  </div>
</template>
