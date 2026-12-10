<script setup>
// Esqueleto de lista do kit (Padrões Astryx, "Carregando, vazio e erro"; 7.2): n linhas com a forma
// de uma linha de lista (título + apoio), com avatar à esquerda e ação à direita quando a lista tem.
// Uma peça para toda lista que carrega; cartão de número continua com o ESQUELETO direto.
import { ESQUELETO } from '../helpers/ui';

defineProps({
  n: { type: Number, default: 3 },
  avatar: { type: Boolean, default: false },
  acao: { type: Boolean, default: false },
  apoio: { type: Boolean, default: true },
});

// Larguras que se alternam: a lista parece lista, não uma grade de barras iguais.
const LARGURAS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3'];
</script>

<template>
  <div aria-busy="true" class="flex flex-col">
    <div
      v-for="i in n"
      :key="i"
      data-testid="esqueleto-linha"
      class="flex items-center gap-3 px-2 py-2"
    >
      <span
        v-if="avatar"
        :class="ESQUELETO"
        class="size-8 shrink-0 !rounded-full"
      />
      <span class="flex min-w-0 flex-1 flex-col gap-1.5">
        <span
          :class="[ESQUELETO, LARGURAS[(i - 1) % LARGURAS.length]]"
          class="h-4"
        />
        <span v-if="apoio" :class="ESQUELETO" class="h-3 w-1/3" />
      </span>
      <span
        v-if="acao"
        :class="ESQUELETO"
        class="h-7 w-20 shrink-0 !rounded-lg"
      />
    </div>
  </div>
</template>
