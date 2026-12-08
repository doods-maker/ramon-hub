<script setup>
// Ajuda de erro sob o campo do painel (ícone + "Preencha X" / "Escolha X"); o id liga ao aria-describedby do campo.
import { useI18n } from 'vue-i18n';
import { TEXTO_META } from 'dashboard/routes/dashboard/ramon/helpers/ui';

defineProps({
  id: { type: String, required: true },
  campo: { type: String, required: true }, // chave de CAMPOS_OBRIGATORIOS
  escolha: { type: Boolean, default: false }, // select: "Escolha" em vez de "Preencha"
});
const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
</script>

<template>
  <p
    :id="id"
    :class="TEXTO_META"
    class="flex items-center gap-1 text-[rgb(var(--ramon-perigo-texto))]"
  >
    <i class="i-lucide-circle-alert size-3" />
    {{
      t(`${K}.PAINEL.${escolha ? 'AJUDA_ESCOLHA' : 'AJUDA_PREENCHA'}`, {
        campo: t(`${K}.CAMPOS_OBRIGATORIOS.${campo}`),
      })
    }}
  </p>
</template>
