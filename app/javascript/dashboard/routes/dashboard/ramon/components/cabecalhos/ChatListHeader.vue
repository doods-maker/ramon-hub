<script setup>
import { computed } from 'vue';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { useI18n } from 'vue-i18n';
import { formatNumber } from '@chatwoot/utils';
import wootConstants from 'dashboard/constants/globals';
import { CHIP_NEUTRO } from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)
import BuscaDaLista from 'dashboard/routes/dashboard/ramon/components/conversation/BuscaDaLista.vue'; // FORK(ramon)
import BotaoRecolherMenu from 'dashboard/routes/dashboard/ramon/components/conversation/BotaoRecolherMenu.vue'; // FORK(ramon)
import ChipsStatus from 'dashboard/routes/dashboard/ramon/components/conversation/ChipsStatus.vue'; // FORK(ramon)
import { useStatusDaLista } from 'dashboard/routes/dashboard/ramon/composables/useStatusDaLista'; // FORK(ramon)

import ConversationBasicFilter from 'dashboard/components/widgets/conversation/ConversationBasicFilter.vue';
import NextButton from 'dashboard/components-next/button/Button.vue';

const props = defineProps({
  // FORK(ramon): nome da caixa só na rota de caixa (chip ao lado do título); etiqueta, time, pasta e Menções sem chip
  nomeDaCaixa: { type: String, default: '' },
  equipe: { type: Boolean, default: false }, // FORK(ramon): caixa Equipe sem status
  escritorio: { type: Boolean, default: false }, // FORK(ramon): Pendentes = "Conferir andamento" (CV-14)
  contactFilter: { type: Object, default: null }, // conversas de um contato só (painel do contato)
  hasAppliedFilters: { type: Boolean, required: true },
  hasActiveFolders: { type: Boolean, required: true },
  activeStatus: { type: String, required: true },
  isOnExpandedLayout: { type: Boolean, required: true },
  conversationStats: { type: Object, required: true },
  isListLoading: { type: Boolean, required: true },
});

const emit = defineEmits([
  'addFolders',
  'deleteFolders',
  'resetFilters',
  'basicFilterChange',
  'filtersModal',
]);

const { uiSettings, updateUISettings } = useUISettings();
const { t } = useI18n();
const { trocarStatus } = useStatusDaLista();

const onStatusChip = status => {
  trocarStatus(status);
  emit('basicFilterChange', status, 'status');
};

const onBasicFilterChange = (value, type) => {
  emit('basicFilterChange', value, type);
};

const hasAppliedFiltersOrActiveFolders = computed(() => {
  return props.hasAppliedFilters || props.hasActiveFolders;
});

// Escopo de contato: sai-se dele, não se edita nem se salva como pasta.
const contatoDaLista = computed(() =>
  props.hasAppliedFilters && !props.hasActiveFolders
    ? props.contactFilter
    : null
);

const allCount = computed(() => props.conversationStats?.allCount || 0);
const formattedAllCount = computed(() => formatNumber(allCount.value));

const toggleConversationLayout = () => {
  const { LAYOUT_TYPES } = wootConstants;
  const {
    conversation_display_type: conversationDisplayType = LAYOUT_TYPES.CONDENSED,
  } = uiSettings.value;
  const newViewType =
    conversationDisplayType === LAYOUT_TYPES.CONDENSED
      ? LAYOUT_TYPES.EXPANDED
      : LAYOUT_TYPES.CONDENSED;
  updateUISettings({
    conversation_display_type: newViewType,
    previously_used_conversation_display_type: newViewType,
  });
};
</script>

