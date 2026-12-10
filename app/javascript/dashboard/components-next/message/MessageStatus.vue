<script setup>
import { computed, ref } from 'vue';
import { useIntervalFn } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { MESSAGE_STATUS } from './constants';

import Icon from 'next/icon/Icon.vue';

const { status, equipe, titulo } = defineProps({
  status: {
    type: String,
    required: true,
    validator: value => Object.values(MESSAGE_STATUS).includes(value),
  },
  // FORK(ramon): na Equipe a cor e o título vêm dos vistos por pessoa.
  equipe: { type: Boolean, default: false },
  titulo: { type: String, default: '' },
});

const { t } = useI18n();

const progresIconSequence = [
  'i-lucide-clock-1',
  'i-lucide-clock-2',
  'i-lucide-clock-3',
  'i-lucide-clock-4',
  'i-lucide-clock-5',
  'i-lucide-clock-6',
  'i-lucide-clock-7',
  'i-lucide-clock-8',
  'i-lucide-clock-9',
  'i-lucide-clock-10',
  'i-lucide-clock-11',
  'i-lucide-clock-12',
];

const progessIcon = ref(progresIconSequence[0]);

const rotateIcon = () => {
  const currentIndex = progresIconSequence.indexOf(progessIcon.value);
  const nextIndex = (currentIndex + 1) % progresIconSequence.length;
  progessIcon.value = progresIconSequence[nextIndex];
};

useIntervalFn(rotateIcon, 500, {
  immediate: status === MESSAGE_STATUS.PROGRESS,
  immediateCallback: false,
});

const statusIcon = computed(() => {
  const statusIconMap = {
    [MESSAGE_STATUS.SENT]: 'i-lucide-check',
    [MESSAGE_STATUS.DELIVERED]: 'i-lucide-check-check',
    [MESSAGE_STATUS.READ]: 'i-lucide-check-check',
  };

  return statusIconMap[status];
});

const statusColor = computed(() => {
  // FORK(ramon): na Equipe, azul legível na bolha verde; fora, lido em --ramon-lido.
  if (equipe) {
    return status === MESSAGE_STATUS.READ
      ? 'text-n-blue-11'
      : 'text-n-slate-11';
  }
  const statusIconMap = {
    // FORK(ramon) 7.8: cor própria, legível na bolha verde também no escuro.
    [MESSAGE_STATUS.SENT]: 'text-[rgb(var(--ramon-status-msg))]',
    [MESSAGE_STATUS.DELIVERED]: 'text-[rgb(var(--ramon-status-msg))]',
    [MESSAGE_STATUS.READ]: 'text-[rgb(var(--ramon-lido))]',
  };

  return statusIconMap[status];
});

const tooltipText = computed(() => {
  // FORK(ramon): na Equipe o título vem dos vistos; vazio não abre tooltip.
  if (equipe && status !== MESSAGE_STATUS.PROGRESS) return titulo;
  const statusTextMap = {
    [MESSAGE_STATUS.SENT]: t('CHAT_LIST.SENT'),
    [MESSAGE_STATUS.DELIVERED]: t('CHAT_LIST.DELIVERED'),
    [MESSAGE_STATUS.READ]: t('CHAT_LIST.MESSAGE_READ'),
    [MESSAGE_STATUS.PROGRESS]: t('CHAT_LIST.SENDING'),
  };

  return statusTextMap[status];
});

// FORK(ramon): o tooltip padrão é preto e some no tema escuro, também preto.
const tooltip = computed(() =>
  equipe
    ? { content: tooltipText.value, popperClass: 'ramon-tooltip-equipe' }
    : tooltipText.value
);
</script>

<template>
  <Icon
    v-if="status === MESSAGE_STATUS.PROGRESS"
    v-tooltip.top-start="tooltip"
    :icon="progessIcon"
    class="text-n-slate-10"
  />
  <Icon
    v-else
    v-tooltip.top-start="tooltip"
    :icon="statusIcon"
    :class="statusColor"
    class="size-[14px]"
  />
</template>
