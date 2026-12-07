<script setup>
// Gaveta do Planner: abre o painel da peça ou do horário (slot) escolhido; os painéis já são a gaveta.
import { computed } from 'vue';
import PecaPainel from '../conteudo/PecaPainel.vue';
import SlotPainel from '../conteudo/SlotPainel.vue';
import RevisaoPeca from './RevisaoPeca.vue';

const props = defineProps({
  alvo: { type: Object, required: true }, // { tipo: 'peca' | 'slot', id }
  dados: { type: Object, default: null },
  formatos: { type: Array, default: () => [] },
  podeEditar: { type: Boolean, default: false },
  // Do índice do Conteúdo: sem token o painel bloqueia agendar/publicar; o status faz o painel recarregar.
  tokenIg: { type: Boolean, default: false },
  status: { type: String, default: '' },
});
const emit = defineEmits(['changed', 'close', 'trocar']);

const slot = computed(() =>
  (props.dados?.dias || [])
    .flatMap(d => d.slots)
    .find(s => s.id === props.alvo.id)
);
</script>

<template>
  <PecaPainel
    v-if="alvo.tipo === 'peca'"
    :peca-id="alvo.id"
    :pode-editar="podeEditar"
    :token-ig="tokenIg"
    :status="status"
    @changed="emit('changed')"
    @close="emit('close')"
    @trocar="emit('trocar', $event)"
  >
    <RevisaoPeca
      :id="alvo.id"
      :tipo="alvo.tipo"
      :pode-editar="podeEditar"
      @changed="emit('changed')"
    />
  </PecaPainel>
  <SlotPainel
    v-else-if="slot"
    :horario="slot"
    :formatos="formatos"
    :pode-editar="podeEditar"
    @changed="emit('changed')"
    @close="emit('close')"
  >
    <RevisaoPeca
      :id="alvo.id"
      :tipo="alvo.tipo"
      :pode-editar="podeEditar"
      @changed="emit('changed')"
    />
  </SlotPainel>
</template>
