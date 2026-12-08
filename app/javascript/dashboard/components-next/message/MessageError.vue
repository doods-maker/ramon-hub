<script setup>
import { computed } from 'vue';
import Icon from 'next/icon/Icon.vue';
import { useI18n } from 'vue-i18n';
import { useMessageContext } from './provider.js';
import { hasOneDayPassed } from 'shared/helpers/timeHelper';
import { MESSAGE_STATUS } from './constants';
// FORK(ramon): visual LiderHub, anel de foco do kit
import { FOCO_ANEL } from 'dashboard/routes/dashboard/ramon/helpers/ui';

defineProps({
  error: { type: String, default: '' },
});

const emit = defineEmits(['retry']);

const { status, createdAt, content, attachments } = useMessageContext();

const { t } = useI18n();

const canRetry = computed(() => {
  const hasContent = content.value !== null;
  const hasAttachments = attachments.value && attachments.value.length > 0;
  return !hasOneDayPassed(createdAt.value) && (hasContent || hasAttachments);
});
</script>

<template>
  <div
    role="alert"
    class="flex items-center gap-1 px-1.5 mt-1 font-sans text-xs text-[rgb(var(--ramon-perigo-texto))]"
  >
    <Icon
      v-tooltip.top="error || null"
      icon="i-lucide-circle-alert"
      class="size-3.5"
    />
    {{ t('RAMON.FIO.NAO_ENVIADA') }}
    <template v-if="canRetry">
      <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
      <span aria-hidden="true">{{ '·' }}</span>
      <button
        type="button"
        :disabled="status !== MESSAGE_STATUS.FAILED"
        class="rounded text-n-blue-11 font-medium hover:underline"
        :class="FOCO_ANEL"
        @click="emit('retry')"
      >
        {{ t('RAMON.FIO.TENTAR_DE_NOVO') }}
      </button>
    </template>
  </div>
</template>
