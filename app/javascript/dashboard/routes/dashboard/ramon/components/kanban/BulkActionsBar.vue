<script setup>
// Barra de ações em lote (mock 1d): aparece quando há seleção, fixa embaixo do
// board. Mover p/ etapa de perda pede o motivo UMA vez (LostReasonModal) e
// aplica a todos; p/ etapa de ganho pede confirmação (dispara automações) se
// algum selecionado ainda não está ganho (ganho → ganho não é ganho novo);
// o resto vira um único POST bulk_actions → job no backend.
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import { DEFAULT_STAGE_COLOR } from '../../helpers/stage';
import { useTrocaEtapa } from '../../composables/useTrocaEtapa';
import { CARTAO, CAMPO, LINHA, MENU, ROTULO } from '../../helpers/ui';
import MotivoPulaDocumentos from '../MotivoPulaDocumentos.vue';
import LostReasonModal from './LostReasonModal.vue';
import ConfirmModal from '../ConfirmModal.vue';

const props = defineProps({
  // Board com modal aberto: o Esc daqui fica mudo.
  suspendEsc: { type: Boolean, default: false },
});

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();

const selectedIds = computed(() => getters['leads/getSelectedIds'].value);
const stages = computed(() => getters['leadConfig/getStages']?.value ?? []);
const lostReasons = computed(
  () => getters['leadConfig/getLostReasons']?.value ?? []
);
const agents = computed(() => getters['agents/getAgents']?.value ?? []);
// Papéis (playbook §13): só o gestor troca o SDR e o Closer em lote (FU-19).
const PAPEIS = [
  { key: 'sdr', campo: 'sdr_id', label: 'RAMON.KANBAN.BULK.ASSIGN' },
  {
    key: 'closer',
    campo: 'closer_id',
    label: 'RAMON.KANBAN.BULK.ASSIGN_CLOSER',
  },
];
const isAdmin = computed(
  () => getters.getCurrentRole?.value === 'administrator'
);
const dockOpen = computed(() => !!getters['leads/getDockConversationId'].value);
// Ficha de um lead aberta por cima do lote: o Esc é dela (fecha a ficha).
const drawerOpen = computed(() => !!getters['leads/getSelectedLead']?.value);

// Um menu por vez: 'stage' | 'sdr' | 'closer' | 'task' | null. v-show mantém o estado.
const openMenu = ref(null);
const toggleMenu = name => {
  openMenu.value = openMenu.value === name ? null : name;
};
const closeMenus = () => {
  openMenu.value = null;
};

const followUpDate = ref('');
const followUpTitle = ref('');

const wonMotivo = ref('');
const wonFicar = ref(false);

// O servidor deixa de fora o lead de outro vendedor e o que não acha (apagado ou fora da visão);
// o aviso conta cada parte que tiver (FU-06).
const avisoDoLote = (payload, resultado = {}) => {
  const {
    aceitos,
    de_outro_vendedor: deOutro,
    nao_encontrados: sumidos,
  } = resultado;
  if (!deOutro && !sumidos) return t('RAMON.KANBAN.BULK.QUEUED');
  const feitos = payload.fields?.lead_stage_id ? 'MOVIDOS' : 'ATUALIZADOS';
  return [
    [feitos, aceitos],
    ['DE_OUTRO_VENDEDOR', deOutro],
    ['NAO_ENCONTRADOS', sumidos],
  ]
    .filter(([, n]) => n)
    .map(([chave, n]) => t(`RAMON.KANBAN.BULK.PARCIAL.${chave}`, { n }))
    .join(' · ');
};

const runBulk = async payload => {
  closeMenus();
  try {
    const resultado = await store.dispatch('leads/bulkAction', payload);
    useAlert(avisoDoLote(payload, resultado));
    return true;
  } catch (e) {
    useAlert(t('RAMON.KANBAN.BULK.ERROR'));
    return false;
  }
};

