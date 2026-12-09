<script setup>
// Faixa "prazo para aprovar" (âmbar), ao lado da faixa da fila: horários dos próximos 7 dias sem opção aprovada
// ou com roteiro de Reel por aprovar (helpers/planner prazosParaAprovar). Só avisa; clicar abre o horário/peça.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { AVISO, TOM } from '../../helpers/ui';
import {
  diaSemanaBr,
  horaCurta,
  prazosParaAprovar,
} from '../../helpers/planner';
import { diaSp } from '../../helpers/dataLocal';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  agora: { type: [Date, String], default: null },
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();

const MAX = 5;
const itens = computed(() =>
  prazosParaAprovar(props.dias, props.agora || new Date())
);
const textoDo = item => {
  const args = {
    dia: diaSemanaBr(diaSp(item.slot.inicio)),
    hora: horaCurta(item.slot.inicio),
    prazo: diaSemanaBr(item.prazo),
  };
  if (item.tipo === 'roteiro') {
    return item.atrasado
      ? t('RAMON.PLANNER.PRAZO.ROTEIRO_ATRASADO', args)
      : t('RAMON.PLANNER.PRAZO.ROTEIRO', args);
  }
  return item.atrasado
    ? t('RAMON.PLANNER.PRAZO.OPCAO_ATRASADO', args)
    : t('RAMON.PLANNER.PRAZO.OPCAO', args);
};
const visiveis = computed(() =>
  itens.value.slice(0, MAX).map(item => ({ ...item, texto: textoDo(item) }))
);
const resto = computed(() => itens.value.length - visiveis.value.length);
</script>

<template>
  <div
    v-if="itens.length"
    data-testid="faixa-prazo"
    :class="[AVISO, TOM.amber]"
    class="flex flex-wrap items-center gap-x-3 gap-y-1"
  >
    <span class="font-medium">{{ t('RAMON.PLANNER.PRAZO.TITULO') }}</span>
    <button
      v-for="item in visiveis"
      :key="item.slot.id"
      type="button"
      data-testid="faixa-prazo-item"
      :class="item.atrasado && 'font-medium'"
      class="text-start underline-offset-2 hover:underline"
      @click="emit('abrir', item.alvo)"
    >
      {{ item.texto }}
    </button>
    <span v-if="resto > 0" data-testid="faixa-prazo-resto">
      {{ t('RAMON.PLANNER.PRAZO.MAIS', { n: resto }) }}
    </span>
  </div>
</template>
