<script setup>
// Visão Lista do Funil: tabela densa ordenável client-side. Linha clicável
// abre a gaveta; o checkbox por linha usa a MESMA seleção em lote do board.
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { brlInteiro } from '../../helpers/currency';
import { DEFAULT_STAGE_COLOR, ordemNaColuna } from '../../helpers/stage';
import { proximoPasso } from '../../helpers/nextAction';
import { prescriptionChip, prescriptionInfo } from '../../helpers/prescription';
import {
  diasNaEtapa,
  estadoSla,
  responsavelDoLead,
  riscoDoCartao,
} from '../../helpers/cartaoLead';
import {
  CHIP,
  FILETE_CELULA,
  FILETE_CELULA_RECUADO,
  SELECIONADO_LINHA,
  TEXTO_META,
  TEXTO_UI,
  TOM,
} from '../../helpers/ui';
import { useRelogio } from '../../composables/useRelogio';
import AvatarIniciais from '../AvatarIniciais.vue';
import PilulaSla from './PilulaSla.vue';
import SeloValidacao from './SeloValidacao.vue';
import Button from 'dashboard/components-next/button/Button.vue';

const props = defineProps({
  leads: { type: Array, default: () => [] },
  stages: { type: Array, default: () => [] },
  selectedLeadIds: { type: Array, default: () => [] },
  // Fila aberta: a ordem recebida é a de urgência e vale até a pessoa clicar numa
  // coluna; a linha diz também por que o caso está ali (prescrição e documentos).
  ordemDoServidor: { type: Boolean, default: false },
});
const emit = defineEmits([
  'openLead',
  'toggleSelect',
  'openConversation',
  'selectMany',
  'clearSelection',
]);

const { t } = useI18n();
const agora = useRelogio();

const stageById = computed(
  () => new Map(props.stages.map(stage => [stage.id, stage]))
);
const indiceDaEtapa = computed(
  () => new Map(props.stages.map((stage, i) => [stage.id, i]))
);

const sortKey = ref(props.ordemDoServidor ? null : 'stage');
const sortDir = ref(1);
const setSort = key => {
  if (sortKey.value === key) {
    sortDir.value *= -1;
  } else {
    sortKey.value = key;
    sortDir.value = 1;
  }
};

const nomeDoResponsavel = lead => {
  const resp = responsavelDoLead(lead);
  return resp.ia ? t('RAMON.KANBAN.LIST.IA') : resp.nome;
};

const sortValue = lead => {
  switch (sortKey.value) {
    case 'stage':
      return indiceDaEtapa.value.get(lead.lead_stage_id) ?? props.stages.length;
    case 'value':
      return Number(lead.value) || 0;
    case 'next': {
      const due = new Date(lead.next_task_due_at).getTime();
      return Number.isNaN(due) ? Infinity : due;
    }
    case 'age':
      return diasNaEtapa(lead, agora.value) ?? 0;
    case 'responsavel':
      return nomeDoResponsavel(lead);
    case 'thesis':
      return lead.thesis_name || '';
    default:
      return lead.name || '';
  }
};

const comparar = (va, vb) => {
  if (typeof va !== 'number' || typeof vb !== 'number')
    return String(va).localeCompare(String(vb), 'pt-BR');
  if (va === vb) return 0; // Infinity - Infinity = NaN
  return va < vb ? -1 : 1;
};

const sorted = computed(() => {
  if (!sortKey.value) return props.leads;
  return [...props.leads].sort((a, b) => {
    const principal = comparar(sortValue(a), sortValue(b)) * sortDir.value;
    if (principal) return principal;
    // desempate (sempre ↑): a ordem das etapas; dentro da mesma etapa, a
    // ordem da coluna do quadro (FU-02)
    const ia = indiceDaEtapa.value.get(a.lead_stage_id) ?? props.stages.length;
    const ib = indiceDaEtapa.value.get(b.lead_stage_id) ?? props.stages.length;
    if (ia !== ib) return ia - ib;
    return ordemNaColuna(stageById.value.get(a.lead_stage_id))(a, b);
  });
});

