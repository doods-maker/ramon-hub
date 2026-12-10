<script setup>
// Ação do vazio "ninguém no time" (Painel do time, Extrato): o time nasce em Configurações → Times.
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { BOTAO_CABECALHO } from '../helpers/ui';

const { t } = useI18n();
const router = useRouter();
const { accountScopedRoute } = useAccount();
</script>

<template>
  <button
    type="button"
    data-testid="abrir-configuracoes"
    :class="BOTAO_CABECALHO"
    class="mt-3"
    @click="router.push(accountScopedRoute('ramon_configuracoes'))"
  >
    <span class="i-lucide-settings size-4" />
    {{ t('RAMON.PAGINA.ABRIR_CONFIG') }}
  </button>
</template>
