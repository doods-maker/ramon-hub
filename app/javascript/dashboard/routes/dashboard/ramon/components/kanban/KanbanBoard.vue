<script setup>
import { computed, ref, nextTick, onMounted, watch } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n, I18nT } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import Draggable from 'vuedraggable';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { downloadCsvFile } from 'dashboard/helper/downloadHelper';
import { hojeBr } from '../../helpers/dataLocal';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import RamonFilasAPI from 'dashboard/api/ramonFilas';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { useAdmin } from 'dashboard/composables/useAdmin';
import {
  BOTAO_CABECALHO,
  CAMPO,
  ESQUELETO,
  FOCO_ANEL,
  LINK,
  RECARREGANDO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  SOMBRA_XS,
  DIVISOR_MENU,
  ITEM_PERIGO,
  ITEM_MENU,
} from '../../helpers/ui';
import { brlInteiro } from '../../helpers/currency';
import {
  ABA_QUADRO,
  ABA_QUADRO_ATIVA,
  ABA_QUADRO_INATIVA,
  FILAS_DO_FUNIL,
  buscaCompacta,
  colunasDoCarregando,
  contaFiltros,
  periodoDoFiltro,
  resumoDoQuadro,
  temFiltro,
} from '../../helpers/quadroFunil';
import { leadsToCsv } from '../../helpers/leadsCsv';
import { erroAoSalvarLead, mensagemErro } from '../../helpers/erro';
import { useTrocaEtapa } from '../../composables/useTrocaEtapa';
import { provideRelogio } from '../../composables/useRelogio';
import KanbanColumn from './KanbanColumn.vue';
import KanbanFilters from './KanbanFilters.vue';
import FunilSemResultado from './FunilSemResultado.vue';
import SavedViews from './SavedViews.vue';
import SwimlaneBoard from './SwimlaneBoard.vue';
import LeadListView from './LeadListView.vue';
import FilasDoFunil from './FilasDoFunil.vue';
import FilaValidacao from './FilaValidacao.vue';
import BulkActionsBar from './BulkActionsBar.vue';
import LeadDrawer from './LeadDrawer.vue';
import ConversationDock from './ConversationDock.vue';
import RemoveStageModal from './RemoveStageModal.vue';
import LostReasonModal from './LostReasonModal.vue';
import WonValueModal from './WonValueModal.vue';
import NamePromptModal from '../NamePromptModal.vue';
import ConfirmModal from '../ConfirmModal.vue';
import { haJanelaAberta } from '../Janela.vue';
import FilterChips from './FilterChips.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import PaginaIntranet from '../PaginaIntranet.vue';

const emit = defineEmits(['newLead']);
const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
// Etapas são do admin (LeadStagePolicy): criar, editar e reordenar.
const { isAdmin } = useAdmin();

const stages = computed(() => getters['leadConfig/getStages'].value);
// Ficha do lead aberta: o dock da conversa anda para o lado dela.
const fichaAberta = computed(() => !!getters['leads/getSelectedLead']?.value);

// Conversão por etapa (do dashboard): mapa stage_id → rate, só quando alguém
// de fato entrou na etapa na janela — mesma guarda de FunnelConversion.vue.
const conversion = computed(
  () => getters['ramonDashboard/getData']?.value?.conversion || []
);
const rateByStage = computed(() =>
  Object.fromEntries(
    conversion.value
      .filter(row => row.entered > 0)
      .map(row => [row.stage_id, row.rate])
  )
);
const rateFor = stageId => rateByStage.value[stageId] ?? null;
const lostReasons = computed(() => getters['leadConfig/getLostReasons'].value);
const orderedStages = ref([]);
const stageToRemove = ref(null);
const newStageModalOpen = ref(false);
// Ganho/Perdido mudam o que acontece com os leads da etapa: confirmar antes.
// Perdido é único (substitui o atual); ganho pode ter várias (ADR 0015).
const stageTypeToConfirm = ref(null);

// Estado do primeiro carregamento: skeleton enquanto busca, erro com retry.
const uiFlags = computed(() => getters['leads/getUIFlags'].value);
const hasLoadedOnce = ref(false);
watch(
  () => uiFlags.value.isFetching,
  (now, prev) => {
    if (prev && !now) hasLoadedOnce.value = true;
  }
);
const initialLoading = computed(
  () => uiFlags.value.isFetching && !hasLoadedOnce.value
);
const loadError = ref(false);
const carregar = async (...pedido) => {
  loadError.value = false;
  try {
    await store.dispatch(...pedido);
  } catch (e) {
    loadError.value = true;
  }
};
const loadLeads = fila =>
  fila
    ? carregar('leads/loadFilters', { fila })
    : carregar('leads/loadFilters');

// Bump para forçar o recomputo de stageLeads e devolver o card à origem quando
// o usuário cancela um movimento para etapa de perda (o store não mudou).
const boardVersion = ref(0);

const findStage = id => stages.value.find(s => s.id === id);
const findLead = id => getters['leads/getLeads'].value.find(l => l.id === id);

