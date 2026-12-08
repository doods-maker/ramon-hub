<script setup>
// Submenu "Adiar até" do Resolver e do ⋯: três atalhos com o horário à direita e
// "Escolher data e hora…" (a soneca do ninja-keys). O cálculo é o do core.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { findSnoozeTime } from 'dashboard/helper/snoozeHelpers';
import wootConstants from 'dashboard/constants/globals';
import { rotulosAdiar } from '../../helpers/cabecalho';
import {
  MENU_FLUTUANTE,
  ITEM_POP,
  DIVISOR_MENU,
  TITULO_MENU,
  TEXTO_META,
} from '../../helpers/ui';

const props = defineProps({
  conversationId: { type: Number, required: true },
});
const emit = defineEmits(['feito']);

const { t } = useI18n();
const store = useStore();
const { SNOOZE_OPTIONS, STATUS_TYPE } = wootConstants;

const quando = computed(() => rotulosAdiar());
const atalhos = computed(() => [
  {
    tipo: SNOOZE_OPTIONS.AN_HOUR_FROM_NOW,
    rotulo: t('RAMON.CABECALHO.RESOLVER.UMA_HORA'),
    horario: quando.value.umaHora,
  },
  {
    tipo: SNOOZE_OPTIONS.UNTIL_TOMORROW,
    rotulo: t('RAMON.CABECALHO.RESOLVER.AMANHA'),
    horario: quando.value.amanha,
  },
  {
    tipo: SNOOZE_OPTIONS.UNTIL_NEXT_WEEK,
    rotulo: t('RAMON.CABECALHO.RESOLVER.PROXIMA_SEMANA'),
    horario: quando.value.proximaSemana,
  },
]);

const adiar = async tipo => {
  await store.dispatch('toggleStatus', {
    conversationId: props.conversationId,
    status: STATUS_TYPE.SNOOZED,
    snoozedUntil: findSnoozeTime(tipo) || null,
  });
  useAlert(t('CONVERSATION.CHANGE_STATUS'));
  emit('feito');
};

const escolher = () => {
  document.querySelector('ninja-keys')?.open({ parent: 'snooze_conversation' });
  emit('feito');
};
</script>

<template>
  <div
    role="menu"
    data-testid="submenu-adiar"
    class="absolute right-full top-0 mr-1 w-[240px]"
    :class="MENU_FLUTUANTE"
  >
    <div :class="TITULO_MENU">
      {{ t('RAMON.CABECALHO.RESOLVER.ADIAR_TITULO') }}
    </div>
    <button
      v-for="a in atalhos"
      :key="a.tipo"
      type="button"
      role="menuitem"
      :data-testid="`adiar-${a.tipo}`"
      :class="ITEM_POP"
      @click="adiar(a.tipo)"
    >
      <span>{{ a.rotulo }}</span>
      <span
        class="ml-auto font-mono tabular-nums text-n-slate-10"
        :class="TEXTO_META"
      >
        {{ a.horario }}
      </span>
    </button>
    <div :class="DIVISOR_MENU" />
    <button
      type="button"
      role="menuitem"
      data-testid="adiar-escolher"
      :class="ITEM_POP"
      @click="escolher"
    >
      <span class="i-lucide-calendar-days size-4 shrink-0 text-n-slate-10" />
      <span>{{ t('RAMON.CABECALHO.RESOLVER.ESCOLHER') }}</span>
    </button>
  </div>
</template>
