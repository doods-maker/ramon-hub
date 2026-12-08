<script setup>
import { computed, inject, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { estadoDoPrazo } from '../../helpers/listaConversas';
import { TOM } from '../../helpers/ui';

const props = defineProps({
  prazoEm: { type: Number, required: true },
});

const { t } = useI18n();
// Um relógio só para a lista inteira (ConversationList provê a cada 1 s).
const agora = inject('agoraDaLista', ref(Date.now()));
const estado = computed(() => estadoDoPrazo(props.prazoEm, agora.value));

const TONS = {
  normal: 'bg-n-sunken text-n-slate-11',
  alerta: TOM.amber,
  vencido: TOM.ruby,
};
const classes = computed(() => [
  'inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 font-mono text-xs font-medium leading-4 tabular-nums',
  TONS[estado.value.tom],
]);
const rotulo = computed(() => {
  const { tom, minutos: min, segundos: seg } = estado.value;
  return tom === 'vencido'
    ? t('RAMON.LISTA.PRAZO.VENCIDO', { min, seg }, min)
    : t('RAMON.LISTA.PRAZO.FALTA', { min, seg }, min);
});
</script>

<template>
  <span
    data-testid="selo-prazo"
    :class="classes"
    :title="t('RAMON.LISTA.PRAZO.TITULO')"
    :aria-label="rotulo"
  >
    <span class="i-lucide-timer size-3" aria-hidden="true" />
    {{ estado.texto }}
  </span>
</template>