const leadDe = id => getters['leads/getLeads']?.value?.find(l => l.id === id);

// Um POST bulk por lote; `ids` null = a seleção toda. Erro mantém a janela.
const salvar = ({ ids, destino, extra }) =>
  runBulk({
    ...(ids ? { ids } : {}),
    fields: { lead_stage_id: destino.id, ...extra },
  });
// A regra (perda pede motivo, ganho pede confirmação, pular Documentos) mora aqui.
const troca = useTrocaEtapa({ salvar });
const pendingLostStage = computed(() =>
  troca.pedido.value?.tipo === 'perda' ? troca.pedido.value.destino : null
);
const pendingWonStage = computed(() =>
  troca.pedido.value?.tipo === 'ganho' ? troca.pedido.value.destino : null
);
const pulandoIds = computed(() => troca.pedido.value?.pulando ?? []);

const pickStage = async stage => {
  closeMenus();
  wonMotivo.value = '';
  wonFicar.value = false;
  await troca.trocar(
    selectedIds.value.map(id => leadDe(id) ?? { id }),
    stage
  );
};

const confirmLost = ({ lostReason }) => troca.confirmarPerda({ lostReason });

const faltaMotivo = computed(
  () => pulandoIds.value.length > 0 && wonFicar.value && !wonMotivo.value.trim()
);
const confirmWon = () => {
  if (faltaMotivo.value) return false;
  return troca.confirmarGanho({
    motivo: wonFicar.value ? wonMotivo.value.trim() : '',
    paraDocumentos: pulandoIds.value.length > 0 && !wonFicar.value,
  });
};

const pickAgent = (papel, agent) =>
  runBulk({ fields: { [papel.campo]: agent.id } });

const confirmFollowUp = () => {
  if (!followUpDate.value) return;
  runBulk({
    task: {
      due_at: new Date(followUpDate.value).toISOString(),
      title: followUpTitle.value.trim() || t('RAMON.KANBAN.BELL.DEFAULT_TITLE'),
    },
  });
  followUpDate.value = '';
  followUpTitle.value = '';
};

const clearSelection = () => store.dispatch('leads/clearSelection');

// Esc: fecha menu aberto → senão limpa a seleção. Mudo com modal (do board ou
// o de perda daqui), com o dock de conversa e com a ficha do lead abertos (o
// Esc é deles).
onKeyStroke('Escape', () => {
  if (
    props.suspendEsc ||
    pendingLostStage.value ||
    pendingWonStage.value ||
    dockOpen.value ||
    drawerOpen.value
  )
    return;
  if (openMenu.value) {
    closeMenus();
    return;
  }
  clearSelection();
});
</script>

