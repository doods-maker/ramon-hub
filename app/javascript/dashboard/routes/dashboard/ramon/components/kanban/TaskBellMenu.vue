<script setup>
import { nextTick, ref, watch, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  BOTAO_COMPACTO,
  CAMPO,
  ITEM_MENU,
  MENU,
  SECAO,
} from '../../helpers/ui';
import { posicaoDoMenu } from '../../helpers/menuFixo';

const props = defineProps({
  label: { type: String, default: '' },
  // sem o sino: quem usa abre o menu por fora, com abrirEm(rect)
  semGatilho: { type: Boolean, default: false },
});
const emit = defineEmits(['schedule', 'close']);
const { t } = useI18n();

const open = ref(false);
const bellRef = ref(null);
const title = ref('');
const customDate = ref('');

// O menu é teleportado pro body com position:fixed — a lista de cards da
// coluna tem overflow-y-auto e cortaria um dropdown absolute dentro do card.
// Dentro de uma Janela aberta (<dialog>, camada do topo) ele fica onde está: no body
// ficaria atrás dela (Agenda → compromisso → Remarcar).
const raiz = ref(null);
const dentroDeJanela = ref(false);
const TAMANHO = { largura: 224, altura: 300 }; // w-56; altura estimada
const pos = ref({ top: 0, left: 0 });

// Piso do datetime-local: agora, em horário local (YYYY-MM-DDTHH:mm) —
// não faz sentido agendar follow-up no passado. Recalculado a cada abertura.
const localNow = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const minDate = ref(localNow());

// Aberto por fora, o foco entra no menu (que mora no body) e o Esc o devolve a quem abriu.
const menuRef = ref(null);
let quemAbriu = null;

const close = () => {
  const estavaAberto = open.value;
  open.value = false;
  title.value = '';
  customDate.value = '';
  if (estavaAberto) emit('close');
};

const onDocKeydown = e => {
  if (e.key !== 'Escape') return;
  close();
  if (quemAbriu?.isConnected) quemAbriu.focus();
};
// Qualquer scroll (coluna, board, página) desalinha o menu fixo → fecha.
const onAnyScroll = () => close();

const bindGlobal = () => {
  document.addEventListener('keydown', onDocKeydown);
  document.addEventListener('scroll', onAnyScroll, true);
  window.addEventListener('resize', onAnyScroll);
};
const unbindGlobal = () => {
  document.removeEventListener('keydown', onDocKeydown);
  document.removeEventListener('scroll', onAnyScroll, true);
  window.removeEventListener('resize', onAnyScroll);
};

// rect = retângulo âncora (o sino, ou o botão que abre o menu por fora).
const abrirEm = async rect => {
  quemAbriu = document.activeElement;
  dentroDeJanela.value = !!raiz.value?.closest('dialog[open]');
  pos.value = posicaoDoMenu(rect, TAMANHO);
  minDate.value = localNow();
  open.value = true;
  if (!props.semGatilho) return;
  await nextTick();
  menuRef.value?.querySelector('button')?.focus({ preventScroll: true });
};

const toggle = () => {
  if (open.value) close();
  else abrirEm(bellRef.value.getBoundingClientRect());
};
defineExpose({ abrirEm });

// listeners globais acompanham o estado aberto/fechado
watch(open, isOpen => {
  if (isOpen) bindGlobal();
  else unbindGlobal();
});
onBeforeUnmount(unbindGlobal);

// título opcional; sem texto → default i18n "Follow-up"
const resolvedTitle = () =>
  title.value.trim() || t('RAMON.KANBAN.BELL.DEFAULT_TITLE');

// dueAt sempre ISO (UTC) a partir de um Date local.
const emitSchedule = date => {
  emit('schedule', { dueAt: date.toISOString(), title: resolvedTitle() });
  close();
};

// presets ancorados às 9h locais.
const inDaysAt9 = days => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  emitSchedule(d);
};
const confirmCustom = () => {
  if (!customDate.value) return;
  emitSchedule(new Date(customDate.value));
};
</script>

<template>
  <div ref="raiz" class="relative" @click.stop>
    <!-- ref no wrapper: o Button é componente, o clique-fora precisa de elemento -->
    <span v-if="!semGatilho" ref="bellRef" class="inline-flex">
      <Button
        data-testid="task-bell-toggle"
        :class="props.label ? BOTAO_COMPACTO : ''"
        :title="t('RAMON.KANBAN.BELL.TITLE')"
        xs
        :variant="props.label ? 'faded' : 'ghost'"
        color="slate"
        icon="i-lucide-bell-plus"
        :label="props.label"
        @click.stop="toggle"
      />
    </span>
    <Teleport to="body" :disabled="dentroDeJanela">
      <div
        v-if="open"
        ref="menuRef"
        v-on-click-outside="[close, { ignore: [bellRef] }]"
        data-testid="task-bell-menu"
        class="fixed w-56"
        :class="MENU"
        :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
        @click.stop
      >
        <input
          v-model="title"
          data-testid="task-bell-title"
          :placeholder="t('RAMON.KANBAN.BELL.TITLE_PLACEHOLDER')"
          class="!mb-1.5"
          :class="CAMPO"
          @click.stop
        />
        <button
          data-testid="task-bell-tomorrow"
          :class="ITEM_MENU"
          @click.stop="inDaysAt9(1)"
        >
          {{ t('RAMON.KANBAN.BELL.TOMORROW') }}
        </button>
        <button
          data-testid="task-bell-3-days"
          :class="ITEM_MENU"
          @click.stop="inDaysAt9(3)"
        >
          {{ t('RAMON.KANBAN.BELL.IN_3_DAYS') }}
        </button>
        <button
          data-testid="task-bell-1-week"
          :class="ITEM_MENU"
          @click.stop="inDaysAt9(7)"
        >
          {{ t('RAMON.KANBAN.BELL.IN_1_WEEK') }}
        </button>
        <div class="flex flex-col gap-1.5 mt-1.5 !pt-1.5" :class="SECAO">
          <input
            v-model="customDate"
            data-testid="task-bell-date"
            type="datetime-local"
            :min="minDate"
            class="font-mono"
            :class="CAMPO"
            @click.stop
          />
          <Button
            data-testid="task-bell-confirm"
            sm
            class="w-full"
            :label="t('RAMON.KANBAN.BELL.CONFIRM')"
            :disabled="!customDate"
            @click.stop="confirmCustom"
          />
        </div>
      </div>
    </Teleport>
  </div>
</template>
