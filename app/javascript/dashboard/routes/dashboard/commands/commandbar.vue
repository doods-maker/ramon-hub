<script setup>
import '@chatwoot/ninja-keys';
import { ref, computed, watchEffect, onMounted } from 'vue';
import { useStore } from 'dashboard/composables/store';
import { useTrack } from 'dashboard/composables';
import { useI18n } from 'vue-i18n';
import { useLocale } from 'shared/composables/useLocale';
import { useAppearanceHotKeys } from 'dashboard/composables/commands/useAppearanceHotKeys';
import { useInboxHotKeys } from 'dashboard/composables/commands/useInboxHotKeys';
import { useGoToCommandHotKeys } from 'dashboard/composables/commands/useGoToCommandHotKeys';
import { useBulkActionsHotKeys } from 'dashboard/composables/commands/useBulkActionsHotKeys';
import { useConversationHotKeys } from 'dashboard/composables/commands/useConversationHotKeys';
import { useRamonLeadHotKeys } from 'dashboard/composables/commands/useRamonLeadHotKeys';
import { useIntranetHotKeys } from 'dashboard/composables/commands/useIntranetHotKeys';
import wootConstants from 'dashboard/constants/globals';
import {
  GENERAL_EVENTS,
  SNOOZE_EVENTS,
} from 'dashboard/helper/AnalyticsHelper/events';
import { generateSnoozeSuggestions } from 'dashboard/helper/snoozeHelpers';
import { ICON_SNOOZE_CONVERSATION } from 'dashboard/helper/commandbar/icons';
import {
  CMD_SNOOZE_CONVERSATION,
  CMD_SNOOZE_NOTIFICATION,
  CMD_BULK_ACTION_SNOOZE_CONVERSATION,
} from 'dashboard/helper/commandbar/events';
import { emitter } from 'shared/helpers/mitt';
import {
  ATALHO,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const store = useStore();
const { t, tm } = useI18n();
const { resolvedLocale } = useLocale();

const ninjakeys = ref(null);

// Added selectedSnoozeType to track the selected snooze type
// So if the selected snooze type is "custom snooze" then we set selectedSnoozeType with the CMD action id
// So that we can track the selected snooze type and when we close the command bar
const selectedSnoozeType = ref(null);

const { goToAppearanceHotKeys } = useAppearanceHotKeys();
const { inboxHotKeys } = useInboxHotKeys();
const { goToCommandHotKeys } = useGoToCommandHotKeys();
const { bulkActionsHotKeys } = useBulkActionsHotKeys();
const { conversationHotKeys } = useConversationHotKeys();
const { ramonLeadHotKeys, ensureLeadsLoaded, buscarLeads } =
  useRamonLeadHotKeys();
const { intranetHotKeys } = useIntranetHotKeys();

// FORK(ramon): as quatro dicas do rodapé nativo, na mesma ordem, traduzidas.
const DICAS_RODAPE = [
  { chave: 'SELECIONAR', icones: ['i-lucide-corner-down-left size-3'] },
  {
    chave: 'NAVEGAR',
    icones: ['i-lucide-arrow-down size-3', 'i-lucide-arrow-up size-3'],
  },
  { chave: 'FECHAR', icones: [], tecla: 'TECLA_ESC' },
  { chave: 'VOLTAR', icones: ['i-lucide-delete size-3'] },
];

const SNOOZE_PARENT_IDS = [
  'snooze_conversation',
  'snooze_notification',
  'bulk_action_snooze_conversation',
];
const DYNAMIC_SNOOZE_PREFIX = 'dynamic_snooze_';

const CUSTOM_SNOOZE = wootConstants.SNOOZE_OPTIONS.UNTIL_CUSTOM_TIME;

const dynamicSnoozeActions = ref([]);
const currentCommandRoot = ref(null);

const placeholder = computed(() =>
  SNOOZE_PARENT_IDS.includes(currentCommandRoot.value)
    ? t('COMMAND_BAR.SNOOZE_PLACEHOLDER')
    : t('COMMAND_BAR.SEARCH_PLACEHOLDER')
);

const SNOOZE_PRESET_IDS = new Set(Object.values(wootConstants.SNOOZE_OPTIONS));

const hotKeys = computed(() => {
  const allActions = [
    ...dynamicSnoozeActions.value,
    ...inboxHotKeys.value,
    ...intranetHotKeys.value,
    ...goToCommandHotKeys.value,
    ...goToAppearanceHotKeys.value,
    ...bulkActionsHotKeys.value,
    ...conversationHotKeys.value,
    ...ramonLeadHotKeys.value,
  ];
  // When dynamic NLP snooze suggestions exist, hide all preset snooze actions to avoid duplication
  if (!dynamicSnoozeActions.value.length) return allActions;
  return allActions.filter(
    a => !SNOOZE_PRESET_IDS.has(a.id) || !SNOOZE_PARENT_IDS.includes(a.parent)
  );
});

const setCommandBarData = () => {
  ninjakeys.value.data = hotKeys.value;
};

const SNOOZE_EVENT_MAP = {
  snooze_conversation: CMD_SNOOZE_CONVERSATION,
  snooze_notification: CMD_SNOOZE_NOTIFICATION,
  bulk_action_snooze_conversation: CMD_BULK_ACTION_SNOOZE_CONVERSATION,
};

const SNOOZE_SECTION_MAP = {
  snooze_conversation: 'COMMAND_BAR.SECTIONS.SNOOZE_CONVERSATION',
  snooze_notification: 'COMMAND_BAR.SECTIONS.SNOOZE_NOTIFICATION',
  bulk_action_snooze_conversation: 'COMMAND_BAR.SECTIONS.BULK_ACTIONS',
};

const snoozeTranslations = computed(() => {
  const raw = tm('SNOOZE_PARSER');
  if (!raw || typeof raw !== 'object') return {};
  return JSON.parse(JSON.stringify(raw));
});

const buildDynamicSnoozeActions = (search, parentId) => {
  const suggestions = generateSnoozeSuggestions(search, new Date(), {
    translations: snoozeTranslations.value,
    locale: resolvedLocale.value,
  });
  if (!suggestions.length) return [];

  const busEvent = SNOOZE_EVENT_MAP[parentId];
  const section = t(SNOOZE_SECTION_MAP[parentId]);

  return suggestions.map((parsed, index) => ({
    id: `${DYNAMIC_SNOOZE_PREFIX}${index}`,
    title:
      parsed.label !== parsed.formattedDate
        ? `${parsed.label} - ${parsed.formattedDate}`
        : parsed.formattedDate,
    parent: parentId,
    section,
    icon: ICON_SNOOZE_CONVERSATION,
    keywords: search,
    handler: () => {
      emitter.emit(busEvent, parsed.resolve());
      useTrack(SNOOZE_EVENTS.NLP_SNOOZE_APPLIED, { label: parsed.label });
    },
  }));
};

const resetSnoozeState = () => {
  currentCommandRoot.value = null;
  dynamicSnoozeActions.value = [];
  buscarLeads('');
};

const patchNinjaKeysOpenClose = el => {
  if (!el || typeof el.open !== 'function' || typeof el.close !== 'function') {
    return;
  }

  const originalOpen = el.open.bind(el);
  const originalClose = el.close.bind(el);

  el.open = (...args) => {
    const [options = {}] = args;
    currentCommandRoot.value = options.parent || null;
    dynamicSnoozeActions.value = [];
    ensureLeadsLoaded();
    return originalOpen(...args);
  };

  el.close = (...args) => {
    resetSnoozeState();
    return originalClose(...args);
  };
};

const onSelected = item => {
  const {
    detail: {
      action: { title = null, section = null, id = null, children = null } = {},
    } = {},
  } = item;

  selectedSnoozeType.value = id === CUSTOM_SNOOZE ? id : null;

  if (Array.isArray(children) && children.length) {
    currentCommandRoot.value = id;
  }

  useTrack(GENERAL_EVENTS.COMMAND_BAR, { section, action: title });
  setCommandBarData();
};

const onCommandBarChange = item => {
  const { detail: { search = '', actions = [] } = {} } = item;
  const normalizedSearch = search.trim();

  if (actions.length > 0) {
    const uniqueParents = [
      ...new Set(actions.map(action => action.parent).filter(Boolean)),
    ];
    if (uniqueParents.length === 1) {
      currentCommandRoot.value = uniqueParents[0];
    } else {
      currentCommandRoot.value = null;
    }
  }

  // FU-07: busca de lead no servidor só na raiz (dentro das ações de um lead,
  // trocar a lista tiraria o próprio lead do palette).
  if (!currentCommandRoot.value) buscarLeads(normalizedSearch);

  if (
    !normalizedSearch ||
    !SNOOZE_PARENT_IDS.includes(currentCommandRoot.value || '')
  ) {
    dynamicSnoozeActions.value = [];
    return;
  }

  dynamicSnoozeActions.value = buildDynamicSnoozeActions(
    normalizedSearch,
    currentCommandRoot.value
  );
};

const onClosed = () => {
  if (selectedSnoozeType.value !== CUSTOM_SNOOZE) {
    store.dispatch('setContextMenuChatId', null);
  }
  resetSnoozeState();
};

watchEffect(() => {
  if (ninjakeys.value) {
    ninjakeys.value.data = hotKeys.value;
  }
});

onMounted(() => {
  setCommandBarData();
  patchNinjaKeysOpenClose(ninjakeys.value);
});
</script>

<!-- eslint-disable vue/attribute-hyphenation -->
<template>
  <ninja-keys
    ref="ninjakeys"
    noAutoLoadMdIcons
    hideBreadcrumbs
    :placeholder="placeholder"
    @change="onCommandBarChange"
    @selected="onSelected"
    @closed="onClosed"
  >
    <!-- FORK(ramon): o rodapé nativo é fixo em inglês; o slot "footer" do ninja-keys aceita o nosso -->
    <!-- slot de custom element (ninja-keys), não de componente Vue -->
    <!-- eslint-disable vue/no-deprecated-slot-attribute -->
    <div
      slot="footer"
      class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-n-weak px-4 py-2 text-n-slate-11"
      :class="TEXTO_META"
    >
      <span
        v-for="dica in DICAS_RODAPE"
        :key="dica.chave"
        class="flex items-center gap-1.5"
      >
        <kbd class="inline-flex items-center gap-0.5" :class="ATALHO">
          <span v-for="icone in dica.icones" :key="icone" :class="icone" />
          <template v-if="dica.tecla">
            {{ t(`RAMON.CTRL_K.RODAPE.${dica.tecla}`) }}
          </template>
        </kbd>
        {{ t(`RAMON.CTRL_K.RODAPE.${dica.chave}`) }}
      </span>
    </div>
    <!-- eslint-enable vue/no-deprecated-slot-attribute -->
  </ninja-keys>
</template>

<style lang="scss">
// FORK-PONTO: paleta nos tokens do hub (GL-04 / Astryx 7.7): Geist, janela um
// degrau acima do fundo (#fff / #222), selecionado = n-sunken, sem filete
// azul; os tokens já trocam com o tema, então não há bloco claro/escuro.
ninja-keys {
  --ninja-font-family: 'Geist', sans-serif;
  --ninja-accent-color: rgb(var(--blue-9));
  --ninja-modal-background: rgb(var(--solid-2));
  --ninja-footer-background: rgb(var(--solid-2));
  --ninja-secondary-background-color: rgb(var(--border-weak));
  --ninja-selected-background: rgb(var(--ramon-sunken));
  --ninja-text-color: rgb(var(--slate-12));
  --ninja-selected-text-color: rgb(var(--slate-12));
  --ninja-secondary-text-color: rgb(var(--slate-11));
  --ninja-group-text-color: rgb(var(--slate-11));
  --ninja-icon-color: rgb(var(--slate-11));
  --ninja-placeholder-color: rgb(var(--slate-11));
  z-index: 9999;
}

ninja-keys::part(ninja-selected) {
  border-left-color: transparent;
}

body.dark ninja-keys {
  --ninja-overflow-background: rgba(0, 0, 0, 0.6);
}
</style>
