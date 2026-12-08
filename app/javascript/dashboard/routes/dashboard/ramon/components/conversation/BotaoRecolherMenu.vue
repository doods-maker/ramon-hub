<script setup>
import { useI18n } from 'vue-i18n';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { useMenuConversas } from 'dashboard/routes/dashboard/ramon/composables/useMenuConversas';

const { t } = useI18n();
const { mostrarBotao, alternar } = useMenuConversas();
</script>

<!-- só com o painel aberto e no desktop: sem botão não há o que pôr no lugar (v-else) -->
<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <NextButton
    v-if="mostrarBotao"
    v-tooltip.bottom="t('RAMON.MENU_CONVERSAS.RECOLHER_DICA')"
    data-testid="botao-recolher-menu"
    :aria-label="t('RAMON.MENU_CONVERSAS.RECOLHER')"
    icon="i-lucide-panel-left"
    slate
    xs
    ghost
    class="!size-7 shrink-0"
    @click="alternar"
  />
</template>
