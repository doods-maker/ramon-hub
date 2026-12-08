<script setup>
// Selo do WhatsApp (círculo verde com telefone). Posição por quem usa (P04 avatar da linha, P05 cabeçalho, P06 bolha).
defineProps({
  tamanho: { type: Number, default: 16, validator: v => [12, 16].includes(v) },
  anel: { type: String, default: 'ring-n-surface-1' },
});

const CAIXA = { 16: 'size-4', 12: 'size-3' };
</script>

<template>
  <span
    data-testid="selo-whatsapp"
    class="inline-grid place-items-center rounded-full bg-n-whats text-white ring-2"
    :class="[CAIXA[tamanho], anel]"
    aria-hidden="true"
  >
    <span class="i-lucide-phone size-[56%]" />
  </span>
</template>
