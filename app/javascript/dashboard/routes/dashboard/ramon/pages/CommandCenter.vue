<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAbrirNoFunil } from '../composables/useAbrirNoFunil';
import { useRecarregarAoVoltar } from '../composables/useRecarregarAoVoltar';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useAlert } from 'dashboard/composables';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import { brlCompact } from '../helpers/currency';
import { dataPorExtenso, diaCurto } from '../helpers/dataLocal';
import {
  TOM_DO_MOTIVO,
  manterNaFrente,
  reasonLabel,
  severityDotClass,
  tomMotivo,
} from '../helpers/esteira';
import AgendaToday from '../components/command/AgendaToday.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import AtendimentosHoje from '../components/equipe/AtendimentosHoje.vue';
import MeuDiaAdvbox from '../components/command/MeuDiaAdvbox.vue';
import NightCopilot from '../components/command/NightCopilot.vue';
import FunnelConversion from '../components/command/FunnelConversion.vue';
import TeamWeek from '../components/command/TeamWeek.vue';
import LossesByThesis from '../components/command/LossesByThesis.vue';
import Sparkline from '../components/command/Sparkline.vue';
import Variacao from '../components/Variacao.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import { oferecerDesfazerNaEsteira } from '../helpers/desfazerEsteira';
import {
  ATALHO,
  BOTAO_CABECALHO,
  CARTAO,
  CARTAO_STATUS,
  CHIP,
  FILETE,
  ITEM_MENU,
  LINHA,
  ESQUELETO,
  RECARREGANDO,
  TEXTO_TOM,
  TITULO,
  TOM,
  TOQUE_CELULAR,
  TEXTO_META,
  TEXTO_UI,
} from '../helpers/ui';

const { t } = useI18n();
const store = useStore();
const getters = useStoreGetters();
const router = useRouter();
// I-WD2: ?sugestoes=todas|<tipo> vindo da Visão geral abre e filtra o bloco.
const route = useRoute();
const focoSugestoes = computed(() => String(route?.query?.sugestoes || ''));
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();

const data = computed(() => getters['ramonDashboard/getData'].value);
const uiFlags = computed(() => getters['ramonDashboard/getUIFlags'].value);
const isFetching = computed(() => uiFlags.value.isFetching);
const hasError = computed(() => uiFlags.value.hasError);
// Sem dados ainda = carregando (o pedido pode esperar o time chegar, HJ-09).
const isLoading = computed(() => !data.value && !hasError.value);
// Recepção = time "recepção" (mesmo nome do Chegada::RECEPCAO no backend).
const meusTimes = computed(() =>
  (getters['teams/getMyTeams']?.value || []).map(time => time.name)
);
const ehRecepcao = computed(() => meusTimes.value.includes('recepção'));
// Jurídico = time `advogados` (Ramon::Papeis::JURIDICO), decisão de 09/11: o
// Hoje vira a agenda do ADVBOX. Admin no time vê a agenda e o painel comercial.
const ehJuridico = computed(() => meusTimes.value.includes('advogados'));
// Painel comercial (KPIs, fila de vendas, "Começar o dia", copiloto noturno): só o gestor e quem
// vende (HJ-09, HJ-04). Para advogada e recepção o servidor nem calcula: manda só a agenda do dia.
// Sem saber o time (não chegou ou falhou), o agente fica no mais restrito: sem painel.
const timesProntos = ref(false);
const timesErro = ref(false);
const painelComercial = computed(
  () =>
    isAdmin.value ||
    (timesProntos.value && !(ehJuridico.value || ehRecepcao.value))
);

const money = value =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

// ---- Header: saudação + data + meta do dia -------------------------------
const currentUser = computed(() => getters.getCurrentUser.value || {});
const firstName = computed(
  () => (currentUser.value.name || '').split(' ')[0] || ''
);
const greetingKey = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return 'RAMON.COMMAND.GREETING_MORNING';
  if (hour < 18) return 'RAMON.COMMAND.GREETING_AFTERNOON';
  return 'RAMON.COMMAND.GREETING_EVENING';
});
const dateLine = dataPorExtenso();

// Meta do dia: o gestor recebe a do escritório e, à parte, a dele (HJ-05).
const goal = computed(() => data.value?.goal || { target: 0, done: 0 });
const goalPessoal = computed(() => data.value?.goal_pessoal || null);
const goalPct = computed(() => {
  const { target, done } = goal.value;
  if (!target) return 0;
  return Math.min(100, Math.round((done / target) * 100));
});

