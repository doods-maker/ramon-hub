<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import AvatarIniciais from '../AvatarIniciais.vue';
import MenuMoverPara from './MenuMoverPara.vue';
import TaskBellMenu from './TaskBellMenu.vue';
import {
  ITEM_POP,
  MENU_FLUTUANTE,
  SOBRESCRITO,
  SOMBRA_XS,
} from '../../helpers/ui';

// Barra de ações do cartão (hover/foco). Só emite; quem troca etapa, SDR etc. é o pai.
const props = defineProps({
  lead: { type: Object, required: true },
  stages: { type: Array, default: () => [] },
  agents: { type: Array, default: () => [] },
  podeAtribuir: { type: Boolean, default: false },
  slaEstourado: { type: Boolean, default: false },
});
const emit = defineEmits([
  'openConversation',
  'move',
  'assign',
  'openDossie',
  'schedule',
  'copyPhone',
  'menuChange',
]);
const { t } = useI18n();

const LARGURA = 224; // w-56
const BASE_BOTAO = 'size-7 grid place-items-center rounded-md p-0';
// Desabilitado continua focável (a dica é lida), mas sem o hover que sugere clique.
const ITEM_DESABILITADO = 'opacity-40 cursor-not-allowed hover:!bg-transparent';
const BOTAO_VIVO = 'text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12';
const BOTAO_OFF = `text-n-slate-10 opacity-40 cursor-not-allowed`;

// 'mover' | 'atribuir' | 'mais' | 'sino' (menu do TaskBellMenu) | null
const menu = ref(null);
const barraRef = ref(null);
const caixaRef = ref(null);
const sinoRef = ref(null);
const botoes = { mover: ref(null), atribuir: ref(null), mais: ref(null) };
const abriuPor = ref(null);
// Foco só volta ao botão se a escolha veio do teclado: com o mouse (fora do
// cartão) o foco programático não é focus-visible e a barra sumiria (foco no body).
const viaTeclado = ref(false);
const pos = ref({ top: 0, left: 0 });

const temConversa = computed(() => !!props.lead.conversation_id);
const temTelefone = computed(() => !!props.lead.contact_phone);
const mostraResponder = computed(() => props.slaEstourado && temConversa.value);

// Alturas estimadas só para decidir abrir para cima (o menu real cresce sozinho).
const altura = () => {
  if (menu.value === 'mover') return 8 + 26 + 32 * props.stages.length + 9;
  if (menu.value === 'atribuir') {
    return Math.min(320, 8 + 26 + 32 * props.agents.length);
  }
  return 8 + 32 * (mostraResponder.value ? 4 : 3);
};

const posicionar = rect => {
  const h = altura();
  let top = rect.bottom + 4;
  if (top + h > window.innerHeight - 8) {
    top = Math.max(8, rect.top - 4 - h);
  }
  pos.value = { top, left: Math.max(8, rect.right - LARGURA) };
};

const onKeydown = e => {
  if (e.key === 'Escape') fechar(true); // eslint-disable-line no-use-before-define
};
// Rolar a lista do próprio menu (muitos agentes) não desalinha nada.
const onScroll = e => {
  if (caixaRef.value?.contains(e.target)) return;
  fechar(); // eslint-disable-line no-use-before-define
};
const onResize = () => fechar(); // eslint-disable-line no-use-before-define

const ligar = () => {
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onResize);
};
const desligar = () => {
  document.removeEventListener('keydown', onKeydown);
  document.removeEventListener('scroll', onScroll, true);
  window.removeEventListener('resize', onResize);
};
onBeforeUnmount(desligar);

function fechar(devolverFoco = false) {
  if (menu.value === null) return;
  menu.value = null;
  desligar();
  emit('menuChange', false);
  if (devolverFoco) abriuPor.value?.focus();
}

// Abre medindo a barra DEPOIS do menuChange(true): o pai a força à vista e,
// escondida, ela mede 0 (A10).
const abrir = async (qual, botao) => {
  const estava = menu.value !== null;
  menu.value = qual;
  abriuPor.value = botao;
  viaTeclado.value = false;
  if (!estava) {
    ligar();
    emit('menuChange', true);
  }
  await nextTick();
  if (menu.value === null || !barraRef.value) return;
  posicionar(barraRef.value.getBoundingClientRect());
  await nextTick();
  focarInicial(); // eslint-disable-line no-use-before-define
};