// Lê boardVersion durante o render para criar dependência reativa: ao
// incrementá-lo, o array de leads é recalculado (nova referência) e as colunas
// ressincronizam sua cópia local, revertendo um drop não persistido.
const stageLeads = stageId => {
  const version = boardVersion.value;
  return version >= 0 ? getters['leads/getLeadsByStage'].value(stageId) : [];
};
const filters = computed(() => getters['leads/getFilters'].value);

// Filas do Funil (Prescrevendo, Falta documento, Para eu validar): abrir uma zera os
// outros filtros; sair volta aos salvos. A fila mora também no endereço (?fila=), para
// o link antigo cair nela e o "voltar" do Dossiê reabrir a mesma.
const router = useRouter();
const route = useRoute();
const rotaDoQuadro = route.name;
const fila = computed(() => filters.value.fila || '');
const filaDaRota = () =>
  FILAS_DO_FUNIL.some(({ nome }) => nome === route.query.fila)
    ? route.query.fila
    : '';
const escolherFila = nome =>
  nome
    ? carregar('leads/setFilters', { ...EMPTY_FILTERS, fila: nome })
    : loadLeads();

// Os botões aparecem mesmo sem os números: são a única entrada das filas.
const filas = ref({});
const filasFalhou = ref(false);
const buscarFilas = async () => {
  try {
    const { data } = await RamonFilasAPI.get();
    filas.value = data;
    filasFalhou.value = false;
  } catch (e) {
    filasFalhou.value = true;
  }
};
const onValidacaoMudou = () => {
  buscarFilas();
  carregar('leads/get');
};

watch(
  () => route.query.fila,
  () => {
    // indo para outra página, a rota nova não tem ?fila=: não é sair da fila
    if (route.name === rotaDoQuadro && filaDaRota() !== fila.value)
      escolherFila(filaDaRota());
  }
);
watch(fila, nome => {
  buscarFilas();
  if (nome !== filaDaRota())
    router.replace({ query: { ...route.query, fila: nome || undefined } });
});

const onFilterUpdate = async partial => {
  if (Object.keys(partial).join() === 'fila') {
    await escolherFila(partial.fila);
    return;
  }
  // A fila de validação tem lista própria, que os filtros não alcançam: filtrar ou
  // buscar nela sai para o funil, com os filtros salvos de volta.
  if (fila.value === 'para_validar') await escolherFila('');
  await store.dispatch('leads/setFilters', partial);
};

// Largura da área do quadro (não da janela): abaixo de 1050 a busca vira lupa.
const area = ref(null);
const { width: larguraArea } = useElementSize(area);

// Busca do board (nome/contato, server-side) sempre à vista no header, com
// debounce ~300ms para não disparar um request por tecla.
const search = ref(filters.value?.q ?? '');
let searchTimer = null;
watch(search, value => {
  clearTimeout(searchTimer);
  if (value === filters.value?.q) return;
  searchTimer = setTimeout(() => onFilterUpdate({ q: value }), 300);
});
// loadFilters / Limpar / quadro mudam o q por fora — refletir na caixa
watch(
  () => filters.value?.q,
  value => {
    if (value !== search.value) search.value = value ?? '';
  }
);

// Na lupa (área estreita), clicar mostra o campo no lugar, focado; sair dele
// vazio volta à lupa. Com busca digitada o campo fica.
const buscaAberta = ref(false);
const campoBusca = ref(null);
const mostrarCampo = computed(
  () => !buscaCompacta(larguraArea.value) || buscaAberta.value || !!search.value
);
const abrirBusca = async () => {
  buscaAberta.value = true;
  await nextTick();
  campoBusca.value?.focus();
};
const sairDaBusca = () => {
  if (!search.value) buscaAberta.value = false;
};

// Painel de filtros recolhido por padrão — o kanban é o protagonista da tela.
// O contador no botão mostra quantos filtros estão ativos mesmo com o painel fechado.
const filtersOpen = ref(false);
// A busca (q) já aparece no campo: só os demais filtros entram na contagem.
const activeFilterCount = computed(() => contaFiltros(filters.value));
const periodo = computed(() => periodoDoFiltro(filters.value));

// Movimento em curso (id, coluna de destino): o `salvar` precisa dele tanto no
// arrastar quanto no Ctrl K. A regra de perda/ganho vive no useTrocaEtapa. Sem
// posição: a coluna se ordena sozinha (FU-02).
const movimento = ref({ id: null, leadStageId: null });

