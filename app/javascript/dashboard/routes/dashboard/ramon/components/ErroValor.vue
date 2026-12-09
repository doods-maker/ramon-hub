<script setup>
// Erro do campo de valor em reais (Liquidação, Pensão, Planejamento): preenchido e não é valor
// (valorInvalido) → diz o que corrigir. A borda vermelha fica no campo, com a mesma regra.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { valorInvalido } from '../helpers/currency';

const props = defineProps({ valor: { type: [String, Number], default: '' } });

const { t } = useI18n();
const invalido = computed(() => valorInvalido(props.valor));
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <span v-if="invalido" class="text-xs text-n-ruby-11">
    {{ t('RAMON.CAMPO_VALOR.INVALIDO') }}
  </span>
</template>