// Menu teleportado: o foco não entra sozinho. Entra no item atual ou no 1º.
const itensDoMenu = () =>
  Array.from(caixaRef.value?.querySelectorAll('button') ?? []);
function focarInicial() {
  const itens = itensDoMenu();
  const alvo = itens.find(i => i.getAttribute('aria-checked') === 'true');
  (alvo ?? itens[0])?.focus();
}
const onMenuKeydown = e => {
  viaTeclado.value = true;
  const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const itens = itensDoMenu();
  if (!itens.length || (!passo && e.key !== 'Home' && e.key !== 'End')) return;
  e.preventDefault();
  const i = itens.indexOf(document.activeElement);
  let prox = 0;
  if (e.key === 'End') prox = itens.length - 1;
  else if (passo) prox = (i + passo + itens.length) % itens.length;
  itens[prox].focus();
};

const alternar = (qual, botao) => {
  if (menu.value === qual) fechar(true);
  else abrir(qual, botao);
};

const conversa = () => {
  if (!temConversa.value) return;
  emit('openConversation', props.lead.conversation_id);
};
const escolherEtapa = etapa => {
  emit('move', {
    id: props.lead.id,
    leadStageId: etapa.id,
    newIndex: 0,
    lead: props.lead,
  });
  fechar(viaTeclado.value);
};
const escolherSdr = agente => {
  if (agente.id !== props.lead.sdr_id) emit('assign', agente.id);
  fechar(viaTeclado.value);
};
const responder = () => {
  conversa();
  fechar(viaTeclado.value);
};
const dossie = () => {
  emit('openDossie', props.lead);
  fechar(viaTeclado.value);
};
const copiar = () => {
  if (!temTelefone.value) return;
  emit('copyPhone');
  fechar(viaTeclado.value);
};
// O ⋯ cede o lugar ao menu do sino, ancorado nele; 'sino' mantém a barra à vista.
const agendar = () => {
  const rect = botoes.mais.value.getBoundingClientRect();
  menu.value = 'sino';
  sinoRef.value.abrirEm(rect);
};
const sinoFechou = () => {
  if (menu.value === 'sino') fechar();
};
</script>

