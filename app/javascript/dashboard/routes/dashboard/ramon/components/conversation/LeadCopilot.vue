<script>
import { reactive } from 'vue';

// Resumo da IA por conversa, no escopo do módulo: sobrevive à troca de aba
// e ao remount do painel mesmo antes do lead da store receber o resumo gravado.
// O servidor grava o último no lead (CV-15): chega pela prop `salvo`.
const summaries = reactive(new Map()); // conversationId → { summary, generatedAt }
</script>

<script setup>
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { dynamicTime } from 'shared/helpers/timeHelper';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import Button from 'dashboard/components-next/button/Button.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import { CARTAO, SOMBRA_XS, TITULO_CARTAO } from '../../helpers/ui';

// Linha "Resumo da IA" do Resumo (o "Sugerir resposta" fica na caixa de resposta).
const props = defineProps({
  conversationId: { type: [Number, String], required: true },
  // último resumo gravado no lead: { texto, em, autor } (custom_attributes.resumo_ia)
  salvo: { type: Object, default: null },
});
defineOptions({ name: 'LeadCopilot' });

const { t } = useI18n();
// Vale o mais novo entre o gerado nesta página e o gravado no lead (outra pessoa pode ter gerado depois).
const cached = computed(() => {
  const local = summaries.get(String(props.conversationId));
  const salvoEm = props.salvo?.texto ? Date.parse(props.salvo.em) || 0 : null;
  if (salvoEm !== null && (!local || salvoEm > local.generatedAt))
    return {
      summary: props.salvo.texto,
      generatedAt: salvoEm || null,
      autor: props.salvo.autor || '',
    };
  return local;
});
const summary = computed(() => cached.value?.summary || '');
const generatedAt = computed(() => cached.value?.generatedAt ?? null);
const autor = computed(() => cached.value?.autor || '');
const loading = ref(false);
const expanded = ref(false);
watch(
  () => props.conversationId,
  () => {
    expanded.value = false;
  }
);

const generatedAgo = computed(() =>
  generatedAt.value ? dynamicTime(generatedAt.value / 1000) : null
);
// ponytail: "longo" por tamanho (~60 caracteres por linha nos 400px), sem
// medir o DOM; medir o scrollHeight se o "ver tudo" sobrar ou faltar.
const longo = computed(
  () => summary.value.length > 180 || summary.value.split('\n').length > 3
);

const generate = async () => {
  if (loading.value) return;
  loading.value = true;
  // id capturado antes do await: trocar de conversa no meio não troca o dono
  const id = props.conversationId;
  try {
    const { data } = await RamonCopilotAPI.generate(id, 'summary');
    summaries.set(String(id), {
      summary: data.content,
      generatedAt: Date.now(),
    });
  } catch (error) {
    useAlert(error?.response?.data?.error || t('RAMON.COPILOT.ERROR'));
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div data-testid="lead-copilot" :class="[CARTAO, SOMBRA_XS]">
    <!-- sem resumo: uma linha só, clicar gera -->
    <button
      v-if="!summary"
      type="button"
      data-testid="copilot-summarize"
      class="flex items-center w-full gap-1.5 p-0 text-left text-xs text-n-slate-11 hover:text-n-slate-12 disabled:opacity-60"
      :disabled="loading"
      @click="generate"
    >
      <span
        class="i-lucide-sparkles size-3.5 shrink-0 text-n-blue-11"
        aria-hidden="true"
      />
      <span class="font-medium text-n-slate-12">
        {{ $t('RAMON.COPILOT.SUMMARY_TITLE') }}
      </span>
      <span>·</span>
      <span class="text-n-blue-11">
        {{
          loading ? $t('RAMON.COPILOT.WORKING') : $t('RAMON.COPILOT.GENERATE')
        }}
      </span>
    </button>
    <template v-else>
      <div class="flex items-center gap-2">
        <AvatarIniciais nome="IA" :tamanho="20" tipo="ia" />
        <p :class="TITULO_CARTAO">
          {{ $t('RAMON.COPILOT.SUMMARY_TITLE') }}
        </p>
        <span
          data-testid="copilot-summary-time"
          class="ml-auto font-mono text-xs tabular-nums text-n-slate-10"
        >
          {{ [autor, generatedAgo].filter(Boolean).join(' · ') }}
        </span>
        <Button
          data-testid="copilot-summarize"
          xs
          ghost
          slate
          icon="i-lucide-refresh-cw"
          :class="{ 'animate-spin': loading }"
          :disabled="loading"
          :aria-label="$t('RAMON.COPILOT.REFRESH')"
          :title="$t('RAMON.COPILOT.REFRESH')"
          @click="generate"
        />
      </div>
      <!-- citação com filete à esquerda (como no mockup) -->
      <div class="mt-2.5">
        <p
          data-testid="copilot-summary"
          class="border-l-2 border-n-weak pl-2.5 text-[13px] leading-5 text-n-slate-11 whitespace-pre-wrap break-words"
          :class="{ 'line-clamp-3': !expanded }"
        >
          {{ summary }}
        </p>
        <Button
          v-if="longo"
          data-testid="copilot-toggle"
          link
          xs
          class="mt-1.5"
          :label="
            expanded
              ? $t('RAMON.COPILOT.SEE_LESS')
              : $t('RAMON.COPILOT.SEE_ALL')
          "
          @click="expanded = !expanded"
        />
      </div>
    </template>
  </div>
</template>
