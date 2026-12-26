<script setup>
// Funil em números (Resultados): o retrato do funil que ficava no topo do Hoje até 25/12/2026. Lê o mesmo payload do Hoje
// (ramonDashboard); para jurídico e recepção o servidor manda o enxuto, sem estes números (HJ-09).
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import AvisoFalha from '../components/AvisoFalha.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import IconeCheio from '../components/IconeCheio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import Variacao from '../components/Variacao.vue';
import FunnelConversion from '../components/command/FunnelConversion.vue';
import LossesByThesis from '../components/command/LossesByThesis.vue';
import Sparkline from '../components/command/Sparkline.vue';
import TeamWeek from '../components/command/TeamWeek.vue';
import { useRecarregarAoVoltar } from '../composables/useRecarregarAoVoltar';
import { brlCompact } from '../helpers/currency';
import { diaCurto } from '../helpers/dataLocal';
import { TOM_DO_MOTIVO } from '../helpers/esteira';
import { CARTAO, ESQUELETO, TEXTO_TOM, TITULO } from '../helpers/ui';

const { t } = useI18n();
const store = useStore();
const getters = useStoreGetters();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();

const carregar = useRecarregarAoVoltar(() =>
  store.dispatch('ramonDashboard/fetch')
);
onMounted(carregar);

const data = computed(() => getters['ramonDashboard/getData'].value);
const hasError = computed(
  () => getters['ramonDashboard/getUIFlags'].value.hasError
);
const metaPessoal = computed(() => data.value?.goal_pessoal || null);
const semAcesso = computed(() => data.value?.painel === 'enxuto');

const section = key => data.value?.today?.[key] || { count: 0, items: [] };
const week = computed(() => data.value?.week || {});
const losses = computed(() => data.value?.losses_by_thesis || null);
const sla = computed(() => data.value?.sla_today || null);
const history = computed(() => data.value?.history || []);
const historyPoints = computed(() =>
  history.value.map(h => Number(h.value_sum) || 0)
);
const historyLatest = computed(
  () => history.value[history.value.length - 1] || null
);
// Pontos semanais: de 7 em 7 dias pra trás a partir do último snapshot (até
// 5), do mais antigo pro mais novo; a variação é do 1º ao último snapshot.
const historyWeekly = computed(() => {
  const last = history.value.length - 1;
  return [0, 7, 14, 21, 28]
    .filter(back => last - back >= 0)
    .map(back => history.value[last - back])
    .reverse();
});
const historyDelta = computed(() => {
  const first = history.value[0];
  const last = historyLatest.value;
  return {
    value: (Number(last.value_sum) || 0) - (Number(first.value_sum) || 0),
    leads: last.leads_count - first.leads_count,
  };
});
const signed = (number, text) => (number > 0 ? `+${text}` : text);

// ---- KPI strip ------------------------------------------------------------
// filter = o que o clique liga no Funil (mesma regra da contagem).
// KPI_CLICAVEL: o <button> global (_base.scss) zera borda/padding/raio sem
// layer — os ! devolvem a pele do CARTAO.
const KPI_CLICAVEL =
  '!border !border-solid !rounded-xl !p-4 !text-left hover:border-n-strong flex flex-col items-start justify-start';
