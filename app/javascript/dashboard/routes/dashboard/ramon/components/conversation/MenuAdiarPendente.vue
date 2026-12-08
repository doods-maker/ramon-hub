<script setup>
// Bloco "Adiar até… (submenu) + Marcar como pendente", o mesmo no ⌄ do Resolver
// e no ⋯. Só a pele: emite `mudar(status, snoozedUntil)`; quem grava é o
// toggleStatus do ResolveAction (um caminho só, com guarda de clique duplo).
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import wootConstants from 'dashboard/constants/globals';
import SubmenuAdiar from './SubmenuAdiar.vue';
import { ITEM_POP, ABERTO_SEGMENTO } from '../../helpers/ui';

defineProps({
  // prefixo dos data-testid: 'resolver' (⌄) ou 'mais' (⋯)
  prefixo: { type: String, required: true },
});
const emit = defineEmits(['mudar', 'feito']);

const { t } = useI18n();
const { STATUS_TYPE } = wootConstants;
const submenuAberto = ref(false);
</script>

<template>
  <div class="relative">
    <button
      type="button"
      role="menuitem"
      aria-haspopup="menu"
      :data-testid="`${prefixo}-adiar`"
      :aria-expanded="submenuAberto"
      :class="[ITEM_POP, submenuAberto && ABERTO_SEGMENTO]"
      @click="submenuAberto = !submenuAberto"
    >
      <span class="i-lucide-alarm-clock size-4 shrink-0 text-n-slate-10" />
      <span>{{ t('RAMON.CABECALHO.RESOLVER.ADIAR') }}</span>
      <span class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10" />
    </button>
    <SubmenuAdiar
      v-if="submenuAberto"
      @adiar="quando => emit('mudar', STATUS_TYPE.SNOOZED, quando)"
      @feito="emit('feito')"
    />
  </div>
  <button
    type="button"
    role="menuitem"
    :data-testid="`${prefixo}-pendente`"
    :class="ITEM_POP"
    @click="emit('mudar', STATUS_TYPE.PENDING)"
  >
    <span class="i-lucide-clock size-4 shrink-0 text-n-slate-10" />
    <span>{{ t('RAMON.CABECALHO.RESOLVER.PENDENTE') }}</span>
  </button>
</template>
