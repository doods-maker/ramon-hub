<script setup>
import { computed, onUnmounted, ref } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useStore } from 'vuex';
import { useAlert } from 'dashboard/composables';
import { useI18n } from 'vue-i18n';
import { emitter } from 'shared/helpers/mitt';
import EmailTranscriptModal from './EmailTranscriptModal.vue';
import ResolveAction from '../../buttons/ResolveAction.vue';
// FORK(ramon, visual P05): pele do cabeçalho; o ⋯ recebe o que sai da barra nos degraus
import MenuMacros from 'dashboard/routes/dashboard/ramon/components/conversation/MenuMacros.vue';
import SubmenuAdiar from 'dashboard/routes/dashboard/ramon/components/conversation/SubmenuAdiar.vue';
import {
  aparenciaDoStatus,
  quandoAdiada,
} from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import {
  ICONE_CABECALHO,
  MENU_FLUTUANTE,
  ITEM_POP,
  ABERTO_SEGMENTO,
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

// currentChat vem do store; `degraus` (retorno de `recolhimento`, P05) diz o que a
// barra do cabeçalho tirou de lá e agora mora aqui. Sem ele, só os itens de hoje.
const props = defineProps({
  degraus: { type: Object, default: () => ({}) },
});
const store = useStore();
const { t } = useI18n();

const showEmailActionsModal = ref(false);
const toggleEmailModal = () => {
  showEmailActionsModal.value = !showEmailActionsModal.value;
};
const aberto = ref(false);
const vista = ref('menu'); // 'menu' | 'macros'
const submenuAberto = ref(false);
const toggleDropdown = valor => {
  aberto.value = valor ?? !aberto.value;
  if (!aberto.value) {
    vista.value = 'menu';
    submenuAberto.value = false;
  }
};
onKeyStroke('Escape', () => {
  if (aberto.value) toggleDropdown(false);
});
const alvoRodarFluxo = ref(null); // FORK(ramon): alvo congelado no clique
const { isAdmin } = useAdmin(); // FORK(ramon)

const currentChat = computed(() => store.getters.getSelectedChat);

const status = computed(() => currentChat.value.status);
const escritorio = computed(
  () =>
    !!store.getters['inboxes/getInbox'](currentChat.value.inbox_id)
      ?.portaria_enabled
);
// Mesmas regras do ResolveAction: Pendente do escritório resolve; Pendente/Adiada do comercial abre.
const itemPrincipal = computed(() => {
  if (!props.degraus.resolverNoMais) return null;
  const s = status.value;
  if (s === 'resolved')
    return {
      rotulo: t('CONVERSATION.HEADER.REOPEN_ACTION'),
      icone: 'i-lucide-rotate-ccw',
      evento: CMD_REOPEN_CONVERSATION,
    };
  if (s === 'open' || (s === 'pending' && escritorio.value))
    return {
      rotulo: t('CONVERSATION.HEADER.RESOLVE_ACTION'),
      icone: 'i-lucide-circle-check',
      evento: CMD_RESOLVE_CONVERSATION,
    };
  return {
    rotulo: t('CONVERSATION.HEADER.OPEN_ACTION'),
    icone: 'i-lucide-circle-dot',
    evento: CMD_REOPEN_CONVERSATION,
  };
});
const linhaStatus = computed(() => {
  if (!props.degraus.pilulaEMacrosNoMais) return null;
  const s = props.degraus.status;
  const a = aparenciaDoStatus(s, props.degraus.escritorio);
  const quando = quandoAdiada(props.degraus.snoozedUntil);
  let texto = t(a.chave);
  if (s === 'snoozed')
    texto = quando
      ? t('RAMON.CABECALHO.STATUS.ADIADA', { quando })
      : t('RAMON.CABECALHO.STATUS.ADIADA_SEM_DATA');
  return {
    icone: a.icone,
    corIcone: a.corIcone,
    texto: t('RAMON.CABECALHO.STATUS.ARIA', { status: texto }),
  };
});
// Adiar/Pendente só existiam no ⌄ do Resolver (abertas e resolvidas).
const adiarNoMais = computed(
  () =>
    props.degraus.resolverSemMenu && ['open', 'resolved'].includes(status.value)
);
const temGrupoDoDegrau = computed(
  () => !!itemPrincipal.value || !!linhaStatus.value || !!adiarNoMais.value
);
const emitir = evento => {
  toggleDropdown(false);
  emitter.emit(evento);
};
const marcarPendente = async () => {
  toggleDropdown(false);
  await store.dispatch('toggleStatus', {
    conversationId: currentChat.value.id,
    status: 'pending',
  });
  useAlert(t('CONVERSATION.CHANGE_STATUS'));
};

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
emitter.on(CMD_SEND_TRANSCRIPT, toggleEmailModal);

onUnmounted(() => {
  emitter.off(CMD_MUTE_CONVERSATION, mute);
  emitter.off(CMD_UNMUTE_CONVERSATION, unmute);
  emitter.off(CMD_SEND_TRANSCRIPT, toggleEmailModal);
});
</script>

<template>
  <div
    v-on-click-outside="() => toggleDropdown(false)"
    class="relative flex items-center gap-1.5 actions--container"
  >
    <ResolveAction
      v-show="!degraus.resolverNoMais"
      :conversation-id="currentChat.id"
      :status="currentChat.status"
      :sem-menu="!!degraus.resolverSemMenu"
      :so-icone="!!degraus.resolverSoIcone"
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
      :class="[MENU_FLUTUANTE, vista === 'macros' ? 'w-[296px]' : 'w-[224px]']"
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
          :class="ITEM_POP"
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
          :class="ITEM_POP"
          @click="vista = 'macros'"
        >
          <span class="i-lucide-zap size-4 shrink-0 text-n-slate-10" />
          <span>{{ t('RAMON.CABECALHO.MACROS.BOTAO') }}</span>
          <span
            class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10"
          />
        </button>
        <template v-if="adiarNoMais">
          <div class="relative">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              data-testid="mais-adiar"
              :aria-expanded="submenuAberto"
              :class="[ITEM_POP, submenuAberto && ABERTO_SEGMENTO]"
              @click="submenuAberto = !submenuAberto"
            >
              <span
                class="i-lucide-alarm-clock size-4 shrink-0 text-n-slate-10"
              />
              <span>{{ t('RAMON.CABECALHO.RESOLVER.ADIAR') }}</span>
              <span
                class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10"
              />
            </button>
            <SubmenuAdiar
              v-if="submenuAberto"
              :conversation-id="currentChat.id"
              @feito="toggleDropdown(false)"
            />
          </div>
          <button
            type="button"
            role="menuitem"
            data-testid="mais-pendente"
            :class="ITEM_POP"
            @click="marcarPendente"
          >
            <span class="i-lucide-clock size-4 shrink-0 text-n-slate-10" />
            <span>{{ t('RAMON.CABECALHO.RESOLVER.PENDENTE') }}</span>
          </button>
        </template>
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
          :class="ITEM_POP"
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
