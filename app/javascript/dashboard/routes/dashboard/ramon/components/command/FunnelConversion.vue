<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { brlCompact } from '../../helpers/currency';
import { DEFAULT_STAGE_COLOR } from '../../helpers/stage';
import { CARTAO, LINHA, TEXTO_UI } from '../../helpers/ui';

// "Funil · conversão" (mock 1b): barra segmentada por etapa aberta +
// "↳ N% avançam" entre etapas, usando o bloco `conversion` do payload.
const props = defineProps({
  stages: { type: Array, default: () => [] },
  conversion: { type: Array, default: () => [] },
});
const emit = defineEmits(['stageSelect']);

const { t } = useI18n();

const openStages = computed(() =>
  props.stages.filter(stage => !stage.is_won && !stage.is_lost)
);
// Várias etapas de ganho (Fechado, Documentos, Jurídico — ADR 0015): uma linha
// só, somando; com uma etapa, o nome dela. O clique leva à primeira.
// ponytail: clique vai só para a 1ª etapa de ganho; filtro por várias se pedirem.
const wonStage = computed(() => {
  const won = props.stages.filter(stage => stage.is_won);
  if (won.length <= 1) return won[0];
  return {
    ...won[0],
    name: t('RAMON.COMMAND.FUNNEL.WON'),
    count: won.reduce((sum, stage) => sum + Number(stage.count || 0), 0),
    total_value: won.reduce(
      (sum, stage) => sum + Number(stage.total_value || 0),
      0
    ),
  };
});
const segments = computed(() =>
  openStages.value.filter(stage => Number(stage.count) > 0)
);

const rateByStage = computed(() =>
  Object.fromEntries(props.conversion.map(row => [row.stage_id, row]))
);
// Só mostra a linha de conversão quando alguém de fato entrou na etapa (90d).
const rateFor = stage => {
  const row = rateByStage.value[stage.stage_id];
  return row && row.entered > 0 ? row.rate : null;
};

const color = stage => stage.color || DEFAULT_STAGE_COLOR;
</script>

<template>
  <div
    v-if="stages.length"
    data-testid="funnel-conversion"
    :class="CARTAO"
    class="flex flex-col gap-2.5"
  >
    <div
      v-if="segments.length"
      data-testid="funnel-bar"
      class="flex h-7 gap-0.5 overflow-hidden rounded-lg"
    >
      <button
        v-for="stage in segments"
        :key="stage.stage_id"
        v-tooltip.top="`${stage.name} · ${stage.count}`"
        type="button"
        data-testid="funnel-bar-segment"
        :aria-label="`${stage.name} · ${stage.count}`"
        :style="{
          flex: `${stage.count} 1 0%`,
          backgroundColor: color(stage),
        }"
        class="opacity-80 hover:opacity-100"
        @click="emit('stageSelect', stage.stage_id)"
      />
    </div>
    <div class="flex flex-col gap-0.5">
      <template v-for="stage in openStages" :key="stage.stage_id">
        <button
          type="button"
          data-testid="funnel-stage"
          :class="LINHA"
          class="flex items-center gap-2 !py-1"
          @click="emit('stageSelect', stage.stage_id)"
        >
          <span
            class="flex-none rounded-full size-2"
            :style="{ backgroundColor: color(stage) }"
          />
          <span class="truncate text-n-slate-12" :class="TEXTO_UI">
            {{ stage.name }}
          </span>
          <span class="ml-auto font-mono text-xs tabular-nums text-n-slate-10">
            {{ stage.count }} · {{ brlCompact(stage.weighted_value) }}
          </span>
        </button>
        <p
          v-if="rateFor(stage) !== null"
          data-testid="funnel-rate"
          class="pl-4 text-[11px] text-n-slate-10"
        >
          {{ t('RAMON.COMMAND.FUNNEL.ADVANCE', { rate: rateFor(stage) }) }}
        </p>
      </template>
      <button
        v-if="wonStage"
        type="button"
        data-testid="funnel-won"
        :class="LINHA"
        class="flex items-center gap-2 !py-1"
        @click="emit('stageSelect', wonStage.stage_id)"
      >
        <span
          class="flex-none rounded-full size-2"
          :style="{ backgroundColor: color(wonStage) }"
        />
        <span class="truncate text-n-slate-12" :class="TEXTO_UI">
          {{ wonStage.name }}
        </span>
        <span class="ml-auto font-mono text-xs tabular-nums text-n-teal-11">
          {{ wonStage.count }} · {{ brlCompact(wonStage.total_value) }}
        </span>
      </button>
    </div>
  </div>
  <p v-else class="text-sm text-n-slate-10">
    {{ t('RAMON.COMMAND.FUNNEL.EMPTY') }}
  </p>
</template>
