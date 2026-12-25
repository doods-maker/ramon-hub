<script setup>
// Submenu "Adiar até" do Resolver e do ⋯: três atalhos com o horário à direita e
// "Escolher data e hora…" (a soneca do Ctrl+K). O cálculo é o do core. Não
// grava: emite `adiar(snoozedUntil)` e quem muda o status é o ResolveAction.
import { computed, inject } from 'vue';
import { useI18n } from 'vue-i18n';
import { findSnoozeTime } from 'dashboard/helper/snoozeHelpers';
import wootConstants from 'dashboard/constants/globals';
import { useCommandBar } from '@chatwoot/jumpbar';
import { SNOOZE_CONVERSATION_PAGE } from 'dashboard/modules/command-bar/commands';
import { rotulosAdiar, CONVERSA_NO_DOCK } from '../../helpers/cabecalho';
import {
  MENU,
  ITEM_MENU,
  DIVISOR_MENU,
  TITULO_MENU,
  TEXTO_META,
} from '../../helpers/ui';

const emit = defineEmits(['adiar', 'feito']);
// No dock (~440, overflow-hidden) não há espaço à esquerda: abre embaixo do item, no próprio menu.
const noDock = !!inject(CONVERSA_NO_DOCK, null)?.compacto;

const { t } = useI18n();
const { SNOOZE_OPTIONS } = wootConstants;
const barra = useCommandBar();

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

const adiar = tipo => emit('adiar', findSnoozeTime(tipo) || null);

const escolher = () => {
  barra.open({ page: SNOOZE_CONVERSATION_PAGE });
  emit('feito');
};
</script>

<template>
  <div
    role="menu"
    data-testid="submenu-adiar"
    :class="
      noDock
        ? 'ml-3 border-l border-n-weak pl-1'
        : `absolute right-full top-0 mr-1 w-[240px] ${MENU}`
    "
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
      :class="ITEM_MENU"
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
      :class="ITEM_MENU"
      @click="escolher"
    >
      <span class="i-lucide-calendar-days size-4 shrink-0 text-n-slate-10" />
      <span>{{ t('RAMON.CABECALHO.RESOLVER.ESCOLHER') }}</span>
    </button>
  </div>
</template>