const startDay = () => router.push(accountScopedRoute('ramon_esteira'));

// ---- Blocos do payload ----------------------------------------------------
const today = computed(() => data.value?.today || {});
const section = key => today.value[key] || { count: 0, items: [] };
const week = computed(() => data.value?.week || {});
const nps = computed(() => week.value.nps || null);
const funnel = computed(() => data.value?.funnel || []);
const conversion = computed(() => data.value?.conversion || []);
const teamWeek = computed(() => data.value?.team_week || []);
const agendaToday = computed(() => data.value?.agenda_today || []);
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
  '!border !border-solid !rounded-xl !p-4 !text-left hover:border-n-strong';
const kpis = computed(() => [
  {
    key: 'overdue',
    value: section('tasks_overdue').count,
    label: t('RAMON.COMMAND.KPI.OVERDUE'),
    class:
      section('tasks_overdue').count > 0 ? 'text-n-ruby-11' : 'text-n-slate-12',
    filter: { overdueTask: true },
  },
  {
    key: 'today',
    value: section('tasks_today').count,
    label: t('RAMON.COMMAND.KPI.TODAY'),
    class: 'text-n-slate-12',
    filter: { taskDueToday: true },
  },
  {
    key: 'stalled',
    value: section('stalled').count,
    label: t('RAMON.COMMAND.KPI.STALLED'),
    class:
      TEXTO_TOM[section('stalled').count > 0 ? TOM_DO_MOTIVO.parado : 'slate'],
    filter: { stalled: true },
  },
  {
    key: 'new_from_lp',
    value: section('new_from_lp').count,
    label: t('RAMON.COMMAND.KPI.NEW_FROM_LP'),
    class: 'text-n-slate-12',
    filter: { newFromLp: true },
  },
  {
    key: 'won_week',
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
    value: brlCompact(data.value?.forecast_total),
    label: t('RAMON.COMMAND.KPI.FORECAST'),
    class: 'text-n-blue-11',
  },
]);

const slaAvgLabel = computed(() => {
  const minutes = sla.value?.avg_first_response_minutes;
  return minutes == null
    ? t('RAMON.COMMAND.SLA.AVG_EMPTY')
    : t('RAMON.COMMAND.SLA.AVG', { minutes });
});

// ---- Sua fila agora = a fila da Esteira ----------------------------------
// Mesma fonte e mesma ordem da Esteira (urgência x dinheiro): o hero é o 1º
// item, a lista são os 5 seguintes. Espaço gira (pula), Feito remove.
const queue = ref([]);
const isQueueLoading = ref(true);
const queueError = ref(false);
const current = computed(() => queue.value[0] || null);

const fetchQueue = async () => {
  isQueueLoading.value = true;
  queueError.value = false;
  try {
    const { data: esteira } = await RamonEsteiraAPI.get();
    queue.value = manterNaFrente(esteira.items || [], current.value?.lead_id);
  } catch (e) {
    // Erro de API não pode virar "fila zerada" comemorativa.
    queueError.value = true;
  } finally {
    isQueueLoading.value = false;
  }
};

const fetchPainel = () => store.dispatch('ramonDashboard/fetch');
// Voltar à aba depois de 2 min atualiza o painel (a agenda, na recepção) e a fila (HJ-22).
const reload = useRecarregarAoVoltar(() => {
  if (painelComercial.value || ehRecepcao.value) fetchPainel();
  if (painelComercial.value) fetchQueue();
});
const carregarTimes = async () => {
  timesErro.value = false;
  try {
    await store.dispatch('teams/get');
    timesProntos.value = true;
  } catch (e) {
    timesErro.value = true;
  }
};
// Tentar de novo: com o time, a fila (se a pessoa vende) vem logo atrás.
const tentarTimes = async () => {
  await carregarTimes();
  if (painelComercial.value && !isAdmin.value) fetchQueue();
};
// Painel e times saem juntos; a fila do gestor também. A do vendedor espera o time (HJ-09).
onMounted(async () => {
  const times = carregarTimes();
  fetchPainel();
  if (isAdmin.value) fetchQueue();
  await times;
  if (painelComercial.value && !isAdmin.value) fetchQueue();
});
const nextItems = computed(() => queue.value.slice(1, 6));

const skip = () => {
  if (queue.value.length > 1) queue.value.push(queue.value.shift());
};