// Infinity: na fila o prazo da prescrição aparece por longe que esteja.
const motivoNaFila = lead =>
  props.ordemDoServidor
    ? {
        prescricao: prescriptionChip(t, prescriptionInfo(lead), Infinity),
        docs: lead.docs_total
          ? t('RAMON.FUNIL.FILAS.DOCS', {
              received: lead.docs_received || 0,
              total: lead.docs_total,
            })
          : '',
      }
    : {};

const linhas = computed(() =>
  sorted.value.map(lead => ({
    lead,
    etapa: stageById.value.get(lead.lead_stage_id),
    // nome já traduzido ("IA" quando ninguém responde)
    resp: { ...responsavelDoLead(lead), nome: nomeDoResponsavel(lead) },
    risco: riscoDoCartao(lead, props.stages, agora.value),
    sla: estadoSla(lead, props.stages, agora.value),
    passo: proximoPasso(lead, t, agora.value),
    dias: diasNaEtapa(lead, agora.value),
    motivo: motivoNaFila(lead),
  }))
);

const marcados = computed(
  () => sorted.value.filter(l => props.selectedLeadIds.includes(l.id)).length
);
const todosMarcados = computed(
  () => sorted.value.length > 0 && marcados.value === sorted.value.length
);
const estadoTodos = computed(() => {
  if (todosMarcados.value) return 'true';
  return marcados.value ? 'mixed' : 'false';
});
const selecionarTodos = () => {
  if (todosMarcados.value) emit('clearSelection');
  else
    emit(
      'selectMany',
      sorted.value.map(l => l.id)
    );
};

// À direita: Valor e Na etapa.
const columns = [
  { key: 'name', label: 'RAMON.KANBAN.LIST.LEAD' },
  { key: 'stage', label: 'RAMON.KANBAN.LIST.STAGE' },
  { key: 'thesis', label: 'RAMON.KANBAN.LIST.THESIS' },
  { key: 'value', label: 'RAMON.KANBAN.LIST.VALUE', right: true },
  { key: 'responsavel', label: 'RAMON.KANBAN.LIST.RESPONSAVEL' },
  { key: 'next', label: 'RAMON.KANBAN.LIST.NEXT' },
  { key: 'age', label: 'RAMON.KANBAN.LIST.AGE', right: true },
];

const CAIXA =
  'grid size-4 place-items-center rounded-[4px] border-[1.5px] border-solid p-0';
// Foco da linha por outline: o FOCO_ANEL é box-shadow, que não pinta em <tr>.
const FOCO_LINHA =
  'focus-visible:outline focus-visible:outline-[1.5px] focus-visible:-outline-offset-[1.5px] focus-visible:outline-n-brand dark:focus-visible:outline-n-blue-11';
</script>

