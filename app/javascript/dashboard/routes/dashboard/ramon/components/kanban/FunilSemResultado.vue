<script setup>
// Cartão central do Funil quando filtro ou quadro não deixam nenhum lead.
// O P13 reusa na Lista no lugar de RAMON.KANBAN.LIST.EMPTY.
import { BOTAO_CABECALHO, SOMBRA_POP, TEXTO_UI } from '../../helpers/ui';
import EstadoVazio from '../EstadoVazio.vue';
import FilterChips from './FilterChips.vue';

defineProps({
  // Leads do funil sem filtro; null ou 0 = sem número (nada de "Os 0 leads").
  total: { type: Number, default: null },
  filters: { type: Object, required: true },
  quadro: { type: Object, default: null },
});
const emit = defineEmits(['update', 'removerQuadro', 'limpar']);
</script>

<template>
  <div
    role="status"
    data-testid="funil-sem-resultado"
    class="rounded-xl border border-n-weak bg-n-solid-1 p-4"
    :class="SOMBRA_POP"
  >
    <EstadoVazio
      icone="i-lucide-search-x"
      :titulo="$t('RAMON.FUNIL.SEM_RESULTADO.TITULO')"
      class="!pt-6 !px-4 !pb-4"
    >
      <p class="max-w-[320px] text-n-slate-11" :class="TEXTO_UI">
        <template v-if="total">
          {{ $t('RAMON.FUNIL.SEM_RESULTADO.TEXTO', { n: total }, total) }}
        </template>
        {{ $t('RAMON.FUNIL.SEM_RESULTADO.DICA') }}
      </p>
      <FilterChips
        class="mt-3.5 mb-4 justify-center"
        :filters="filters"
        :quadro="quadro"
        @update="partial => emit('update', partial)"
        @remover-quadro="emit('removerQuadro')"
      />
      <button
        type="button"
        data-testid="funil-limpar"
        :class="BOTAO_CABECALHO"
        @click="emit('limpar')"
      >
        <span class="i-lucide-filter-x size-4" />
        {{ $t('RAMON.FUNIL.SEM_RESULTADO.LIMPAR') }}
      </button>
    </EstadoVazio>
  </div>
</template>
