<script setup>
// Faixa de aviso da fila de peças aprovadas (âmbar); some quando a fila está folgada.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AVISO, TOM } from '../../helpers/ui';
import { textoFila } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

const props = defineProps({ fila: { type: Object, default: null } });
const { t } = useI18n();
const texto = computed(() =>
  textoFila(t, props.fila, f => rotuloFormato(t, f))
);
</script>

<template>
  <p v-if="texto" data-testid="faixa-fila" :class="[AVISO, TOM.amber]">
    {{ texto }}
  </p>
</template>
