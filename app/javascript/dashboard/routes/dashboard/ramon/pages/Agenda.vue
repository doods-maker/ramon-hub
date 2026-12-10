<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import { useRoute, useRouter } from 'vue-router';
import { useAbrirNoFunil } from '../composables/useAbrirNoFunil';
import { useDockNaTela } from '../composables/useDockNaTela';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { useAccount } from 'dashboard/composables/useAccount';
import ramonAgendaAPI from 'dashboard/api/ramonAgenda';
import Button from 'dashboard/components-next/button/Button.vue';
import ConexaoGoogle from '../components/agenda/ConexaoGoogle.vue';
import ConversationDock from '../components/kanban/ConversationDock.vue';
import AvatarIniciais from '../components/AvatarIniciais.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import Janela from '../components/Janela.vue';
import LeadNextAction from '../components/lead/LeadNextAction.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import Segmentado from '../components/Segmentado.vue';
import {
  BOTAO_CABECALHO,
  CAMPO,
  CARTAO,
  CHIP,
  ESQUELETO,
  FOCO_ANEL,
  LINHA,
  LINHA_FIXA,
  LINK,
  RODAPE_JANELA,
  FOCO_ANEL_DENTRO,
  ROTULO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  SOMBRA_XS,
  TEXTO_META,
  TITULO,
  TOM,
  TEXTO_UI,
  textoFeito,
} from '../helpers/ui';

const { t } = useI18n();
const store = useStore();
const getters = useStoreGetters();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const route = useRoute();

// ---- estado da visão: dia | semana | mês, ancorado numa data de referência
const VIEWS = ['day', 'week', 'month'];
const KIND_FILTERS = ['all', 'meeting', 'follow_up'];
const opcoesDeVisao = computed(() =>
  VIEWS.map(v => ({
    valor: v,
    rotulo: t(`RAMON.AGENDA.VIEW_${v.toUpperCase()}`),
    testid: `agenda-view-${v}`,
  }))
);
const opcoesDeTipo = computed(() =>
  KIND_FILTERS.map(k => ({
    valor: k,
    rotulo: t(`RAMON.AGENDA.FILTER_${k.toUpperCase()}`),
    testid: `agenda-filter-${k}`,
  }))
);
// Pessoas: multisseleção no trilho do segmentado (mesma pele, aria-pressed em cada uma).
const BOTAO_PESSOA = `${SEGMENTADO_BOTAO} shrink-0 whitespace-nowrap px-3 ${FOCO_ANEL_DENTRO}`;
const LIGADA = `${SEGMENTADO_ATIVO} ${SOMBRA_XS}`;

// view e filtro persistem em localStorage; a âncora de data é volátil.
const VIEW_KEY = 'ramon_agenda_view';
const KIND_KEY = 'ramon_agenda_kind';
const PESSOAS_KEY = 'ramon_agenda_pessoas';
const loadPref = (key, valid, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return valid.includes(value) ? value : fallback;
  } catch (e) {
    return fallback;
  }
};

const view = ref(loadPref(VIEW_KEY, VIEWS, 'week'));
const anchor = ref(new Date());
// Filtro por tipo: all | meeting | follow_up (follow_up = tudo que não é reunião)
const kindFilter = ref(loadPref(KIND_KEY, KIND_FILTERS, 'all'));
// Pessoas: ids selecionados (vazio = todas). Padrão: gestor vê todas, agente vê
// as suas. "Minhas" é o atalho que seleciona só o usuário atual.
const me = computed(() => getters.getCurrentUserID?.value);
const loadPessoas = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PESSOAS_KEY));
    if (Array.isArray(saved)) return saved.filter(Number.isInteger);
  } catch (e) {
    // localStorage indisponível ou valor inválido: cai no padrão
  }
  return getters.getCurrentRole?.value === 'administrator'
    ? []
    : [getters.getCurrentUserID?.value];
};
const pessoas = ref(loadPessoas());
const membros = ref([]);
const googleItems = ref([]);
const googleErro = ref(false);