const kpis = computed(() => [
  {
    key: 'overdue',
    cor: 'ramon-cor-vermelho',
    icone: 'i-lucide-triangle-alert',
    value: section('tasks_overdue').count,
    label: t('RAMON.COMMAND.KPI.OVERDUE'),
    class:
      section('tasks_overdue').count > 0 ? 'text-n-ruby-11' : 'text-n-slate-12',
    filter: { overdueTask: true },
  },
  {
    key: 'today',
    cor: 'ramon-cor-azul',
    icone: 'i-lucide-calendar-days',
    value: section('tasks_today').count,
    label: t('RAMON.COMMAND.KPI.TODAY'),
    class: 'text-n-slate-12',
    filter: { taskDueToday: true },
  },
  {
    key: 'stalled',
    cor: 'ramon-cor-ambar',
    icone: 'i-lucide-clock-alert',
    value: section('stalled').count,
    label: t('RAMON.COMMAND.KPI.STALLED'),
    class:
      TEXTO_TOM[section('stalled').count > 0 ? TOM_DO_MOTIVO.parado : 'slate'],
    filter: { stalled: true },
  },
  {
    key: 'new_from_lp',
    cor: 'ramon-cor-ciano',
    icone: 'i-lucide-globe',
    value: section('new_from_lp').count,
    label: t('RAMON.COMMAND.KPI.NEW_FROM_LP'),
    class: 'text-n-slate-12',
    filter: { newFromLp: true },
  },
  {
    key: 'won_week',
    cor: 'ramon-cor-verde',
    icone: 'i-lucide-trophy',
    value: week.value.won || 0,
    label: t('RAMON.COMMAND.KPI.WON_WEEK'),
    class: 'text-n-teal-11',
    filter: { wonSince: week.value.won_since },
    // Vencidas/hoje/parados/LP/previsão são retrato de agora: sem anterior.
    variacao: {
      atual: week.value.won ?? null,
      anterior: week.value.won_prev ?? null,
      periodo: week.value.won_prev_window ?? null,
    },
  },
  {
    key: 'forecast',
    cor: 'ramon-cor-roxo',
    icone: 'i-lucide-circle-dollar-sign',
    value: brlCompact(data.value?.forecast_total),
    label: t('RAMON.COMMAND.KPI.FORECAST'),
    class: Number(data.value?.forecast_total)
      ? 'text-n-blue-11'
      : 'text-n-slate-10',
  },
]);

const slaAvgLabel = computed(() => {
  const minutes = sla.value?.avg_first_response_minutes;
  return minutes == null
    ? t('RAMON.COMMAND.SLA.AVG_EMPTY')
    : t('RAMON.COMMAND.SLA.AVG', { minutes });
});

