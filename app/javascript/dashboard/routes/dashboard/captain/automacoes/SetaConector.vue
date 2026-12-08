<script setup>
// Conector do quadro (mockup .seta): linha de 1 px do pé do passo ao topo do
// próximo, "+" redondo no meio (insere passo ali) e seta esmaecida no pé.
// Saída lateral: do meio da borda direita ao ramo, só com o rótulo da saída.
// Execução: data.seguido (caminho percorrido) e data.apagado (não percorrido).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { BaseEdge, EdgeLabelRenderer } from '@vue-flow/core';
import { geometriaSeta, ladoDaSaida } from './fluxo';

const props = defineProps({
  id: { type: String, required: true },
  sourceNode: { type: Object, required: true },
  targetNode: { type: Object, required: true },
  sourceHandleId: { type: String, default: null },
  selected: { type: Boolean, default: false },
  data: { type: Object, default: () => ({}) },
  rotulo: { type: String, default: '' }, // vazio quando a origem tem 1 saída
  somenteLeitura: { type: Boolean, default: false },
});

const emit = defineEmits(['inserir']);

defineOptions({ inheritAttrs: false });

const { t } = useI18n();

const caixa = n => ({
  x: n.computedPosition.x,
  y: n.computedPosition.y,
  largura: n.dimensions.width,
  altura: n.dimensions.height,
});
const lado = computed(() =>
  ladoDaSaida(
    props.sourceNode.data.tipo,
    props.sourceNode.data.config,
    props.sourceHandleId
  )
);
const g = computed(() =>
  geometriaSeta({
    origem: caixa(props.sourceNode),
    destino: caixa(props.targetNode),
    lado: lado.value,
  })
);

const SUCESSO = 'text-[rgb(var(--ramon-sucesso-texto))]';
const apagado = computed(() => Boolean(props.data?.apagado));
const seguido = computed(() => Boolean(props.data?.seguido));
const esmaece = computed(() => (apagado.value ? 'opacity-[.35]' : ''));
const classe = computed(() => {
  if (props.selected) return 'fill-none !stroke-n-brand ![stroke-width:1]';
  if (seguido.value)
    return 'fill-none !stroke-[rgb(var(--ramon-sucesso-texto))] ![stroke-width:2]';
  return 'fill-none !stroke-n-strong ![stroke-width:1]';
});
const cantoRotulo = computed(() => {
  const { x, y } = g.value.rotulo;
  return `translate(${x}px, ${y}px)${lado.value === 'eixo' ? ' translateY(-50%)' : ''}`;
});
</script>

<template>
  <g data-testid="seta" :class="esmaece">
    <BaseEdge :id="id" :path="g.d" :class="classe" />
    <polyline
      v-if="g.pe"
      data-testid="seta-pe"
      :points="`${g.pe.x - 3},${g.pe.y - 4} ${g.pe.x},${g.pe.y - 1} ${g.pe.x + 3},${g.pe.y - 4}`"
      class="fill-none [stroke-width:1]"
      :class="
        seguido ? 'stroke-[rgb(var(--ramon-sucesso-texto))]' : 'stroke-n-strong'
      "
    />
  </g>
  <EdgeLabelRenderer>
    <button
      v-if="g.mais && !somenteLeitura"
      type="button"
      class="nodrag nopan pointer-events-auto absolute grid size-6 place-items-center rounded-full border border-n-weak bg-n-surface-2 text-n-slate-11 hover:border-n-strong hover:text-n-slate-12"
      :class="esmaece"
      :style="{
        transform: `translate(-50%, -50%) translate(${g.meio.x}px, ${g.meio.y}px)`,
      }"
      :aria-label="t('CAPTAIN_RAMON.FLUXOS.NO.ADICIONAR_AQUI')"
      @click="emit('inserir')"
    >
      <i class="i-lucide-plus size-3.5" />
    </button>
    <span
      v-if="rotulo"
      data-testid="seta-rotulo"
      class="absolute font-mono text-[11px] leading-4"
      :class="[
        seguido
          ? ['font-semibold', SUCESSO]
          : ['font-medium', 'text-n-slate-10'],
        esmaece,
      ]"
      :style="{ transform: cantoRotulo }"
    >
      {{ rotulo }}
    </span>
  </EdgeLabelRenderer>
</template>
