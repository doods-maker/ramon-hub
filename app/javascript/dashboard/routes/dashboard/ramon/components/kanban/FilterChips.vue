<script setup>
// Filtros ativos como chips neutros removíveis ("Responsável: Eduardo ✕"), com o
// quadro ativo à frente. O cartão de "sem resultado" e a fileira do Funil os mostram.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStoreGetters } from 'dashboard/composables/store';
import { ETIQUETA_FILTRO, FOCO_ANEL } from '../../helpers/ui';
import { chavePrioridade } from '../../helpers/prioridade';
import { lerPeriodo } from '../../helpers/periodoFiltro';

const props = defineProps({
  filters: { type: Object, required: true },
  quadro: { type: Object, default: null },
});
const emit = defineEmits(['update', 'removerQuadro']);

const { t } = useI18n();
const getters = useStoreGetters();

const channels = computed(() => getters['leadConfig/getChannels']?.value ?? []);
const stages = computed(() => getters['leadConfig/getStages']?.value ?? []);
const agents = computed(() => getters['agents/getAgents']?.value ?? []);

const nameOf = (list, id) =>
  list.find(item => String(item.id) === String(id))?.name || String(id);

const dateBr = iso => {
  const [, month, day] = String(iso).split('-');
  return day && month ? `${day}/${month}` : iso;
};

// Cada filtro ativo vira { key, rotulo, valor, cleared } — cleared é o partial
// que o ✕ manda pro setFilters para zerar SÓ aquele filtro. O chip do quadro
// (sem `cleared`: o ✕ emite removerQuadro) vem primeiro.
const chips = computed(() => {
  const f = props.filters || {};
  const list = [];
  const push = (key, rotulo, valor, cleared) =>
    list.push({ key, rotulo, valor, cleared });
  const rot = chave => t(`RAMON.FUNIL.FILTERS.${chave}`);
  if (props.quadro)
    push('quadro', t('RAMON.FUNIL.CHIPS.QUADRO'), props.quadro.name, null);
  if (f.fila)
    push(
      'fila',
      t('RAMON.FUNIL.CHIPS.FILA'),
      t(`RAMON.FUNIL.FILAS.${f.fila.toUpperCase()}`),
      { fila: '' }
    );
  if (f.priority)
    push('priority', rot('PRIORITY'), t(chavePrioridade(f.priority)), {
      priority: null,
    });
  if (f.agentId)
    push('agentId', rot('AGENT'), nameOf(agents.value, f.agentId), {
      agentId: null,
    });
  if (f.source) push('source', rot('SOURCE'), f.source, { source: '' });
  if (f.channel) {
    const channel = channels.value.find(c => c.key === f.channel);
    push('channel', rot('CHANNEL'), channel?.label || f.channel, {
      channel: '',
    });
  }
  if (f.leadStageId)
    push('leadStageId', rot('STAGE'), nameOf(stages.value, f.leadStageId), {
      leadStageId: null,
    });
  if (f.createdAfter)
    push('createdAfter', rot('CREATED_AFTER'), dateBr(f.createdAfter), {
      createdAfter: null,
    });
  if (f.createdBefore)
    push('createdBefore', rot('CREATED_BEFORE'), dateBr(f.createdBefore), {
      createdBefore: null,
    });
  if (f.stalled) push('stalled', rot('STALLED'), '', { stalled: false });
  if (f.noOpenTask)
    push('noOpenTask', rot('NO_OPEN_TASK'), '', { noOpenTask: false });
  // atalhos dos números do Funil em números (sem controle no painel de filtros)
  if (f.overdueTask)
    push('overdueTask', rot('OVERDUE_TASK'), '', { overdueTask: false });
  if (f.taskDueToday)
    push('taskDueToday', rot('TASK_DUE_TODAY'), '', { taskDueToday: false });
  if (f.wonSince)
    push('wonSince', rot('WON_SINCE'), dateBr(f.wonSince), { wonSince: null });
  if (f.newFromLp)
    push('newFromLp', rot('NEW_FROM_LP'), '', { newFromLp: false });
  // atalhos do Painel do time (RS-29): pessoas pelo papel e o período (fim exclusivo)
  const nomes = ids =>
    String(ids)
      .split(',')
      .map(id => nameOf(agents.value, id))
      .join(', ');
  if (f.sdrIds) push('sdrIds', rot('SDR'), nomes(f.sdrIds), { sdrIds: '' });
  if (f.closerIds)
    push('closerIds', rot('CLOSER'), nomes(f.closerIds), { closerIds: '' });
  if (f.semResposta)
    push('semResposta', rot('SEM_RESPOSTA'), '', { semResposta: false });
  const vouPensar = lerPeriodo(f.vouPensarSemRetorno);
  if (vouPensar)
    push(
      'vouPensarSemRetorno',
      rot('VOU_PENSAR_SEM_RETORNO'),
      `${dateBr(vouPensar.de)}–${dateBr(vouPensar.ultimo)}`,
      { vouPensarSemRetorno: null }
    );
  if (f.closedAll)
    push('closedAll', rot('CLOSED_ALL'), '', { closedAll: false });
  // a busca fecha a fila
  if (f.q)
    push(
      'q',
      t('RAMON.FUNIL.CHIPS.BUSCA'),
      t('RAMON.FUNIL.CHIPS.BUSCA_VALOR', { q: f.q }),
      { q: '' }
    );
  return list;
});

const tirar = chip =>
  chip.cleared ? emit('update', chip.cleared) : emit('removerQuadro');
const rotuloTirar = chip =>
  chip.key === 'q'
    ? t('RAMON.FUNIL.CHIPS.LIMPAR_BUSCA')
    : t('RAMON.FUNIL.CHIPS.TIRAR', { nome: chip.rotulo });
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5" data-testid="filter-chips">
    <span
      v-for="chip in chips"
      :key="chip.key"
      :data-testid="`filter-chip-${chip.key}`"
      :class="ETIQUETA_FILTRO"
    >
      <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
      <span>{{ chip.rotulo }}{{ chip.valor ? ': ' : '' }}</span>
      <span v-if="chip.valor" class="font-medium text-n-slate-12">{{
        chip.valor
      }}</span>
      <button
        type="button"
        :data-testid="`filter-chip-remove-${chip.key}`"
        class="grid place-items-center size-4 p-0 rounded text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12"
        :class="FOCO_ANEL"
        :aria-label="rotuloTirar(chip)"
        :title="rotuloTirar(chip)"
        @click="tirar(chip)"
      >
        <span class="i-lucide-x size-3" />
      </button>
    </span>
  </div>
</template>