// Caminho de hoje para troca direta: `leads/move`, desfazer só ao trocar de coluna.
const salvarDireto = async () => {
  const { id, leadStageId } = movimento.value;
  // Lead fora do store do quadro: usa o do pedido.
  const lead = findLead(id) ?? movimento.value.lead;
  // Guarda a origem ANTES de persistir, para o desfazer do toast.
  const previous = {
    leadStageId: lead?.lead_stage_id,
    lostReason: lead?.lost_reason,
  };
  try {
    await store.dispatch('leads/move', { id, leadStageId });
  } catch (e) {
    useAlert(erroAoSalvarLead(e, t));
    boardVersion.value += 1; // devolve o card à origem
    return false;
  }
  // Só oferece desfazer quando trocou de coluna (reordenar não pede undo).
  if (previous.leadStageId && previous.leadStageId !== leadStageId) {
    useAlert(t('RAMON.KANBAN.MOVE_DONE'), {
      type: 'button',
      message: t('RAMON.KANBAN.MOVE_UNDO'),
      duration: 5000,
      // desfazer a saída do Perdido volta com o motivo que o lead tinha
      onClick: () =>
        store.dispatch('leads/move', {
          id,
          leadStageId: previous.leadStageId,
          ...(previous.lostReason ? { lostReason: previous.lostReason } : {}),
        }),
    });
  }
  return true;
};

// Perda e ganho: um update só (move + motivo/valor); erro mantém a janela aberta.
const salvar = async ({ ids, destino, extra }) => {
  const alvo = ids ?? [movimento.value.id];
  try {
    await Promise.all(
      alvo.map(id =>
        store.dispatch('leads/update', {
          id,
          lead_stage_id: destino.id,
          ...extra,
        })
      )
    );
  } catch (e) {
    useAlert(erroAoSalvarLead(e, t));
    return false;
  }
  return true;
};

const troca = useTrocaEtapa({ salvar, salvarDireto });

const onMove = ({ id, leadStageId, lead }) => {
  movimento.value = { id, leadStageId, lead };
  return troca.trocar([findLead(id) ?? lead ?? { id }], findStage(leadStageId));
};

const cancelarTroca = () => {
  troca.cancelar();
  boardVersion.value += 1; // devolve o card à origem
};

// Ctrl K → etapa de ganho: o palette só pede; a janela de valor é a mesma.
watch(
  () => getters['leads/getWonRequest']?.value,
  request => {
    if (!request) return;
    movimento.value = {
      id: request.id,
      leadStageId: request.leadStageId,
    };
    troca.trocar(
      [request.lead ?? findLead(request.id) ?? { id: request.id }],
      findStage(request.leadStageId)
    );
    store.dispatch('leads/requestWon', null);
  },
  { immediate: true }
);
const onOpenLead = lead => {
  store.dispatch('leads/select', lead.id);
};
const onOpenConversation = id => store.dispatch('leads/toggleDock', id);
const onOpenDossie = lead =>
  router.push({ name: 'ramon_lead_dossie', params: { leadId: lead.id } });

// Seleção em lote: checkbox no card/linha alimenta leads.selectedIds; a barra
// de ações aparece embaixo enquanto houver seleção.
const selectedIds = computed(
  () => getters['leads/getSelectedIds']?.value ?? []
);
// Soma × Ponderado do rodapé das colunas: um só para o quadro, não persiste.
const modoSoma = ref('soma');
const onToggleSelect = lead => store.dispatch('leads/toggleSelection', lead.id);

// Toggle Colunas / Raias / Lista + agrupador das raias, persistidos por
// usuário (mesmo padrão localStorage dos filtros).
const VIEW_KEY = 'ramon_kanban_view';
const readViewState = () => {
  try {
    return JSON.parse(localStorage.getItem(VIEW_KEY) || '{}');
  } catch (e) {
    return {};
  }
};
const savedViewState = readViewState();
const VIEW_MODES = ['columns', 'lanes', 'list'];
// 'sdr' era o antigo "dono" — quadros/views salvos com ele seguem valendo.
const GROUP_BYS = ['thesis', 'sdr', 'closer', 'channel', 'priority'];
const viewMode = ref(
  VIEW_MODES.includes(savedViewState.view) ? savedViewState.view : 'columns'
);
const groupBy = ref(
  GROUP_BYS.includes(savedViewState.groupBy) ? savedViewState.groupBy : 'thesis'
);
watch([viewMode, groupBy], ([view, group]) => {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify({ view, groupBy: group }));
  } catch (e) {
    // localStorage indisponível: seguimos sem persistir
  }
});

// Fila aberta é sempre lista, sem mexer na visão salva; Colunas e Raias saem dela.
const visao = computed(() => (fila.value ? 'list' : viewMode.value));
const trocarVisao = mode => {
  if (mode === visao.value) return;
  viewMode.value = mode;
  if (fila.value) escolherFila('');
};

// Fila do dia: uma só, a da Esteira (decisão 3a de 09/12); o Funil não monta outra.
// Rota por nome herda o accountId da atual (como o dossiê acima).
const abrirFilaDoDia = () => router.push({ name: 'ramon_esteira' });

// Aplicar um quadro remonta as colunas (:key) para relerem o colapso salvo.
// "Todos"/"Limpar filtros" (board nulo) mantêm a visão e o agrupamento (FU-12).
const columnsKey = ref(0);
const onApplyBoard = board => {
  if (board) {
    viewMode.value = VIEW_MODES.includes(board.view) ? board.view : 'columns';
    groupBy.value = GROUP_BYS.includes(board.groupBy)
      ? board.groupBy
      : 'thesis';
  }
  columnsKey.value += 1;
};

