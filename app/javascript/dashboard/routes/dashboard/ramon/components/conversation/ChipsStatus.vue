<script setup>
import { formatNumber } from '@chatwoot/utils';
import { TOM } from 'dashboard/routes/dashboard/ramon/helpers/ui';

const props = defineProps({
  ativo: { type: String, default: 'open' },
  // { open, pending, snoozed, resolved } | null (filtro avançado: sem número)
  contagens: { type: Object, default: null },
});
const emit = defineEmits(['trocar']);

// Pendentes e Adiadas ativos são neutros (resposta 14 do Eduardo).
const NEUTRO = 'bg-n-sunken text-n-slate-12';
const CHIPS = [
  { status: 'open', icone: 'i-lucide-circle-dot', ativo: TOM.blue },
  { status: 'pending', icone: 'i-lucide-clock', ativo: NEUTRO },
  { status: 'snoozed', icone: 'i-lucide-alarm-clock', ativo: NEUTRO },
  { status: 'resolved', icone: 'i-lucide-circle-check', ativo: TOM.teal },
];

const trocar = status => {
  if (status !== props.ativo) emit('trocar', status);
};
const numero = status =>
  props.contagens ? formatNumber(props.contagens[status] || 0) : null;
</script>

<template>
  <div class="flex min-w-0 items-center gap-1.5">
    <button
      v-for="chip in CHIPS"
      :key="chip.status"
      type="button"
      :data-testid="`lista-chip-${chip.status}`"
      :aria-pressed="chip.status === ativo"
      :title="$t(`CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.${chip.status}.TEXT`)"
      class="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-lg text-xs leading-4 font-medium"
      :class="
        chip.status === ativo
          ? [chip.ativo, 'px-2']
          : 'px-1.5 text-n-slate-11 hover:bg-n-alpha-1'
      "
      @click="trocar(chip.status)"
    >
      <span :class="chip.icone" class="size-3.5 shrink-0" />
      <span v-if="chip.status === ativo" class="truncate">
        {{ $t(`CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.${chip.status}.TEXT`) }}
      </span>
      <span
        v-if="numero(chip.status) !== null"
        class="shrink-0 font-mono tabular-nums"
      >
        {{ numero(chip.status) }}
      </span>
    </button>
  </div>
</template>
