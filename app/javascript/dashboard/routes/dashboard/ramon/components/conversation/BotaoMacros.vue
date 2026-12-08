<script setup>
// Botão "Macros" do cabeçalho da conversa + popover de 296 com a lista.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import MenuMacros from './MenuMacros.vue';
import { navegarMenu } from '../../helpers/navegarMenu';
import {
  BOTAO_CABECALHO,
  ABERTO_SECUNDARIO,
  MENU_FLUTUANTE,
} from '../../helpers/ui';

defineProps({
  conversationId: { type: Number, required: true },
  // degrau 720: só o ícone
  soIcone: { type: Boolean, default: false },
});

const { t } = useI18n();
const aberto = ref(false);
const fechar = () => {
  aberto.value = false;
};
onKeyStroke('Escape', () => {
  if (aberto.value) fechar();
});
</script>

<template>
  <div
    v-on-click-outside="fechar"
    class="relative shrink-0"
    @keydown="navegarMenu"
  >
    <button
      type="button"
      data-testid="macros-abrir"
      aria-haspopup="menu"
      :aria-expanded="aberto"
      :title="t('RAMON.CABECALHO.MACROS.BOTAO')"
      :aria-label="soIcone ? t('RAMON.CABECALHO.MACROS.BOTAO') : undefined"
      :class="[
        BOTAO_CABECALHO,
        aberto && ABERTO_SECUNDARIO,
        soIcone && 'w-8 justify-center !px-0',
      ]"
      @click="aberto = !aberto"
    >
      <span class="i-lucide-zap size-4 shrink-0" />
      <span v-if="!soIcone">{{ t('RAMON.CABECALHO.MACROS.BOTAO') }}</span>
    </button>
    <div
      v-if="aberto"
      role="menu"
      data-testid="macros-menu"
      :aria-label="t('RAMON.CABECALHO.MACROS.BOTAO')"
      class="absolute right-0 top-full mt-1.5 w-[296px]"
      :class="MENU_FLUTUANTE"
    >
      <MenuMacros :conversation-id="conversationId" @feito="fechar" />
    </div>
  </div>
</template>
