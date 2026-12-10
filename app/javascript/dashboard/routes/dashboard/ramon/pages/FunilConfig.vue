<script setup>
import { ref, computed, onMounted } from 'vue';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import RamonLeadImportsAPI from 'dashboard/api/ramonLeadImports';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import { DEFAULT_STAGE_COLOR } from '../helpers/stage';
import { mensagemErro } from '../helpers/erro';
import { useAcompanhamento } from '../composables/useAcompanhamento';
import { CARTAO, TITULO, CAMPO, ARQUIVO, AVISO, TOM } from '../helpers/ui';

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();

const stages = computed(() => getters['leadConfig/getStages'].value);
// chave RAMON_ETAPA_DOCUMENTOS: desligada, o assistente da etapa não vale (nem o aviso de que mudou de tela)
const etapaDocumentos = computed(
  () => !!store.getters['leadConfig/getEtapaDocumentos']
);

const saveStalled = (stage, raw) => {
  // o servidor exige > 0 (vazio = sem limite): 0 vira 1 antes de mandar
  const days = raw === '' ? null : Math.max(1, Math.floor(Number(raw)));
  if (days === (stage.stalled_after_days ?? null)) return;
  store
    .dispatch('leadConfig/updateStage', {
      id: stage.id,
      stalled_after_days: days,
    })
    .catch(e => useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR'))));
};

const saveProbability = (stage, raw) => {
  const value =
    raw === '' ? null : Math.max(0, Math.min(100, Math.floor(Number(raw))));
  if (value === (stage.probability ?? null)) return;
  store
    .dispatch('leadConfig/updateStage', { id: stage.id, probability: value })
    .catch(e => useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR'))));
};

const loadError = ref(false);
const loadConfig = async () => {
  loadError.value = false;
  try {
    await store.dispatch('leadConfig/get');
  } catch {
    loadError.value = true;
  }
};
onMounted(loadConfig);

const importFileInput = ref(null);
const importing = ref(false);
const hasImportFile = ref(false);

const onImportFileChange = () => {
  hasImportFile.value = !!importFileInput.value?.files?.length;
};

// Andamento do import (FU-22): consulta o `show` a cada 3 s até terminar e
// mostra "180 de 200 importados". Teto de 10 min (200 voltas) ou 5 falhas de
// rede seguidas: depois, "está demorando". Sair da tela para a consulta.
const importStatus = ref(null);
const CONSULTA_MS = 3000;
const VOLTAS_MAX = 200;
const acompanhamento = useAcompanhamento({ intervalo: CONSULTA_MS, teto: 5 });
let voltas = 0;
const terminou = st => ['completed', 'failed'].includes(st?.status);
const demorando = () => {
  importStatus.value = { ...importStatus.value, status: 'demorando' };
};
const volta = id => async () => {
  voltas += 1;
  try {
    const { data } = await RamonLeadImportsAPI.show(id);
    importStatus.value = data;
  } catch {
    if (!acompanhamento.tentarDeNovo(volta(id))) demorando();
    return;
  }
  if (terminou(importStatus.value)) return;
  if (voltas >= VOLTAS_MAX) demorando();
  else acompanhamento.seguir(volta(id));
};
const TOM_DO_IMPORT = {
  completed: TOM.teal,
  failed: TOM.ruby,
  demorando: TOM.amber,
};
const textoDoImport = computed(() => {
  const st = importStatus.value;
  if (!st) return '';
  // eslint-disable-next-line @intlify/vue-i18n/no-dynamic-keys -- PENDING/PROCESSING/COMPLETED/FAILED
  return t(`RAMON.IMPORT.STATUS.${String(st.status).toUpperCase()}`, {
    n: st.processed_records ?? 0,
    total: st.total_records ?? 0,
  });
});

const submitImport = async () => {
  const file = importFileInput.value?.files?.[0];
  if (!file) return;
  importing.value = true;
  acompanhamento.parar();
  voltas = 0;
  try {
    const { data } = await RamonLeadImportsAPI.create(file);
    importStatus.value = { status: 'pending' };
    importFileInput.value.value = '';
    hasImportFile.value = false;
    acompanhamento.seguir(volta(data.id));
  } catch (e) {
    useAlert(t('RAMON.IMPORT.ERROR'));
  } finally {
    importing.value = false;
  }
};
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <RamonPageHeader class="!mb-0" :title="$t('RAMON.FUNIL_CONFIG.TITLE')" />

      <div
        v-if="loadError"
        class="flex items-center gap-3"
        :class="[AVISO, TOM.ruby]"
        data-testid="funil-config-error"
      >
        <p class="m-0 text-sm">
          {{ $t('RAMON.FUNIL_CONFIG.LOAD_ERROR') }}
        </p>
        <Button
          data-testid="funil-config-retry"
          link
          xs
          :label="$t('RAMON.LEAD_PANEL.RETRY')"
          @click="loadConfig"
        />
      </div>

      <p class="m-0 flex items-center gap-1 text-sm text-n-slate-11">
        {{ $t('RAMON.FUNIL_CONFIG.THESES_HINT') }}
        <router-link
          v-slot="{ navigate }"
          custom
          :to="{ name: 'ramon_playbooks' }"
        >
          <Button
            data-testid="funil-config-playbooks"
            link
            xs
            :label="$t('RAMON.FUNIL_CONFIG.THESES_LINK')"
            @click="navigate"
          />
        </router-link>
      </p>
      <p
        v-if="etapaDocumentos"
        data-testid="funil-config-assistente-moveu"
        class="m-0 flex items-center gap-1 text-sm text-n-slate-11"
      >
        {{ $t('RAMON.FUNIL_CONFIG.ASSISTENTE_MOVEU') }}
        <router-link
          v-slot="{ navigate }"
          custom
          :to="{ name: 'captain_como_ia_atende_index' }"
        >
          <Button
            link
            xs
            :label="$t('RAMON.FUNIL_CONFIG.ASSISTENTE_MOVEU_LINK')"
            @click="navigate"
          />
        </router-link>
      </p>

      <section class="flex flex-col gap-3" :class="CARTAO">
        <div>
          <h2 class="m-0" :class="TITULO">
            {{ $t('RAMON.FUNIL_CONFIG.CADENCE') }}
          </h2>
          <p class="m-0 mt-1 text-xs text-n-slate-10">
            {{ $t('RAMON.FUNIL_CONFIG.CADENCE_HINT') }}
          </p>
        </div>
        <ul class="m-0 flex list-none flex-col divide-y divide-n-weak p-0">
          <li
            v-for="s in stages"
            :key="s.id"
            class="flex items-center justify-between gap-3 py-1.5"
          >
            <!-- mesma pílula de etapa do Funil (cor da etapa, fundo translúcido) -->
            <span class="flex min-w-0 items-center gap-1.5">
              <span
                class="ramon-stage-pill inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
                :style="{ '--stage': s.color || DEFAULT_STAGE_COLOR }"
              >
                <span class="size-1.5 shrink-0 rounded-full ramon-stage-dot" />
                <span class="truncate">{{ s.name }}</span>
              </span>
              <span
                v-if="s.is_won"
                class="i-lucide-trophy size-3 shrink-0 text-n-amber-11"
              />
              <span
                v-if="s.is_lost"
                class="i-lucide-x-circle size-3 shrink-0 text-n-ruby-11"
              />
            </span>
            <span class="flex shrink-0 items-center gap-2">
              <input
                :value="s.stalled_after_days"
                data-testid="stage-stalled-days"
                :aria-label="
                  $t('RAMON.FUNIL_CONFIG.ROTULO_DIAS', { etapa: s.name })
                "
                type="number"
                min="1"
                class="!w-20 font-mono"
                :class="CAMPO"
                @change="e => saveStalled(s, e.target.value)"
              />
              <span class="whitespace-nowrap text-xs text-n-slate-10">{{
                $t('RAMON.FUNIL_CONFIG.CADENCE_DAYS')
              }}</span>
              <input
                :value="s.probability"
                data-testid="stage-probability"
                :aria-label="
                  $t('RAMON.FUNIL_CONFIG.ROTULO_PROBABILIDADE', {
                    etapa: s.name,
                  })
                "
                type="number"
                min="0"
                max="100"
                :title="$t('RAMON.FUNIL_CONFIG.PROBABILITY_HINT')"
                class="ms-2 !w-20 font-mono"
                :class="CAMPO"
                @change="e => saveProbability(s, e.target.value)"
              />
              <span class="whitespace-nowrap text-xs text-n-slate-10">{{
                $t('RAMON.FUNIL_CONFIG.PROBABILITY')
              }}</span>
            </span>
          </li>
        </ul>
      </section>

      <section
        class="flex flex-col gap-3"
        :class="CARTAO"
        data-testid="import-leads-section"
      >
        <div>
          <h2 class="m-0" :class="TITULO">
            {{ $t('RAMON.IMPORT.TITLE') }}
          </h2>
          <p class="m-0 mt-1 text-xs text-n-slate-10">
            {{ $t('RAMON.IMPORT.HINT') }}
            <a
              href="/downloads/import-leads-sample.csv"
              download
              class="text-xs text-n-blue-11 hover:underline"
            >
              {{ $t('RAMON.IMPORT.SAMPLE') }}
            </a>
          </p>
        </div>
        <div class="flex items-center gap-2">
          <input
            ref="importFileInput"
            data-testid="import-leads-file"
            type="file"
            accept=".csv"
            class="flex-1"
            :class="ARQUIVO"
            @change="onImportFileChange"
          />
          <Button
            data-testid="import-leads-submit"
            sm
            class="shrink-0"
            :label="$t('RAMON.IMPORT.SUBMIT')"
            :is-loading="importing"
            :disabled="importing || !hasImportFile"
            @click="submitImport"
          />
        </div>
        <p
          v-if="importStatus"
          data-testid="import-leads-status"
          role="status"
          class="m-0"
          :class="[AVISO, TOM_DO_IMPORT[importStatus.status] || TOM.slate]"
        >
          {{ textoDoImport }}
        </p>
      </section>
    </div>
  </div>
</template>