<template>
  <div
    class="mx-4 mb-3 flex-1 min-h-0 overflow-auto rounded-xl border border-n-weak bg-n-solid-1 focus-visible:outline-none focus-visible:border-n-strong"
    tabindex="0"
    data-testid="lead-list"
  >
    <table
      class="w-full min-w-[1051px] table-fixed border-separate border-spacing-0"
    >
      <colgroup>
        <col class="w-10" />
        <col class="w-60" />
        <col class="w-[139px]" />
        <col />
        <col class="w-24" />
        <col class="w-[156px]" />
        <col class="w-[196px]" />
        <col class="w-20" />
        <col class="w-11" />
      </colgroup>
      <thead>
        <tr>
          <th
            class="ramon-column sticky top-0 z-[1] h-9 ps-3 pe-0 whitespace-nowrap border-b border-n-weak"
          >
            <button
              type="button"
              role="checkbox"
              data-testid="list-select-all"
              :aria-checked="estadoTodos"
              :aria-label="t('RAMON.KANBAN.LIST.SELECT_ALL')"
              :class="[
                CAIXA,
                estadoTodos === 'false'
                  ? 'border-n-strong bg-n-solid-1'
                  : 'bg-n-brand border-n-brand',
              ]"
              @click="selecionarTodos"
            >
              <span
                v-if="estadoTodos !== 'false'"
                class="size-2.5 text-white"
                :class="
                  estadoTodos === 'mixed' ? 'i-lucide-minus' : 'i-lucide-check'
                "
              />
            </button>
          </th>
          <th
            v-for="column in columns"
            :key="column.key"
            :aria-sort="
              sortKey === column.key
                ? sortDir === 1
                  ? 'ascending'
                  : 'descending'
                : 'none'
            "
            class="ramon-column sticky top-0 z-[1] h-9 px-3 whitespace-nowrap border-b border-n-weak"
            :class="column.right ? 'text-right' : 'text-left'"
          >
            <button
              type="button"
              :data-testid="`list-sort-${column.key}`"
              class="inline-flex h-6 items-center gap-1 px-1 rounded-md hover:bg-n-hover hover:text-n-slate-12"
              :class="[
                TEXTO_META,
                column.right ? '-me-1' : '-ms-1',
                sortKey === column.key
                  ? 'font-semibold text-n-slate-12'
                  : 'font-medium text-n-slate-11',
              ]"
              @click="setSort(column.key)"
            >
              {{ t(column.label) }}
              <span
                v-if="sortKey === column.key"
                class="size-3 text-n-slate-12"
                :class="
                  sortDir === 1
                    ? 'i-lucide-chevron-up'
                    : 'i-lucide-chevron-down'
                "
              />
            </button>
          </th>
          <th
            class="ramon-column sticky top-0 z-[1] h-9 px-2 whitespace-nowrap border-b border-n-weak"
          >
            <span class="sr-only">{{ t('RAMON.KANBAN.LIST.ACTIONS') }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="{
            lead,
            etapa,
            resp,
            risco,
            sla,
            passo,
            dias,
            motivo,
          } in linhas"
          :key="lead.id"
          data-testid="list-row"
          tabindex="0"
          class="group h-10 cursor-pointer text-n-slate-11 [&:last-child>td]:border-b-0"
          :class="[
            TEXTO_UI,
            FOCO_LINHA,
            // marcada: o azul do lote; o hover cinza ficaria por cima dele
            selectedLeadIds.includes(lead.id)
              ? SELECIONADO_LINHA
              : 'hover:bg-n-hover',
          ]"
          @click="emit('openLead', lead)"
          @keydown.enter.self="emit('openLead', lead)"
        >
          <td
            class="ps-3 pe-0 whitespace-nowrap border-b border-n-weak"
            :class="
              risco &&
              (selectedLeadIds.includes(lead.id)
                ? FILETE_CELULA_RECUADO[risco]
                : FILETE_CELULA[risco])
            "
          >
            <button
              type="button"
              data-testid="list-select-toggle"
              role="checkbox"
              :aria-checked="String(selectedLeadIds.includes(lead.id))"
              :aria-label="t('RAMON.KANBAN.LIST.SELECT', { name: lead.name })"
              :class="[
                CAIXA,
                selectedLeadIds.includes(lead.id)
                  ? 'bg-n-brand border-n-brand'
                  : 'border-n-strong bg-n-solid-1',
              ]"
              @click.stop="emit('toggleSelect', lead)"
            >
              <span
                v-if="selectedLeadIds.includes(lead.id)"
                class="i-lucide-check size-2.5 text-white"
              />
            </button>
          </td>
          <td
            class="px-3 py-1.5 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <AvatarIniciais
                :nome="lead.name"
                :tamanho="24"
                aria-hidden="true"
              />
              <span
                data-testid="list-nome"
                class="min-w-0 truncate font-medium text-n-slate-12"
              >
                {{ lead.name }}
              </span>
              <PilulaSla :estado="sla" />
            </div>
            <!-- sob o nome: a coluna da tese é estreita demais para selo -->
            <div class="flex flex-wrap gap-1 pt-1 ps-[34px] empty:hidden">
              <span
                v-if="ordemDoServidor && etapa?.is_won && !lead.thesis_name"
                data-testid="list-sem-tese"
                :class="[CHIP, TOM.amber]"
                :title="t('RAMON.FUNIL.FILAS.SEM_TESE_DICA')"
              >
                {{ t('RAMON.FUNIL.FILAS.SEM_TESE') }}
              </span>
              <SeloValidacao :lead="lead" />
              <span
                v-if="motivo.prescricao"
                data-testid="list-prescricao"
                :class="[
                  CHIP,
                  motivo.prescricao.bleeding ? TOM.ruby : TOM.amber,
                ]"
              >
                {{ motivo.prescricao.text }}
              </span>
              <span
                v-if="motivo.docs"
                data-testid="list-docs"
                :class="[CHIP, TOM.slate]"
              >
                {{ motivo.docs }}
              </span>
            </div>
          </td>
          <td
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak text-n-slate-12"
          >
            <span class="inline-flex items-center gap-2 max-w-full">
              <span
                class="size-2 rounded-full shrink-0"
                :style="{
                  backgroundColor: etapa?.color || DEFAULT_STAGE_COLOR,
                }"
              />
              <span class="truncate">{{ etapa?.name || '' }}</span>
            </span>
          </td>
          <td
            data-testid="list-tese"
            :title="lead.thesis_name || undefined"
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak"
          >
            {{ lead.thesis_name || '' }}
          </td>
          <td
            data-testid="list-value"
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak text-right"
            :class="[
              lead.value
                ? 'font-mono tabular-nums font-semibold text-n-slate-12'
                : 'text-xs text-n-slate-10',
            ]"
          >
            {{
              lead.value
                ? brlInteiro(lead.value)
                : t('RAMON.KANBAN.CARD.SEM_VALOR')
            }}
          </td>
          <td
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak"
          >
            <span
              data-testid="list-responsavel"
              class="inline-flex items-center gap-2 max-w-full"
            >
              <AvatarIniciais
                :nome="resp.nome"
                :tamanho="20"
                :tipo="resp.ia ? 'ia' : 'pessoa'"
                aria-hidden="true"
              />
              <span class="truncate">
                {{ resp.nome }}
              </span>
            </span>
          </td>
          <td
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak"
          >
            <span
              data-testid="list-passo"
              class="inline-flex items-center gap-1.5 max-w-full"
              :class="[
                TEXTO_META,
                passo.atrasado
                  ? 'text-[rgb(var(--ramon-perigo-texto))]'
                  : 'text-n-slate-10',
              ]"
            >
              <span class="i-lucide-calendar size-3 shrink-0" />
              <span class="truncate">{{ passo.texto }}</span>
            </span>
          </td>
          <td
            data-testid="list-age"
            class="px-3 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak text-right font-mono tabular-nums text-n-slate-10"
            :class="TEXTO_META"
          >
            <template v-if="dias != null">
              {{
                dias === 0
                  ? t('RAMON.KANBAN.CARD.AGE_NOW')
                  : t('RAMON.KANBAN.CARD.AGE', { days: dias })
              }}
            </template>
          </td>
          <td class="px-2 whitespace-nowrap border-b border-n-weak">
            <Button
              v-if="lead.conversation_id"
              data-testid="open-conversation"
              ghost
              slate
              xs
              icon="i-lucide-message-square"
              class="invisible group-hover:visible group-focus-within:visible !size-6 !p-0 !rounded-md !text-n-slate-10"
              :aria-label="
                t('RAMON.KANBAN.CARD.ABRIR_CONVERSA', { nome: lead.name })
              "
              :title="
                t('RAMON.KANBAN.CARD.ABRIR_CONVERSA', { nome: lead.name })
              "
              @click.stop="emit('openConversation', lead.conversation_id)"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <p
      v-if="!sorted.length"
      data-testid="list-empty"
      class="pt-6 text-xs text-center text-n-slate-10"
    >
      {{ t('RAMON.KANBAN.LIST.EMPTY') }}
    </p>
  </div>
</template>
