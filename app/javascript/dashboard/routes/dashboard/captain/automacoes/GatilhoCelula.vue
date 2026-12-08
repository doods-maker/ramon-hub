<script setup>
// Célula do gatilho, a mesma nas duas abas da lista (rótulo do sistema, se houver, vence o do tipo).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { gatilhoInfo } from './fluxo';

const props = defineProps({ fluxo: { type: Object, required: true } });
const { t } = useI18n();
const texto = computed(
  () =>
    props.fluxo.gatilho_rotulo ||
    (props.fluxo.gatilho_tipo
      ? t(`CAPTAIN_RAMON.FLUXOS.GATILHOS.${props.fluxo.gatilho_tipo}`)
      : t('CAPTAIN_RAMON.FLUXOS.PASSOS.gatilho'))
);
</script>

<template>
  <span class="inline-flex max-w-full items-center gap-2">
    <i
      v-if="fluxo.gatilho_tipo"
      :class="gatilhoInfo(fluxo.gatilho_tipo)?.icone"
      class="size-3.5 shrink-0 text-[rgb(var(--ramon-no-gatilho))]"
    />
    <span
      class="truncate text-[13px]"
      :class="fluxo.gatilho_tipo ? 'text-n-slate-11' : 'text-n-slate-10'"
    >
      {{ texto }}
    </span>
  </span>
</template>
