<script setup>
// Miolo do horário sem peça: tema + selo do roteiro; sem nenhum dos dois, "vazio · hora" (se vier `hora`).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  estadoRoteiro,
  horaBr,
  temTemaOuRoteiro,
  tituloDoSlot,
} from '../../helpers/planner';
import SeloRoteiro from './SeloRoteiro.vue';

const props = defineProps({
  horario: { type: Object, required: true },
  vazioComHora: { type: Boolean, default: false },
});
const { t } = useI18n();
const titulo = computed(() => tituloDoSlot(props.horario));
const estado = computed(() => estadoRoteiro(props.horario));
</script>

<template>
  <template v-if="temTemaOuRoteiro(horario)">
    <span v-if="titulo" class="line-clamp-2 text-n-slate-12">{{ titulo }}</span>
    <SeloRoteiro :estado="estado" />
  </template>
  <span v-else-if="vazioComHora" class="text-n-slate-10">
    {{ t('RAMON.PLANNER.VAZIO_HORA', { hora: horaBr(horario.inicio) }) }}
  </span>
</template>
