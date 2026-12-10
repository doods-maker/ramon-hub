<script setup>
// Casca do Vue Flow (spec §7): fluxo de cima para baixo, grade de pontos de 24,
// barra flutuante (+ Adicionar passo | zoom) e minimapa, como o mockup.
// Editor = arrasta/liga/apaga; execução = só leitura com o caminho aceso.
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ConnectionMode, VueFlow, Panel, useVueFlow } from '@vue-flow/core';
import { MiniMap } from '@vue-flow/minimap';
import '@vue-flow/core/dist/style.css';
import '@vue-flow/minimap/dist/style.css';
import Button from 'dashboard/components-next/button/Button.vue';
import { SOMBRA_XS } from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  ALTURA_NO_PADRAO,
  LARGURA_NO,
  mostraRotuloDaSaida,
  rotuloDaSaida,
  secoesDoQuadro,
} from './fluxo';
import NoPasso from './NoPasso.vue';
import SetaConector from './SetaConector.vue';

const props = defineProps({
  somenteLeitura: { type: Boolean, default: false },
  selecionado: { type: String, default: null },
  erros: { type: Map, default: () => new Map() }, // id do passo -> texto do erro
  acesos: { type: Object, default: null },
  atual: { type: String, default: null },
  horas: { type: Map, default: () => new Map() }, // id -> { em, falhou }
  limite: { type: Object, default: null }, // { limite, hoje }, só no gatilho
  entrou: { type: String, default: null },
});
// adicionar(id) = "+" do fim de um passo folha; inserir(setaId) = "+" no meio da seta
const emit = defineEmits([
  'selecionar',
  'conectar',
  'adicionar',
  'inserir',
  'adicionarSolto',
  'duplicar',
  'excluir',
]);
const nodes = defineModel('nodes', { type: Array, required: true });
const edges = defineModel('edges', { type: Array, required: true });

const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const {
  zoomIn,
  zoomOut,
  fitView,
  getViewport,
  setViewport,
  setCenter,
  viewport,
} = useVueFlow();

const secoes = computed(() => secoesDoQuadro(nodes.value, edges.value));
const estado = id => {
  if (props.erros.has(id)) return 'erro';
  if (props.acesos) {
    if (id === props.atual) return 'atual';
    return props.acesos.has(id) ? 'aceso' : 'apagado';
  }
  return id === props.selecionado ? 'selecionado' : '';
};
const folha = id => !edges.value.some(e => e.source === id);

// Rótulo da saída na linha: só com 2+ saídas e fora das laterais do escolha
const rotuloNaSeta = ({ sourceNode, sourceHandleId: saida }) => {
  const { tipo, config } = sourceNode.data;
  return mostraRotuloDaSaida(tipo, config, saida)
    ? rotuloDaSaida(config, saida, t)
    : '';
};

// Ajuste inicial (1x): fluxo longo não encolhe abaixo de 0.65 (nós legíveis, o resto se rola); curto fica a no máximo 100%.
// Longo (zoom no piso): ancora o TOPO do fluxo (gatilho) a 20px do alto, x centrado do fit. O quadro fica invisível até o ajuste (sem flash em zoom 1).
const MIN_ZOOM_FIT = 0.65;
// folga do ajuste: topo 20, laterais 24 e embaixo a barra (52) + minimapa (112 + margens) não cobrem o último passo
const FOLGA_AJUSTE = { top: '20px', x: '24px', bottom: '152px' };
const pronto = ref(!nodes.value.length); // vazio não dispara nodesInitialized
let ajustou = false;
const ajustar = () =>
  fitView({ minZoom: MIN_ZOOM_FIT, maxZoom: 1, padding: FOLGA_AJUSTE });
const ajustarNaEntrada = async () => {
  if (ajustou) return;
  ajustou = true;
  await ajustar();
  const { x, zoom } = getViewport();
  if (zoom <= MIN_ZOOM_FIT + 0.001) {
    const topo = Math.min(...nodes.value.map(n => n.position.y));
    await setViewport({ x, y: 20 - topo * zoom, zoom });
  }
  pronto.value = true;
};

const corNoMapa = node => {
  if (props.erros.has(node.id)) return 'fill-[rgb(var(--ramon-perigo-texto))]';
  return node.id === props.selecionado ? 'fill-n-brand' : 'fill-n-strong';
};