// Clique num item da lista traz ele pra frente da fila (hero).
const jumpTo = index => {
  const [item] = queue.value.splice(index + 1, 1);
  queue.value.unshift(item);
};

// ---- Ações ----------------------------------------------------------------
// Clique num lead → abre o Funil e seleciona o lead (drawer).
const { abrir, abrirLead } = useAbrirNoFunil();

// Clique numa etapa do funil → Funil só com essa etapa: zera o filtro salvo,
// como o KPI (o setFilters já busca).
const openStage = stageId => {
  router.push(accountScopedRoute('ramon_funil'));
  store.dispatch('leads/setFilters', {
    ...EMPTY_FILTERS,
    leadStageId: String(stageId),
  });
};

// Clique num KPI → Funil só com aquele recorte: zera os filtros persistidos
// (sticky) pra o board mostrar exatamente o conjunto contado.
const openFiltered = filter => {
  router.push(accountScopedRoute('ramon_funil'));
  store.dispatch('leads/setFilters', { ...EMPTY_FILTERS, ...filter });
};

const openAgenda = () => router.push(accountScopedRoute('ramon_agenda'));

// Rascunho da IA: gera a resposta, deixa no campo de resposta da conversa
// (rascunho do ReplyBox, lido ao montar) e abre o dock. Nada é enviado.
const isDrafting = ref(false);
const aiDraft = async () => {
  const item = current.value;
  if (!item?.conversation_id || isDrafting.value) return;
  isDrafting.value = true;
  try {
    const { data: draft } = await RamonCopilotAPI.generate(
      item.conversation_id,
      'draft'
    );
    await store.dispatch('draftMessages/set', {
      key: `draft-${item.conversation_id}-REPLY`,
      message: draft.content,
    });
    abrir(item);
  } catch (e) {
    useAlert(t('RAMON.COMMAND.QUEUE.AI_DRAFT_ERROR'));
  } finally {
    isDrafting.value = false;
  }
};

// Feito: o mesmo "Feito" da Esteira (conta na meta do dia e tira o lead da
// fila de hoje); o refetch do painel atualiza a meta.
const isActing = ref(false);
const markDone = async () => {
  const item = current.value;
  if (!item || isActing.value) return;
  isActing.value = true;
  try {
    const { data: feito } = await RamonEsteiraAPI.done(item.lead_id);
    queue.value.shift();
    store.dispatch('ramonDashboard/fetch');
    // HJ-12: um F sem querer volta pelo "Desfazer" do aviso (item no topo, meta relida).
    oferecerDesfazerNaEsteira(
      t('RAMON.ESTEIRA.DONE_TOAST'),
      feito?.atividade_id,
      () => {
        queue.value.unshift(item);
        store.dispatch('ramonDashboard/fetch');
      }
    );
  } catch (e) {
    useAlert(t('RAMON.ESTEIRA.ACTION_ERROR'));
  } finally {
    isActing.value = false;
  }
};

// Atalhos reais da fila (mudos com campo focado — o composable cuida disso;
// a página não tem modais próprios).
const canAct = () =>
  painelComercial.value &&
  !isLoading.value &&
  !hasError.value &&
  !isQueueLoading.value &&
  !queueError.value &&
  !!current.value;
useKeyboardEvents({
  Space: {
    action: e => {
      if (!canAct()) return;
      e.preventDefault();
      skip();
    },
  },
  KeyF: {
    action: () => {
      if (canAct()) markDone();
    },
  },
});
</script>