<template>
  <div class="flex flex-col gap-2 px-3 pb-2">
    <div class="flex h-11 items-center gap-2">
      <BotaoRecolherMenu />
      <h1
        class="min-w-0 truncate text-n-slate-12 text-base leading-6 font-semibold"
        :title="t('CHAT_LIST.TAB_HEADING')"
      >
        {{ t('CHAT_LIST.TAB_HEADING') }}
      </h1>
      <span
        v-if="contatoDaLista?.name"
        data-testid="lista-chip-contato"
        :class="CHIP_NEUTRO"
        class="min-w-0 truncate"
        :title="contatoDaLista.name"
      >
        {{ contatoDaLista.name }}
      </span>
      <span
        v-else-if="nomeDaCaixa && !hasAppliedFilters"
        data-testid="lista-chip-caixa"
        :class="CHIP_NEUTRO"
        class="min-w-0 truncate"
        :title="nomeDaCaixa"
      >
        {{ nomeDaCaixa }}
      </span>
      <span
        v-if="
          allCount > 0 && hasAppliedFiltersOrActiveFolders && !isListLoading
        "
        class="px-2 py-0.5 rounded-full font-mono font-medium bg-n-slate-9/10 text-[11px] text-n-slate-11 shrink-0"
        :title="allCount"
      >
        {{ formattedAllCount }}
      </span>
      <div class="ms-auto flex shrink-0 items-center gap-1">
        <template v-if="hasAppliedFilters && !hasActiveFolders">
          <div v-if="!contatoDaLista" class="relative">
            <NextButton
              v-tooltip.top-end="$t('FILTER.CUSTOM_VIEWS.ADD.SAVE_BUTTON')"
              :aria-label="$t('FILTER.CUSTOM_VIEWS.ADD.SAVE_BUTTON')"
              icon="i-lucide-save"
              slate
              xs
              ghost
              class="!size-7"
              @click="emit('addFolders')"
            />
            <div
              id="saveFilterTeleportTarget"
              class="absolute z-50 mt-2"
              :class="{ 'ltr:right-0 rtl:left-0': isOnExpandedLayout }"
            />
          </div>
          <NextButton
            v-tooltip.top-end="$t('FILTER.CLEAR_BUTTON_LABEL')"
            :aria-label="$t('FILTER.CLEAR_BUTTON_LABEL')"
            icon="i-lucide-circle-x"
            ruby
            ghost
            xs
            class="!size-7"
            @click="emit('resetFilters')"
          />
        </template>
        <template v-if="hasActiveFolders">
          <div class="relative">
            <NextButton
              id="toggleConversationFilterButton"
              v-tooltip.top-end="$t('FILTER.CUSTOM_VIEWS.EDIT.EDIT_BUTTON')"
              :aria-label="$t('FILTER.CUSTOM_VIEWS.EDIT.EDIT_BUTTON')"
              icon="i-lucide-pen-line"
              slate
              xs
              ghost
              class="!size-7"
              @click="emit('filtersModal')"
            />
            <div
              id="conversationFilterTeleportTarget"
              class="absolute z-50 mt-2"
              :class="{ 'ltr:right-0 rtl:left-0': isOnExpandedLayout }"
            />
          </div>
          <NextButton
            v-tooltip.top-end="$t('FILTER.CUSTOM_VIEWS.DELETE.DELETE_BUTTON')"
            :aria-label="$t('FILTER.CUSTOM_VIEWS.DELETE.DELETE_BUTTON')"
            icon="i-lucide-trash-2"
            ruby
            xs
            ghost
            class="!size-7"
            @click="emit('deleteFolders')"
          />
        </template>
        <div v-else-if="hasAppliedFilters && !contatoDaLista" class="relative">
          <NextButton
            id="toggleConversationFilterButton"
            v-tooltip.right="$t('RAMON.LISTA.FILTRO_AVANCADO')"
            :aria-label="$t('RAMON.LISTA.FILTRO_AVANCADO')"
            icon="i-lucide-list-filter"
            slate
            xs
            ghost
            class="!size-7"
            @click="emit('filtersModal')"
          />
          <div
            id="conversationFilterTeleportTarget"
            class="absolute z-50 mt-2"
            :class="{ 'ltr:right-0 rtl:left-0': isOnExpandedLayout }"
          />
        </div>
        <ConversationBasicFilter
          v-if="!contatoDaLista"
          :show-status-filter="false"
          @change-filter="onBasicFilterChange"
        />
        <NextButton
          v-tooltip.top="$t('RAMON.LISTA.TROCAR_LAYOUT')"
          :aria-label="$t('RAMON.LISTA.TROCAR_LAYOUT')"
          icon="i-lucide-layout-list"
          slate
          xs
          ghost
          class="!size-7 hidden md:inline-flex"
          @click="toggleConversationLayout"
        />
      </div>
    </div>
    <slot />
    <BuscaDaLista />
    <div
      v-if="!hasAppliedFiltersOrActiveFolders && !equipe"
      data-testid="lista-linha-chips"
      class="flex h-7 items-center gap-1.5"
    >
      <ChipsStatus
        :ativo="activeStatus"
        :contagens="conversationStats.statusCounts"
        :escritorio="escritorio"
        @trocar="onStatusChip"
      />
      <div class="relative ms-auto shrink-0">
        <NextButton
          id="toggleConversationFilterButton"
          v-tooltip.right="$t('RAMON.LISTA.FILTRO_AVANCADO')"
          :aria-label="$t('RAMON.LISTA.FILTRO_AVANCADO')"
          icon="i-lucide-list-filter"
          slate
          xs
          ghost
          class="!size-7"
          @click="emit('filtersModal')"
        />
        <div
          id="conversationFilterTeleportTarget"
          class="absolute z-50 mt-2"
          :class="{ 'ltr:right-0 rtl:left-0': isOnExpandedLayout }"
        />
      </div>
    </div>
  </div>
</template>
