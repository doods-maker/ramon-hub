<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import { CHIP, SECAO, TOM, TOQUE_CELULAR } from '../../helpers/ui';

// I-WD2: a Visão geral abre o Hoje com ?sugestoes=todas|<tipo>; com tipo, a lista vem filtrada.
const props = defineProps({ foco: { type: String, default: '' } });

// As sugestões do copiloto noturno, dentro de "Espera a sua decisão" (quem busca, e mostra a falha, é a tela Hoje).
// Nada é enviado ao cliente: aplicar rascunho vira NOTA no lead.
const { t } = useI18n();
const store = useStore();
const getters = useStoreGetters();

const suggestions = computed(
  () => getters['copilotSuggestions/getSuggestions'].value
);

// O lote só salva rascunhos como nota (nada vai ao cliente) e só com a
// lista à vista (HJ-04). Alerta pede decisão (subir ou marcar visto),
// move_stage e acao tocam funil e sistema externo: todos cartão a cartão.
const bulkCount = computed(
  () => suggestions.value.filter(s => s.kind === 'draft').length
);

// Tipo = a ação em sistema ou o kind (igual ao contador da Visão geral).
const tipoDe = s => s.payload?.acao || s.kind;
const tipoFiltro = ref(props.foco && props.foco !== 'todas' ? props.foco : '');
const visiveis = computed(() =>
  tipoFiltro.value
    ? suggestions.value.filter(s => tipoDe(s) === tipoFiltro.value)
    : suggestions.value
);
const rotuloTipo = computed(() =>
  t(`CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.TIPO.${tipoFiltro.value}`)
);

const TAGS = {
  draft: {
    label: 'RAMON.NIGHT_COPILOT.TAG_DRAFT',
    class: TOM.blue,
  },
  move_stage: {
    label: 'RAMON.NIGHT_COPILOT.TAG_MOVE_STAGE',
    class: TOM.amber,
  },
  alert: {
    label: 'RAMON.NIGHT_COPILOT.TAG_ALERT',
    class: TOM.ruby,
  },
  acao: {
    label: 'RAMON.NIGHT_COPILOT.TAG_ACAO',
    class: TOM.teal,
  },
};
const tagFor = kind => TAGS[kind] || TAGS.alert;

const bodyText = s => {
  if (s.kind === 'draft') return `"${s.payload.texto || ''}"`;
  if (s.kind === 'acao') return s.payload.texto || '';
  return s.payload.justificativa || '';
};

// Guard de duplo-clique por cartão.
const actingId = ref(null);
const isBulkActing = ref(false);

const apply = async suggestion => {
  if (actingId.value) return;
  actingId.value = suggestion.id;
  try {
    await store.dispatch('copilotSuggestions/apply', suggestion.id);
    useAlert(t('RAMON.NIGHT_COPILOT.APPLIED'));
  } catch (e) {
    // o motivo real (ZapSign fora do ar, caso não ganho) vem do servidor
    useAlert(e?.response?.data?.error || t('RAMON.NIGHT_COPILOT.APPLY_ERROR'));
  } finally {
    actingId.value = null;
  }
};

const dismiss = async suggestion => {
  if (actingId.value) return;
  actingId.value = suggestion.id;
  try {
    await store.dispatch('copilotSuggestions/dismiss', suggestion.id);
  } catch (e) {
    useAlert(t('RAMON.NIGHT_COPILOT.APPLY_ERROR'));
  } finally {
    actingId.value = null;
  }
};

// Alerta → tarefa follow_up pra hoje (fila do Hoje) + marca como aplicada.
const escalate = async suggestion => {
  if (actingId.value) return;
  actingId.value = suggestion.id;
  try {
    await store.dispatch('leadTasks/create', {
      leadId: suggestion.lead_id,
      title: t('RAMON.NIGHT_COPILOT.ESCALATE_TASK_TITLE'),
      kind: 'follow_up',
      dueAt: new Date(new Date().setHours(23, 59, 0, 0)).toISOString(),
    });
    await store.dispatch('copilotSuggestions/apply', suggestion.id);
    useAlert(t('RAMON.NIGHT_COPILOT.ESCALATED'));
  } catch (e) {
    useAlert(t('RAMON.NIGHT_COPILOT.APPLY_ERROR'));
  } finally {
    actingId.value = null;
  }
};