<template>
  <PaginaIntranet
    :titulo="t(greetingKey, { name: firstName })"
    :subtitulo="dateLine"
    largura="cheia"
  >
    <!-- saudação + data embaixo (subtítulo, como na Esteira: as abas do Hoje não pulam);
         à direita, a meta do dia em duas linhas e o CTA -->
    <template #acoes>
      <!-- nunca quebra: em 1024 o bloco descia para baixo do título e as abas pulavam -->
      <div class="flex flex-nowrap items-center gap-4">
        <div v-if="painelComercial" data-testid="daily-goal" class="text-right">
          <p :class="TITULO">
            {{
              goalPessoal
                ? t('RAMON.COMMAND.GOAL_LABEL_TIME')
                : t('RAMON.COMMAND.GOAL_LABEL')
            }}
          </p>
          <!-- abaixo de xl, sem a barra (os números bastam): cabe ao lado do título -->
          <div class="flex items-center gap-2 mt-1.5 whitespace-nowrap">
            <span
              data-testid="daily-goal-barra"
              class="hidden xl:block w-40 h-1.5 overflow-hidden rounded-full bg-n-alpha-2"
            >
              <span
                class="block h-full rounded-full bg-n-blue-9 transition-all duration-200"
                :style="{ width: `${goalPct}%` }"
              />
            </span>
            <span
              class="font-mono text-[13px] font-medium tabular-nums text-n-slate-12"
            >
              {{
                t('RAMON.COMMAND.GOAL_PROGRESS', {
                  done: goal.done,
                  target: goal.target,
                })
              }}
            </span>
            <!-- na linha da barra: a meta fica em duas linhas e não desce as abas -->
            <span
              v-if="goalPessoal"
              data-testid="daily-goal-pessoal"
              class="font-mono text-[11px] tabular-nums text-n-slate-10"
            >
              {{
                t('RAMON.COMMAND.GOAL_PESSOAL', {
                  done: goalPessoal.done,
                  target: goalPessoal.target,
                })
              }}
            </span>
          </div>
        </div>
        <!-- 7.5: um principal por tela. Com lead na fila, é o "Abrir conversa" dela e este vira o
             secundário do cabeçalho; sem lead (fila vazia, carregando ou com erro), este é o principal. -->
        <template v-if="painelComercial">
          <button
            v-if="current"
            type="button"
            :class="[BOTAO_CABECALHO, TOQUE_CELULAR]"
            data-testid="start-day"
            @click="startDay"
          >
            <span class="i-lucide-play size-4" />
            {{ t('RAMON.COMMAND.START_DAY') }}
          </button>
          <Button
            v-else
            :class="TOQUE_CELULAR"
            data-testid="start-day"
            icon="i-lucide-play"
            :label="t('RAMON.COMMAND.START_DAY')"
            @click="startDay"
          />
        </template>
      </div>
    </template>
    <!-- 7.1: "Começar o dia" é a ação; Placar e Recarregar vão para o "⋯" -->
    <template v-if="isAdmin || painelComercial || ehRecepcao" #menu>
      <button
        v-if="isAdmin"
        type="button"
        role="menuitem"
        data-testid="abrir-placar"
        :class="[ITEM_MENU, TOQUE_CELULAR]"
        @click="router.push(accountScopedRoute('ramon_tv'))"
      >
        <span class="i-lucide-tv size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.COMMAND.PLACAR') }}
      </button>
      <button
        v-if="painelComercial || ehRecepcao"
        type="button"
        role="menuitem"
        data-testid="reload"
        :class="[ITEM_MENU, TOQUE_CELULAR]"
        :disabled="isFetching"
        @click="reload"
      >
        <span class="i-lucide-refresh-cw size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.COMMAND.RELOAD') }}
      </button>
    </template>

    <!-- Recepção: atendimentos de hoje com "Chegou" (opção A, 20/10) -->
    <AvisoFalha
      v-if="timesErro && !isAdmin"
      data-testid="times-erro"
      :frase="t('RAMON.COMMAND.TIMES_ERRO')"
      @tentar="tentarTimes"
    />

    <AtendimentosHoje v-if="ehRecepcao" />

    <!-- Recepção: a agenda do dia, sem o painel comercial (HJ-09) -->
    <section
      v-if="ehRecepcao && !painelComercial"
      class="flex flex-col gap-2.5"
    >
      <h2 :class="TITULO">{{ t('RAMON.COMMAND.AGENDA.TITLE') }}</h2>
      <AgendaToday
        :items="agendaToday"
        @select="abrirLead"
        @view-week="openAgenda"
      />
    </section>

    <!-- Tarefas do ADVBOX: agenda (jurídico) + peças da esteira para revisar.
         Só jurídico e admin: a tarefa da esteira vai para o Eduardo (09/11) e
         cada abertura gasta cota do ADVBOX. -->
    <MeuDiaAdvbox v-if="ehJuridico || isAdmin" :com-agenda="ehJuridico" />

    <!-- Enquanto você dormia (copiloto noturno) — some quando 0 pendentes -->
    <NightCopilot v-if="painelComercial" :foco="focoSugestoes" />

    <!-- Painel comercial: gestor e quem vende (HJ-09) -->
    <!-- Carregando: esqueleto com a forma dos 6 números, da fila e da coluna da direita (7.2) -->
    <div
      v-if="painelComercial && isLoading"
      data-testid="command-skeleton"
      aria-busy="true"
      class="flex flex-col gap-5"
    >
      <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
        <div
          v-for="n in 6"
          :key="n"
          :class="CARTAO"
          class="flex flex-col gap-2"
        >
          <span :class="ESQUELETO" class="h-8 w-14" />
          <span :class="ESQUELETO" class="h-3 w-20" />
        </div>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5">
        <div :class="CARTAO" class="flex flex-col gap-3">
          <span :class="ESQUELETO" class="h-3 w-32" />
          <span :class="ESQUELETO" class="h-5 w-48" />
          <span :class="ESQUELETO" class="h-4 w-full" />
          <span :class="ESQUELETO" class="h-4 w-3/4" />
          <span :class="ESQUELETO" class="mt-2 h-8 w-40 !rounded-lg" />
        </div>
        <div class="flex flex-col gap-3">
          <div
            v-for="n in 2"
            :key="n"
            :class="CARTAO"
            class="flex flex-col gap-2.5"
          >
            <span :class="ESQUELETO" class="h-3 w-24" />
            <EsqueletoLinhas class="-mx-2" :apoio="false" />
          </div>
        </div>
      </div>
    </div>

    <!-- Erro de carga: aviso com "Tentar de novo" em vez de fingir "tudo em dia" -->
    <div v-else-if="painelComercial && hasError" data-testid="command-error">
      <AvisoFalha :frase="t('RAMON.COMMAND.LOAD_ERROR')" @tentar="reload" />
    </div>

    <div v-else-if="painelComercial" class="flex flex-col gap-5">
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
            @click="kpi.filter && openFiltered(kpi.filter)"
          >
            <p
              class="font-mono text-2xl leading-8 font-medium tabular-nums"
              :class="kpi.class"
            >
              {{ kpi.value }}
            </p>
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
      </div>

      <!-- Grid principal: fila (1.5fr) + coluna direita (1fr) -->
      <div class="grid items-start grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5">
        <!-- Sua fila agora (= fila da Esteira); recarregando, fica esmaecida -->
        <div
          data-testid="queue-coluna"
          class="flex flex-col gap-2.5 min-w-0"
          :class="isQueueLoading && current && RECARREGANDO"
        >
          <div class="flex items-baseline justify-between">
            <h2 :class="TITULO">{{ t('RAMON.COMMAND.QUEUE.TITLE') }}</h2>
            <span class="text-[11px] text-n-slate-10">
              {{ t('RAMON.COMMAND.QUEUE.SORTED_BY') }}
            </span>
          </div>

          <div
            v-if="isQueueLoading && !current"
            data-testid="queue-skeleton"
            :class="CARTAO"
            class="flex flex-col gap-3"
          >
            <span :class="ESQUELETO" class="h-5 w-48" />
            <span class="flex gap-2">
              <span :class="ESQUELETO" class="h-5 w-24 !rounded-full" />
              <span :class="ESQUELETO" class="h-5 w-20 !rounded-full" />
            </span>
            <span :class="ESQUELETO" class="mt-2 h-8 w-40 !rounded-lg" />
          </div>

          <!-- Erro de carga: distinto da fila zerada -->
          <div v-else-if="queueError" data-testid="queue-error">
            <AvisoFalha
              :frase="t('RAMON.ESTEIRA.LOAD_ERROR')"
              @tentar="fetchQueue"
            />
          </div>

          <div
            v-else-if="current"
            data-testid="queue-hero"
            :class="[CARTAO_STATUS, FILETE[tomMotivo(current.reasons[0]?.key)]]"
            class="!p-5"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2.5">
                  <p
                    class="text-2xl font-semibold leading-tight text-n-slate-12"
                  >
                    {{ current.name }}
                  </p>
                  <span v-if="current.stage_name" :class="[CHIP, TOM.slate]">
                    {{ current.stage_name }}
                  </span>
                </div>
                <div
                  data-testid="queue-hero-chips"
                  class="flex flex-wrap gap-1.5 mt-2"
                >
                  <span
                    v-for="reason in current.reasons"
                    :key="reason.key"
                    :class="[CHIP, TOM[tomMotivo(reason.key)]]"
                  >
                    {{ reasonLabel(t, reason) }}
                  </span>
                </div>
              </div>
              <span
                v-if="current.value"
                data-testid="queue-hero-value"
                class="flex-none font-mono text-sm font-medium tabular-nums text-n-slate-12"
              >
                {{ money(current.value) }}
              </span>
            </div>
            <div
              class="flex flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-n-weak"
            >
              <Button
                :class="TOQUE_CELULAR"
                data-testid="queue-open-conversation"
                sm
                icon="i-lucide-message-square"
                :label="t('RAMON.COMMAND.QUEUE.OPEN_CONVERSATION')"
                @click="abrir(current)"
              />
              <Button
                v-if="current.conversation_id"
                :class="TOQUE_CELULAR"
                data-testid="queue-ai-draft"
                sm
                faded
                slate
                icon="i-lucide-sparkles"
                :label="t('RAMON.COMMAND.QUEUE.AI_DRAFT')"
                :is-loading="isDrafting"
                :disabled="isDrafting"
                @click="aiDraft"
              />
              <Button
                :class="TOQUE_CELULAR"
                data-testid="queue-done"
                sm
                faded
                :disabled="isActing"
                @click="markDone"
              >
                {{ t('RAMON.COMMAND.QUEUE.DONE') }}
                <!-- celular: sem dica de teclado (Padrões Astryx) -->
                <kbd :class="ATALHO" class="hidden md:inline">
                  {{ t('RAMON.ESTEIRA.KEY.DONE') }}
                </kbd>
              </Button>
              <!-- celular: sem dica de teclado (7.9) -->
              <span
                data-testid="queue-hint"
                class="ml-auto hidden text-[11px] text-n-slate-10 md:inline"
              >
                {{ t('RAMON.COMMAND.QUEUE.HINT') }}
              </span>
            </div>
          </div>

          <!-- Fila zerada -->
          <div
            v-else
            data-testid="queue-empty"
            :class="CARTAO"
            class="py-8 text-center"
          >
            <span
              class="inline-flex items-center justify-center mb-2 rounded-full size-10"
              :class="TOM.teal"
            >
              <span class="i-lucide-check-check size-5" />
            </span>
            <p class="text-sm font-medium text-n-slate-12">
              {{ t('RAMON.COMMAND.QUEUE.EMPTY_TITLE') }}
            </p>
            <p class="mt-0.5 text-xs text-n-slate-10">
              {{ t('RAMON.COMMAND.QUEUE.EMPTY_BODY') }}
            </p>
          </div>

          <!-- Próximos da fila -->
          <div
            v-if="!queueError && nextItems.length"
            data-testid="queue-next"
            :class="CARTAO"
            class="flex flex-col !p-1.5"
          >
            <button
              v-for="(item, index) in nextItems"
              :key="item.lead_id"
              type="button"
              data-testid="queue-next-item"
              :class="[LINHA, TOQUE_CELULAR]"
              class="flex items-center gap-3 !px-2.5 !py-2"
              @click="jumpTo(index)"
            >
              <span
                class="flex-none rounded-full size-1.5"
                :class="severityDotClass(item)"
              />
              <span
                class="font-medium truncate text-n-slate-12"
                :class="TEXTO_UI"
              >
                {{ item.name }}
              </span>
              <span class="truncate text-n-slate-10" :class="TEXTO_META">
                {{ reasonLabel(t, item.reasons[0]) }}
              </span>
              <span
                class="flex-none ml-auto font-mono text-xs tabular-nums"
                :class="item.value ? 'text-n-blue-11' : 'text-n-slate-10'"
              >
                {{ item.value ? brlCompact(item.value) : '—' }}
              </span>
            </button>
          </div>
        </div>

        <!-- Coluna direita: agenda, conversão, time -->
        <div class="flex flex-col gap-2.5 min-w-0">
          <h2 :class="TITULO">{{ t('RAMON.COMMAND.AGENDA.TITLE') }}</h2>
          <AgendaToday
            :items="agendaToday"
            @select="abrirLead"
            @view-week="openAgenda"
          />

          <h2 :class="TITULO" class="mt-2.5">
            {{ t('RAMON.COMMAND.FUNNEL.TITLE') }}
          </h2>
          <FunnelConversion
            :stages="funnel"
            :conversion="conversion"
            @stage-select="openStage"
          />

          <h2 :class="TITULO" class="mt-2.5">
            {{ t('RAMON.COMMAND.TEAM.TITLE') }}
          </h2>
          <TeamWeek :team="teamWeek" :nps="nps" />
        </div>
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