// Leva o passo ao meio da vista, no zoom de agora
const centralizar = id => {
  const n = nodes.value.find(x => x.id === id);
  if (!n) return;
  const { width = LARGURA_NO, height = ALTURA_NO_PADRAO } = n.dimensions || {};
  const { x, y } = n.computedPosition;
  setCenter(x + width / 2, y + height / 2, {
    zoom: viewport.value.zoom,
    duration: 0,
  });
};
defineExpose({ centralizar });
</script>

<template>
  <VueFlow
    v-model:nodes="nodes"
    v-model:edges="edges"
    class="h-full bg-n-canvas [background-image:radial-gradient(rgb(var(--border-strong))_1.2px,transparent_1.3px)] [background-size:24px_24px]"
    :class="{ 'opacity-0': !pronto }"
    :nodes-draggable="!somenteLeitura"
    :nodes-connectable="!somenteLeitura"
    :connection-mode="ConnectionMode.Strict"
    :elements-selectable="!somenteLeitura"
    :delete-key-code="somenteLeitura ? null : ['Backspace', 'Delete']"
    :min-zoom="0.4"
    :max-zoom="1.5"
    @nodes-initialized="ajustarNaEntrada"
    @connect="emit('conectar', $event)"
    @node-click="({ node }) => emit('selecionar', node.id)"
    @pane-click="emit('selecionar', null)"
  >
    <template #edge-default="p">
      <SetaConector
        v-bind="p"
        :rotulo="rotuloNaSeta(p)"
        :somente-leitura="somenteLeitura"
        @inserir="emit('inserir', p.id)"
      />
    </template>
    <template #node-passo="{ id, data }">
      <NoPasso
        :id="id"
        :tipo="data.tipo"
        :config="data.config"
        :secao="secoes.get(id) ?? null"
        :selecionado="id === selecionado"
        :erro="erros.get(id) ?? ''"
        :estado="estado(id)"
        :rodou="horas.get(id) ?? null"
        :limite="data.tipo === 'gatilho' ? limite : null"
        :entrando="id === entrou"
        :somente-leitura="somenteLeitura"
        :folha="folha(id)"
        @adicionar="emit('adicionar', id)"
        @configurar="emit('selecionar', id)"
        @duplicar="emit('duplicar', id)"
        @excluir="emit('excluir', id)"
      />
    </template>
    <Panel
      position="bottom-left"
      role="toolbar"
      :aria-label="t(`${K}.EDITOR.FERRAMENTAS`)"
      :class="SOMBRA_XS"
      class="!m-4 flex items-center gap-0.5 rounded-lg border border-n-weak bg-n-surface-2 p-[3px]"
    >
      <template v-if="!somenteLeitura">
        <Button
          ghost
          slate
          xs
          icon="i-lucide-plus"
          :label="t(`${K}.EDITOR.ADICIONAR`)"
          @click="emit('adicionarSolto')"
        />
        <span class="mx-1 h-4 w-px bg-n-weak" />
      </template>
      <Button
        v-tooltip.top="t(`${K}.EDITOR.ZOOM_OUT`)"
        ghost
        slate
        xs
        class="!size-7"
        icon="i-lucide-minus"
        :aria-label="t(`${K}.EDITOR.ZOOM_OUT`)"
        @click="zoomOut()"
      />
      <span
        class="w-9 text-center font-mono text-xs tabular-nums text-n-slate-11"
      >
        {{ t(`${K}.EDITOR.ZOOM_N`, { n: Math.round(viewport.zoom * 100) }) }}
      </span>
      <Button
        v-tooltip.top="t(`${K}.EDITOR.ZOOM_IN`)"
        ghost
        slate
        xs
        class="!size-7"
        icon="i-lucide-plus"
        :aria-label="t(`${K}.EDITOR.ZOOM_IN`)"
        @click="zoomIn()"
      />
      <Button
        v-tooltip.top="t(`${K}.EDITOR.AJUSTAR`)"
        ghost
        slate
        xs
        class="!size-7"
        icon="i-lucide-maximize"
        :aria-label="t(`${K}.EDITOR.AJUSTAR`)"
        @click="ajustar()"
      />
    </Panel>
    <MiniMap
      pannable
      zoomable
      :width="168"
      :height="112"
      :mask-stroke-width="1"
      :node-class-name="corNoMapa"
      :aria-label="t(`${K}.EDITOR.MINIMAPA`)"
      :class="SOMBRA_XS"
      class="!m-4 overflow-hidden rounded-lg border border-n-weak !bg-n-canvas [&_.vue-flow\_\_minimap-mask]:fill-transparent [&_.vue-flow\_\_minimap-mask]:stroke-n-slate-10"
    />
  </VueFlow>
</template>
