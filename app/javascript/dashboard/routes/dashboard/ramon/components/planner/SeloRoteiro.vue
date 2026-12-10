<script setup>
// Selo do estado do roteiro num horário sem peça ("Roteiro a aprovar", "Roteiro aprovado", "Gravado").
// `ponto`: versão do Mês, bolinha colorida + texto (roxo = a aprovar, como na legenda).
import { useI18n } from 'vue-i18n';
import { CHIP, TOM } from '../../helpers/ui';

defineProps({
  estado: { type: String, default: null },
  ponto: { type: Boolean, default: false },
});
const { t } = useI18n();
const TONS = { a_aprovar: TOM.amber, aprovado: TOM.blue, gravado: TOM.teal };
const PONTOS = {
  a_aprovar: 'bg-n-violet-9',
  aprovado: 'bg-n-blue-9',
  gravado: 'bg-n-teal-9',
};
</script>

<template>
  <span
    v-if="estado && ponto"
    data-testid="selo-roteiro"
    class="flex min-w-0 items-center gap-1 text-[11px] text-n-slate-10"
  >
    <span
      data-testid="ponto-status"
      :class="PONTOS[estado]"
      class="size-[7px] flex-none rounded-full"
    />
    <span class="truncate">
      {{ t(`RAMON.PLANNER.ROTEIRO_${estado.toUpperCase()}`) }}
    </span>
  </span>
  <span
    v-else-if="estado"
    data-testid="selo-roteiro"
    :class="[CHIP, TONS[estado]]"
    class="w-fit !px-1.5 !py-0 !text-[11px] normal-case"
  >
    {{ t(`RAMON.PLANNER.ROTEIRO_${estado.toUpperCase()}`) }}
  </span>
</template>
