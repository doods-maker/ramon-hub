<script setup>
import { computed, inject, onUnmounted, ref } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useStore } from 'vuex';
import { useAlert } from 'dashboard/composables';
import { useI18n } from 'vue-i18n';
import { emitter } from 'shared/helpers/mitt';
import EmailTranscriptModal from 'dashboard/components/widgets/conversation/EmailTranscriptModal.vue';
import ConversationCallButton from 'dashboard/components/widgets/conversation/ConversationCallButton.vue';
import ResolveAction from './ResolveAction.vue';
// FORK(ramon, visual P05): pele do cabeçalho; o ⋯ recebe o que sai da barra nos degraus
import MenuMacros from 'dashboard/routes/dashboard/ramon/components/conversation/MenuMacros.vue';
import MenuAdiarPendente from 'dashboard/routes/dashboard/ramon/components/conversation/MenuAdiarPendente.vue';
import { ehEscritorio } from 'dashboard/routes/dashboard/ramon/helpers/escritorio';
import {
  acaoPrincipal,
  aparenciaDoStatus,
  textoDoStatus,
  CMD_MUDAR_STATUS,
  CONVERSA_NO_DOCK,
  painelDaCaixa,
} from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import { navegarMenu } from 'dashboard/routes/dashboard/ramon/helpers/navegarMenu';
import {
  ICONE_CABECALHO,
  MENU,
  ITEM_MENU,
  DIVISOR_MENU,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
// FORK(ramon): "Rodar fluxo…" (Automações em fluxo, B3) — só admin, como a API
import { useAdmin } from 'dashboard/composables/useAdmin';
import RodarFluxo from 'dashboard/routes/dashboard/captain/automacoes/RodarFluxo.vue';

import {
  CMD_REOPEN_CONVERSATION,
  CMD_RESOLVE_CONVERSATION,
  CMD_MUTE_CONVERSATION,
  CMD_SEND_TRANSCRIPT,
  CMD_UNMUTE_CONVERSATION,
} from 'dashboard/helper/commandbar/events';

// currentChat (status, caixa) vem do store; `degraus` (retorno de `recolhimento`,
// P05) diz o que a barra do cabeçalho tirou de lá e agora mora aqui. Sem ele, só
// os itens de hoje. As regras moram em helpers/cabecalho; status muda no ResolveAction.
const props = defineProps({
  degraus: { type: Object, default: () => ({}) },
});
// FORK(ramon): no dock (ConversationDock) ligação e "Painel do lead" moram aqui
const noDock = inject(CONVERSA_NO_DOCK, null);
const compacto = !!noDock?.compacto;
const abrirPainel = computed(() => noDock?.abrirFicha?.value ?? null);
const store = useStore();
const { t } = useI18n();

const showEmailActionsModal = ref(false);
const toggleEmailModal = () => {
  showEmailActionsModal.value = !showEmailActionsModal.value;
};
const aberto = ref(false);
const vista = ref('menu'); // 'menu' | 'macros'
const toggleDropdown = valor => {
  aberto.value = valor ?? !aberto.value;
  if (!aberto.value) vista.value = 'menu';
};
onKeyStroke('Escape', () => {
  if (aberto.value) toggleDropdown(false);
});
const alvoRodarFluxo = ref(null); // FORK(ramon): alvo congelado no clique
const { isAdmin } = useAdmin(); // FORK(ramon)

const currentChat = computed(() => store.getters.getSelectedChat);

const status = computed(() => currentChat.value.status);
const escritorio = computed(() =>
  ehEscritorio(store.getters['inboxes/getInbox'](currentChat.value.inbox_id))
);
const itemPrincipal = computed(() => {
  if (!props.degraus.resolverNoMais) return null;
  const a = acaoPrincipal(status.value, escritorio.value);
  return {
    rotulo: t(a.chave),
    icone: a.icone,
    evento: a.resolve ? CMD_RESOLVE_CONVERSATION : CMD_REOPEN_CONVERSATION,
  };
});
const linhaStatus = computed(() => {
  if (!props.degraus.pilulaEMacrosNoMais) return null;
  const a = aparenciaDoStatus(status.value, escritorio.value);
  const { chave, params } = textoDoStatus(
    status.value,
    currentChat.value.snoozed_until
  );
  return {
    icone: a.icone,
    corIcone: a.corIcone,
    texto: t('RAMON.CABECALHO.STATUS.ARIA', { status: t(chave, params) }),
  };
});
// Adiar/Pendente só existiam no ⌄ do Resolver (abertas e resolvidas).
const adiarNoMais = computed(
  () =>
    props.degraus.resolverSemMenu && ['open', 'resolved'].includes(status.value)
);
const temGrupoDoDegrau = computed(
  () =>
    !!itemPrincipal.value ||
    !!linhaStatus.value ||
    !!adiarNoMais.value ||
    !!abrirPainel.value ||
    compacto
);
const painel = computed(() => painelDaCaixa(escritorio.value));
const abrirPainelDoMenu = () => {
  const abrir = abrirPainel.value;
  toggleDropdown(false);
  abrir();
};
const emitir = (evento, payload) => {
  toggleDropdown(false);
  if (payload) emitter.emit(evento, payload);
  else emitter.emit(evento);
};
const mudarStatus = (novo, snoozedUntil) =>
  emitir(CMD_MUDAR_STATUS, { status: novo, snoozedUntil });

const actionMenuItems = computed(() => {
  const items = [];

  if (!currentChat.value.muted) {
    items.push({
      icon: 'i-lucide-volume-off',
      label: t('CONTACT_PANEL.MUTE_CONTACT'),
      action: 'mute',
      value: 'mute',
    });
  } else {
    items.push({
      icon: 'i-lucide-volume-1',
      label: t('CONTACT_PANEL.UNMUTE_CONTACT'),
      action: 'unmute',
      value: 'unmute',
    });
  }

  items.push({
    icon: 'i-lucide-share',
    label: t('CONTACT_PANEL.SEND_TRANSCRIPT'),
    action: 'send_transcript',
    value: 'send_transcript',
  });

  // FORK(ramon): roda um fluxo de gatilho manual nesta conversa (só admin)
  if (isAdmin.value) {
    items.push({
      icon: 'i-lucide-workflow',
      label: t('CAPTAIN_RAMON.FLUXOS.RODAR.ITEM'),
      action: 'rodar_fluxo',
      value: 'rodar_fluxo',
    });
  }

  return items;
});

const handleActionClick = ({ action }) => {
  toggleDropdown(false);

  if (action === 'mute') {
    store.dispatch('muteConversation', currentChat.value.id);
    useAlert(t('CONTACT_PANEL.MUTED_SUCCESS'));
  } else if (action === 'unmute') {
    store.dispatch('unmuteConversation', currentChat.value.id);
    useAlert(t('CONTACT_PANEL.UNMUTED_SUCCESS'));
  } else if (action === 'send_transcript') {
    toggleEmailModal();
  } else if (action === 'rodar_fluxo') {
    alvoRodarFluxo.value = { conversation_id: currentChat.value.id }; // FORK(ramon)
  }
};

// These functions are needed for the event listeners
const mute = () => {
  store.dispatch('muteConversation', currentChat.value.id);
  useAlert(t('CONTACT_PANEL.MUTED_SUCCESS'));
};

const unmute = () => {
  store.dispatch('unmuteConversation', currentChat.value.id);
  useAlert(t('CONTACT_PANEL.UNMUTED_SUCCESS'));
};

emitter.on(CMD_MUTE_CONVERSATION, mute);
emitter.on(CMD_UNMUTE_CONVERSATION, unmute);
const openEmailModal = () => {
  showEmailActionsModal.value = true;
};
emitter.on(CMD_SEND_TRANSCRIPT, openEmailModal);

onUnmounted(() => {
  emitter.off(CMD_MUTE_CONVERSATION, mute);
  emitter.off(CMD_UNMUTE_CONVERSATION, unmute);
  emitter.off(CMD_SEND_TRANSCRIPT, openEmailModal);
});
</script>

<template>
  <div
    v-on-click-outside="() => toggleDropdown(false)"
    class="relative flex items-center gap-1.5 actions--container"
    @keydown="navegarMenu"
  >
    <ResolveAction
      v-show="!degraus.resolverNoMais"
      :conversation-id="currentChat.id"
      :status="currentChat.status"
      :sem-menu="!!degraus.resolverSemMenu"
      :so-icone="!!degraus.resolverSoIcone"
      @abrir-mais="toggleDropdown(true)"
    />
    <button
      type="button"
      data-testid="mais-abrir"
      aria-haspopup="menu"
      :aria-expanded="aberto"
      :aria-label="t('CONVERSATION.HEADER.MORE_ACTIONS')"
      :title="t('CONVERSATION.HEADER.MORE_ACTIONS')"
      :class="[ICONE_CABECALHO, aberto && 'bg-n-alpha-2 text-n-slate-12']"
      @click="toggleDropdown()"
    >
      <span class="i-lucide-ellipsis size-4" />
    </button>
    <div
      v-if="aberto"
      role="menu"
      data-testid="mais-menu"
      class="absolute right-0 top-full mt-1.5"
      :class="[
        MENU,
        vista === 'macros' ? 'w-[296px]' : 'w-[224px]',
        compacto && 'max-h-[26rem] overflow-y-auto',
      ]"
    >
      <MenuMacros
        v-if="vista === 'macros'"
        :conversation-id="currentChat.id"
        @feito="toggleDropdown(false)"
      />
      <template v-else>
        <button
          v-if="itemPrincipal"
          type="button"
          role="menuitem"
          data-testid="mais-resolver"
          :class="ITEM_MENU"
          @click="emitir(itemPrincipal.evento)"
        >
          <span
            :class="itemPrincipal.icone"
            class="size-4 shrink-0 text-n-slate-10"
          />
          <span>{{ itemPrincipal.rotulo }}</span>
        </button>
        <div
          v-if="linhaStatus"
          data-testid="mais-status"
          class="flex h-8 w-full cursor-default items-center gap-2 px-2 text-n-slate-11"
          :class="TEXTO_UI"
        >
          <span
            :class="[linhaStatus.icone, linhaStatus.corIcone]"
            class="size-4 shrink-0"
          />
          <span>{{ linhaStatus.texto }}</span>
        </div>
        <button
          v-if="linhaStatus"
          type="button"
          role="menuitem"
          data-testid="mais-macros"
          :class="ITEM_MENU"
          @click="vista = 'macros'"
        >
          <span class="i-lucide-zap size-4 shrink-0 text-n-slate-10" />
          <span>{{ t('RAMON.CABECALHO.MACROS.BOTAO') }}</span>
          <span
            class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10"
          />
        </button>
        <MenuAdiarPendente
          v-if="adiarNoMais"
          prefixo="mais"
          :escritorio="escritorio"
          :status="status"
          @mudar="mudarStatus"
          @feito="toggleDropdown(false)"
        />
        <button
          v-if="abrirPainel"
          type="button"
          role="menuitem"
          data-testid="mais-painel"
          :class="ITEM_MENU"
          @click="abrirPainelDoMenu"
        >
          <span :class="painel.icone" class="size-4 shrink-0 text-n-slate-10" />
          <span>{{ t(painel.chave) }}</span>
        </button>
        <ConversationCallButton
          v-if="compacto"
          como-item
          :inbox="store.getters['inboxes/getInbox'](currentChat.inbox_id)"
          :chat="currentChat"
          @click="toggleDropdown(false)"
        />
        <div
          v-if="temGrupoDoDegrau"
          data-testid="mais-divisor"
          :class="DIVISOR_MENU"
        />
        <button
          v-for="item in actionMenuItems"
          :key="item.value"
          type="button"
          role="menuitem"
          :data-testid="`mais-${item.action}`"
          :class="ITEM_MENU"
          @click="handleActionClick(item)"
        >
          <span :class="item.icon" class="size-4 shrink-0 text-n-slate-10" />
          <span>{{ item.label }}</span>
        </button>
      </template>
    </div>
    <EmailTranscriptModal
      v-if="showEmailActionsModal"
      :show="showEmailActionsModal"
      :current-chat="currentChat"
      @cancel="toggleEmailModal"
    />
    <!-- FORK(ramon): Rodar fluxo… (B3) -->
    <RodarFluxo
      v-if="alvoRodarFluxo"
      :alvo="alvoRodarFluxo"
      @fechar="alvoRodarFluxo = null"
    />
  </div>
</template>