const applyAll = async () => {
  if (isBulkActing.value) return;
  isBulkActing.value = true;
  try {
    await store.dispatch('copilotSuggestions/applyAll');
    useAlert(t('RAMON.NIGHT_COPILOT.APPLIED_ALL'));
  } catch (e) {
    useAlert(t('RAMON.NIGHT_COPILOT.APPLY_ERROR'));
  } finally {
    isBulkActing.value = false;
  }
};
</script>

<template>
  <div data-testid="night-copilot" class="flex flex-col items-start gap-3">
    <Button
      v-if="bulkCount && !tipoFiltro"
      :class="TOQUE_CELULAR"
      data-testid="night-copilot-apply-all"
      sm
      faded
      slate
      :label="
        t('RAMON.NIGHT_COPILOT.APPROVE_ALL', { count: bulkCount }, bulkCount)
      "
      :disabled="isBulkActing"
      @click="applyAll"
    />
    <div class="flex w-full flex-col gap-3">
      <div
        v-if="tipoFiltro"
        data-testid="night-copilot-filtro"
        class="flex items-center gap-2 mt-2"
      >
        <span :class="[CHIP, TOM.amber]">
          {{ t('INTEL.SUGESTOES.SO_TIPO', { tipo: rotuloTipo }) }}
        </span>
        <Button
          :class="TOQUE_CELULAR"
          data-testid="night-copilot-ver-todas"
          link
          xs
          :label="t('INTEL.SUGESTOES.VER_TODAS')"
          @click="tipoFiltro = ''"
        />
      </div>
      <p v-if="tipoFiltro && !visiveis.length" class="text-xs text-n-slate-10">
        {{ t('INTEL.SUGESTOES.NENHUMA_DO_TIPO') }}
      </p>
      <div
        v-for="suggestion in visiveis"
        :key="suggestion.id"
        data-testid="night-copilot-card"
        :class="SECAO"
      >
        <div class="flex items-center gap-2">
          <span :class="[CHIP, tagFor(suggestion.kind).class]">
            {{ t(tagFor(suggestion.kind).label) }}
          </span>
          <p class="text-[13px] font-medium text-n-slate-12 truncate">
            {{ suggestion.lead_name }}
          </p>
          <span
            v-if="suggestion.payload.days_stalled"
            class="ml-auto text-[11px] text-n-slate-10 flex-none"
          >
            {{
              t(
                'RAMON.NIGHT_COPILOT.STALLED_FOR',
                { days: suggestion.payload.days_stalled },
                suggestion.payload.days_stalled
              )
            }}
          </span>
        </div>

        <p class="mt-1.5 text-xs leading-relaxed text-n-slate-11">
          {{ bodyText(suggestion) }}
          <b
            v-if="suggestion.kind === 'move_stage'"
            class="font-semibold text-n-slate-12"
          >
            {{
              t('RAMON.NIGHT_COPILOT.MOVE_TO', {
                stage: suggestion.payload.etapa_sugerida,
              })
            }}
          </b>
        </p>

        <div class="flex gap-1.5 mt-2">
          <Button
            v-if="suggestion.kind === 'draft'"
            :class="TOQUE_CELULAR"
            data-testid="night-copilot-apply"
            xs
            faded
            teal
            :label="t('RAMON.NIGHT_COPILOT.SAVE_NOTE')"
            :disabled="actingId === suggestion.id"
            @click="apply(suggestion)"
          />
          <Button
            v-else-if="
              suggestion.kind === 'move_stage' || suggestion.kind === 'acao'
            "
            :class="TOQUE_CELULAR"
            data-testid="night-copilot-apply"
            xs
            faded
            teal
            :label="t('RAMON.NIGHT_COPILOT.APPLY')"
            :disabled="actingId === suggestion.id"
            @click="apply(suggestion)"
          />
          <template v-else>
            <Button
              :class="TOQUE_CELULAR"
              data-testid="night-copilot-apply"
              xs
              faded
              slate
              :label="t('RAMON.NIGHT_COPILOT.OK')"
              :disabled="actingId === suggestion.id"
              @click="apply(suggestion)"
            />
            <Button
              :class="TOQUE_CELULAR"
              data-testid="night-copilot-escalate"
              xs
              faded
              :label="t('RAMON.NIGHT_COPILOT.ESCALATE')"
              :disabled="actingId === suggestion.id"
              @click="escalate(suggestion)"
            />
          </template>
          <Button
            v-if="suggestion.kind !== 'alert'"
            :class="TOQUE_CELULAR"
            data-testid="night-copilot-dismiss"
            xs
            ghost
            slate
            :label="t('RAMON.NIGHT_COPILOT.DISMISS')"
            :disabled="actingId === suggestion.id"
            @click="dismiss(suggestion)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
