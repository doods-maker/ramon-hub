<script setup>
import { ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import Draggable from 'vuedraggable';
import { useStore } from 'dashboard/composables/store';
import {
  DEFAULT_STAGE_COLOR,
  entrarNaColuna,
  slaApplies,
} from '../../helpers/stage';
import { brlInteiro } from '../../helpers/currency';
import {
  alertasDaColuna,
  somaDosValores,
  ESQUELETOS_POR_COLUNA,
} from '../../helpers/quadroFunil';
import {
  MENU,
  ITEM_MENU,
  FOCO_ANEL,
  ESQUELETO,
  LINK,
  RAIO_MEDIO,
  SOMBRA_XS,
  TEXTO_UI,
  opcoesDeArrasto,
  movimentoReduzido,
} from '../../helpers/ui';
import { useRelogio } from '../../composables/useRelogio';
import Button from 'dashboard/components-next/button/Button.vue';
import LeadCard from './LeadCard.vue';
import StageHeaderMenu from './StageHeaderMenu.vue';

const props = defineProps({
  stage: { type: Object, required: true },
  leads: { type: Array, default: () => [] },
  focusedLeadId: { type: Number, default: null },
  // Seleção em lote (repassada ao card; a store de seleção chega em outra fase).
  selectable: { type: Boolean, default: false },
  selectedLeadIds: { type: Array, default: () => [] },
  conversionRate: { type: Number, default: null },
  // Etapas são do admin (LeadStagePolicy): só ele renomeia, recolore, troca o
  // tipo, remove e arrasta a coluna. Recolher vale para todos.
  editable: { type: Boolean, default: false },
  // Há leads em outra coluna: liga o tracejado "Arraste um lead para cá".
  quadroTemLeads: { type: Boolean, default: false },
  // Filtro ou quadro ligado: a coluna vazia diz que o filtro escondeu os leads (FU-21).
  filtrado: { type: Boolean, default: false },
  modoSoma: { type: String, default: 'soma' },
  // Primeira carga: cabeçalho real, contagem e cartões em esqueleto. `indice`
  // (posição da coluna) decide quantos cartões-esqueleto e as larguras das barras.
  carregando: { type: Boolean, default: false },
  indice: { type: Number, default: 0 },
  // Há seleção ativa no quadro: o checkbox do cartão fica à vista.
  lote: { type: Boolean, default: false },
});
const emit = defineEmits([
  'move',
  'openConversation',
  'openLead',
  'openDossie',
  'toggleSelect',
  'renameStage',
  'recolorStage',
  'setStageType',
  'setStageClientName',
  'removeStage',
  'novoLead',
  'trocarSoma',
  'limparFiltros',
]);

// vuedraggable precisa de um array GRAVÁVEL (v-model) para mover o card de fato.
// Ligar direto no getter (read-only via :model-value) fazia o card "voltar" ao
// soltar. Mantemos uma cópia local sincronizada com a fonte de verdade (store).
const localLeads = ref([...props.leads]);
watch(
  () => props.leads,
  newLeads => {
    localLeads.value = [...newLeads];
  }
);

// added = card chegou de outra coluna (persiste etapa nova) e já entra no
// lugar da ordem (FU-02). Sem reordenar dentro da coluna (:sort="false");
// removed = saiu p/ outra coluna: ignorado, a coluna de DESTINO persiste.
const onChange = evt => {
  const change = evt.added;
  if (!change) return;
  localLeads.value = entrarNaColuna(
    localLeads.value,
    change.element,
    props.stage,
    Date.now()
  );
  emit('move', { id: change.element.id, leadStageId: props.stage.id });
};

const { t } = useI18n();
// useStore devolve undefined em teste sem store: leitura defensiva.
const store = useStore();

const corEtapa = computed(() => props.stage.color || DEFAULT_STAGE_COLOR);
// Sem leads ou sem taxa (ganho e perda), o "% avançam" some.
const taxa = computed(() =>
  localLeads.value.length ? props.conversionRate : null
);

// Relógio do quadro: o "fora do SLA" atravessa o due_at sem re-fetch.
const agora = useRelogio();

// Alertas do cabeçalho (ícone + número): prescrevendo > SLA > parado, até 2.
// Só a etapa de entrada conta "fora do SLA" (mesma regra do cartão).
const alertas = computed(() => {
  const stages = store?.getters?.['leadConfig/getStages'];
  const lista = alertasDaColuna(props.leads, {
    aplicaSla: slaApplies(props.stage.id, stages),
    agora: agora.value,
  });
  return lista.map(a => ({
    ...a,
    // eslint-disable-next-line @intlify/vue-i18n/no-dynamic-keys -- chave fixa vinda de alertasDaColuna
    texto: t(
      a.rotulo,
      { count: a.n, dias: props.stage.stalled_after_days ?? '' },
      a.n
    ),
  }));
});

// "+" só em etapa aberta: em ganho/perda o lead nasceria por fora do gate de
// valor e motivo (WonValueModal/LostReasonModal).
const podeCriar = computed(() => !props.stage.is_won && !props.stage.is_lost);
// Coluna-esqueleto (as etapas ainda não vieram): nome em esqueleto, sem botões.
const semEtapa = computed(() => props.carregando && !props.stage.name);

// Total do topo: Soma (todos os cartões) ou Ponderado (soma × probabilidade).
const soma = computed(() => somaDosValores(props.leads));
const total = computed(() =>
  props.modoSoma === 'ponderado'
    ? soma.value * ((Number(props.stage.probability) || 0) / 100)
    : soma.value
);
const rotuloModo = computed(() => ({
  soma: t('RAMON.KANBAN.COLUMN.SOMA'),
  ponderado: t('RAMON.KANBAN.COLUMN.PONDERADO'),
}));
const textoTotal = computed(() => {
  const valor = brlInteiro(total.value);
  return props.modoSoma === 'ponderado'
    ? t('RAMON.KANBAN.COLUMN.TOTAL_PONDERADO', { valor })
    : valor;
});
const somaMenuAberto = ref(false);
const trocarSoma = modo => {
  somaMenuAberto.value = false;
  emit('trocarSoma', modo);
};

// Cartões-esqueleto da coluna (mockup #carregando): barras 62/48/70% e 44/58/36%
// escolhidas por (indice + k) % 3, k = posição do esqueleto na coluna.
const LARGURA_NOME = ['w-[62%]', 'w-[48%]', 'w-[70%]'];
const LARGURA_TESE = ['w-[44%]', 'w-[58%]', 'w-[36%]'];
const LARGURA_PASSO = ['w-[52%]', 'w-[40%]', 'w-[60%]'];
const esqueletos = computed(() =>
  Array.from({ length: ESQUELETOS_POR_COLUNA[props.indice] ?? 1 }, (_, k) => ({
    nome: LARGURA_NOME[(props.indice + k) % 3],
    tese: LARGURA_TESE[(props.indice + k) % 3],
    passo: LARGURA_PASSO[(props.indice + k) % 3],
  }))
);

const OPCOES_ARRASTO = opcoesDeArrasto(movimentoReduzido());

// Persistência do colapso por etapa (mesmo padrão do FILTERS_KEY em leads.js).
const COLLAPSED_KEY = 'ramon_kanban_collapsed';
const readCollapsed = () => {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '[]');
  } catch (e) {
    return [];
  }
};
const collapsed = ref(readCollapsed().includes(props.stage.id));
const toggleCollapsed = () => {
  collapsed.value = !collapsed.value;
  try {
    const ids = readCollapsed().filter(id => id !== props.stage.id);
    if (collapsed.value) ids.push(props.stage.id);
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify(ids));
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
};
</script>

