<script setup>
// Bloco "Adiar até… (submenu) + Marcar como pendente", o mesmo no ⌄ do Resolver
// e no ⋯. Adiar e o pendente do escritório só emitem `mudar(status, snoozedUntil)`;
// quem grava é o toggleStatus do pai (um caminho só, com guarda de clique duplo).
// No comercial, Pendente = a IA atende: o item diz "Devolver à IA" e usa o mesmo
// devolver do menu da IA (tira quem atende e a pausa), decisão 9a de 09/12 (CV-06).
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMapGetter } from 'dashboard/composables/store';
import wootConstants from 'dashboard/constants/globals';
import SubmenuAdiar from './SubmenuAdiar.vue';
import { useQuemAtende } from '../../composables/useQuemAtende';
import { ITEM_POP, ABERTO_SEGMENTO } from '../../helpers/ui';

defineProps({
  // prefixo dos data-testid: 'resolver' (⌄) ou 'mais' (⋯)
  prefixo: { type: String, required: true },
});
const emit = defineEmits(['mudar', 'feito']);

const { t } = useI18n();
const { STATUS_TYPE } = wootConstants;
const submenuAberto = ref(false);

const { chat, devolver } = useQuemAtende();
const inboxGetter = useMapGetter('inboxes/getInbox');
const comercial = computed(
  () => !inboxGetter.value(chat.value?.inbox_id)?.portaria_enabled
);
const devolvendo = ref(false);
const pendente = async () => {
  if (!comercial.value) {
    emit('mudar', STATUS_TYPE.PENDING);
    return;
  }
  if (devolvendo.value) return;
  devolvendo.value = true;
  try {
    await devolver();
    emit('feito');
  } finally {
    devolvendo.value = false;
  }
};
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
    :disabled="devolvendo"
    @click="pendente"
  >
    <span
      class="size-4 shrink-0 text-n-slate-10"
      :class="comercial ? 'i-lucide-bot' : 'i-lucide-clock'"
    />
    <span>{{
      comercial
        ? t('RAMON.IA_CONVERSA.DEVOLVER')
        : t('RAMON.CABECALHO.RESOLVER.PENDENTE')
    }}</span>
  </button>
</template>