watch([view, kindFilter], () => {
  try {
    localStorage.setItem(VIEW_KEY, view.value);
    localStorage.setItem(KIND_KEY, kindFilter.value);
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
});
watch(pessoas, () => {
  try {
    localStorage.setItem(PESSOAS_KEY, JSON.stringify(pessoas.value));
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
});

// Pessoa = etiqueta neutra com as iniciais (pastel por nome, AvatarIniciais). Cor de status
// (ruby de "vencida", teal, âmbar) nunca identifica pessoa (HJ-17, Padrões Astryx "Densidade").
const CHIP_PESSOA = `${CHIP} ${TOM.slate} !ps-0.5`;
const nomeDe = userId => membros.value.find(m => m.id === userId)?.name;
const primeiroNome = name => (name || '').split(' ')[0];

const togglePessoa = id => {
  pessoas.value = pessoas.value.includes(id)
    ? pessoas.value.filter(x => x !== id)
    : [...pessoas.value, id];
};
const soMinhas = () => {
  pessoas.value = [me.value];
};
const apenasMinhas = computed(
  () => pessoas.value.length === 1 && pessoas.value[0] === me.value
);

// Segunda-feira 00:00 da semana da data dada.
const startOfWeek = date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};
const startOfMonth = date => new Date(date.getFullYear(), date.getMonth(), 1);

const dayKey = d => d.toDateString();
const isToday = d => dayKey(d) === dayKey(new Date());
const isWeekend = d => d.getDay() === 0 || d.getDay() === 6;
const inAnchorMonth = d => d.getMonth() === anchor.value.getMonth();

const matchesKind = task => {
  if (task.google) return kindFilter.value !== 'follow_up';
  if (kindFilter.value === 'all') return true;
  if (kindFilter.value === 'meeting') return task.kind === 'meeting';
  return task.kind !== 'meeting';
};

// Pessoa da tarefa: dono da agenda da reunião, SDR/Closer do lead ou quem criou.
const pessoasDaTarefa = task =>
  [task.agenda_user_id, task.sdr_id, task.closer_id, task.user_id].filter(
    Boolean
  );
const matchesPessoa = task => {
  if (task.google) return true; // já filtrado no servidor
  if (!pessoas.value.length) return true;
  return pessoasDaTarefa(task).some(id => pessoas.value.includes(id));
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
// vencida = aberta de um dia que já passou (a de hoje fica no horário dela)
const isOverdue = task =>
  !task.google && !task.completed_at && new Date(task.due_at) < startOfToday();
const isDoneToday = task =>
  Boolean(task.completed_at) &&
  dayKey(new Date(task.completed_at)) === dayKey(new Date());

// Concluída só aparece no dia em que foi feita (apagada, com check); vencida
// sai do dia dela e fica fixada no topo de Hoje.
const tasksByDay = computed(() => {
  const map = {};
  const vencidas = [];
  [...getters['leadTasks/getAccountTasks'].value, ...googleItems.value].forEach(
    task => {
      if (!task.due_at || (task.completed_at && !isDoneToday(task))) return;
      if (!matchesKind(task) || !matchesPessoa(task)) return;
      if (isOverdue(task)) {
        vencidas.push(task);
        return;
      }
      const key = dayKey(new Date(task.due_at));
      if (!map[key]) map[key] = [];
      map[key].push(task);
    }
  );
  // dentro do dia, por horário
  Object.values(map).forEach(list =>
    list.sort((a, b) => new Date(a.due_at) - new Date(b.due_at))
  );
  if (vencidas.length) {
    const hoje = dayKey(new Date());
    map[hoje] = [...vencidas, ...(map[hoje] || [])];
  }
  return map;
});

// ---- dias visíveis por visão
const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

const days = computed(() => {
  if (view.value === 'day') return [new Date(anchor.value)];
  if (view.value === 'week') {
    const start = startOfWeek(anchor.value);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  // mês: da segunda antes do dia 1 até completar semanas inteiras
  const first = startOfMonth(anchor.value);
  const start = startOfWeek(first);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  // round, não ceil: a transição de horário de verão desloca o span em ±1h e
  // ceil inflaria um mês exato de 5 semanas para 6.
  const weeks = Math.round(((last - start) / 86400000 + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
});

// Compromissos do Google do comercial (cinza, só leitura). Falha aqui não
// derruba a agenda: some o Google e avisa; 403 = fora do comercial (sem Google).
const pedidosGoogle = useUltimoPedido();
const loadGoogle = async (ini, fim) => {
  const vale = pedidosGoogle.novo();
  try {
    const { data } = await ramonAgendaAPI.google({
      from: ini.toISOString(),
      to: fim.toISOString(),
      user_ids: pessoas.value,
    });
    if (!vale()) return;
    membros.value = data.membros || [];
    if (membros.value.length) {
      // ids que saíram do comercial somem da seleção (vazio = Todas)
      const validos = membros.value.map(m => m.id);
      const filtrados = pessoas.value.filter(id => validos.includes(id));
      if (filtrados.length !== pessoas.value.length) pessoas.value = filtrados;
    }
    googleErro.value = Boolean(data.erros?.length);
    googleItems.value = (data.payload || []).map((e, i) => ({
      id: `g-${e.user_id}-${i}`,
      google: true,
      kind: 'google',
      user_id: e.user_id,
      title: `${t('RAMON.AGENDA.GOOGLE')} · ${e.titulo}`,
      due_at: e.inicio,
      fim_at: e.fim,
      link: e.link,
    }));
  } catch (e) {
    if (!vale()) return;
    googleItems.value = [];
    googleErro.value = e?.response?.status !== 403;
  }
};

const periodo = () => {
  const ini = new Date(days.value[0]);
  const fim = new Date(days.value[days.value.length - 1]);
  fim.setHours(23, 59, 59, 999);
  return { ini, fim };
};

// Período visível inteiro (abertas + feitas hoje + vencidas); o store troca
// as tarefas do período pelas do servidor — o que foi concluído ou cancelado
// em outra tela some sem F5. Filtros de tipo e dono são client-side.
const reload = () => {
  const { ini, fim } = periodo();
  loadGoogle(ini, fim);
  return store.dispatch('leadTasks/fetchAccountScope', {
    scope: 'agenda',
    from: ini.toISOString(),
    to: fim.toISOString(),
  });
};

onMounted(() => {
  // volta do OAuth: ?google=ok|erro
  const retorno = route.query?.google;
  if (retorno === 'ok') useAlert(t('RAMON.AGENDA.GOOGLE_CONECTADO'));
  else if (retorno === 'erro') useAlert(t('RAMON.AGENDA.GOOGLE_ERRO'));
  if (retorno) router.replace({ query: {} });
  reload();
});

const isFetching = computed(
  () => getters['leadTasks/getUIFlags'].value.isFetching
);
const hasError = computed(() => getters['leadTasks/getUIFlags'].value.hasError);

const dayLabel = d =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d);
const dateLabel = d =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(
    d
  );
const timeLabel = iso =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
const monthLabel = d =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
    d
  );
const fullDayLabel = d =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(d);

// chip de horário: feita = cinza com check; reunião = azul; follow-up = cinza
const chipTom = task => {
  if (task.google || task.completed_at) return TOM.slate;
  return task.kind === 'meeting' ? TOM.blue : TOM.slate;
};
// vencida mostra o dia de origem junto da hora
// evento de dia inteiro do Google: começa 00:00 e dura ≥ 24h
const isDiaTodo = task => {
  const ini = new Date(task.due_at);
  return (
    task.google &&
    ini.getHours() === 0 &&
    ini.getMinutes() === 0 &&
    task.fim_at &&
    new Date(task.fim_at) - ini >= 86400000
  );
};
const horaDe = task => {
  if (isDiaTodo(task)) return t('RAMON.AGENDA.DIA_TODO');
  if (isOverdue(task)) {
    return `${dateLabel(new Date(task.due_at))} ${timeLabel(task.due_at)}`;
  }
  return timeLabel(task.due_at);
};
const chipIcone = task => {
  if (task.google) return 'i-lucide-calendar';
  if (task.completed_at) return 'i-lucide-check';
  return task.kind === 'meeting' ? 'i-lucide-calendar-clock' : 'i-lucide-bell';
};

// Reunião: chip da pessoa (cor estável) e formato (Meet com link × ligação).
const pessoaDaReuniao = task =>
  task.kind === 'meeting' && task.agenda_user_id
    ? primeiroNome(task.agenda_user_name || nomeDe(task.agenda_user_id))
    : null;
const abrirMeet = task => window.open(task.meet_url, '_blank', 'noopener');

// Cabeçalho dos dias da semana no mês (seg…dom, derivado de uma semana real).
const weekdayHeaders = computed(() => {
  const start = startOfWeek(new Date());
  return Array.from({ length: 7 }, (_, i) => dayLabel(addDays(start, i)));
});

const rangeLabel = computed(() => {
  if (view.value === 'day') return fullDayLabel(anchor.value);
  if (view.value === 'week') {
    const start = startOfWeek(anchor.value);
    return `${dateLabel(start)} – ${dateLabel(addDays(start, 6))}`;
  }
  return monthLabel(anchor.value);
});

// ---- navegação
const shift = offset => {
  const d = new Date(anchor.value);
  if (view.value === 'day') d.setDate(d.getDate() + offset);
  else if (view.value === 'week') d.setDate(d.getDate() + offset * 7);
  else d.setMonth(d.getMonth() + offset, 1);
  anchor.value = d;
};
const goToday = () => {
  anchor.value = new Date();
};

// <input type="month"> nativo: escolher o mês de qualquer visão.
const monthValue = computed(() => {
  const d = anchor.value;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
});
const onMonthPick = event => {
  const value = event.target.value;
  // Firefox desktop renderiza type="month" como texto livre: só aceita YYYY-MM.
  if (!/^\d{4}-\d{2}$/.test(value)) return;
  const [year, month] = value.split('-').map(Number);
  anchor.value = new Date(year, month - 1, 1);
};

// Clique num dia do mês → abre a visão do dia.
const openDay = day => {
  anchor.value = new Date(day);
  view.value = 'day';
};

// Clicar num compromisso do hub abre as ações dele ali mesmo (HJ-10): Concluir e Remarcar são os do
// painel do lead (LeadNextAction com a tarefa clicada), mais Meet, conversa ao lado e "Abrir lead".
// O do Google não tem lead nem ação: não é botão.
const { abrirLead } = useAbrirNoFunil();
const { abrirConversa } = useDockNaTela();
const compromissoId = ref(null);
const compromisso = computed(
  () =>
    getters['leadTasks/getAccountTasks'].value.find(
      task => task.id === compromissoId.value
    ) || null
);
// Uma linha por compromisso, na visão dia e na semana: do hub e aberto = botão que abre as ações;
// do Google ou já feito = linha fixa, sem hover (nada para fazer nela, nunca abre janela vazia).
const linha = task =>
  task.google || task.completed_at
    ? { is: 'div', attrs: { class: LINHA_FIXA, 'data-testid': 'agenda-item' } }
    : {
        is: 'button',
        attrs: {
          type: 'button',
          class: [LINHA, FOCO_ANEL],
          'data-testid': 'agenda-task',
          onClick: () => {
            compromissoId.value = task.id;
          },
        },
      };
const fecharCompromisso = () => {
  compromissoId.value = null;
};
// Concluiu com a janela aberta: ela fecha sozinha. Cancelou: a tarefa sai do store e o v-if fecha.
watch(
  () => compromisso.value?.completed_at,
  (feita, antes) => {
    if (feita && !antes) fecharCompromisso();
  }
);
const conversaDoCompromisso = () => {
  const id = compromisso.value.conversation_id;
  fecharCompromisso();
  abrirConversa(id);
};
const leadDoCompromisso = () => {
  const id = compromisso.value.lead_id;
  fecharCompromisso();
  abrirLead(id);
};
const quandoDoCompromisso = computed(() =>
  compromisso.value
    ? `${fullDayLabel(new Date(compromisso.value.due_at))} · ${timeLabel(compromisso.value.due_at)}`
    : ''
);

const hasVisibleTasks = computed(() =>
  days.value.some(day => tasksByDay.value[dayKey(day)])
);

// trocou a seleção de pessoas → refaz só o Google (as tarefas filtram no cliente)
watch(pessoas, () => {
  const { ini, fim } = periodo();
  loadGoogle(ini, fim);
});

// trocou o período (navegação, visão, mês) → busca o período novo
watch(
  () => `${dayKey(days.value[0])}|${days.value.length}`,
  () => reload()
);
</script>

<template>
  <PaginaIntranet :titulo="t('RAMON.AGENDA.TITLE')" :subtitulo="rangeLabel">
    <!-- navegar no período é filtro, não ação (7.1) -->
    <template #filtros>
      <Button
        v-tooltip.top="t('RAMON.AGENDA.PREV')"
        sm
        faded
        slate
        icon="i-lucide-chevron-left"
        :aria-label="t('RAMON.AGENDA.PREV')"
        @click="shift(-1)"
      />
      <Button
        sm
        faded
        slate
        :label="t('RAMON.AGENDA.TODAY')"
        @click="goToday"
      />
      <Button
        v-tooltip.top="t('RAMON.AGENDA.NEXT')"
        sm
        faded
        slate
        icon="i-lucide-chevron-right"
        :aria-label="t('RAMON.AGENDA.NEXT')"
        @click="shift(1)"
      />
    </template>
    <template #acoes>
      <ConexaoGoogle compacto />
    </template>

    <!-- Barra de controles numa altura só (32): visão, tipo e pessoas à esquerda, mês à direita.
         Visão e tipo são seletores segmentados (7.4); as pessoas, multisseleção no mesmo trilho,
         cada uma com aria-pressed e a cor dela quando ligada. -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-4">
        <Segmentado
          v-model="view"
          data-testid="agenda-view-switch"
          :rotulo="t('RAMON.AGENDA.GRUPO_VISAO')"
          :opcoes="opcoesDeVisao"
        />
        <div data-testid="agenda-tipo" class="flex items-center gap-2">
          <span aria-hidden="true" :class="ROTULO">
            {{ t('RAMON.AGENDA.GRUPO_TIPO') }}
          </span>
          <Segmentado
            v-model="kindFilter"
            :rotulo="t('RAMON.AGENDA.GRUPO_TIPO')"
            :opcoes="opcoesDeTipo"
          />
        </div>
        <div class="flex items-center gap-2">
          <span aria-hidden="true" :class="ROTULO">
            {{ t('RAMON.AGENDA.PESSOAS') }}
          </span>
          <div
            role="group"
            :aria-label="t('RAMON.AGENDA.PESSOAS')"
            data-testid="agenda-pessoas"
            class="max-w-full overflow-x-auto overflow-y-hidden"
            :class="SEGMENTADO"
          >
            <button
              type="button"
              data-testid="agenda-pessoas-minhas"
              :aria-pressed="apenasMinhas"
              :class="[BOTAO_PESSOA, apenasMinhas && LIGADA]"
              @click="soMinhas"
            >
              {{ t('RAMON.AGENDA.OWNER_MINE') }}
            </button>
            <button
              type="button"
              data-testid="agenda-pessoas-todas"
              :aria-pressed="!pessoas.length"
              :class="[BOTAO_PESSOA, !pessoas.length && LIGADA]"
              @click="pessoas = []"
            >
              {{ t('RAMON.AGENDA.TODAS_PESSOAS') }}
            </button>
            <button
              v-for="m in membros"
              :key="m.id"
              type="button"
              data-testid="agenda-pessoa"
              :aria-pressed="pessoas.includes(m.id)"
              :class="[BOTAO_PESSOA, pessoas.includes(m.id) && LIGADA]"
              @click="togglePessoa(m.id)"
            >
              <!-- as iniciais são a legenda das etiquetas dos compromissos -->
              <span class="inline-flex items-center gap-1.5">
                <AvatarIniciais :nome="m.name" :tamanho="16" />
                {{ primeiroNome(m.name) }}
              </span>
            </button>
          </div>
        </div>
      </div>
      <label :class="ROTULO" class="!flex-row items-center">
        {{ t('RAMON.AGENDA.PICK_MONTH') }}
        <input
          type="month"
          data-testid="agenda-month-pick"
          :class="CAMPO"
          class="!w-44"
          :value="monthValue"
          @change="onMonthPick"
        />
      </label>
    </div>

    <p
      v-if="googleErro"
      data-testid="agenda-google-erro"
      class="text-xs text-n-amber-11"
    >
      {{ t('RAMON.AGENDA.GOOGLE_ERRO') }}
    </p>

    <!-- Esqueleto com a forma da visão (dia = um cartão com linhas; semana/mês = 7 colunas),
         enquanto carrega sem nada em cache (7.2) -->
    <div
      v-if="isFetching && !hasVisibleTasks"
      data-testid="agenda-skeleton"
      aria-busy="true"
      :class="
        view === 'day'
          ? 'w-full max-w-2xl mx-auto'
          : 'grid grid-cols-7 gap-2 min-w-[840px]'
      "
    >
      <div
        v-for="col in view === 'day' ? 1 : 7"
        :key="col"
        :class="CARTAO"
        class="flex flex-col gap-3 !p-3"
      >
        <span :class="ESQUELETO" class="h-3 w-16" />
        <EsqueletoLinhas class="-mx-2" />
      </div>
    </div>

    <!-- Erro de carga: aviso com "Tentar de novo" em vez de fingir agenda vazia -->
    <div v-else-if="hasError && !hasVisibleTasks" data-testid="agenda-error">
      <AvisoFalha :frase="t('RAMON.AGENDA.LOAD_ERROR')" @tentar="reload" />
    </div>

    <!-- VISÃO DIA -->
    <div v-else-if="view === 'day'" class="w-full max-w-2xl mx-auto">
      <div
        :class="[CARTAO, isToday(anchor) ? '!border-n-blue-8' : '']"
        class="flex flex-col !p-0"
      >
        <div
          :class="[TITULO, isToday(anchor) ? '!text-n-blue-11' : '']"
          class="px-4 py-3 border-b border-n-weak"
        >
          {{ fullDayLabel(anchor) }}
        </div>
        <div class="flex flex-col p-2">
          <component
            :is="linha(task).is"
            v-for="(task, index) in tasksByDay[dayKey(anchor)] || []"
            v-bind="linha(task).attrs"
            :key="task.id"
            :class="[
              index > 0
                ? 'border-t border-solid border-n-weak !rounded-none'
                : '',
            ]"
            class="flex items-start gap-3 !py-2.5"
          >
            <span
              :class="[CHIP, chipTom(task)]"
              class="flex-none mt-0.5 font-mono tabular-nums"
            >
              <span :class="chipIcone(task)" class="size-3 flex-shrink-0" />
              {{ horaDe(task) }}
            </span>
            <span
              v-if="isOverdue(task)"
              :class="[CHIP, TOM.ruby]"
              class="flex-none mt-0.5"
              data-testid="agenda-overdue"
            >
              {{ t('RAMON.AGENDA.OVERDUE') }}
            </span>
            <span class="flex flex-col flex-1 min-w-0">
              <span
                data-testid="agenda-titulo"
                class="text-sm font-medium"
                :class="textoFeito(task.completed_at)"
              >
                {{ task.title }}
              </span>
              <span
                v-if="task.lead_name"
                class="text-xs truncate text-n-slate-10"
              >
                {{ task.lead_name }}
              </span>
              <a
                v-if="task.google && task.link"
                :href="task.link"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="agenda-google-link"
                :class="LINK"
                class="self-start text-xs"
              >
                {{ t('RAMON.AGENDA.COMPROMISSO.ABRIR_GOOGLE') }}
              </a>
            </span>
            <span class="flex flex-wrap items-center flex-none gap-1 mt-0.5">
              <span
                v-if="pessoaDaReuniao(task)"
                :class="CHIP_PESSOA"
                data-testid="agenda-pessoa-chip"
              >
                <AvatarIniciais
                  :nome="task.agenda_user_name || nomeDe(task.agenda_user_id)"
                  :tamanho="16"
                />
                {{ pessoaDaReuniao(task) }}
              </span>
              <span
                v-if="task.google && nomeDe(task.user_id)"
                :class="CHIP_PESSOA"
              >
                <AvatarIniciais :nome="nomeDe(task.user_id)" :tamanho="16" />
                {{ primeiroNome(nomeDe(task.user_id)) }}
              </span>
              <span
                v-if="task.kind === 'meeting' && task.formato === 'whatsapp'"
                :class="[CHIP, TOM.teal]"
              >
                {{ t('RAMON.AGENDA.WHATSAPP') }}
              </span>
              <span
                v-else-if="task.kind === 'meeting' && task.meet_url"
                :class="[CHIP, TOM.blue]"
                class="cursor-pointer"
                role="link"
                tabindex="0"
                data-testid="agenda-meet"
                @click.stop="abrirMeet(task)"
                @keydown.enter.stop="abrirMeet(task)"
              >
                {{ t('RAMON.AGENDA.MEET') }}
              </span>
            </span>
          </component>
          <p
            v-if="!(tasksByDay[dayKey(anchor)] || []).length"
            class="p-2 text-sm text-n-slate-10"
          >
            {{ t('RAMON.AGENDA.EMPTY_DAY') }}
          </p>
        </div>
      </div>
    </div>

    <!-- VISÃO SEMANA (só a grade rola na horizontal; header/filtros ficam fixos) -->
    <div v-else-if="view === 'week'" class="overflow-x-auto flex-1 min-h-0">
      <div class="grid grid-cols-7 gap-2 min-w-[840px]">
        <div
          v-for="day in days"
          :key="dayKey(day)"
          :class="[CARTAO, isToday(day) ? '!border-n-blue-8' : '']"
          class="flex flex-col !p-0 min-h-[320px]"
        >
          <div
            class="flex items-center justify-between gap-1 px-3 py-2 border-b border-n-weak"
          >
            <span :class="[TITULO, isToday(day) ? '!text-n-blue-11' : '']">
              {{ dayLabel(day) }}
            </span>
            <span
              class="font-mono text-[13px] font-medium tabular-nums"
              :class="
                isToday(day)
                  ? [CHIP, TOM.blue, '!px-2 !text-[13px]']
                  : isWeekend(day)
                    ? 'text-n-slate-10'
                    : 'text-n-slate-12'
              "
            >
              {{ dateLabel(day) }}
            </span>
          </div>
          <div class="flex flex-col p-1.5">
            <component
              :is="linha(task).is"
              v-for="(task, index) in tasksByDay[dayKey(day)] || []"
              v-bind="linha(task).attrs"
              :key="task.id"
              :class="[
                index > 0
                  ? 'border-t border-solid border-n-weak !rounded-none'
                  : '',
              ]"
              class="flex flex-col items-start gap-1 !py-2"
            >
              <span class="flex flex-wrap items-center gap-1">
                <span
                  :class="[CHIP, chipTom(task)]"
                  class="font-mono tabular-nums"
                >
                  <span :class="chipIcone(task)" class="size-3 flex-shrink-0" />
                  {{ horaDe(task) }}
                </span>
                <span
                  v-if="isOverdue(task)"
                  :class="[CHIP, TOM.ruby]"
                  data-testid="agenda-overdue"
                >
                  {{ t('RAMON.AGENDA.OVERDUE') }}
                </span>
              </span>
              <span
                data-testid="agenda-titulo"
                class="font-medium line-clamp-2"
                :class="[TEXTO_UI, textoFeito(task.completed_at)]"
              >
                {{ task.title }}
              </span>
              <span
                v-if="task.lead_name"
                class="w-full text-[11px] truncate text-n-slate-10"
              >
                {{ task.lead_name }}
              </span>
              <a
                v-if="task.google && task.link"
                :href="task.link"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="agenda-google-link"
                :class="LINK"
                class="text-[11px]"
              >
                {{ t('RAMON.AGENDA.COMPROMISSO.ABRIR_GOOGLE') }}
              </a>
              <span class="flex flex-wrap items-center gap-1">
                <span
                  v-if="pessoaDaReuniao(task)"
                  :class="CHIP_PESSOA"
                  data-testid="agenda-pessoa-chip"
                >
                  <AvatarIniciais
                    :nome="task.agenda_user_name || nomeDe(task.agenda_user_id)"
                    :tamanho="16"
                  />
                  {{ pessoaDaReuniao(task) }}
                </span>
                <span
                  v-if="task.google && nomeDe(task.user_id)"
                  :class="CHIP_PESSOA"
                >
                  <AvatarIniciais :nome="nomeDe(task.user_id)" :tamanho="16" />
                  {{ primeiroNome(nomeDe(task.user_id)) }}
                </span>
                <span
                  v-if="task.kind === 'meeting' && task.formato === 'whatsapp'"
                  :class="[CHIP, TOM.teal]"
                >
                  {{ t('RAMON.AGENDA.WHATSAPP') }}
                </span>
                <span
                  v-else-if="task.kind === 'meeting' && task.meet_url"
                  :class="[CHIP, TOM.blue]"
                  class="cursor-pointer"
                  role="link"
                  tabindex="0"
                  data-testid="agenda-meet"
                  @click.stop="abrirMeet(task)"
                  @keydown.enter.stop="abrirMeet(task)"
                >
                  {{ t('RAMON.AGENDA.MEET') }}
                </span>
              </span>
            </component>
          </div>
        </div>
      </div>
    </div>

    <!-- VISÃO MÊS (mesma regra: overflow-x só na grade) -->
    <div v-else class="overflow-x-auto flex-1 min-h-0">
      <div class="flex flex-col min-w-[840px]">
        <div class="grid grid-cols-7 gap-2 mb-1.5">
          <div
            v-for="(label, i) in weekdayHeaders"
            :key="i"
            :class="TITULO"
            class="px-2"
          >
            {{ label }}
          </div>
        </div>
        <div class="grid grid-cols-7 gap-2">
          <button
            v-for="day in days"
            :key="dayKey(day)"
            type="button"
            data-testid="agenda-month-day"
            :class="[
              CARTAO,
              isToday(day) ? '!border-n-blue-8' : '',
              { '!bg-transparent': !inAnchorMonth(day) },
            ]"
            class="flex flex-col items-stretch gap-1 !p-2 min-h-[96px] text-left border-solid hover:bg-n-alpha-2"
            @click="openDay(day)"
          >
            <span
              class="self-end font-mono text-xs tabular-nums"
              :class="
                isToday(day)
                  ? [CHIP, TOM.blue, '!px-1.5 font-semibold']
                  : 'text-n-slate-10'
              "
            >
              {{ day.getDate() }}
            </span>
            <span
              v-for="task in (tasksByDay[dayKey(day)] || []).slice(0, 3)"
              :key="task.id"
              class="flex items-center gap-1 px-1.5 py-0.5 text-[11px] rounded-md truncate"
              :class="[
                isOverdue(task) ? TOM.ruby : chipTom(task),
                { '!text-n-slate-10': task.completed_at },
              ]"
            >
              <span :class="chipIcone(task)" class="size-3 flex-shrink-0" />
              <span class="truncate">{{ task.title }}</span>
            </span>
            <span
              v-if="(tasksByDay[dayKey(day)] || []).length > 3"
              class="px-1.5 text-[11px] text-n-slate-10"
            >
              {{
                t('RAMON.AGENDA.MORE', {
                  count: (tasksByDay[dayKey(day)] || []).length - 3,
                })
              }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Visão dia já tem o próprio EMPTY_DAY dentro do card -->
    <EstadoVazio
      v-if="!isFetching && !hasError && !hasVisibleTasks && view !== 'day'"
      data-testid="agenda-vazio"
      icone="i-lucide-calendar"
      :titulo="
        view === 'week'
          ? t('RAMON.AGENDA.EMPTY')
          : t('RAMON.AGENDA.EMPTY_MONTH')
      "
      :texto="t('RAMON.AGENDA.EMPTY_TEXTO')"
      largo
    >
      <button
        type="button"
        :class="BOTAO_CABECALHO"
        class="mt-3"
        @click="router.push(accountScopedRoute('ramon_funil'))"
      >
        <span class="i-lucide-kanban size-4" />
        {{ t('RAMON.AGENDA.ABRIR_FUNIL') }}
      </button>
    </EstadoVazio>

    <Janela
      v-if="compromisso"
      data-testid="agenda-compromisso"
      :titulo="compromisso.lead_name || compromisso.title"
      @cancel="fecharCompromisso"
    >
      <!-- reunião: o dia e a hora já vêm no cartão da próxima ação -->
      <p
        v-if="compromisso.kind !== 'meeting'"
        :class="TEXTO_META"
        class="mb-3 text-n-slate-11"
      >
        {{ quandoDoCompromisso }}
      </p>
      <LeadNextAction
        :lead-id="compromisso.lead_id"
        :task-id="compromisso.id"
      />
      <div :class="RODAPE_JANELA" class="flex-wrap">
        <Button
          sm
          ghost
          slate
          class="mr-auto"
          :label="t('RAMON.AGENDA.COMPROMISSO.FECHAR')"
          @click="fecharCompromisso"
        />
        <Button
          data-testid="agenda-compromisso-lead"
          sm
          faded
          slate
          icon="i-lucide-square-kanban"
          :label="t('RAMON.AGENDA.COMPROMISSO.ABRIR_LEAD')"
          @click="leadDoCompromisso"
        />
        <Button
          v-if="compromisso.conversation_id"
          data-testid="agenda-compromisso-conversa"
          sm
          faded
          slate
          icon="i-lucide-message-square"
          :label="t('RAMON.AGENDA.COMPROMISSO.ABRIR_CONVERSA')"
          @click="conversaDoCompromisso"
        />
        <Button
          v-if="compromisso.kind === 'meeting' && compromisso.meet_url"
          data-testid="agenda-compromisso-meet"
          sm
          faded
          slate
          icon="i-lucide-video"
          :label="t('RAMON.AGENDA.COMPROMISSO.ENTRAR_MEET')"
          @click="abrirMeet(compromisso)"
        />
      </div>
    </Janela>
    <ConversationDock :com-ficha="false" />
  </PaginaIntranet>
</template>
