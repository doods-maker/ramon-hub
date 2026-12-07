<script setup>
// Lateral do Planner: peças "Sem data" (arrastáveis para um buraco do mesmo formato) e ideias (só leitura).
import { useI18n } from 'vue-i18n';
import { CARTAO, TITULO } from '../../helpers/ui';
import { TOM_FORMATO } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

defineProps({
  semData: { type: Array, default: () => [] },
  ideias: { type: Array, default: () => [] },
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
        {{ t('RAMON.PLANNER.SEM_DATA') }} {{ semData.length }}
      </h4>
      <p class="text-xs text-n-slate-10">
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
    <section :class="CARTAO" class="flex flex-col gap-2">
      <h4 :class="TITULO">
        {{ t('RAMON.PLANNER.IDEIAS') }} {{ ideias.length }}
      </h4>
      <p
        v-for="i in ideias"
        :key="i.id"
        class="rounded-lg bg-n-alpha-black2 px-2 py-1.5 text-xs text-n-slate-12"
      >
        {{ i.texto }}
      </p>
    </section>
  </aside>
</template>
