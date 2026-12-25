<script setup>
import { iconeDoGrupo } from '../../helpers/esteira';

// Quadradinho de cor cheia com o ícone branco; a cor vem do .ramon-grupo-<nome>.
defineProps({
  grupo: { type: String, required: true },
  icone: { type: String, default: '' },
  tamanho: { type: Number, default: 28, validator: v => [28, 36].includes(v) },
});
</script>

<template>
  <span
    aria-hidden="true"
    class="ramon-bloco-icone grid shrink-0 place-items-center rounded-lg"
    :class="[`ramon-grupo-${grupo}`, tamanho === 36 ? 'size-9' : 'size-7']"
  >
    <span
      :class="[
        icone || iconeDoGrupo(grupo),
        tamanho === 36 ? 'size-5' : 'size-4',
      ]"
    />
  </span>
</template>
