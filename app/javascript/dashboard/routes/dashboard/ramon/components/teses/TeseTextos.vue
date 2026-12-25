<script setup>
// Textos da equipe desta tese (scripts, objeções, documentos, colheita), por seção.
import { ref, reactive, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import ConfirmModal from '../ConfirmModal.vue';
import { THESIS_SECTIONS as SECTIONS } from '../../helpers/sections';
import { mensagemErro } from '../../helpers/erro';
import {
  AVISO,
  CAMPO,
  CARTAO,
  SECAO,
  TEXTAREA,
  TITULO,
  TOM,
} from '../../helpers/ui';

const props = defineProps({ tese: { type: Object, required: true } });

const store = useStore();
const { t } = useI18n();

const itemsBySection = computed(() => {
  const items = props.tese.items || [];
  return SECTIONS.reduce((acc, section) => {
    acc[section] = items.filter(item => item.section === section);
    return acc;
  }, {});
});

const newItemDrafts = reactive(
  SECTIONS.reduce((acc, section) => {
    acc[section] = { title: '', content: '' };
    return acc;
  }, {})
);

const addingItem = ref('');
const addItem = async section => {
  const draft = newItemDrafts[section];
  const content = draft.content.trim();
  if (!content || addingItem.value === section) return;
  addingItem.value = section;
  try {
    await store.dispatch('theses/createItem', {
      thesisId: props.tese.id,
      section,
      title: draft.title.trim(),
      content,
    });
    draft.title = '';
    draft.content = '';
  } catch {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
  } finally {
    addingItem.value = '';
  }
};

// Rascunho local por item: o refetch pós-save (show) não pode re-sincronizar
// um campo focado no meio da digitação. flush sync = draft existe antes do render.
const itemDrafts = reactive({});
watch(
  () => props.tese.items,
  items => {
    (items || []).forEach(item => {
      if (!itemDrafts[item.id]) {
        itemDrafts[item.id] = {
          title: item.title || '',
          content: item.content || '',
        };
      }
    });
  },
  { immediate: true, flush: 'sync' }
);

const saveItem = item => {
  const draft = itemDrafts[item.id];
  if (
    draft.title === (item.title || '') &&
    draft.content === (item.content || '')
  )
    return;
  store
    .dispatch('theses/updateItem', {
      thesisId: props.tese.id,
      id: item.id,
      title: draft.title,
      content: draft.content,
    })
    .catch(() => useAlert(t('RAMON.FUNIL.SAVE_ERROR')));
};

const itemToRemove = ref(null);
const removeItem = item => {
  itemToRemove.value = item;
};
const confirmRemoveItem = () => {
  const item = itemToRemove.value;
  itemToRemove.value = null;
  // o draft só pode sumir DEPOIS do item sair do store (o template lê
  // itemDrafts[item.id] enquanto o refetch não resolve)
  store
    .dispatch('theses/deleteItem', {
      thesisId: props.tese.id,
      id: item.id,
    })
    .then(() => delete itemDrafts[item.id])
    .catch(() => useAlert(t('RAMON.FUNIL.SAVE_ERROR')));
};

// Troca o item com o vizinho da mesma seção e manda a ordem da tese inteira
// (as posições são da tese, não da seção) pelo reorder já existente.
const moveItem = (section, index, direction) => {
  const daSecao = itemsBySection.value[section];
  const vizinho = daSecao[index + direction];
  if (!vizinho) return;
  const ids = (props.tese.items || []).map(item => item.id);
  const a = ids.indexOf(daSecao[index].id);
  const b = ids.indexOf(vizinho.id);
  [ids[a], ids[b]] = [ids[b], ids[a]];
  store
    .dispatch('theses/reorderItems', {
      thesisId: props.tese.id,
      ids,
    })
    .catch(e => useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR'))));
};

const sectionUsoKey = section =>
  `RAMON.PLAYBOOKS.APARECE_EM.${section.toUpperCase()}`;

// marcador literal: dentro do template, as chaves duplas fechariam o {{ }}
const MARCADOR_NOME = '{{nome}}';

const sectionLabelKey = section =>
  `RAMON.PLAYBOOKS.SECTIONS.${section.toUpperCase()}`;
</script>

<template>
  <div class="flex flex-col gap-5">
    <p
      data-testid="playbooks-nome-hint"
      class="m-0 flex items-center gap-1.5 text-xs text-n-slate-10"
    >
      <span class="i-lucide-info size-3.5 shrink-0" />
      {{ $t('RAMON.PLAYBOOKS.NOME_HINT', { marcador: MARCADOR_NOME }) }}
    </p>

    <section
      v-for="section in SECTIONS"
      :key="section"
      class="flex flex-col gap-3 !p-4"
      :class="CARTAO"
      data-testid="playbooks-section"
    >
      <div>
        <h3 class="m-0" :class="TITULO">
          {{ $t(sectionLabelKey(section)) }}
        </h3>
        <!-- onde o item desta seção é usado (conferido no código) -->
        <p
          data-testid="playbooks-section-uso"
          class="m-0 mt-1 text-xs text-n-slate-10"
        >
          {{ $t(sectionUsoKey(section)) }}
        </p>
      </div>
      <p
        v-if="section === 'documento'"
        data-testid="playbooks-documento-aviso"
        class="m-0"
        :class="[AVISO, TOM.amber]"
      >
        {{ $t('RAMON.PLAYBOOKS.DOCUMENTO_CLIENTE') }}
      </p>

      <!-- itens separados por linha, sem caixa dentro do cartão -->
      <ul class="m-0 flex list-none flex-col divide-y divide-n-weak p-0">
        <li
          v-for="(item, itemIndex) in itemsBySection[section]"
          :key="item.id"
          data-testid="playbooks-item-row"
          class="flex flex-col gap-1.5 py-3 first:pt-0"
        >
          <div class="flex items-center gap-1">
            <input
              v-model="itemDrafts[item.id].title"
              data-testid="playbooks-item-title-input"
              class="flex-1 font-medium"
              :class="CAMPO"
              :placeholder="$t('RAMON.PLAYBOOKS.ITEM_TITLE_PLACEHOLDER')"
              @blur="saveItem(item)"
            />
            <Button
              data-testid="playbooks-item-move-up"
              xs
              ghost
              slate
              icon="i-lucide-chevron-up"
              :aria-label="$t('RAMON.PLAYBOOKS.MOVE_UP')"
              :disabled="itemIndex === 0"
              @click="moveItem(section, itemIndex, -1)"
            />
            <Button
              data-testid="playbooks-item-move-down"
              xs
              ghost
              slate
              icon="i-lucide-chevron-down"
              :aria-label="$t('RAMON.PLAYBOOKS.MOVE_DOWN')"
              :disabled="itemIndex === itemsBySection[section].length - 1"
              @click="moveItem(section, itemIndex, 1)"
            />
            <Button
              data-testid="playbooks-item-remove-item"
              xs
              ghost
              slate
              icon="i-lucide-trash-2"
              :aria-label="$t('RAMON.PLAYBOOKS.ITEM_DELETE')"
              :title="$t('RAMON.PLAYBOOKS.ITEM_DELETE')"
              @click="removeItem(item)"
            />
          </div>
          <!-- field-sizing: auto-cresce com o roteiro (fallback = rows fixo) -->
          <textarea
            v-model="itemDrafts[item.id].content"
            data-testid="playbooks-item-content-input"
            rows="2"
            class="max-h-64 min-h-16 [field-sizing:content]"
            :class="TEXTAREA"
            :placeholder="$t('RAMON.PLAYBOOKS.ITEM_CONTENT_PLACEHOLDER')"
            @blur="saveItem(item)"
          />
        </li>
        <li
          v-if="!itemsBySection[section].length"
          class="text-xs text-n-slate-10"
        >
          {{ $t('RAMON.PLAYBOOKS.ITEM_EMPTY') }}
        </li>
      </ul>

      <div class="flex gap-2" :class="SECAO">
        <input
          v-model="newItemDrafts[section].title"
          data-testid="playbooks-item-add-title"
          class="!w-40 shrink-0"
          :class="CAMPO"
          :placeholder="$t('RAMON.PLAYBOOKS.ITEM_TITLE_PLACEHOLDER')"
          @keyup.enter="addItem(section)"
        />
        <input
          v-model="newItemDrafts[section].content"
          data-testid="playbooks-item-add-content"
          class="min-w-0 flex-1"
          :class="CAMPO"
          :placeholder="$t('RAMON.PLAYBOOKS.ITEM_CONTENT_PLACEHOLDER')"
          @keyup.enter="addItem(section)"
        />
        <Button
          data-testid="playbooks-item-add"
          sm
          faded
          slate
          icon="i-lucide-plus"
          class="shrink-0"
          :label="$t('RAMON.PLAYBOOKS.ITEM_ADD')"
          :disabled="addingItem === section"
          @click="addItem(section)"
        />
      </div>
    </section>
    <ConfirmModal
      v-if="itemToRemove"
      :title="$t('RAMON.PLAYBOOKS.ITEM_DELETE_CONFIRM')"
      :confirm-label="$t('RAMON.PLAYBOOKS.ITEM_DELETE')"
      @confirm="confirmRemoveItem"
      @cancel="itemToRemove = null"
    />
  </div>
</template>