<template>
  <div
    v-on-click-outside="closeMenus"
    data-testid="bulk-actions-bar"
    class="flex flex-none flex-wrap items-center gap-2 mx-4 mb-3 shadow-lg"
    :class="CARTAO"
  >
    <span
      data-testid="bulk-count"
      class="text-sm font-semibold text-n-slate-12"
    >
      {{ $t('RAMON.KANBAN.BULK.SELECTED', { count: selectedIds.length }) }}
    </span>
    <span class="w-px h-4 bg-n-weak" />
    <div class="relative">
      <Button
        data-testid="bulk-move-stage"
        xs
        faded
        :label="$t('RAMON.KANBAN.BULK.MOVE')"
        @click="toggleMenu('stage')"
      />
      <div
        v-show="openMenu === 'stage'"
        data-testid="bulk-stage-menu"
        class="absolute bottom-full left-0 z-50 mb-2 w-56 max-h-64 overflow-y-auto"
        :class="MENU"
      >
        <button
          v-for="stage in stages"
          :key="stage.id"
          data-testid="bulk-stage-option"
          class="flex items-center gap-2 text-n-slate-12"
          :class="LINHA"
          @click="pickStage(stage)"
        >
          <span
            class="rounded-full size-2 shrink-0"
            :style="{ backgroundColor: stage.color || DEFAULT_STAGE_COLOR }"
          />
          <span class="truncate">{{ stage.name }}</span>
        </button>
      </div>
    </div>
    <template v-if="isAdmin">
      <div v-for="papel in PAPEIS" :key="papel.key" class="relative">
        <Button
          :data-testid="`bulk-assign-${papel.key}`"
          xs
          faded
          slate
          :label="$t(papel.label)"
          @click="toggleMenu(papel.key)"
        />
        <div
          v-show="openMenu === papel.key"
          :data-testid="`bulk-${papel.key}-menu`"
          class="absolute bottom-full left-0 z-50 mb-2 w-56 max-h-64 overflow-y-auto"
          :class="MENU"
        >
          <button
            v-for="agent in agents"
            :key="agent.id"
            :data-testid="`bulk-${papel.key}-option`"
            class="block truncate text-n-slate-12"
            :class="LINHA"
            @click="pickAgent(papel, agent)"
          >
            {{ agent.name }}
          </button>
        </div>
      </div>
    </template>
    <div class="relative">
      <Button
        data-testid="bulk-follow-up"
        xs
        faded
        slate
        :label="$t('RAMON.KANBAN.BULK.FOLLOW_UP')"
        @click="toggleMenu('task')"
      />
      <div
        v-show="openMenu === 'task'"
        data-testid="bulk-task-menu"
        class="absolute bottom-full left-0 z-50 mb-2 w-56 flex flex-col gap-1.5"
        :class="MENU"
      >
        <label :class="ROTULO">
          {{ $t('RAMON.KANBAN.BULK.FOLLOW_UP_DATE') }}
          <input
            v-model="followUpDate"
            data-testid="bulk-task-date"
            type="datetime-local"
            class="font-mono"
            :class="CAMPO"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.KANBAN.BULK.FOLLOW_UP_TITLE') }}
          <input
            v-model="followUpTitle"
            data-testid="bulk-task-title"
            type="text"
            maxlength="255"
            :class="CAMPO"
            :placeholder="$t('RAMON.KANBAN.BELL.DEFAULT_TITLE')"
          />
        </label>
        <Button
          data-testid="bulk-task-confirm"
          sm
          class="w-full"
          :label="$t('RAMON.KANBAN.BULK.FOLLOW_UP_CONFIRM')"
          :disabled="!followUpDate"
          @click="confirmFollowUp"
        />
      </div>
    </div>
    <Button
      data-testid="bulk-clear"
      xs
      ghost
      slate
      :label="$t('RAMON.KANBAN.BULK.CLEAR')"
      @click="clearSelection"
    />
    <span class="ms-auto text-[11px] text-n-slate-10">
      {{ $t('RAMON.KANBAN.BULK.ESC_HINT') }}
    </span>
    <Transition
      enter-active-class="transition-opacity duration-150"
      leave-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <LostReasonModal
        v-if="pendingLostStage"
        :lost-reasons="lostReasons"
        @confirm-move="confirmLost"
        @cancel-move="troca.cancelar"
      />
    </Transition>
    <Transition
      enter-active-class="transition-opacity duration-150"
      leave-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <ConfirmModal
        v-if="pendingWonStage"
        :title="
          $t('RAMON.KANBAN.BULK.WON_TITLE', { count: selectedIds.length })
        "
        :message="$t('RAMON.KANBAN.BULK.WON_MESSAGE')"
        :confirm-label="$t('RAMON.KANBAN.BULK.WON_CONFIRM')"
        confirm-color="blue"
        :confirm-disabled="faltaMotivo"
        @confirm="confirmWon"
        @cancel="troca.cancelar"
      >
        <MotivoPulaDocumentos
          v-if="pulandoIds.length"
          v-model="wonMotivo"
          v-model:ficar="wonFicar"
          class="mt-3"
        />
      </ConfirmModal>
    </Transition>
  </div>
</template>
