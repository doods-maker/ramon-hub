<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DEFAULT_STAGE_COLOR,
  porPosicao,
  tipoDaTroca,
} from '../../helpers/stage';
import { DIVISOR_MENU, ITEM_MENU, TITULO_MENU } from '../../helpers/ui';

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
// Uma vez por etapa (id → texto), não a cada leitura no template.
const dicas = computed(() => {
  const texto = {
    ganho: t('RAMON.KANBAN.MOVER_PARA.PEDE_VALOR'),
    perda: t('RAMON.KANBAN.MOVER_PARA.PEDE_MOTIVO'),
  };
  return new Map(
    props.stages.map(e => [e.id, texto[tipoDaTroca(e, atual.value)] ?? null])
  );
});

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
    <div :class="TITULO_MENU">
      {{ t('RAMON.KANBAN.MOVER_PARA.TITULO') }}
    </div>
    <template v-for="(grupo, i) in [abertas, finais]" :key="i">
      <div
        v-if="i === 1 && finais.length"
        data-testid="move-divider"
        :class="DIVISOR_MENU"
      />
      <button
        v-for="etapa in grupo"
        :key="etapa.id"
        type="button"
        role="menuitemradio"
        data-testid="move-option"
        :data-stage-id="etapa.id"
        :aria-checked="etapa.id === atualId ? 'true' : 'false'"
        :class="[ITEM_MENU, etapa.id === atualId && 'font-semibold']"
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
          aria-hidden="true"
        />
        <span
          v-else-if="dicas.get(etapa.id)"
          data-testid="move-hint"
          class="ms-auto text-[11px] text-n-slate-10"
        >
          {{ dicas.get(etapa.id) }}
        </span>
      </button>
    </template>
  </div>
</template>
