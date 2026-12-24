<script setup>
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import { ATALHO_CELULAR } from 'dashboard/routes/dashboard/ramon/helpers/ui';

// No celular o trilho de mundos some: Intranet e Notificações vêm para o menu.
const emit = defineEmits(['fechar']);
const { t } = useI18n();
const { accountScopedRoute } = useAccount();
</script>

<template>
  <router-link
    :to="accountScopedRoute('ramon_index')"
    :class="ATALHO_CELULAR"
    @click="emit('fechar')"
  >
    <span class="i-lucide-scale size-4" />
    {{ t('RAMON.RAIL.INTRANET') }}
  </router-link>
  <router-link
    :to="accountScopedRoute('inbox_view')"
    :class="ATALHO_CELULAR"
    @click="emit('fechar')"
  >
    <span class="i-lucide-bell size-4" />
    {{ t('RAMON.SINO.TITULO') }}
  </router-link>
</template>
