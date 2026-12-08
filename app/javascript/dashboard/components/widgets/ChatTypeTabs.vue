<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { formatNumber } from '@chatwoot/utils';
import wootConstants from 'dashboard/constants/globals';
import {
  SEGMENTADO,
  SEGMENTADO_BOTAO,
  SEGMENTADO_ATIVO,
  SOMBRA_XS,
} from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  activeTab: {
    type: String,
    default: wootConstants.ASSIGNEE_TYPE.ME,
  },
});

const emit = defineEmits(['chatTabChange']);

// FORK(ramon): rótulos do segmentado (o core pt_BR diz "Todos"; o mockup, "Todas")
const { t } = useI18n();
const ROTULOS = computed(() => ({
  me: t('RAMON.LISTA.SEGMENTO.me'),
  unassigned: t('RAMON.LISTA.SEGMENTO.unassigned'),
  all: t('RAMON.LISTA.SEGMENTO.all'),
}));

const activeTabIndex = computed(() => {
  return props.items.findIndex(item => item.key === props.activeTab);
});

const onTabChange = selectedTabIndex => {
  if (selectedTabIndex >= 0 && selectedTabIndex < props.items.length) {
    const selectedItem = props.items[selectedTabIndex];
    if (selectedItem.key !== props.activeTab) {
      emit('chatTabChange', selectedItem.key);
    }
  }
};

const keyboardEvents = {
  'Alt+KeyN': {
    action: () => {
      if (props.activeTab === wootConstants.ASSIGNEE_TYPE.ALL) {
        onTabChange(0);
      } else {
        const nextIndex = (activeTabIndex.value + 1) % props.items.length;
        onTabChange(nextIndex);
      }
    },
  },
};

useKeyboardEvents(keyboardEvents);
</script>

<template>
  <div
    role="group"
    :aria-label="$t('RAMON.LISTA.RESPONSAVEL')"
    :class="SEGMENTADO"
  >
    <button
      v-for="(item, index) in items"
      :key="item.key"
      type="button"
      :data-testid="`lista-segmento-${item.key}`"
      :aria-pressed="item.key === activeTab"
      class="min-w-0 flex-auto justify-center gap-1.5 px-2"
      :class="[
        SEGMENTADO_BOTAO,
        item.key === activeTab ? [SEGMENTADO_ATIVO, SOMBRA_XS] : '',
      ]"
      @click="onTabChange(index)"
    >
      <span class="truncate">{{ ROTULOS[item.key] }}</span>
      <span
        class="shrink-0 font-mono text-xs leading-4 tabular-nums text-n-slate-11"
      >
        {{ formatNumber(item.count || 0) }}
      </span>
    </button>
  </div>
</template>
