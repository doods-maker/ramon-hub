<script setup>
import { computed, ref } from 'vue';
import { useI18n, I18nT } from 'vue-i18n';
import { getLastMessage } from 'dashboard/helper/conversationHelper';
import MessagePreview from 'dashboard/components/widgets/conversation/MessagePreview.vue';
import Checkbox from 'dashboard/components-next/checkbox/Checkbox.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import SeloWhats from '../SeloWhats.vue';
import SeloPrazo from './SeloPrazo.vue';
import { DEFAULT_STAGE_COLOR } from '../../helpers/stage';
import {
  assuntoDoEscritorio,
  horaDaLista,
  nomesDaHora,
  prazoDaConversa,
  quemAtendeNaLinha,
} from '../../helpers/listaConversas';
import { CHIP_ETAPA, FOCO_ANEL_DENTRO, SELO_NAO_LIDA } from '../../helpers/ui';
import { ehEscritorio } from '../../helpers/escritorio';

const props = defineProps({
  chat: { type: Object, required: true },
  inbox: { type: Object, default: () => ({}) },
  nome: { type: String, default: '' },
  ativa: { type: Boolean, default: false },
  marcada: { type: Boolean, default: false },
});

const emit = defineEmits([
  'click',
  'contextmenu',
  'selectConversation',
  'deSelectConversation',
]);

const { t } = useI18n();

const nomeFinal = computed(
  () => props.nome || props.chat.meta?.sender?.name || ''
);
const naoLidas = computed(() => props.chat.unread_count || 0);

// ponytail: Date.now() só recalcula quando a conversa muda (como a hora da Equipe); o selo anda pelo relógio da lista
const hora = computed(() =>
  horaDaLista(props.chat.timestamp, Date.now(), nomesDaHora(t))
);
const prazoEm = computed(() =>
  prazoDaConversa(props.chat, props.inbox, Date.now())
);

const ultima = computed(() => getLastMessage(props.chat));
const privada = computed(() => !!ultima.value?.private);
const enviada = computed(
  () => ultima.value?.message_type === 1 && !privada.value
);

const lead = computed(() =>
  ehEscritorio(props.inbox) ? null : props.chat.ramon_lead
);
// Chip do assunto do escritório e nome da IA: o helper decide qual; aqui só o ícone e o texto de cada um.
const ASSUNTOS = computed(() => ({
  meu_processo: {
    icone: 'i-lucide-scale',
    rotulo: t('RAMON.LISTA.ASSUNTO.meu_processo'),
  },
  recepcao: {
    icone: 'i-lucide-concierge-bell',
    rotulo: t('RAMON.LISTA.ASSUNTO.recepcao'),
  },
}));
const assunto = computed(
  () => ASSUNTOS.value[assuntoDoEscritorio(props.chat, props.inbox)]
);

const NOMES_IA = computed(() => ({
  IA_ANDAMENTO: t('RAMON.LISTA.IA_ANDAMENTO'),
  IA_ATENDENDO: t('RAMON.LISTA.IA_ATENDENDO'),
}));
const responsavel = computed(() => {
  const r = quemAtendeNaLinha(props.chat, props.inbox);
  return r?.tipo === 'ia' ? { ...r, nome: NOMES_IA.value[r.rotulo] } : r;
});

const whats = computed(() => props.inbox?.channel_type === 'Channel::Whatsapp');
const anelWhats = computed(() =>
  props.ativa
    ? 'ring-n-selected shadow-[0_0_0_2px_rgb(var(--surface-1))]'
    : 'ring-n-surface-1'
);

const horaCor = computed(() => {
  if (naoLidas.value > 0) return 'text-n-slate-12 font-medium';
  return props.ativa ? 'text-n-slate-11' : 'text-n-slate-10';
});
const previaCor = computed(() =>
  naoLidas.value > 0 ? 'text-n-slate-12 font-medium' : 'text-n-slate-11'
);
const corTese = computed(() =>
  props.ativa ? 'text-n-slate-11' : 'text-n-slate-10'
);

// Seleção em lote pelo avatar (checkbox sobre o avatar, como o cartão antigo).
// CV-17: aparece também com o foco na linha (teclado), não só com o mouse.
const sobAvatar = ref(false);
const comFoco = ref(false);
const linhaEl = ref(null);
const saiuFoco = e => {
  if (!linhaEl.value?.contains(e.relatedTarget)) comFoco.value = false;
};
// CV-17: o leitor de tela ouve nome, etapa (ou assunto) e não lidas.
const rotulo = computed(() =>
  [
    nomeFinal.value,
    assunto.value?.rotulo || lead.value?.stage_name,
    naoLidas.value > 0
      ? t('RAMON.LISTA.NAO_LIDAS_ROTULO', { n: naoLidas.value })
      : null,
  ]
    .filter(Boolean)
    .join(', ')
);
const selecionada = computed({
  get: () => props.marcada,
  set: marcar => {
    if (marcar) emit('selectConversation', props.chat.id, props.inbox.id);
    else emit('deSelectConversation', props.chat.id, props.inbox.id);
  },
});
</script>