// Atalhos (item 13 do 4b): j/k navegam entre cards, e abre a gaveta, c abre a
// conversa. Lista achatada na ordem visual das colunas.
const focusedLeadId = ref(null);

// Lista achatada na ordem visual das colunas — também alimenta raias e lista.
// Com fila aberta, a ordem que veio do servidor.
const allLeads = computed(() =>
  fila.value
    ? getters['leads/getLeads'].value
    : orderedStages.value.flatMap(s => stageLeads(s.id))
);
const flatLeads = () => allLeads.value;

// Resumo do topo. "N de M": M = total do quadro sem filtro (fechados ≤ 90 dias),
// contado pelo servidor a cada carga, mesmo com a página aberta já filtrada
// (FU-03); nunca o funnel do dashboard (que conta todos os perdidos da história).
const quadro = ref(null);
// Renomear/Excluir o quadro ativo saem do "⋯" da página e abrem as janelas do SavedViews (7.1)
const quadrosRef = ref(null);
const quadroLigado = computed(() => (fila.value ? null : quadro.value));
const totalSemFiltro = computed(() => getters['leads/getTotalQuadro']?.value);
const filtrado = computed(() => temFiltro(filters.value) || !!quadro.value);
// "Limpar filtros": com quadro ativo, só volta para "Todos" (o applyBoard do
// SavedViews já zera os filtros — emitir EMPTY_FILTERS também carregaria duas vezes).
// Com fila aberta, sai dela: os filtros salvos e o quadro ficam como estavam.
const limparFiltros = () => {
  if (fila.value) escolherFila('');
  else if (quadro.value) quadro.value = null;
  else onFilterUpdate({ ...EMPTY_FILTERS });
};
const resumo = computed(() => resumoDoQuadro(allLeads.value));
// Carregou e o filtro/quadro não deixou nada: cartão central em cima das colunas.
const semResultado = computed(
  () => !initialLoading.value && !allLeads.value.length && filtrado.value
);
// Filtro ligado sempre à vista (FU-03): fileira de chips sob a faixa de quadros.
// A busca sozinha já aparece no campo; com o quadro vazio, os chips ficam no
// cartão central.
const mostrarFiltrosAtivos = computed(
  () =>
    (activeFilterCount.value > 0 || !!quadroLigado.value) &&
    (!semResultado.value || fila.value === 'para_validar')
);
// A busca fura a janela de 90 dias: N maior que M não vira "N de M".
const resumoFiltrado = computed(
  () =>
    filtrado.value &&
    totalSemFiltro.value != null &&
    resumo.value.n <= totalSemFiltro.value
);

const moveFocus = delta => {
  const all = flatLeads();
  if (!all.length) return;
  const idx = all.findIndex(l => l.id === focusedLeadId.value);
  let next = idx + delta;
  if (idx === -1) next = delta > 0 ? 0 : all.length - 1;
  const clamped = Math.max(0, Math.min(all.length - 1, next));
  focusedLeadId.value = all[clamped].id;
};

const focusedLead = () => flatLeads().find(l => l.id === focusedLeadId.value);

// Com qualquer modal aberto, os atalhos do board ficam mudos.
const anyModalOpen = () =>
  !!troca.pedido.value ||
  !!stageToRemove.value ||
  !!stageTypeToConfirm.value ||
  newStageModalOpen.value;

// FU-08: só as Colunas mostram o foco; e atalho não age por trás da ficha do
// lead, da conversa aberta no dock (GL-16) nem de uma Janela aberta.
const atalhosMudos = () =>
  visao.value !== 'columns' ||
  anyModalOpen() ||
  haJanelaAberta() ||
  !!getters['leads/getSelectedId']?.value ||
  !!getters['leads/getDockConversationId']?.value;
const atalho = acao => ({
  action: () => {
    if (!atalhosMudos()) acao();
  },
});

useKeyboardEvents({
  KeyJ: atalho(() => moveFocus(1)),
  KeyK: atalho(() => moveFocus(-1)),
  KeyE: atalho(() => {
    const lead = focusedLead();
    if (lead) onOpenLead(lead);
  }),
  KeyC: atalho(() => {
    const lead = focusedLead();
    if (lead?.conversation_id) onOpenConversation(lead.conversation_id);
  }),
});

// Erro do servidor (nome duplicado, valor inválido…) aparece com o motivo.
const updateStage = async payload => {
  try {
    await store.dispatch('leadConfig/updateStage', payload);
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR')));
  }
};
const onRenameStage = ({ id, name }) => updateStage({ id, name });
const onRecolorStage = ({ id, color }) => updateStage({ id, color });
const onSetStageClientName = ({ id, nomeCliente }) =>
  updateStage({ id, nome_cliente: nomeCliente });
