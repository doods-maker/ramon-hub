<script setup>
// Selo da validação do jurídico no cartão e na lista do Funil: quanto falta para validar,
// ou "Devolvido" com o motivo ao passar o mouse. Só leitura; as ações ficam no painel do lead.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { seloValidacao } from '../../helpers/cartaoLead';
import { CHIP, TOM } from '../../helpers/ui';

const props = defineProps({ lead: { type: Object, required: true } });

const { t } = useI18n();
const selo = computed(() => seloValidacao(props.lead));
</script>

<template>
  <span
    v-if="selo"
    data-testid="selo-validacao"
    class="shrink-0 whitespace-nowrap"
    :class="[CHIP, TOM[selo.tom]]"
    :title="selo.titulo"
  >
    {{ t(`RAMON.APTO.SELO.${selo.chave}`, { count: selo.count }) }}
  </span>
</template>
