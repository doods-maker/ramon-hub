<script setup>
import IconeCheio from '../IconeCheio.vue';
import { iconeDoGrupo } from '../../helpers/esteira';

// O IconeCheio do tipo de trabalho do dia (.ramon-grupo-<nome>).
defineProps({
  grupo: { type: String, required: true },
  icone: { type: String, default: '' },
  tamanho: { type: Number, default: 28, validator: v => [28, 36].includes(v) },
});
</script>

<template>
  <IconeCheio
    :cor="`ramon-grupo-${grupo}`"
    :icone="icone || iconeDoGrupo(grupo)"
    :grande="tamanho === 36"
  />
</template>
