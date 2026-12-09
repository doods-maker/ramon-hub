<script setup>
// Mini-coluna de uma raia (mock 2b): os cards de UM grupo em UMA etapa.
// Mesmo truque do KanbanColumn: cópia local gravável p/ o vuedraggable não
// "devolver" o card no drop. group único por raia = drag só dentro da raia.
import { ref, watch } from 'vue';
import Draggable from 'vuedraggable';
import { opcoesDeArrasto, movimentoReduzido } from '../../helpers/ui';
import { entrarNaColuna } from '../../helpers/stage';
import LeadCard from './LeadCard.vue';

const props = defineProps({
  leads: { type: Array, default: () => [] },
  stage: { type: Object, required: true },
  laneKey: { type: [String, Number], required: true },
  selectedLeadIds: { type: Array, default: () => [] },
  lote: { type: Boolean, default: false },
});
const emit = defineEmits([
  'move',
  'openConversation',
  'openLead',
  'openDossie',
  'toggleSelect',
]);

const OPCOES_ARRASTO = opcoesDeArrasto(movimentoReduzido());

const localLeads = ref([...props.leads]);
watch(
  () => props.leads,
  newLeads => {
    localLeads.value = [...newLeads];
  }
);

// Só `added` (troca de etapa) grava, e o cartão já entra no lugar da ordem
// (FU-02); dentro da célula não se reordena (:sort="false").
const onChange = evt => {
  const change = evt.added;
  if (!change) return;
  localLeads.value = entrarNaColuna(
    localLeads.value,
    change.element,
    props.stage,
    Date.now()
  );
  emit('move', { id: change.element.id, leadStageId: props.stage.id });
};
</script>

<template>
  <Draggable
    v-model="localLeads"
    :group="`lane-${laneKey}`"
    item-key="id"
    v-bind="OPCOES_ARRASTO"
    :sort="false"
    class="flex flex-col gap-1.5 min-h-[56px] p-1.5 rounded-lg bg-n-alpha-1"
    data-testid="swimlane-cell"
    @change="onChange"
  >
    <template #item="{ element }">
      <div class="ramon-drag-item">
        <LeadCard
          :lead="element"
          selectable
          :selected="selectedLeadIds.includes(element.id)"
          :lote="lote"
          @open-conversation="id => emit('openConversation', id)"
          @open-lead="lead => emit('openLead', lead)"
          @open-dossie="lead => emit('openDossie', lead)"
          @move="payload => emit('move', payload)"
          @toggle-select="lead => emit('toggleSelect', lead)"
        />
      </div>
    </template>
  </Draggable>
</template>
