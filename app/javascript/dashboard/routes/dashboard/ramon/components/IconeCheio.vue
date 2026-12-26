<script setup>
// Quadradinho de cor cheia com o ícone branco; a cor vem da classe `cor` (.ramon-cor-*, .ramon-grupo-*, .ramon-tese-*, .ramon-fase-*).
defineProps({
  cor: { type: String, required: true },
  icone: { type: String, required: true },
  grande: { type: Boolean, default: false },
});
</script>

<template>
  <span
    aria-hidden="true"
    class="ramon-bloco-icone grid shrink-0 place-items-center rounded-lg"
    :class="[cor, grande ? 'size-9' : 'size-7']"
  >
    <span :class="[icone, grande ? 'size-5' : 'size-4']" />
  </span>
</template>
