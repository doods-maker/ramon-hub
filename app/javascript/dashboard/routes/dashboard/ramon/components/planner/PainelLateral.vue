<script setup>
// Lateral do Planner: peças "Sem data" (arrastáveis para um buraco do mesmo formato). Ideias ficam na aba Temas.
// Vazio: ícone + frase que diz o que aparece aqui (em vez de "Sem data 0").
import { useI18n } from 'vue-i18n';
import { CARTAO, TITULO } from '../../helpers/ui';
import { TOM_FORMATO } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

defineProps({
  semData: { type: Array, default: () => [] },
  podeEditar: { type: Boolean, default: false },
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();

const arrastar = (evento, peca) =>
  evento.dataTransfer.setData(
    'text/plain',
    JSON.stringify({ pecaId: peca.id, formato: peca.formato })
  );
</script>

<template>
  <aside class="flex flex-col gap-4">
    <section :class="CARTAO" class="flex flex-col gap-2">
      <h4 :class="TITULO">
        {{ t('RAMON.PLANNER.SEM_DATA') }}
        <template v-if="semData.length">{{ semData.length }}</template>
      </h4>
      <template v-if="!semData.length">
        <span
          data-testid="sem-data-vazio"
          class="grid h-20 place-items-center rounded-xl bg-n-alpha-1 text-n-slate-10"
        >
          <span class="i-lucide-inbox size-7" />
        </span>
        <p class="text-xs text-n-slate-10">
          {{ t('RAMON.PLANNER.SEM_DATA_VAZIO') }}
        </p>
      </template>
      <p v-else class="text-xs text-n-slate-10">
        {{ t('RAMON.PLANNER.SEM_DATA_AJUDA') }}
      </p>
      <button
        v-for="p in semData"
        :key="p.id"
        type="button"
        data-testid="sem-data-item"
        :draggable="podeEditar"
        :class="[TOM_FORMATO[p.formato]?.cheio, podeEditar && 'cursor-grab']"
        class="flex flex-col items-start gap-0.5 rounded-lg px-2 py-1.5 text-left text-xs"
        @dragstart="arrastar($event, p)"
        @click="emit('abrir', { tipo: 'peca', id: p.id })"
      >
        <span class="font-semibold uppercase">
          {{ rotuloFormato(t, p.formato) }}
        </span>
        <span class="text-n-slate-12">{{ p.gancho }}</span>
      </button>
    </section>
  </aside>
</template>