<template>
  <div
    ref="barraRef"
    data-testid="card-actions"
    role="toolbar"
    :aria-label="t('RAMON.KANBAN.CARD_ACOES.TOOLBAR', { name: lead.name })"
    class="flex absolute top-2 end-2 z-[2] items-center p-px bg-n-solid-1 border border-n-weak rounded-lg"
    :class="SOMBRA_XS"
    @click.stop
  >
    <button
      type="button"
      data-testid="card-action-conversation"
      :class="[BASE_BOTAO, temConversa ? BOTAO_VIVO : BOTAO_OFF]"
      :aria-disabled="temConversa ? null : 'true'"
      :title="
        temConversa
          ? t('RAMON.FUNIL.OPEN_CONVERSATION')
          : t('RAMON.KANBAN.CARD_ACOES.SEM_CONVERSA')
      "
      :aria-label="t('RAMON.FUNIL.OPEN_CONVERSATION')"
      @click.stop="conversa"
    >
      <span class="i-lucide-message-square size-4" />
    </button>
    <button
      :ref="botoes.mover"
      type="button"
      data-testid="card-action-move"
      aria-haspopup="menu"
      :aria-expanded="menu === 'mover' ? 'true' : 'false'"
      :title="t('RAMON.KANBAN.CARD_ACOES.MOVER')"
      :aria-label="t('RAMON.KANBAN.CARD_ACOES.MOVER')"
      :class="[
        BASE_BOTAO,
        menu === 'mover'
          ? 'bg-n-selected text-n-slate-12'
          : 'text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12',
      ]"
      @click.stop="alternar('mover', $event.currentTarget)"
    >
      <span class="i-lucide-arrow-right-left size-4" />
    </button>
    <button
      :ref="botoes.atribuir"
      type="button"
      data-testid="card-action-assign"
      aria-haspopup="menu"
      :aria-expanded="menu === 'atribuir' ? 'true' : 'false'"
      :aria-disabled="podeAtribuir ? null : 'true'"
      :title="
        podeAtribuir
          ? t('RAMON.KANBAN.CARD_ACOES.ATRIBUIR')
          : t('RAMON.KANBAN.CARD_ACOES.SO_GESTOR')
      "
      :aria-label="t('RAMON.KANBAN.CARD_ACOES.ATRIBUIR')"
      :class="[
        BASE_BOTAO,
        menu === 'atribuir' && 'bg-n-selected text-n-slate-12',
        menu !== 'atribuir' && (podeAtribuir ? BOTAO_VIVO : BOTAO_OFF),
      ]"
      @click.stop="podeAtribuir && alternar('atribuir', $event.currentTarget)"
    >
      <span class="i-lucide-user-round-plus size-4" />
    </button>
    <button
      :ref="botoes.mais"
      type="button"
      data-testid="card-action-more"
      aria-haspopup="menu"
      :aria-expanded="menu === 'mais' ? 'true' : 'false'"
      :title="t('RAMON.KANBAN.CARD_ACOES.MAIS')"
      :aria-label="t('RAMON.KANBAN.CARD_ACOES.MAIS')"
      :class="[
        BASE_BOTAO,
        menu === 'mais' || menu === 'sino'
          ? 'bg-n-selected text-n-slate-12'
          : 'text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12',
      ]"
      @click.stop="alternar('mais', $event.currentTarget)"
    >
      <span class="i-lucide-ellipsis size-4" />
    </button>
    <TaskBellMenu
      ref="sinoRef"
      sem-gatilho
      class="hidden"
      @schedule="emit('schedule', $event)"
      @close="sinoFechou"
    />
    <Teleport to="body">
      <div
        v-if="menu && menu !== 'sino'"
        ref="caixaRef"
        v-on-click-outside="[() => fechar(), { ignore: [barraRef] }]"
        data-testid="card-menu"
        class="fixed w-56"
        :class="MENU_FLUTUANTE"
        :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
        @keydown="onMenuKeydown"
        @pointerdown="viaTeclado = false"
        @click.stop
      >
        <MenuMoverPara
          v-if="menu === 'mover'"
          :stages="stages"
          :atual-id="lead.lead_stage_id"
          @pick="escolherEtapa"
        />
        <div
          v-else-if="menu === 'atribuir'"
          data-testid="assign-menu"
          role="menu"
          class="max-h-80 overflow-y-auto"
        >
          <div class="text-n-slate-10 pt-1.5 px-2 pb-1" :class="[SOBRESCRITO]">
            {{ t('RAMON.KANBAN.CARD_ACOES.ATRIBUIR_SDR') }}
          </div>
          <button
            v-for="agente in agents"
            :key="agente.id"
            type="button"
            role="menuitemradio"
            data-testid="assign-option"
            :aria-checked="agente.id === lead.sdr_id ? 'true' : 'false'"
            :class="[ITEM_POP, agente.id === lead.sdr_id && 'font-semibold']"
            @click="escolherSdr(agente)"
          >
            <AvatarIniciais :nome="agente.name" :tamanho="20" />
            <span class="truncate">{{ agente.name }}</span>
            <span
              v-if="agente.id === lead.sdr_id"
              class="i-lucide-check size-4 ms-auto shrink-0 text-n-slate-12"
            />
          </button>
        </div>
        <div v-else data-testid="more-menu" role="menu">
          <button
            v-if="mostraResponder"
            type="button"
            role="menuitem"
            data-testid="sla-respond-now"
            :class="ITEM_POP"
            @click="responder"
          >
            <span class="i-lucide-reply size-4 text-n-slate-10" />
            {{ t('RAMON.KANBAN.SLA.RESPOND_NOW') }}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="card-more-follow-up"
            :class="ITEM_POP"
            @click="agendar"
          >
            <span class="i-lucide-bell-plus size-4 text-n-slate-10" />
            {{ t('RAMON.KANBAN.BELL.TITLE') }}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="open-dossie"
            :class="ITEM_POP"
            @click="dossie"
          >
            <span class="i-lucide-file-text size-4 text-n-slate-10" />
            {{ t('RAMON.KANBAN.CARD.DOSSIE') }}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="card-more-copy-phone"
            :aria-disabled="temTelefone ? null : 'true'"
            :title="
              temTelefone ? null : t('RAMON.KANBAN.CARD_ACOES.SEM_TELEFONE')
            "
            :class="[ITEM_POP, !temTelefone && ITEM_DESABILITADO]"
            @click="copiar"
          >
            <span class="i-lucide-copy size-4 text-n-slate-10" />
            {{ t('RAMON.KANBAN.CARD.COPY_PHONE') }}
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>
