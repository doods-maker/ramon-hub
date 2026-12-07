<script setup>
// Prévia do grid do Instagram: 3 colunas, mais nova no topo. Planejada = tracejada; publicada = capa + link do post.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { gradeInstagram } from '../../helpers/planner';

const props = defineProps({
  dias: { type: Array, required: true },
  hoje: { type: String, default: undefined }, // AAAA-MM-DD; sem ele, o dia de hoje em São Paulo
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();
const grade = computed(() => gradeInstagram(props.dias, props.hoje));
</script>

<template>
  <div data-testid="visao-grid" class="mx-auto w-full max-w-xl">
    <p v-if="!grade.length" class="text-sm text-n-slate-10">
      {{ t('RAMON.PLANNER.GRID.VAZIO') }}
    </p>
    <div v-else class="grid grid-cols-3 gap-1">
      <div
        v-for="{ peca, planejada } in grade"
        :key="peca.id"
        class="relative aspect-[4/5]"
      >
        <button
          type="button"
          data-testid="grid-peca"
          :class="
            planejada
              ? 'border border-dashed border-n-slate-9 bg-n-alpha-1'
              : 'bg-n-alpha-2'
          "
          class="relative flex size-full flex-col items-start justify-end overflow-hidden rounded-md p-1.5 text-start"
          @click="emit('abrir', { tipo: 'peca', id: peca.id })"
        >
          <img
            v-if="peca.capa"
            :src="peca.capa"
            alt=""
            :class="planejada && 'opacity-50'"
            class="absolute inset-0 size-full object-cover"
          />
          <span
            v-if="planejada"
            class="relative rounded bg-n-solid-1 px-1.5 py-0.5 text-xs text-n-slate-12"
          >
            {{ t('RAMON.PLANNER.GRID.PLANEJADA') }}
          </span>
          <span
            v-if="!peca.capa"
            class="relative line-clamp-3 text-xs text-n-slate-11"
          >
            {{ peca.gancho }}
          </span>
        </button>
        <a
          v-if="!planejada && peca.permalink"
          data-testid="grid-link"
          :href="peca.permalink"
          target="_blank"
          rel="noopener noreferrer"
          class="absolute end-1 top-1 flex size-11 items-center justify-center rounded-full bg-n-solid-1 text-n-blue-11 underline"
          :title="t('RAMON.PLANNER.GRID.ABRIR_POST')"
        >
          <span class="i-lucide-external-link size-4" />
        </a>
      </div>
    </div>
  </div>
</template>
