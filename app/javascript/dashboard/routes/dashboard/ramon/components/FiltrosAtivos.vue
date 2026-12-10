<script setup>
// Filtro ligado como etiqueta removível (Padrões Astryx, "Uma peça por função"; mockup 7.4):
// "Status: Falhou ✕" + "Limpar filtros" com dois ou mais. itens = [{ chave, rotulo, valor }],
// só os ligados; quem usa tira o filtro no @tirar(chave) e todos no @limpar.
// A mesma pele das etiquetas do Funil (ETIQUETA_FILTRO, FilterChips).
import { useI18n } from 'vue-i18n';
import { ETIQUETA_FILTRO, FOCO_ANEL, LINK, TEXTO_META } from '../helpers/ui';

defineProps({ itens: { type: Array, required: true } });
defineEmits(['tirar', 'limpar']);
const { t } = useI18n();
</script>

<template>
  <div
    v-if="itens.length"
    data-testid="filtros-ativos"
    class="flex flex-wrap items-center gap-1.5"
  >
    <span
      v-for="item in itens"
      :key="item.chave"
      :data-testid="`filtro-ativo-${item.chave}`"
      :class="ETIQUETA_FILTRO"
    >
      <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
      <span>{{ item.rotulo }}:</span>
      <span class="font-medium text-n-slate-12">{{ item.valor }}</span>
      <button
        v-tooltip.top="t('RAMON.FILTROS_ATIVOS.TIRAR', { nome: item.rotulo })"
        type="button"
        :data-testid="`filtro-ativo-tirar-${item.chave}`"
        class="grid size-4 place-items-center rounded p-0 text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12"
        :class="FOCO_ANEL"
        :aria-label="t('RAMON.FILTROS_ATIVOS.TIRAR', { nome: item.rotulo })"
        @click="$emit('tirar', item.chave)"
      >
        <span class="i-lucide-x size-3" aria-hidden="true" />
      </button>
    </span>
    <button
      v-if="itens.length > 1"
      type="button"
      data-testid="filtros-ativos-limpar"
      class="!p-0"
      :class="[LINK, TEXTO_META]"
      @click="$emit('limpar')"
    >
      {{ t('RAMON.FILTROS_ATIVOS.LIMPAR') }}
    </button>
  </div>
</template>
