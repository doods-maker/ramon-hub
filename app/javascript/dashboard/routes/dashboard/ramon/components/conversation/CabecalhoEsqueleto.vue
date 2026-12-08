<script setup>
// Cabeçalho de 48 em esqueleto (estado #carregando); o pulso para com reduced-motion.
const BLOCO = 'bg-n-sunken animate-ramon-pulso motion-reduce:animate-none';
</script>

<template>
  <div
    data-testid="cabecalho-esqueleto"
    aria-busy="true"
    class="flex h-12 items-center gap-1.5 border-b border-n-weak px-4"
  >
    <span class="mr-1.5 size-9 rounded-full" :class="[BLOCO]" />
    <div class="flex flex-col gap-2">
      <span class="h-2.5 w-[132px] rounded-md" :class="[BLOCO]" />
      <span class="h-2 w-[84px] rounded-md" :class="[BLOCO]" />
    </div>
    <span class="ml-3 h-7 w-[120px] rounded-lg" :class="[BLOCO]" />
    <span class="flex-1" />
    <span class="h-8 w-11 rounded-lg" :class="[BLOCO]" />
    <span class="size-8 rounded-lg" :class="[BLOCO]" />
    <span class="size-8 rounded-lg" :class="[BLOCO]" />
  </div>
</template>
