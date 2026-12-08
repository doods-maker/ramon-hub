<script setup>
// Quadros salvos (mock 2a): as antigas Smart Views promovidas a entidade
// nomeada com cor + estado (filtros, colunas colapsadas, visualização,
// agrupamento), em ui_settings.ramon_lead_boards. O legado ramon_lead_views
// é convertido UMA vez na leitura e persistido no formato novo.
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import { BOARD_PALETTE, legacyToBoards } from '../../helpers/leadBoards';
import {
  ABA_QUADRO,
  ABA_QUADRO_ATIVA,
  ABA_QUADRO_INATIVA,
  DIVISOR_MENU,
  FOCO_ANEL,
  ITEM_POP,
  MENU_FLUTUANTE,
  TITULO_MENU,
} from '../../helpers/ui';
import Button from 'dashboard/components-next/button/Button.vue';
import NamePromptModal from '../NamePromptModal.vue';
import ConfirmModal from '../ConfirmModal.vue';

const props = defineProps({
  view: { type: String, default: 'columns' },
  groupBy: { type: String, default: 'thesis' },
});
const emit = defineEmits(['apply']);
// Quadro ativo (objeto ou null = Todos): o pai lê; se ele puser null com um
// quadro ativo, voltamos para "Todos".
const quadro = defineModel('quadro', { type: Object, default: null });

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
const { uiSettings, updateUISettings } = useUISettings();

const ACTIVE_KEY = 'ramon_lead_board_active';
const COLLAPSED_KEY = 'ramon_kanban_collapsed';

const boards = computed(() => uiSettings.value?.ramon_lead_boards ?? []);
const currentFilters = computed(() => getters['leads/getFilters']?.value ?? {});

// Conversão do legado: roda uma única vez quando os ui_settings chegam com
// ramon_lead_views mas ainda sem ramon_lead_boards.
const migrated = ref(false);
// getter (não o ref cru): funciona igual com o ref real e com stubs de teste.
watch(
  () => uiSettings.value,
  settings => {
    if (migrated.value || !settings) return;
    const legacy = settings.ramon_lead_views;
    if (settings.ramon_lead_boards === undefined && legacy?.length) {
      migrated.value = true;
      updateUISettings({ ramon_lead_boards: legacyToBoards(legacy) });
    }
  },
  { immediate: true }
);

const readActiveId = () => {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null');
  } catch (e) {
    return null;
  }
};
const activeBoardId = ref(readActiveId());
const persistActive = id => {
  try {
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(id));
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
};

const activeBoard = computed(
  () => boards.value.find(board => board.id === activeBoardId.value) || null
);

const open = ref(false);
const close = () => {
  open.value = false;
};

const readCollapsed = () => {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '[]');
  } catch (e) {
    return [];
  }
};
const writeCollapsed = ids => {
  try {
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify(ids || []));
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
};

const applyBoard = board => {
  close();
  activeBoardId.value = board?.id ?? null;
  persistActive(activeBoardId.value);
  if (board) writeCollapsed(board.collapsed || []);
  store.dispatch('leads/setFilters', {
    ...EMPTY_FILTERS,
    ...(board?.filters || {}),
  });
  emit('apply', board);
};

// Lido do localStorage na montagem e a cada aplicação/renomeio.
watch(
  activeBoard,
  board => {
    quadro.value = board;
  },
  { immediate: true }
);
watch(quadro, value => {
  if (value === null && activeBoardId.value !== null) applyBoard(null);
});

// "Salvar no quadro": aparece quando os filtros atuais divergem do snapshot
// do quadro ativo — normaliza falsy pra null pra não acusar '' vs null.
const FILTER_KEYS = Object.keys(EMPTY_FILTERS);
const normalized = filters =>
  FILTER_KEYS.map(key => (filters?.[key] ? String(filters[key]) : null)).join(
    '|'
  );
const isDirty = computed(
  () =>
    !!activeBoard.value &&
    normalized(currentFilters.value) !== normalized(activeBoard.value.filters)
);

const persistBoards = next => updateUISettings({ ramon_lead_boards: next });

const saveToActiveBoard = () => {
  const next = boards.value.map(board =>
    board.id === activeBoardId.value
      ? {
          ...board,
          filters: { ...currentFilters.value },
          collapsed: readCollapsed(),
          view: props.view,
          groupBy: props.groupBy,
        }
      : board
  );
  persistBoards(next);
};

const newModalOpen = ref(false);
const confirmNewBoard = name => {
  newModalOpen.value = false;
  const board = {
    id: Date.now(),
    name,
    color: BOARD_PALETTE[boards.value.length % BOARD_PALETTE.length],
    filters: { ...currentFilters.value },
    collapsed: readCollapsed(),
    view: props.view,
    groupBy: props.groupBy,
  };
  persistBoards([...boards.value, board]);
  activeBoardId.value = board.id;
  persistActive(board.id);
  emit('apply', board);
};

const boardToRename = ref(null);
const confirmRename = name => {
  const next = boards.value.map(board =>
    board.id === boardToRename.value.id ? { ...board, name } : board
  );
  persistBoards(next);
  boardToRename.value = null;
};

