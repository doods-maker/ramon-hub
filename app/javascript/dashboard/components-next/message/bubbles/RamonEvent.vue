<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMapGetter } from 'dashboard/composables/store';
import { useMessageContext } from '../provider.js';
import { useDocSugestao } from 'dashboard/routes/dashboard/ramon/composables/useDocSugestao';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import { useAlert } from 'dashboard/composables';
import Icon from 'next/icon/Icon.vue';
import RastroIa from './RastroIa.vue';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';
import {
  EVENTO_IA,
  FOCO_ANEL,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const { content, contentAttributes } = useMessageContext();

const TIPOS_RASTRO = ['tool_lida', 'tool_advbox', 'dado_guardado']; // = Ramon::RastroIa::TIPOS
const ehRastro = computed(() =>
  TIPOS_RASTRO.includes(contentAttributes.value?.ramonEvent)
);

const currentChat = useMapGetter('getSelectedChat');
const leadByConv = useMapGetter('leads/getLeadByConversationId');
const lead = computed(() => {
  const id = currentChat.value?.id;
  return id ? leadByConv.value(Number(id)) : undefined;
});

const isDocMatch = computed(
  () => contentAttributes.value?.ramonEvent === 'doc_match'
);

// Ações só enquanto a MESMA sugestão (mesmo anexo) segue pendente no lead —
// evento antigo vira registro estático.
const sugestaoAtiva = computed(() => {
  if (!isDocMatch.value) return false;
  const s = lead.value?.custom_attributes?.doc_sugestao;
  const itemId = contentAttributes.value?.itemId;
  const jaRecebido =
    lead.value?.custom_attributes?.doc_status?.[itemId] === 'recebido';
  return (
    !!s &&
    !s.resolvida &&
    !jaRecebido &&
    Number(s.attachment_id) === Number(contentAttributes.value?.attachmentId)
  );
});

const { pending, resolver } = useDocSugestao(lead);
const responder = aceitar =>
  resolver(aceitar, {
    itemId: contentAttributes.value?.itemId,
    attachmentId: contentAttributes.value?.attachmentId,
  });

const { t } = useI18n();
const isCoach = computed(() => contentAttributes.value?.ramonEvent === 'coach');
const opcoes = computed(() =>
  isCoach.value ? contentAttributes.value?.opcoes || [] : []
);

const usar = opcao => {
  emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, opcao.texto);
  useAlert(t('RAMON.COACH.USADO'));
};
</script>

<template>
  <RastroIa v-if="ehRastro" />
  <div
    v-else
    data-bubble-name="ramon-event"
    class="mx-auto max-w-[78%] flex flex-col items-center text-center text-xs text-n-slate-11"
  >
    <span data-testid="evento-linha" :class="EVENTO_IA">
      <span
        v-if="isCoach"
        data-testid="evento-coach-icone"
        class="size-4 shrink-0 rounded-[25%] grid place-items-center"
        :class="TOM.amber"
      >
        <Icon icon="i-lucide-bot" class="size-[62%]" />
      </span>
      <AvatarDaMensagem v-else tipo="ia" :tamanho="16" />
      <span v-dompurify-html="content" />
      <span
        v-if="!sugestaoAtiva && !opcoes.length"
        data-testid="evento-ok"
        aria-hidden="true"
        class="i-lucide-check size-3 shrink-0 text-[rgb(var(--ramon-ia-check))]"
      />
    </span>
    <div
      v-if="sugestaoAtiva"
      class="mt-1.5 flex items-center justify-center gap-4"
    >
      <button
        type="button"
        data-testid="ramon-event-confirm"
        class="rounded font-medium text-n-blue-11 hover:underline disabled:opacity-60"
        :class="FOCO_ANEL"
        :disabled="pending"
        @click="responder(true)"
      >
        {{ $t('RAMON.DOCS.SUGESTAO.CONFIRMAR') }}
      </button>
      <button
        type="button"
        data-testid="ramon-event-dismiss"
        class="rounded font-medium text-n-slate-11 hover:underline disabled:opacity-40"
        :class="FOCO_ANEL"
        :disabled="pending"
        @click="responder(false)"
      >
        {{ $t('RAMON.DOCS.SUGESTAO.DISPENSAR') }}
      </button>
    </div>
    <div
      v-if="opcoes.length"
      data-testid="coach-opcoes"
      class="mt-2 flex w-full flex-col gap-1.5 text-left"
    >
      <button
        v-for="(opcao, index) in opcoes"
        :key="index"
        type="button"
        data-testid="coach-usar"
        class="flex items-center gap-2 rounded-lg border border-n-weak bg-n-solid-1/60 px-3 py-2 text-xs text-n-slate-12 hover:border-n-strong"
        :class="FOCO_ANEL"
        @click="usar(opcao)"
      >
        <span class="min-w-0"
          ><b>{{ opcao.titulo }}:</b> {{ opcao.texto }}</span
        >
        <span
          class="ml-auto shrink-0 rounded-md bg-n-brand px-2.5 py-1 font-semibold text-white"
          >{{ $t('RAMON.COACH.USAR') }}</span
        >
      </button>
    </div>
  </div>
</template>
