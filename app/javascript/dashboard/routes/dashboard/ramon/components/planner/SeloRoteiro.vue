<script setup>
// Selo do estado do roteiro num horário sem peça ("Roteiro a aprovar", "Roteiro aprovado", "Gravado").
import { useI18n } from 'vue-i18n';
import { CHIP, TOM } from '../../helpers/ui';

defineProps({ estado: { type: String, default: null } });
const { t } = useI18n();
const TONS = { a_aprovar: TOM.amber, aprovado: TOM.blue, gravado: TOM.teal };
</script>

<template>
  <span
    v-if="estado"
    data-testid="selo-roteiro"
    :class="[CHIP, TONS[estado]]"
    class="w-fit !px-1.5 !py-0 !text-[10px] normal-case"
  >
    {{ t(`RAMON.PLANNER.ROTEIRO_${estado.toUpperCase()}`) }}
  </span>
</template>
