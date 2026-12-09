<script setup>
// Aviso de falha do kit (Padrões Astryx, "Carregando, vazio e erro"; mockup 7.2): a frase do que falhou
// + "Tentar de novo". Vai acima do que já estava na tela (a lista fica); nunca no lugar do vazio.
import { useI18n } from 'vue-i18n';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { TOM } from '../helpers/ui';

defineProps({ frase: { type: String, required: true } });
defineEmits(['tentar']);

const { t } = useI18n();
</script>

<template>
  <div
    data-testid="aviso-falha"
    role="alert"
    class="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] leading-5"
    :class="TOM.ruby"
  >
    <span class="i-lucide-triangle-alert size-4 shrink-0" />
    <span class="min-w-0 flex-1">{{ frase }}</span>
    <NextButton
      data-testid="aviso-falha-tentar"
      slate
      outline
      xs
      class="shrink-0"
      @click="$emit('tentar')"
    >
      {{ t('RAMON.LISTA.ERRO.TENTAR') }}
    </NextButton>
  </div>
</template>
