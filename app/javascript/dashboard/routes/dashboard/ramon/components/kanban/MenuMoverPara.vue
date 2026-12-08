<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DEFAULT_STAGE_COLOR,
  porPosicao,
  tipoDaTroca,
} from '../../helpers/stage';
import { ITEM_POP, SOBRESCRITO } from '../../helpers/ui';

// Conteúdo do menu "Mover para" da barra do cartão; a caixa e a posição são do pai.
const props = defineProps({
  stages: { type: Array, default: () => [] },
  atualId: { type: Number, default: null },
});
const emit = defineEmits(['pick']);

const { t } = useI18n();

const final = e => e.is_won || e.is_lost;
const ordenadas = computed(() => porPosicao(props.stages));
const abertas = computed(() => ordenadas.value.filter(e => !final(e)));
const finais = computed(() => ordenadas.value.filter(final));
const atual = computed(() => props.stages.find(s => s.id === props.atualId));

// Mesma regra do portão de troca: dica e janela nunca divergem.
const dica = etapa => {
  const tipo = tipoDaTroca(etapa, atual.value);
  if (tipo === 'ganho') return t('RAMON.KANBAN.MOVER_PARA.PEDE_VALOR');
  if (tipo === 'perda') return t('RAMON.KANBAN.MOVER_PARA.PEDE_MOTIVO');
  return null;
};

const escolher = etapa => {
  if (etapa.id !== props.atualId) emit('pick', etapa);
};
</script>

<template>
  <div
    data-testid="move-menu"
    role="menu"
    :aria-label="t('RAMON.KANBAN.MOVER_PARA.TITULO')"
  >
    <div class="text-n-slate-10 pt-1.5 px-2 pb-1" :class="[SOBRESCRITO]">
      {{ t('RAMON.KANBAN.MOVER_PARA.TITULO') }}
    </div>
    <template v-for="(grupo, i) in [abertas, finais]" :key="i">
      <div
        v-if="i === 1 && finais.length"
        data-testid="move-divider"
        class="h-px my-1 bg-n-weak"
      />
      <button
        v-for="etapa in grupo"
        :key="etapa.id"
        type="button"
        role="menuitemradio"
        data-testid="move-option"
        :data-stage-id="etapa.id"
        :aria-checked="etapa.id === atualId ? 'true' : 'false'"
        :class="[ITEM_POP, etapa.id === atualId && 'font-semibold']"
        @click="escolher(etapa)"
      >
        <span
          class="size-2 rounded-full shrink-0"
          :style="{ backgroundColor: etapa.color || DEFAULT_STAGE_COLOR }"
        />
        {{ etapa.name }}
        <span
          v-if="etapa.id === atualId"
          class="i-lucide-check size-4 ms-auto text-n-slate-12"
        />
        <span
          v-else-if="dica(etapa)"
          data-testid="move-hint"
          class="ms-auto text-[11px] text-n-slate-10"
        >
          {{ dica(etapa) }}
        </span>
      </button>
    </template>
  </div>
</template>