const applyStageType = async ({ id, type }) => {
  await updateStage({ id, is_won: type === 'won', is_lost: type === 'lost' });
  // o servidor desmarca a etapa de perda anterior (ganho pode ter várias): recarrega todas
  store.dispatch('leadConfig/get');
};
const onSetStageType = ({ id, type }) => {
  const stage = stages.value.find(s => s.id === id);
  const flag = { won: 'is_won', lost: 'is_lost' }[type];
  if (!flag || stage?.[flag]) {
    applyStageType({ id, type });
    return;
  }
  // só a perda substitui a etapa atual; ganho não desmarca as outras
  const atual =
    type === 'lost' && stages.value.find(s => s.is_lost && s.id !== id);
  stageTypeToConfirm.value = {
    id,
    type,
    name: stage?.name,
    atual: atual?.name,
  };
};
const stageTypeWon = computed(() => stageTypeToConfirm.value?.type === 'won');
const stageTypeMessage = computed(() => {
  const confirm = stageTypeToConfirm.value;
  if (!confirm) return '';
  if (stageTypeWon.value) return t('RAMON.FUNIL.STAGE.CONFIRM_WON_EFFECT');
  const efeito = t('RAMON.FUNIL.STAGE.CONFIRM_LOST_EFFECT');
  if (!confirm.atual) return efeito;
  return `${efeito} ${t('RAMON.FUNIL.STAGE.CONFIRM_LOST_PREVIOUS', { name: confirm.atual })}`;
});
const stageTypeTitle = computed(() => {
  const confirm = stageTypeToConfirm.value;
  if (!confirm) return '';
  return stageTypeWon.value
    ? t('RAMON.FUNIL.STAGE.CONFIRM_WON_TITLE', { name: confirm.name })
    : t('RAMON.FUNIL.STAGE.CONFIRM_LOST_TITLE', { name: confirm.name });
});
const confirmStageType = () => {
  const confirm = stageTypeToConfirm.value;
  stageTypeToConfirm.value = null;
  applyStageType(confirm);
};
const onRemoveStage = stage => {
  stageToRemove.value = stage;
};
const confirmRemove = async ({ id, moveToStageId }) => {
  try {
    await store.dispatch('leadConfig/deleteStage', { id, moveToStageId });
    stageToRemove.value = null;
    // A movimentação roda em job; os cards migram conforme os broadcasts chegam.
    useAlert(t('RAMON.FUNIL.STAGE_MERGE_QUEUED'));
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR')));
  }
};
const addStage = () => {
  newStageModalOpen.value = true;
};
const confirmAddStage = async name => {
  // Fechar antes do dispatch = guard contra duplo-fire do confirm.
  if (!newStageModalOpen.value) return;
  newStageModalOpen.value = false;
  try {
    await store.dispatch('leadConfig/createStage', { name });
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR')));
  }
};
const onColumnsReorder = () => {
  store.dispatch(
    'leadConfig/reorderStages',
    orderedStages.value.map(s => s.id)
  );
};

// Espelha as stages do store num array local gravável para o vuedraggable.
watch(
  stages,
  newStages => {
    orderedStages.value = [...newStages];
  },
  { immediate: true }
);

provideRelogio();

onMounted(() => {
  store.dispatch('leadConfig/get');
  loadLeads(filaDaRota());
  buscarFilas();
  store.dispatch('agents/get');
});

const exportCsv = () => {
  const all = allLeads.value;
  const date = hojeBr();
  const channels = getters['leadConfig/getChannels'].value;
  downloadCsvFile(`funil-${date}.csv`, leadsToCsv(all, channels));
};
</script>

