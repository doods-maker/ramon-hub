<script setup>
import { useRoute } from 'vue-router';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { TOM } from 'dashboard/routes/dashboard/ramon/helpers/ui.js';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useCopilotPrompts } from 'dashboard/composables/useCopilotPrompts';
import Icon from '../icon/Icon.vue';
import CopilotPromptPills from './CopilotPromptPills.vue';

const props = defineProps({
  hasAssistants: {
    type: Boolean,
    default: false,
  },
  canSuggestReply: {
    type: Boolean,
    default: true,
  },
  // ramon (A4): assistente da equipe → atalhos da banca (rodam as skills do Copiloto do Escritório)
  equipe: { type: Boolean, default: false },
  naConversa: { type: Boolean, default: false },
});

const emit = defineEmits(['useSuggestion']);
const route = useRoute();
const { t } = useI18n();
// Criar assistente é tela de admin (IA-03): os outros leem a quem pedir.
const { isAdmin } = useAdmin();
const { prompts: promptsDoChatwoot, selectPrompt } = useCopilotPrompts({
  canSuggestReply: () => props.canSuggestReply,
});

const K = 'CAPTAIN_RAMON.COPILOTO_ATALHOS';
const ATALHOS_EQUIPE = {
  conversa: [
    { key: 'SITUACAO', icone: 'i-lucide-scale' },
    { key: 'DOCUMENTOS', icone: 'i-lucide-file-check' },
    { key: 'REUNIAO', icone: 'i-lucide-calendar-check' },
  ],
  geral: [
    { key: 'AGENDA', icone: 'i-lucide-calendar-days' },
    { key: 'FUNIL', icone: 'i-lucide-filter' },
    { key: 'PRAZOS', icone: 'i-lucide-alarm-clock' },
  ],
};

const atalhos = computed(() =>
  props.equipe ? ATALHOS_EQUIPE[props.naConversa ? 'conversa' : 'geral'] : []
);
// Os da banca primeiro; os do Chatwoot vêm depois.
const prompts = computed(() => [
  ...atalhos.value.map(atalho => ({
    ...atalho,
    label: t(`${K}.${atalho.key}.LABEL`),
  })),
  ...promptsDoChatwoot.value,
]);

// fora da conversa não há caso aberto: frase própria
const kickoff = computed(() => {
  if (!props.equipe) return t('CAPTAIN.COPILOT.KICK_OFF_MESSAGE');
  return t(`${K}.${props.naConversa ? 'KICKOFF' : 'KICKOFF_GERAL'}`);
});

const handleSuggestion = key => {
  const daBanca = atalhos.value.some(atalho => atalho.key === key);
  emit('useSuggestion', daBanca ? t(`${K}.${key}.CONTENT`) : selectPrompt(key));
};
</script>

<template>
  <div class="flex-1 self-stretch flex flex-col gap-6 px-2">
    <!-- The avatar fills the logo slot, so the title and description center under it. -->
    <div
      class="flex flex-col space-y-4 py-4"
      :class="{ 'items-center text-center': $slots.logo }"
    >
      <slot name="logo">
        <Icon icon="i-woot-captain" class="text-n-slate-9 text-4xl" />
      </slot>
      <div class="space-y-1">
        <h3 class="text-base font-medium text-n-slate-12 leading-8">
          {{ $t('CAPTAIN.COPILOT.PANEL_TITLE') }}
        </h3>
        <p class="text-sm text-n-slate-11 leading-6">
          {{ kickoff }}
        </p>
      </div>
    </div>
    <div v-if="!hasAssistants" class="w-full space-y-2">
      <p class="text-sm text-n-slate-11 leading-6">
        {{ $t('CAPTAIN.ASSISTANTS.NO_ASSISTANTS_AVAILABLE') }}
      </p>
      <router-link
        v-if="isAdmin"
        :to="{
          name: 'captain_assistants_create_index',
          params: {
            accountId: route.params.accountId,
          },
        }"
        class="text-n-slate-11 underline hover:text-n-slate-12"
      >
        {{ $t('CAPTAIN.ASSISTANTS.ADD_NEW') }}
      </router-link>
      <p v-else class="text-sm text-n-slate-11 leading-6">
        {{ $t('CAPTAIN_RAMON.SEM_ASSISTENTE.TEXTO') }}
      </p>
    </div>
    <!-- Next to the avatar the prompts sit above the input as pills. Without it, Copilot keeps the list. -->
    <CopilotPromptPills
      v-else-if="$slots.logo"
      :prompts="prompts"
      class="mt-auto"
      @select="handleSuggestion"
    />
    <div v-else class="w-full space-y-2">
      <span class="text-xs text-n-slate-10 block">
        {{ $t('CAPTAIN.COPILOT.TRY_THESE_PROMPTS') }}
      </span>
      <div class="space-y-1">
        <button
          v-for="prompt in prompts"
          :key="prompt.key"
          class="w-full flex items-center justify-between gap-2 rounded-lg border border-n-weak bg-n-solid-1 px-3 py-2 text-start text-sm text-n-slate-12 transition-colors hover:bg-n-alpha-2"
          @click="handleSuggestion(prompt.key)"
        >
          <span class="flex min-w-0 items-center gap-2">
            <span
              v-if="prompt.icone"
              class="flex size-6 shrink-0 items-center justify-center rounded-md"
              :class="TOM.blue"
            >
              <Icon :icon="prompt.icone" class="size-3.5" />
            </span>
            <span class="truncate">{{ prompt.label }}</span>
          </span>
          <Icon
            icon="i-lucide-chevron-right"
            class="shrink-0 text-n-slate-10"
          />
        </button>
      </div>
    </div>
  </div>
</template>