<template>
  <!-- faixa recolhida: bolinha, contagem, nome girado e alertas; clique expande -->
  <button
    v-if="collapsed"
    data-testid="stage-expand"
    class="flex flex-col items-center gap-2 w-10 shrink-0 h-full pt-3.5 pb-3 ramon-column border border-solid border-n-weak rounded-xl cursor-pointer hover:border-n-strong hover:bg-n-hover transition-colors"
    :class="FOCO_ANEL"
    :title="$t('RAMON.KANBAN.COLUMN.EXPAND')"
    :aria-label="
      $t(
        'RAMON.KANBAN.COLUMN.EXPANDIR_ROTULO',
        { etapa: stage.name, count: localLeads.length },
        localLeads.length
      )
    "
    @click="toggleCollapsed"
  >
    <span
      class="rounded-full size-2 shrink-0"
      :style="{ backgroundColor: corEtapa }"
    />
    <span
      v-if="carregando"
      data-testid="stage-count-skeleton"
      class="h-2.5 w-4"
      :class="ESQUELETO"
    />
    <span
      v-else
      data-testid="stage-count"
      class="font-mono tabular-nums text-xs text-n-slate-11"
    >
      {{ localLeads.length }}
    </span>
    <span
      class="[writing-mode:vertical-rl] whitespace-nowrap text-[13px] font-semibold text-n-slate-12"
    >
      {{ stage.name }}
    </span>
    <span
      v-for="alerta in alertas"
      :key="alerta.chave"
      :data-testid="`column-alert-${alerta.chave}`"
      class="inline-flex flex-col items-center gap-[3px] text-xs font-medium font-mono tabular-nums"
      :class="
        alerta.perigo
          ? 'text-[rgb(var(--ramon-perigo-texto))]'
          : 'text-[rgb(var(--ramon-atencao-texto))]'
      "
      role="img"
      :title="alerta.texto"
      :aria-label="alerta.texto"
    >
      <span :class="alerta.icone" class="size-3.5" />
      {{ alerta.n }}
    </span>
    <span
      class="i-lucide-chevrons-left-right size-3.5 text-n-slate-10 mt-auto"
    />
  </button>
  <div
    v-else
    class="flex flex-col w-[280px] max-h-full shrink-0 rounded-xl ramon-column px-2 pb-2 overflow-hidden"
  >
    <!-- Topo com a cor da etapa. Esc fecha o menu Soma com o foco no botão ou num item. -->
    <div
      class="ramon-column-topo relative -mx-2 mb-2 px-3 py-2 shrink-0"
      :style="{ '--stage': corEtapa }"
      @keydown.esc="somaMenuAberto = false"
    >
      <div class="flex items-center gap-2 h-6">
        <span
          v-if="semEtapa"
          data-testid="stage-name-skeleton"
          class="h-2.5 w-20"
          :class="ESQUELETO"
        />
        <span
          v-else
          class="font-semibold text-n-slate-12 truncate min-w-0 stage-drag-handle"
          :class="[TEXTO_UI, { 'cursor-grab': editable }]"
        >
          {{ stage.name }}
        </span>
        <span
          v-if="carregando"
          data-testid="stage-count-skeleton"
          class="h-2.5 w-10"
          :class="ESQUELETO"
        />
        <span
          v-else
          data-testid="stage-count"
          class="ramon-stage-texto tabular-nums font-semibold"
          :class="TEXTO_UI"
        >
          {{ localLeads.length }}
        </span>
        <span class="flex-1 -ms-2" />
        <span v-if="!semEtapa" class="flex -me-1">
          <Button
            v-if="podeCriar"
            data-testid="stage-new-lead"
            xs
            ghost
            slate
            icon="i-lucide-plus"
            :title="$t('RAMON.KANBAN.COLUMN.NOVO_LEAD', { etapa: stage.name })"
            :aria-label="
              $t('RAMON.KANBAN.COLUMN.NOVO_LEAD', { etapa: stage.name })
            "
            @click="emit('novoLead', stage.id)"
          />
          <StageHeaderMenu
            :stage="stage"
            :editable="editable"
            @collapse="toggleCollapsed"
            @rename="name => emit('renameStage', { id: stage.id, name })"
            @recolor="color => emit('recolorStage', { id: stage.id, color })"
            @set-type="type => emit('setStageType', { id: stage.id, type })"
            @set-client-name="
              nomeCliente =>
                emit('setStageClientName', { id: stage.id, nomeCliente })
            "
            @remove="s => emit('removeStage', s)"
          />
        </span>
      </div>
      <div class="flex items-center gap-2 h-5 text-xs text-n-slate-12">
        <span v-if="carregando" class="h-2.5 w-[84px]" :class="ESQUELETO" />
        <button
          v-else-if="total"
          type="button"
          data-testid="stage-soma-toggle"
          class="inline-flex items-center gap-0.5 h-5 px-1 -ms-1 rounded-md tabular-nums whitespace-nowrap hover:bg-n-hover"
          :class="FOCO_ANEL"
          :title="$t('RAMON.KANBAN.COLUMN.SOMA_TROCAR')"
          :aria-label="`${textoTotal}. ${$t('RAMON.KANBAN.COLUMN.SOMA_TROCAR')}`"
          aria-haspopup="menu"
          :aria-expanded="somaMenuAberto"
          @click="somaMenuAberto = !somaMenuAberto"
        >
          {{ textoTotal }}
          <span class="i-lucide-chevron-down size-3" />
        </button>
        <span class="flex-1" />
        <span
          v-for="alerta in carregando ? [] : alertas"
          :key="alerta.chave"
          :data-testid="`column-alert-${alerta.chave}`"
          class="inline-flex items-center gap-[3px] text-xs font-medium tabular-nums whitespace-nowrap"
          role="img"
          :title="alerta.texto"
          :aria-label="alerta.texto"
        >
          <!-- a cor fica só no ícone: em texto pequeno ela não contrasta com o topo colorido -->
          <span
            :class="[
              alerta.icone,
              alerta.perigo
                ? 'text-[rgb(var(--ramon-perigo-texto))]'
                : 'text-[rgb(var(--ramon-atencao-texto))]',
            ]"
            class="size-3.5"
          />
          {{ alerta.n }}
        </span>
        <span
          v-if="!carregando && taxa !== null"
          data-testid="stage-avancam"
          class="tabular-nums whitespace-nowrap"
          :title="$t('RAMON.KANBAN.COLUMN.CONVERSION_TIP')"
        >
          {{ $t('RAMON.KANBAN.COLUMN.AVANCAM', { taxa }) }}
        </span>
      </div>
      <div
        v-if="somaMenuAberto"
        v-on-click-outside="[
          () => (somaMenuAberto = false),
          { ignore: ['[data-testid=stage-soma-toggle]'] },
        ]"
        role="menu"
        data-testid="stage-soma-menu"
        class="absolute top-full mt-1 start-2 z-10 w-40"
        :class="MENU"
      >
        <button
          v-for="modo in ['soma', 'ponderado']"
          :key="modo"
          role="menuitem"
          :data-testid="`stage-soma-${modo}`"
          class="justify-between"
          :class="ITEM_MENU"
          @click="trocarSoma(modo)"
        >
          {{ rotuloModo[modo] }}
          <span
            v-if="modoSoma === modo"
            class="i-lucide-check size-3.5 text-n-slate-12"
          />
        </button>
      </div>
    </div>
    <div
      v-if="carregando"
      class="flex flex-col gap-2 flex-1 min-h-[120px] overflow-hidden"
    >
      <div
        v-for="(esq, k) in esqueletos"
        :key="k"
        data-testid="card-skeleton"
        aria-hidden="true"
        class="rounded-xl border border-n-weak bg-n-solid-1 p-3"
        :class="SOMBRA_XS"
      >
        <div class="flex items-center gap-2.5">
          <span class="size-6 shrink-0 rounded-full" :class="ESQUELETO" />
          <div class="min-w-0 flex-1">
            <span class="h-2.5" :class="[ESQUELETO, esq.nome]" />
            <span class="mt-1.5 h-2" :class="[ESQUELETO, esq.tese]" />
          </div>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <span class="h-2 w-16" :class="ESQUELETO" />
          <span class="flex-1" />
          <span class="h-2 w-7" :class="ESQUELETO" />
          <span class="size-5 rounded-full" :class="ESQUELETO" />
        </div>
        <span class="mt-3 h-2" :class="[ESQUELETO, esq.passo]" />
        <span class="mt-3 h-2 w-full" :class="ESQUELETO" />
      </div>
    </div>
    <Draggable
      v-else
      v-model="localLeads"
      group="leads"
      item-key="id"
      v-bind="OPCOES_ARRASTO"
      :sort="false"
      class="flex flex-col gap-2 flex-1 min-h-[120px] overflow-y-auto overflow-x-hidden -mx-1 px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      @change="onChange"
    >
      <template #item="{ element }">
        <div class="ramon-drag-item">
          <LeadCard
            :lead="element"
            :focused="element.id === focusedLeadId"
            :selectable="selectable"
            :selected="selectedLeadIds.includes(element.id)"
            :lote="lote"
            @open-conversation="id => emit('openConversation', id)"
            @open-lead="lead => emit('openLead', lead)"
            @open-dossie="lead => emit('openDossie', lead)"
            @move="payload => emit('move', payload)"
            @toggle-select="lead => emit('toggleSelect', lead)"
          />
        </div>
      </template>
      <template #footer>
        <div
          v-if="!localLeads.length && quadroTemLeads"
          data-testid="column-empty"
          class="flex flex-col items-center justify-center gap-1.5 min-h-[120px] px-3 py-4 border border-dashed border-n-strong text-center text-xs leading-4 text-n-slate-11"
          :class="RAIO_MEDIO"
        >
          <template v-if="filtrado">
            <span class="i-lucide-search-x size-4 text-n-slate-11" />
            {{ $t('RAMON.KANBAN.COLUMN.VAZIA_FILTRO') }}
            <button
              type="button"
              data-testid="column-empty-limpar"
              class="mt-1 font-medium"
              :class="LINK"
              @click="emit('limparFiltros')"
            >
              {{ $t('RAMON.FUNIL.SEM_RESULTADO.LIMPAR') }}
            </button>
          </template>
          <template v-else>
            <span class="i-lucide-hand size-4 text-n-slate-10" />
            {{ $t('RAMON.KANBAN.COLUMN.VAZIA') }}
          </template>
        </div>
      </template>
    </Draggable>
  </div>
</template>