<template>
  <PaginaIntranet :titulo="$t('RAMON.FUNIL.TITLE')" largura="quadro">
    <template #subtitulo>
      <!-- a fila de validação tem lista própria: a conta do quadro diria "0 leads" -->
      <span v-if="fila !== 'para_validar'" data-testid="pipeline-summary">
        <template v-if="initialLoading">
          <span
            class="!inline-block h-2.5 w-[132px] align-middle"
            :class="ESQUELETO"
          />
          <span class="sr-only">{{ $t('RAMON.FUNIL.RESUMO_CARREGANDO') }}</span>
        </template>
        <I18nT
          v-else
          tag="span"
          :keypath="
            resumoFiltrado
              ? 'RAMON.FUNIL.RESUMO_FILTRADO'
              : 'RAMON.FUNIL.RESUMO'
          "
          :plural="resumoFiltrado ? totalSemFiltro : resumo.n"
        >
          <template #n>
            <span class="font-mono tabular-nums">{{ resumo.n }}</span>
          </template>
          <template #total>
            <span class="font-mono tabular-nums">{{ totalSemFiltro }}</span>
          </template>
          <template #valor>
            <span class="font-mono tabular-nums">{{
              brlInteiro(resumo.soma)
            }}</span>
          </template>
        </I18nT>
      </span>
    </template>
    <template #acoes>
      <Button
        data-testid="new-lead"
        size="sm"
        class="!text-[13px] !font-medium"
        icon="i-lucide-plus"
        trailing-icon
        :label="$t('RAMON.FUNIL.NEW_LEAD')"
        @click="emit('newLead', null)"
      />
    </template>
    <template #menu>
      <button
        type="button"
        role="menuitem"
        data-testid="export-csv"
        :class="ITEM_MENU"
        @click="exportCsv"
      >
        <span class="i-lucide-download size-4 text-n-slate-11" />
        {{ $t('RAMON.FUNIL.EXPORT_CSV') }}
      </button>
      <template v-if="quadroLigado">
        <button
          type="button"
          role="menuitem"
          data-testid="board-rename"
          :class="ITEM_MENU"
          @click="quadrosRef?.renomearAtivo()"
        >
          <span class="i-lucide-pencil size-4 text-n-slate-11" />
          {{ $t('RAMON.FUNIL.BOARDS.RENAME') }}
        </button>
        <div :class="DIVISOR_MENU" />
        <button
          type="button"
          role="menuitem"
          data-testid="board-remove"
          :class="ITEM_PERIGO"
          @click="quadrosRef?.excluirAtivo()"
        >
          <span class="i-lucide-trash-2 me-2 size-4" />
          {{ $t('RAMON.FUNIL.BOARDS.DELETE') }}
        </button>
      </template>
    </template>
    <!-- busca, filtros, visão e período: na faixa de 44 sob o cabeçalho (com as abas da
         Intranet) ou na linha do título (Funil das Conversas, sem abas) -->
    <template #filtros>
      <label
        v-if="mostrarCampo"
        class="relative flex items-center mb-0 basis-[224px] shrink min-w-[160px]"
      >
        <span
          class="absolute i-lucide-search size-4 text-n-slate-10 start-[11px] pointer-events-none"
        />
        <input
          ref="campoBusca"
          v-model="search"
          data-testid="funil-search"
          class="!ps-[34px] !text-[13px]"
          :class="CAMPO"
          :title="$t('RAMON.FUNIL.HOTKEYS_HINT')"
          :placeholder="$t('RAMON.FUNIL.BUSCA')"
          :aria-label="$t('RAMON.FUNIL.BUSCA_ROTULO')"
          @blur="sairDaBusca"
        />
      </label>
      <button
        v-else
        type="button"
        data-testid="funil-search-open"
        class="w-8 justify-center !px-0"
        :class="BOTAO_CABECALHO"
        :aria-label="$t('RAMON.FUNIL.BUSCA_ROTULO')"
        :title="$t('RAMON.FUNIL.BUSCA_CURTA')"
        @click="abrirBusca"
      >
        <span class="i-lucide-search size-4" />
      </button>
      <button
        type="button"
        data-testid="filters-toggle"
        :class="BOTAO_CABECALHO"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        <span class="i-lucide-list-filter size-4" />
        {{ $t('RAMON.FUNIL.FILTERS.TOGGLE') }}
        <span
          v-if="activeFilterCount"
          data-testid="filters-active-count"
          class="inline-grid place-items-center min-w-[18px] h-[18px] px-[5px] ms-0.5 rounded-full bg-n-brand text-white text-[11px] font-semibold font-mono leading-none"
          :aria-label="
            $t(
              'RAMON.FUNIL.FILTROS_ATIVOS',
              { n: activeFilterCount },
              activeFilterCount
            )
          "
        >
          {{ activeFilterCount }}
        </span>
      </button>
      <div
        data-testid="view-toggle"
        role="group"
        :class="SEGMENTADO"
        :aria-label="$t('RAMON.FUNIL.VISAO')"
      >
        <button
          v-for="mode in VIEW_MODES"
          :key="mode"
          type="button"
          :data-testid="`view-toggle-${mode}`"
          class="px-3"
          :class="[
            SEGMENTADO_BOTAO,
            FOCO_ANEL,
            visao === mode && [SEGMENTADO_ATIVO, SOMBRA_XS],
          ]"
          :aria-pressed="visao === mode"
          @click="trocarVisao(mode)"
        >
          {{ $t(`RAMON.KANBAN.VIEW.${mode.toUpperCase()}`) }}
        </button>
      </div>
      <button
        type="button"
        data-testid="period-chip"
        :class="BOTAO_CABECALHO"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        <span class="i-lucide-calendar size-4" />
        {{ $t(`RAMON.FUNIL.${periodo.chave}`, periodo.params) }}
      </button>
    </template>
    <div ref="area" class="flex min-h-0 flex-1 flex-col">
      <!-- faixa de quadros: abas + filas + "Agrupar por" (só nas Raias) + atalho para a Fila do dia (Esteira) -->
      <div
        class="flex flex-wrap items-center gap-x-1 min-h-11 px-4 py-2 shrink-0"
      >
        <SavedViews
          ref="quadrosRef"
          v-model:quadro="quadro"
          :view="viewMode"
          :group-by="groupBy"
          :em-fila="!!fila"
          @apply="onApplyBoard"
        />
        <div
          v-show="visao === 'lanes'"
          data-testid="lanes-group-by"
          class="flex items-center gap-1 text-[13px] text-n-slate-11"
        >
          <span class="mx-1">{{ $t('RAMON.KANBAN.VIEW.GROUP_BY') }}</span>
          <button
            v-for="group in GROUP_BYS"
            :key="group"
            type="button"
            :data-testid="`lanes-group-${group}`"
            :class="[
              ABA_QUADRO,
              groupBy === group ? ABA_QUADRO_ATIVA : ABA_QUADRO_INATIVA,
            ]"
            :aria-pressed="groupBy === group"
            @click="groupBy = group"
          >
            {{ $t(`RAMON.KANBAN.VIEW.GROUP.${group.toUpperCase()}`) }}
          </button>
        </div>
        <FilasDoFunil
          :resumo="filas"
          :falhou="filasFalhou"
          :ativa="fila"
          @escolher="escolherFila"
          @resgatado="buscarFilas"
          @tentar="buscarFilas"
        />
        <div class="flex-1" />
        <Button
          data-testid="fila-do-dia"
          sm
          ghost
          slate
          icon="i-lucide-list-todo"
          :label="$t('RAMON.FUNIL_AUTO.FILA_DO_DIA')"
          @click="abrirFilaDoDia"
        />
      </div>
      <div
        v-if="mostrarFiltrosAtivos"
        data-testid="filtros-ativos"
        class="flex items-center gap-2 px-4 pb-2 shrink-0"
      >
        <FilterChips
          :filters="filters"
          :quadro="quadroLigado"
          @update="onFilterUpdate"
          @remover-quadro="quadro = null"
        />
        <button
          type="button"
          data-testid="filtros-ativos-limpar"
          class="text-xs font-medium"
          :class="LINK"
          @click="limparFiltros"
        >
          {{ $t('RAMON.FUNIL.SEM_RESULTADO.LIMPAR') }}
        </button>
      </div>
      <!-- v-show (não v-if): o board reage ao evento update do KanbanFilters
         mesmo com o painel fechado, e abrir/fechar não perde o estado da busca -->
      <div v-show="filtersOpen" class="pb-1 border-b border-n-weak">
        <KanbanFilters
          :filters="filters"
          @update="onFilterUpdate"
          @limpar="limparFiltros"
        />
      </div>
      <FilaValidacao v-if="fila === 'para_validar'" @mudou="onValidacaoMudou" />
      <!-- fetch inicial falhou: mensagem + retry no lugar de um board vazio -->
      <div
        v-else-if="loadError"
        data-testid="board-load-error"
        class="flex flex-col items-center justify-center flex-1 gap-3 px-4 pb-4"
      >
        <p class="text-sm text-n-slate-11">
          {{ $t('RAMON.FUNIL.LOAD_ERROR') }}
        </p>
        <Button
          data-testid="board-load-retry"
          sm
          faded
          slate
          :label="$t('RAMON.LEAD_PANEL.RETRY')"
          @click="loadLeads(fila)"
        />
      </div>
      <!-- primeiro fetch: as colunas reais com esqueleto; sem etapas ainda, colunas-esqueleto -->
      <div
        v-else-if="initialLoading"
        data-testid="board-skeleton"
        aria-busy="true"
        class="flex flex-1 min-h-0 gap-3 px-4 pb-4 overflow-x-hidden"
      >
        <KanbanColumn
          v-for="(element, indice) in colunasDoCarregando(orderedStages)"
          :key="element.id"
          :stage="element"
          :indice="indice"
          carregando
          :modo-soma="modoSoma"
        />
      </div>
      <!-- min-h-0 permite a faixa encolher dentro do flex pai; sem isso a coluna
         cresce além da viewport e os cards abaixo da dobra ficam inacessíveis -->
      <div
        v-else-if="visao === 'columns'"
        class="relative flex flex-1 min-h-0 gap-3 px-4 pb-4 overflow-x-auto"
      >
        <Draggable
          :key="columnsKey"
          v-model="orderedStages"
          group="stages"
          item-key="id"
          :disabled="!isAdmin"
          ghost-class="ramon-drag-vaga"
          class="flex h-full gap-3"
          handle=".stage-drag-handle"
          @change="onColumnsReorder"
        >
          <template #item="{ element }">
            <KanbanColumn
              :stage="element"
              :leads="stageLeads(element.id)"
              :focused-lead-id="focusedLeadId"
              selectable
              :selected-lead-ids="selectedIds"
              :conversion-rate="rateFor(element.id)"
              :editable="isAdmin"
              :quadro-tem-leads="allLeads.length > 0"
              :filtrado="filtrado"
              :modo-soma="modoSoma"
              :lote="selectedIds.length > 0"
              @novo-lead="stageId => emit('newLead', stageId)"
              @trocar-soma="modo => (modoSoma = modo)"
              @limpar-filtros="limparFiltros"
              @move="onMove"
              @open-conversation="onOpenConversation"
              @open-lead="onOpenLead"
              @open-dossie="onOpenDossie"
              @toggle-select="onToggleSelect"
              @rename-stage="onRenameStage"
              @recolor-stage="onRecolorStage"
              @set-stage-type="onSetStageType"
              @set-stage-client-name="onSetStageClientName"
              @remove-stage="onRemoveStage"
            />
          </template>
        </Draggable>
        <Button
          v-if="isAdmin"
          data-testid="add-stage"
          sm
          faded
          slate
          icon="i-lucide-plus"
          class="self-start shrink-0"
          :label="$t('RAMON.FUNIL.STAGE.ADD')"
          @click="addStage"
        />
        <FunilSemResultado
          v-if="semResultado"
          class="absolute left-1/2 top-[42%] z-10 w-[400px] -translate-x-1/2 -translate-y-1/2"
          :total="totalSemFiltro"
          :filters="filters"
          :quadro="quadro"
          @update="onFilterUpdate"
          @remover-quadro="quadro = null"
          @limpar="limparFiltros"
        />
      </div>
      <FunilSemResultado
        v-else-if="semResultado"
        class="mx-auto mt-24 w-[400px]"
        :total="totalSemFiltro"
        :filters="filters"
        :quadro="quadroLigado"
        @update="onFilterUpdate"
        @remover-quadro="quadro = null"
        @limpar="limparFiltros"
      />
      <SwimlaneBoard
        v-else-if="visao === 'lanes'"
        :stages="orderedStages"
        :leads="allLeads"
        :group-by="groupBy"
        :selected-lead-ids="selectedIds"
        :lote="selectedIds.length > 0"
        @move="onMove"
        @open-conversation="onOpenConversation"
        @open-lead="onOpenLead"
        @open-dossie="onOpenDossie"
        @toggle-select="onToggleSelect"
      />
      <LeadListView
        v-else
        :key="fila"
        :class="fila && uiFlags.isFetching && RECARREGANDO"
        :ordem-do-servidor="!!fila"
        :leads="allLeads"
        :stages="orderedStages"
        :selected-lead-ids="selectedIds"
        @open-lead="onOpenLead"
        @toggle-select="onToggleSelect"
        @open-conversation="onOpenConversation"
        @select-many="ids => store.dispatch('leads/selectMany', ids)"
        @clear-selection="store.dispatch('leads/clearSelection')"
      />
      <BulkActionsBar v-if="selectedIds.length" :suspend-esc="anyModalOpen()" />
      <LeadDrawer @open-conversation="onOpenConversation" />
      <ConversationDock
        :suspend-esc="anyModalOpen()"
        :com-ficha="fichaAberta"
        abre-ficha
      />
      <Transition
        enter-active-class="transition-opacity duration-150"
        leave-active-class="transition-opacity duration-150"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <RemoveStageModal
          v-if="stageToRemove"
          :stage="stageToRemove"
          :stages="stages"
          :leads-count="stageLeads(stageToRemove.id).length"
          @confirm="confirmRemove"
          @cancel="stageToRemove = null"
        />
      </Transition>
      <Transition
        enter-active-class="transition-opacity duration-150"
        leave-active-class="transition-opacity duration-150"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <LostReasonModal
          v-if="troca.pedido.value?.tipo === 'perda'"
          :lost-reasons="lostReasons"
          @confirm-move="troca.confirmarPerda"
          @cancel-move="cancelarTroca"
        />
      </Transition>
      <Transition
        enter-active-class="transition-opacity duration-150"
        leave-active-class="transition-opacity duration-150"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <WonValueModal
          v-if="troca.pedido.value?.tipo === 'ganho'"
          :initial-value="troca.pedido.value.valorInicial"
          :pede-motivo="troca.pedido.value.pedeMotivo"
          @confirm-value="troca.confirmarGanho"
          @cancel-value="cancelarTroca"
        />
      </Transition>
      <Transition
        enter-active-class="transition-opacity duration-150"
        leave-active-class="transition-opacity duration-150"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <NamePromptModal
          v-if="newStageModalOpen"
          :title="$t('RAMON.FUNIL.STAGE.NEW_PROMPT')"
          :placeholder="$t('RAMON.FUNIL.STAGE.NEW_PROMPT')"
          :confirm-label="$t('RAMON.FUNIL.STAGE.ADD')"
          @confirm="confirmAddStage"
          @cancel="newStageModalOpen = false"
        />
      </Transition>
      <ConfirmModal
        v-if="stageTypeToConfirm"
        data-testid="stage-type-confirm"
        :title="stageTypeTitle"
        :message="stageTypeMessage"
        :confirm-label="
          stageTypeWon
            ? $t('RAMON.FUNIL.STAGE.TYPE_WON')
            : $t('RAMON.FUNIL.STAGE.TYPE_LOST')
        "
        :confirm-color="stageTypeWon ? 'blue' : 'ruby'"
        @confirm="confirmStageType"
        @cancel="stageTypeToConfirm = null"
      />
    </div>
  </PaginaIntranet>
</template>