<template>
  <div
    ref="linhaEl"
    data-testid="linha-conversa"
    tabindex="0"
    role="button"
    :aria-label="rotulo"
    class="conversation relative grid h-[88px] cursor-pointer grid-cols-[40px_minmax(0,1fr)] items-center gap-x-3 border-b border-n-weak px-3"
    :class="[
      FOCO_ANEL_DENTRO,
      {
        'active bg-n-selected': ativa,
        selected: marcada,
        'bg-n-slate-2': marcada && !ativa,
        'hover:bg-n-hover': !ativa && !marcada,
      },
    ]"
    @click="emit('click', $event)"
    @contextmenu="emit('contextmenu', $event)"
    @keydown.enter.self="emit('click', $event)"
    @keydown.space.self.prevent="emit('click', $event)"
    @focusin="comFoco = true"
    @focusout="saiuFoco"
  >
    <div
      data-testid="linha-avatar"
      class="relative size-10"
      @mouseenter="sobAvatar = true"
      @mouseleave="sobAvatar = false"
    >
      <AvatarIniciais :nome="nomeFinal" :tamanho="40" tipo="pessoa" />
      <label
        v-if="sobAvatar || comFoco || marcada"
        class="absolute inset-0 z-10 flex cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px]"
        @click.stop
        @keydown.enter.stop
      >
        <Checkbox v-model="selecionada" />
        <span class="sr-only">
          {{ t('RAMON.LISTA.SELECIONAR_CONVERSA', { nome: nomeFinal }) }}
        </span>
      </label>
      <SeloWhats
        v-if="whats"
        class="absolute -bottom-[3px] -right-[3px]"
        :anel="anelWhats"
      />
    </div>

    <div class="flex min-w-0 flex-col gap-0.5">
      <div class="flex min-w-0 items-center gap-2">
        <span
          data-testid="linha-nome"
          :title="nomeFinal"
          class="min-w-0 flex-1 truncate text-sm font-semibold leading-5 text-n-slate-12"
        >
          {{ nomeFinal }}
        </span>
        <span
          data-testid="linha-hora"
          class="shrink-0 font-mono text-xs leading-4 tabular-nums"
          :class="horaCor"
        >
          {{ hora }}
        </span>
      </div>

      <div class="flex min-w-0 items-center gap-2">
        <p
          data-testid="linha-previa"
          class="min-w-0 flex-1 truncate text-[13px] leading-5"
          :class="previaCor"
        >
          <template v-if="ultima">
            <span
              v-if="privada"
              class="i-lucide-lock me-1 inline-block size-3 align-[-1px]"
              aria-hidden="true"
            />
            <I18nT v-if="enviada" keypath="RAMON.LISTA.VOCE_PREFIXO" tag="span">
              <template #texto>
                <MessagePreview
                  class="inline"
                  :message="ultima"
                  :show-message-type="false"
                />
              </template>
            </I18nT>
            <MessagePreview
              v-else
              class="inline"
              :message="ultima"
              :show-message-type="false"
            />
          </template>
          <template v-else>{{ t('RAMON.LISTA.SEM_MENSAGEM') }}</template>
        </p>
        <span
          v-if="naoLidas > 0"
          data-testid="selo-nao-lidas"
          :class="SELO_NAO_LIDA"
        >
          {{ naoLidas > 9 ? t('CHAT_LIST.UNREAD_COUNT_OVERFLOW') : naoLidas }}
        </span>
      </div>

      <div data-testid="linha-3" class="flex h-5 min-w-0 items-center gap-1.5">
        <span v-if="assunto" data-testid="chip-assunto" :class="CHIP_ETAPA">
          <span :class="assunto.icone" class="size-3" aria-hidden="true" />
          {{ assunto.rotulo }}
        </span>
        <template v-else-if="lead?.stage_name">
          <span data-testid="chip-etapa" :class="CHIP_ETAPA">
            <span
              class="ramon-stage-dot size-1.5 shrink-0 rounded-full"
              :style="{ '--stage': lead.stage_color || DEFAULT_STAGE_COLOR }"
            />
            {{ lead.stage_name }}
          </span>
          <span
            v-if="lead.thesis_name"
            class="min-w-0 truncate text-xs leading-4"
            :class="corTese"
          >
            {{ lead.thesis_name }}
          </span>
        </template>
        <div class="ml-auto flex shrink-0 items-center gap-1.5">
          <SeloPrazo v-if="prazoEm" :prazo-em="prazoEm" />
          <span
            v-if="responsavel?.tipo === 'ia'"
            data-testid="resp-ia"
            :title="responsavel.nome"
          >
            <AvatarIniciais :nome="responsavel.nome" :tamanho="20" tipo="ia" />
          </span>
          <span
            v-else-if="responsavel"
            data-testid="resp-pessoa"
            :title="responsavel.nome"
          >
            <AvatarIniciais
              :nome="responsavel.nome"
              :tamanho="20"
              tipo="pessoa"
            />
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