const abrirNoFunil = filtros => {
  router.push(accountScopedRoute('ramon_funil'));
  store.dispatch('leads/setFilters', { ...EMPTY_FILTERS, ...filtros });
};
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.FUNIL_NUMEROS.TITULO')"
    :subtitulo="t('RAMON.FUNIL_NUMEROS.SUBTITULO')"
  >
    <AvisoFalha
      v-if="hasError"
      data-testid="numeros-erro"
      :frase="t('RAMON.FUNIL_NUMEROS.ERRO')"
      @tentar="carregar"
    />
    <div
      v-if="!data && !hasError"
      data-testid="numeros-carregando"
      aria-busy="true"
      class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6"
    >
      <div v-for="n in 6" :key="n" :class="CARTAO" class="flex flex-col gap-2">
        <span :class="ESQUELETO" class="h-8 w-14" />
        <span :class="ESQUELETO" class="h-3 w-20" />
      </div>
    </div>
    <div v-else-if="semAcesso" data-testid="numeros-vazio" :class="CARTAO">
      <EstadoVazio
        icone="i-lucide-bar-chart-3"
        :titulo="t('RAMON.FUNIL_NUMEROS.VAZIO')"
        :texto="t('RAMON.FUNIL_NUMEROS.VAZIO_TEXTO')"
        largo
      />
    </div>
    <div v-else-if="data" class="flex flex-col gap-5">
      <!-- KPI strip -->
      <div>
        <div
          data-testid="kpi-strip"
          class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5"
        >
          <component
            :is="kpi.filter ? 'button' : 'div'"
            v-for="kpi in kpis"
            :key="kpi.key"
            :type="kpi.filter ? 'button' : undefined"
            :data-testid="`kpi-${kpi.key}`"
            :class="[CARTAO, kpi.filter && KPI_CLICAVEL]"
            @click="kpi.filter && abrirNoFunil(kpi.filter)"
          >
            <span class="flex items-center gap-2">
              <IconeCheio :cor="kpi.cor" :icone="kpi.icone" />
              <p
                class="font-mono text-2xl leading-8 font-medium tabular-nums"
                :class="kpi.value === 0 ? 'text-n-slate-10' : kpi.class"
              >
                {{ kpi.value }}
              </p>
            </span>
            <p class="mt-0.5 text-[11px] text-n-slate-10">{{ kpi.label }}</p>
            <Variacao
              v-if="kpi.variacao"
              v-bind="kpi.variacao"
              unidade="n"
              class="mt-0.5"
            />
          </component>
        </div>
        <!-- SLA de 1ª resposta: sub-linha discreta (não cabe no grid de 6) -->
        <p
          v-if="sla"
          data-testid="sla-line"
          class="mt-1.5 text-[11px] text-n-slate-10"
        >
          <span :class="{ 'text-n-ruby-11': sla.breached > 0 }">
            {{ t('RAMON.COMMAND.SLA.BREACHED', { count: sla.breached }) }}
          </span>
          {{ ` · ${slaAvgLabel}` }}
        </p>
        <p
          v-if="metaPessoal"
          data-testid="meta-pessoal"
          class="mt-0.5 text-[11px] text-n-slate-10"
        >
          {{ t('RAMON.FUNIL_NUMEROS.META_PESSOAL', metaPessoal) }}
        </p>
      </div>

      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section class="flex min-w-0 flex-col gap-2.5">
          <h2 :class="TITULO">{{ t('RAMON.COMMAND.FUNNEL.TITLE') }}</h2>
          <FunnelConversion
            :stages="data.funnel || []"
            :conversion="data.conversion || []"
            @stage-select="id => abrirNoFunil({ leadStageId: String(id) })"
          />
        </section>
        <section class="flex min-w-0 flex-col gap-2.5">
          <h2 :class="TITULO">{{ t('RAMON.COMMAND.TEAM.TITLE') }}</h2>
          <TeamWeek :team="data.team_week || []" :nps="week.nps || null" />
        </section>
      </div>
      <!-- Perdas por tese (gestão) -->
      <LossesByThesis
        v-if="isAdmin && losses && losses.theses && losses.theses.length"
        :losses="losses"
      />

      <!-- Histórico compacto -->
      <section v-if="history.length">
        <h2 :class="TITULO" class="mb-2.5">
          {{ t('RAMON.COMMAND.HISTORY.TITLE') }}
        </h2>
        <div :class="CARTAO">
          <Sparkline
            v-if="historyPoints.length > 1"
            :points="historyPoints"
            :width="560"
            :height="48"
          />
          <div
            v-if="historyWeekly.length > 1"
            data-testid="history-weekly"
            class="flex flex-wrap items-end gap-x-6 gap-y-2 pt-3 mt-3 border-t border-n-weak"
          >
            <div
              v-for="point in historyWeekly"
              :key="point.date"
              data-testid="history-point"
            >
              <p class="font-mono text-[11px] text-n-slate-10">
                {{ diaCurto(point.date) }}
              </p>
              <p
                class="font-mono text-[13px] font-medium tabular-nums text-n-slate-12"
              >
                {{ brlCompact(point.value_sum) }}
              </p>
              <p class="font-mono text-[11px] tabular-nums text-n-slate-10">
                {{
                  t('RAMON.COMMAND.HISTORY.LEADS', { count: point.leads_count })
                }}
              </p>
            </div>
            <div data-testid="history-delta" class="ml-auto text-right">
              <p class="text-[11px] text-n-slate-10">
                {{ t('RAMON.COMMAND.HISTORY.CHANGE') }}
              </p>
              <p
                class="font-mono text-[13px] font-medium tabular-nums"
                :class="
                  historyDelta.value < 0 ? 'text-n-ruby-11' : 'text-n-teal-11'
                "
              >
                {{ signed(historyDelta.value, brlCompact(historyDelta.value)) }}
              </p>
              <p class="font-mono text-[11px] tabular-nums text-n-slate-10">
                {{
                  t('RAMON.COMMAND.HISTORY.LEADS', {
                    count: signed(historyDelta.leads, historyDelta.leads),
                  })
                }}
              </p>
            </div>
          </div>
          <p
            v-if="historyLatest"
            data-testid="history-latest"
            class="mt-2 text-[11px] text-n-slate-10"
          >
            {{
              t('RAMON.COMMAND.HISTORY.LATEST', {
                leads: historyLatest.leads_count,
                value: brlCompact(historyLatest.value_sum),
              })
            }}
          </p>
        </div>
      </section>
    </div>
  </PaginaIntranet>
</template>
