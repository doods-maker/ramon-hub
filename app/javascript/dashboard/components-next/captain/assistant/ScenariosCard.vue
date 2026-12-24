<script setup>
import { computed, reactive, ref, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToggle, useElementSize } from '@vueuse/core';
import { useVuelidate } from '@vuelidate/core';
import { required, minLength } from '@vuelidate/validators';
import { useMessageFormatter } from 'shared/composables/useMessageFormatter';
import Input from 'dashboard/components-next/input/Input.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import TextArea from 'dashboard/components-next/textarea/TextArea.vue';
import Editor from 'dashboard/components-next/Editor/Editor.vue';
import CardLayout from 'dashboard/components-next/CardLayout.vue';
import Checkbox from 'dashboard/components-next/checkbox/Checkbox.vue';
import Icon from 'dashboard/components-next/icon/Icon.vue';
import Switch from 'dashboard/components-next/switch/Switch.vue';
import { useMapGetter } from 'dashboard/composables/store';
import { CHIP, TOM } from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { ferramentaInfo } from 'dashboard/routes/dashboard/ramon/helpers/ferramentas';
import ScenarioToolSuggestions from './ScenarioToolSuggestions.vue';
import { useScenarioToolSuggestions } from './useScenarioToolSuggestions';

const props = defineProps({
  id: {
    type: Number,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  instruction: {
    type: String,
    required: true,
  },
  tools: {
    type: Array,
    default: () => [],
  },
  enabled: {
    type: Boolean,
    default: true,
  },
  isUpdating: {
    type: Boolean,
    default: false,
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  isSelected: {
    type: Boolean,
    default: false,
  },
  // ramon: quem pode ligar/desligar (I-SK4) e "editada na tela" (I-SK5)
  edited: { type: Boolean, default: false },
  podeLigar: { type: Boolean, default: false },
  // ramon (A5): fala de exemplo (I-SK6), papéis = nomes de time (I-X5), uso em 30 dias (I-SK7; null = não veio)
  exemplo: { type: String, default: '' },
  papeis: { type: Array, default: () => [] },
  usoMes: { type: Number, default: null },
});

const emit = defineEmits([
  'select',
  'hover',
  'delete',
  'update',
  'toggle',
  'testar',
]);

const { t } = useI18n();
const { formatMessage } = useMessageFormatter();

// Catálogo vem de captainTools/getTools (a página de Skills busca no onMounted).
// tools chega null quando a instrução não cita ferramenta.
const catalogo = useMapGetter('captainTools/getRecords');
const ferramentas = computed(() =>
  (props.tools || []).map(id => ferramentaInfo(id, catalogo.value))
);

const usoTexto = computed(() =>
  props.usoMes
    ? t('INTEL.SKILLS.USO_30D', { n: props.usoMes })
    : t('INTEL.SKILLS.SEM_USO_30D')
);

const modelValue = computed({
  get: () => props.isSelected,
  set: () => emit('select', props.id),
});

const enabledState = computed({
  get: () => props.enabled,
  set: enabled => emit('toggle', { id: props.id, enabled }),
});

const state = reactive({
  id: '',
  title: '',
  description: '',
  instruction: '',
  exemplo: '',
  papeis: [],
});

const timesGetter = useMapGetter('teams/getTeams');
const times = computed(() => timesGetter.value || []);
const marcarPapel = (nome, marcado) => {
  state.papeis = marcado
    ? [...state.papeis, nome]
    : state.papeis.filter(papel => papel !== nome);
};
const {
  suggestions,
  isChecking,
  linkMissingTools,
  keepSuggestion,
  keepAllSuggestions,
  removeSuggestion,
  resetSuggestions,
} = useScenarioToolSuggestions(toRef(state, 'instruction'));

const instructionContentRef = ref();

const [isEditing, toggleEditing] = useToggle();
const [isInstructionExpanded, toggleInstructionExpanded] = useToggle();

const { height: contentHeight } = useElementSize(instructionContentRef);
const needsOverlay = computed(() => contentHeight.value > 160);

const startEdit = () => {
  Object.assign(state, {
    id: props.id,
    title: props.title,
    description: props.description,
    instruction: props.instruction,
    tools: props.tools,
    exemplo: props.exemplo || '',
    papeis: [...props.papeis],
  });
  resetSuggestions();
  toggleEditing(true);
};

const rules = {
  title: { required, minLength: minLength(1) },
  description: { required },
  instruction: { required },
};

const v$ = useVuelidate(rules, state);

const titleError = computed(() =>
  v$.value.title.$error
    ? t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.TITLE.ERROR')
    : ''
);

const descriptionError = computed(() =>
  v$.value.description.$error
    ? t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.DESCRIPTION.ERROR')
    : ''
);

const onClickUpdate = async () => {
  v$.value.$touch();
  if (v$.value.$invalid) return;
  if (await linkMissingTools()) return;
  emit('update', { ...state });
  toggleEditing(false);
};

const onClickCancel = () => {
  resetSuggestions();
  toggleEditing(false);
};

const instructionError = computed(() =>
  v$.value.instruction.$error
    ? t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.INSTRUCTION.ERROR')
    : ''
);

const LINK_INSTRUCTION_CLASS =
  '[&_a[href^="tool://"]]:text-n-blue-11 [&_a:not([href^="tool://"])]:text-n-slate-12 [&_a]:pointer-events-none [&_a]:cursor-default';
</script>

<template>
  <CardLayout
    selectable
    class="relative [&>div]:!py-4"
    :class="{
      '[&>div]:ltr:!pr-4 [&>div]:rtl:!pl-4': !isEditing,
      '[&>div]:ltr:!pr-10 [&>div]:rtl:!pl-10': isEditing,
    }"
    layout="row"
    @mouseenter="emit('hover', true)"
    @mouseleave="emit('hover', false)"
  >
    <div
      v-show="selectable && !isEditing"
      class="absolute top-[1.125rem] ltr:left-3 rtl:right-3"
    >
      <Checkbox v-model="modelValue" />
    </div>

    <div v-if="!isEditing" class="flex flex-col w-full">
      <div class="flex items-start justify-between w-full gap-2">
        <div class="flex flex-col items-start">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm text-n-slate-12 font-medium">{{ title }}</span>
            <span
              v-if="edited"
              data-testid="skill-editada"
              :class="[CHIP, TOM.slate]"
              :title="t('INTEL.SKILLS.EDITADA_AJUDA')"
            >
              {{ t('INTEL.SKILLS.EDITADA') }}
            </span>
          </div>
          <span class="text-sm text-n-slate-11 mt-2">
            {{ description }}
          </span>
          <div class="flex flex-wrap items-center gap-1.5 mt-2">
            <span
              v-for="papel in papeis"
              :key="papel"
              data-testid="skill-papel"
              :class="[CHIP, TOM.slate]"
            >
              {{ papel }}
            </span>
            <span
              v-if="usoMes !== null"
              data-testid="skill-uso"
              :class="[CHIP, usoMes ? TOM.blue : TOM.slate]"
              :title="t('INTEL.SKILLS.USO_AJUDA')"
            >
              {{ usoTexto }}
            </span>
            <button
              v-if="exemplo && enabled"
              type="button"
              data-testid="skill-testar"
              class="hover:brightness-110"
              :class="[CHIP, TOM.blue]"
              :title="exemplo"
              @click="emit('testar')"
            >
              <span class="i-lucide-flask-conical size-3" />
              {{ t('INTEL.SKILLS.TESTAR') }}
            </button>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <Switch
            v-if="podeLigar"
            v-model="enabledState"
            data-testid="skill-chave"
            :disabled="isUpdating"
            :aria-label="
              t('CAPTAIN.ASSISTANTS.SCENARIOS.STATUS.TOGGLE', { title })
            "
            :title="t('INTEL.SKILLS.LIGAR')"
            :class="{ 'opacity-50 cursor-not-allowed': isUpdating }"
          />
          <span v-if="podeLigar" class="w-px h-4 bg-n-weak" />
          <Button
            v-tooltip.top="$t('RAMON.BOTAO_ICONE.EDITAR_SKILL')"
            :aria-label="$t('RAMON.BOTAO_ICONE.EDITAR_SKILL')"
            icon="i-lucide-pen"
            slate
            xs
            ghost
            @click="startEdit"
          />
          <span class="w-px h-4 bg-n-weak" />
          <Button
            v-tooltip.top="$t('RAMON.BOTAO_ICONE.EXCLUIR_SKILL')"
            :aria-label="$t('RAMON.BOTAO_ICONE.EXCLUIR_SKILL')"
            icon="i-lucide-trash"
            slate
            xs
            ghost
            @click="emit('delete', id)"
          />
        </div>
      </div>

      <div
        class="relative overflow-hidden transition-all duration-300 ease-in-out group/expandable"
        :class="{ 'cursor-pointer': needsOverlay }"
        :style="{
          maxHeight: isInstructionExpanded ? `${contentHeight}px` : '10rem',
        }"
        @click="needsOverlay ? toggleInstructionExpanded() : null"
      >
        <div ref="instructionContentRef">
          <p
            v-dompurify-html:toolLinks="formatMessage(instruction, false)"
            class="text-sm text-n-slate-12 py-4 mb-0 prose prose-bubble min-w-0 break-words max-w-none"
            :class="LINK_INSTRUCTION_CLASS"
          />
        </div>

        <div
          class="absolute bottom-0 w-full flex items-end justify-center text-xs text-n-slate-11 bg-gradient-to-t h-40 from-n-solid-2 via-n-solid-2 via-10% to-transparent transition-all duration-500 ease-in-out px-2 py-1 rounded pointer-events-none"
          :class="{
            'visible opacity-100': !isInstructionExpanded,
            'invisible opacity-0': isInstructionExpanded || !needsOverlay,
          }"
        >
          <Icon
            icon="i-lucide-chevron-down"
            class="text-n-slate-7 mb-4 size-4 group-hover/expandable:text-n-slate-11 transition-colors duration-200"
          />
        </div>
      </div>
      <div
        v-if="ferramentas.length"
        class="flex flex-wrap items-center gap-1.5 mb-1"
      >
        <span class="text-sm text-n-slate-11 font-medium">
          {{ t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.SUGGESTED.TOOLS_USED') }}
        </span>
        <span
          v-for="ferramenta in ferramentas"
          :key="ferramenta.id"
          data-testid="skill-ferramenta"
          :class="[CHIP, ferramenta.tom]"
          :title="
            ferramenta.nivel ? t(`CAPTAIN_RAMON.NIVEL.${ferramenta.nivel}`) : ''
          "
        >
          {{ ferramenta.title }}
        </span>
      </div>
    </div>
    <div v-else class="overflow-hidden flex flex-col gap-4 w-full">
      <Input
        v-model="state.title"
        :label="t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.TITLE.LABEL')"
        :placeholder="
          t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.TITLE.PLACEHOLDER')
        "
        :message="titleError"
        :message-type="titleError ? 'error' : 'info'"
      />

      <TextArea
        v-model="state.description"
        :max-length="500"
        :label="
          t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.DESCRIPTION.LABEL')
        "
        :placeholder="
          t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.DESCRIPTION.PLACEHOLDER')
        "
        :message="descriptionError"
        :message-type="descriptionError ? 'error' : 'info'"
        show-character-count
      />
      <Editor
        v-model="state.instruction"
        :label="
          t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.INSTRUCTION.LABEL')
        "
        :placeholder="
          t('CAPTAIN.ASSISTANTS.SCENARIOS.ADD.NEW.FORM.INSTRUCTION.PLACEHOLDER')
        "
        :message="instructionError"
        :message-type="instructionError ? 'error' : 'info'"
        :show-character-count="false"
        enable-captain-tools
      />
      <ScenarioToolSuggestions
        v-if="suggestions.length"
        :suggestions="suggestions"
        @keep="keepSuggestion"
        @keep-all="keepAllSuggestions"
        @remove="removeSuggestion"
      />
      <Input
        v-model="state.exemplo"
        :label="t('INTEL.SKILLS.EXEMPLO_LABEL')"
        :placeholder="t('INTEL.SKILLS.EXEMPLO_PLACEHOLDER')"
      />
      <fieldset v-if="times.length" class="flex flex-col gap-1.5">
        <legend class="mb-1 text-sm text-n-slate-12">
          {{ t('INTEL.SKILLS.PAPEIS_LABEL') }}
        </legend>
        <label
          v-for="time in times"
          :key="time.id"
          class="flex items-center gap-2 text-sm text-n-slate-11"
        >
          <Checkbox
            :model-value="state.papeis.includes(time.name)"
            @update:model-value="marcado => marcarPapel(time.name, marcado)"
          />
          {{ time.name }}
        </label>
      </fieldset>
      <div class="flex items-center gap-3">
        <Button
          faded
          slate
          sm
          :label="t('CAPTAIN.ASSISTANTS.SCENARIOS.UPDATE.CANCEL')"
          @click="onClickCancel"
        />
        <Button
          sm
          :label="t('CAPTAIN.ASSISTANTS.SCENARIOS.UPDATE.UPDATE')"
          :is-loading="isChecking"
          :disabled="isChecking"
          @click="onClickUpdate"
        />
      </div>
    </div>
  </CardLayout>
</template>
