<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import Button from 'dashboard/components-next/button/Button.vue';
import { CARTAO, TITULO, CHIP, TOM } from '../../helpers/ui';
import { preencherScript } from '../../helpers/scripts';

const props = defineProps({
  lead: { type: Object, default: null },
  // na conversa há editor: o roteiro vai direto para ele (CV-08)
  inConversation: { type: Boolean, default: false },
});
defineOptions({ name: 'LeadPlaybook' });

const { t } = useI18n();
const store = useStore();
const theses = useMapGetter('theses/getTheses');
const stages = useMapGetter('leadConfig/getStages');

// seções que aparecem no painel de consulta durante a conversa (colheita
// fica de fora: é o checklist que a IA preenche depois da reunião)
const SECTIONS = [
  'abertura',
  'qualificacao',
  'apresentacao',
  'roteiro',
  'objecao',
  'documento',
];

// etapa (label fixo do seed — renomear a etapa não muda o label) → seção
// destacada "nesta etapa". Etapa custom sem match: nenhum destaque.
const STAGE_SECTION = {
  'fase-novo': 'qualificacao',
  'fase-qualificacao': 'qualificacao',
  'fase-negociacao': 'objecao',
  'fase-ultima-chance': 'objecao',
  'fase-fechado': 'documento',
  'fase-documentos': 'documento',
};

const thesis = computed(() =>
  theses.value.find(x => x.id === props.lead?.thesis_id)
);

const currentStageLabel = computed(
  () =>
    (stages.value || []).find(s => s.id === props.lead?.lead_stage_id)?.label
);

const highlightedSection = computed(
  () => STAGE_SECTION[currentStageLabel.value] || null
);

const loadFailed = ref(false);
const ensureItems = async () => {
  const thesisId = props.lead?.thesis_id;
  if (!thesisId) return;
  loadFailed.value = false;
  const current = theses.value.find(x => x.id === thesisId);
  if (!current || !current.items) {
    try {
      await store.dispatch('theses/show', thesisId);
    } catch (e) {
      loadFailed.value = true;
    }
  }
};
watch(() => props.lead?.thesis_id, ensureItems, { immediate: true });

// itens ainda não carregados (undefined) e sem falha = carregando
const itemsLoading = computed(
  () => !Array.isArray(thesis.value?.items) && !loadFailed.value
);

const sections = computed(() => {
  const items = thesis.value?.items || [];
  const groups = SECTIONS.map(section => ({
    section,
    items: items.filter(item => item.section === section),
    highlighted: section === highlightedSection.value,
  })).filter(group => group.items.length);
  // a seção da etapa atual vai para o topo, expandida com o selo "nesta etapa"
  return [...groups].sort(
    (a, b) => Number(b.highlighted) - Number(a.highlighted)
  );
});

// O texto já sai com o primeiro nome do lead, na tela, no editor e ao copiar.
const texto = item => preencherScript(item.content, props.lead);
// Só põe no editor; nada é enviado — quem envia é a pessoa.
const usarNoEditor = item =>
  emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, texto(item));

const copiedId = ref(null);
const copy = async item => {
  try {
    await copyTextToClipboard(texto(item));
  } catch (e) {
    useAlert(t('RAMON.DOCS.COPY_FAILED'));
    return;
  }
  copiedId.value = item.id;
  setTimeout(() => {
    if (copiedId.value === item.id) copiedId.value = null;
  }, 1500);
};

const sectionLabelKey = section =>
  `RAMON.PLAYBOOK.SECTIONS.${section.toUpperCase()}`;
</script>

<template>
  <div class="flex flex-col gap-4 p-1" data-testid="lead-playbook">
    <p
      v-if="!lead?.thesis_id"
      class="text-sm text-n-slate-10"
      data-testid="playbook-empty"
    >
      {{ $t('RAMON.PLAYBOOK.EMPTY') }}
    </p>
    <p
      v-else-if="itemsLoading"
      class="text-sm text-n-slate-10"
      data-testid="playbook-loading"
    >
      {{ $t('RAMON.PLAYBOOK.LOADING') }}
    </p>
    <div
      v-else-if="loadFailed"
      class="flex items-center gap-2"
      data-testid="playbook-error"
    >
      <p class="text-sm text-n-slate-10">
        {{ $t('RAMON.PLAYBOOK.LOAD_ERROR') }}
      </p>
      <Button
        link
        xs
        :label="$t('RAMON.LEAD_PANEL.RETRY')"
        @click="ensureItems"
      />
    </div>
    <p
      v-else-if="!sections.length"
      class="text-sm text-n-slate-10"
      data-testid="playbook-no-items"
    >
      {{ $t('RAMON.PLAYBOOK.NO_ITEMS') }}
    </p>
    <template v-else>
      <div
        v-for="group in sections"
        :key="group.section"
        class="flex flex-col gap-2"
        data-testid="playbook-section"
      >
        <span class="flex items-center gap-2">
          <span :class="TITULO">
            {{ $t(sectionLabelKey(group.section)) }}
          </span>
          <span
            v-if="group.highlighted"
            data-testid="playbook-stage-badge"
            :class="[CHIP, TOM.blue]"
          >
            {{ $t('RAMON.PLAYBOOK.THIS_STAGE') }}
          </span>
        </span>
        <div
          v-for="item in group.items"
          :key="item.id"
          data-testid="playbook-item"
          class="flex flex-col gap-1"
          :class="CARTAO"
        >
          <div class="flex items-start justify-between gap-2">
            <strong v-if="item.title" class="text-sm text-n-slate-12">{{
              item.title
            }}</strong>
            <Button
              v-if="inConversation"
              data-testid="playbook-usar-editor"
              sm
              faded
              class="shrink-0 ms-auto"
              icon="i-lucide-corner-down-left"
              :label="$t('RAMON.LEAD_PANEL.NOTES.USE_IN_EDITOR')"
              @click="usarNoEditor(item)"
            />
            <Button
              data-testid="playbook-copy"
              sm
              faded
              slate
              class="shrink-0"
              :class="{ 'ms-auto': !inConversation }"
              :icon="copiedId === item.id ? 'i-lucide-check' : 'i-lucide-copy'"
              :label="
                copiedId === item.id
                  ? $t('RAMON.PLAYBOOK.COPIED')
                  : $t('RAMON.PLAYBOOK.COPY')
              "
              @click="copy(item)"
            />
          </div>
          <p class="text-sm whitespace-pre-wrap text-n-slate-12">
            {{ texto(item) }}
          </p>
        </div>
      </div>
    </template>
  </div>
</template>