const boardToRemove = ref(null);
const confirmRemove = () => {
  const removedId = boardToRemove.value.id;
  persistBoards(boards.value.filter(board => board.id !== removedId));
  boardToRemove.value = null;
  if (activeBoardId.value === removedId) applyBoard(null);
};
</script>

<template>
  <div
    v-on-click-outside="close"
    class="relative flex items-center gap-1 min-w-0"
    data-testid="saved-views"
  >
    <!-- abas roláveis; o ⋯ e o menu ficam fora (overflow cortaria o menu). -m-1 p-1: o anel de foco não é cortado -->
    <div class="flex items-center gap-1 min-w-0 overflow-x-auto -m-1 p-1">
      <button
        type="button"
        data-testid="board-item-all"
        :aria-pressed="!activeBoard"
        :class="[
          ABA_QUADRO,
          activeBoard ? ABA_QUADRO_INATIVA : ABA_QUADRO_ATIVA,
        ]"
        @click="applyBoard(null)"
      >
        {{ $t('RAMON.FUNIL.BOARDS.TODOS') }}
      </button>
      <button
        v-for="board in boards"
        :key="board.id"
        type="button"
        data-testid="board-item"
        :aria-pressed="board.id === activeBoardId"
        :class="[
          ABA_QUADRO,
          board.id === activeBoardId ? ABA_QUADRO_ATIVA : ABA_QUADRO_INATIVA,
        ]"
        @click="applyBoard(board)"
      >
        {{ board.name }}
      </button>
    </div>
    <button
      type="button"
      data-testid="board-dropdown-toggle"
      class="grid size-7 shrink-0 place-items-center rounded-lg text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12"
      :class="FOCO_ANEL"
      :aria-expanded="open"
      :aria-label="$t('RAMON.FUNIL.BOARDS.TITLE')"
      :title="$t('RAMON.FUNIL.BOARDS.TITLE')"
      @click="open = !open"
    >
      <span class="i-lucide-ellipsis size-4" />
    </button>
    <div
      v-show="open"
      data-testid="board-dropdown"
      class="absolute top-full start-0 mt-1 w-72"
      :class="MENU_FLUTUANTE"
    >
      <p :class="TITULO_MENU">{{ $t('RAMON.FUNIL.BOARDS.TITLE') }}</p>
      <button
        v-if="isDirty"
        data-testid="board-save-current"
        :class="ITEM_POP"
        @click="
          saveToActiveBoard();
          close();
        "
      >
        {{ $t('RAMON.FUNIL.BOARDS.SAVE_TO_BOARD') }}
      </button>
      <div
        v-for="board in boards"
        :key="board.id"
        class="flex items-center gap-1 pe-1"
      >
        <span class="flex-1 truncate px-2 text-[13px] text-n-slate-11">
          {{ board.name }}
        </span>
        <Button
          data-testid="board-rename"
          xs
          ghost
          slate
          icon="i-lucide-pencil"
          :aria-label="$t('RAMON.FUNIL.BOARDS.RENAME')"
          :title="$t('RAMON.FUNIL.BOARDS.RENAME')"
          @click="
            boardToRename = board;
            close();
          "
        />
        <Button
          data-testid="board-remove"
          xs
          ghost
          ruby
          icon="i-lucide-trash-2"
          :aria-label="$t('RAMON.FUNIL.BOARDS.DELETE')"
          :title="$t('RAMON.FUNIL.BOARDS.DELETE')"
          @click="
            boardToRemove = board;
            close();
          "
        />
      </div>
      <div v-if="boards.length" :class="DIVISOR_MENU" />
      <button
        data-testid="board-new"
        :class="ITEM_POP"
        @click="
          newModalOpen = true;
          close();
        "
      >
        <span class="i-lucide-plus size-4 shrink-0 self-center" />
        {{ $t('RAMON.FUNIL.BOARDS.NEW') }}
      </button>
    </div>
    <NamePromptModal
      v-if="newModalOpen"
      :title="t('RAMON.FUNIL.BOARDS.NEW_PROMPT')"
      :placeholder="t('RAMON.FUNIL.BOARDS.NEW_PROMPT')"
      :confirm-label="t('RAMON.FUNIL.BOARDS.CREATE')"
      @confirm="confirmNewBoard"
      @cancel="newModalOpen = false"
    />
    <NamePromptModal
      v-if="boardToRename"
      :title="t('RAMON.FUNIL.BOARDS.RENAME_PROMPT')"
      :placeholder="boardToRename.name"
      :confirm-label="t('RAMON.FUNIL.BOARDS.RENAME')"
      @confirm="confirmRename"
      @cancel="boardToRename = null"
    />
    <ConfirmModal
      v-if="boardToRemove"
      :title="t('RAMON.FUNIL.BOARDS.DELETE_CONFIRM')"
      :confirm-label="t('RAMON.FUNIL.BOARDS.DELETE')"
      @confirm="confirmRemove"
      @cancel="boardToRemove = null"
    />
  </div>
</template>
