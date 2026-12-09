<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { MESSAGE_TYPE } from 'shared/constants/messages';
import { useMessageContext } from './provider.js';
import { ehEscritorio } from 'dashboard/routes/dashboard/ramon/helpers/escritorio';

// Nota-rascunho da IA/automação na conversa: 1ª linha "RASCUNHO (revisar antes de enviar)…", texto nas seguintes.
// Enviar = aprovação de quem clica (o hub carimba "enviado como estava"); Editar põe o texto na caixa; Copiar copia.
// Quem decide se é rascunho: Message.vue (nota privada que começa com o prefixo).
// modo 'enviar' = botão embaixo da nota; 'icones' = lápis (Editar) e copiar no canto da nota (decisão Eduardo 20/10).
const props = defineProps({
  modo: { type: String, default: 'enviar' },
});
defineOptions({ name: 'RascunhoAcoes' });
const { t } = useI18n();
const store = useStore();
const { id, content, conversationId, inboxId, createdAt } = useMessageContext();
// Caixa do escritório: a IA para de vez quando a equipe escreve, então não há "IA segue".
const inboxGetter = useMapGetter('inboxes/getInbox');
const escritorio = computed(() =>
  ehEscritorio(inboxGetter.value(inboxId.value))
);

const texto = computed(() =>
  (content.value || '').split('\n').slice(1).join('\n').trim()
);
const enviando = ref(false);
const enviado = ref(false);
// A régua do Ramon::RascunhoCarimbo.nota_elegivel, lida das mensagens carregadas (sobrevive ao F5): a 1ª fala depois
// da nota decide. Resposta pública humana = consumido ('enviado' se é o texto da nota, senão 'respondido');
// fala do cliente ou nota-rascunho mais nova (o servidor só considera a mais nova) = 'vencido'. null = ainda vale.
// Autor: messages#index manda só sender.type; o websocket manda sender_type (e sender, se o usuário existe).
const conversaGetter = useMapGetter('getConversationById');
const ehHumanaPublica = m =>
  m.message_type === MESSAGE_TYPE.OUTGOING &&
  !m.private &&
  (m.sender?.type ?? m.sender_type)?.toLowerCase() === 'user';
// O mesmo prefixo que o Message.vue usa para dar estes botões à nota.
const ehNotaRascunho = m =>
  m.private &&
  (m.content || '').startsWith('RASCUNHO (revisar antes de enviar)');
const normal = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
// 1ª regra (CV-02): o carimbo que o servidor põe na resposta (content_attributes.ramon_rascunho_ia, chega cru
// da store nos dois caminhos). Resposta sem carimbo (nota de automação, mensagem antiga): compara o texto.
const desfechoDaResposta = m => {
  const carimbo = m.content_attributes?.ramon_rascunho_ia;
  if (carimbo?.nota_id) {
    return carimbo.nota_id === id.value && carimbo.desfecho === 'igual'
      ? 'enviado'
      : 'respondido';
  }
  return normal(m.content) === normal(texto.value) ? 'enviado' : 'respondido';
};
const desfecho = computed(() => {
  if (enviado.value) return 'enviado';
  const primeira = (conversaGetter.value(conversationId.value)?.messages || [])
    .filter(
      m =>
        m.created_at > createdAt.value &&
        (m.message_type === MESSAGE_TYPE.INCOMING ||
          ehHumanaPublica(m) ||
          ehNotaRascunho(m))
    )
    .sort((a, b) => a.created_at - b.created_at)[0];
  if (!primeira) return null;
  if (!ehHumanaPublica(primeira)) return 'vencido';
  return desfechoDaResposta(primeira);
});
const usado = computed(() => !!desfecho.value);

// manterIa: "Enviar, IA segue" (a conversa continua com a IA); senão "Enviar e assumir" (resposta humana abre a conversa).
const enviar = async manterIa => {
  if (enviando.value || usado.value) return;
  enviando.value = true;
  try {
    await store.dispatch('createPendingMessageAndSend', {
      conversationId: conversationId.value,
      message: texto.value,
      private: false,
      ...(manterIa && { contentAttributes: { ramon_manter_ia: true } }),
    });
    enviado.value = true;
    emitter.emit(BUS_EVENTS.SCROLL_TO_MESSAGE);
  } catch {
    useAlert(t('RAMON.RASCUNHO_ACOES.FALHOU'));
  } finally {
    enviando.value = false;
  }
};

const editar = () =>
  emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, texto.value);

const copiar = async () => {
  await copyTextToClipboard(texto.value);
  useAlert(t('RAMON.RASCUNHO_ACOES.COPIADO'));
};
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div
    v-if="texto && props.modo === 'icones'"
    data-testid="rascunho-icones"
    class="flex items-center gap-0.5"
  >
    <button
      v-if="!usado"
      type="button"
      data-testid="rascunho-editar"
      class="rounded-md p-1 text-n-slate-11 hover:bg-n-alpha-2 hover:text-n-slate-12"
      :title="t('RAMON.RASCUNHO_ACOES.EDITAR')"
      :aria-label="t('RAMON.RASCUNHO_ACOES.EDITAR')"
      @click="editar"
    >
      <span class="i-lucide-pencil size-3.5 block" />
    </button>
    <button
      type="button"
      data-testid="rascunho-copiar"
      class="rounded-md p-1 text-n-slate-11 hover:bg-n-alpha-2 hover:text-n-slate-12"
      :title="t('RAMON.RASCUNHO_ACOES.COPIAR')"
      :aria-label="t('RAMON.RASCUNHO_ACOES.COPIAR')"
      @click="copiar"
    >
      <span class="i-lucide-copy size-3.5 block" />
    </button>
  </div>
  <div
    v-else-if="texto && desfecho !== 'vencido'"
    data-testid="rascunho-acoes"
    class="inline-flex items-center gap-3 text-xs font-medium"
  >
    <span v-if="desfecho === 'enviado'" class="text-n-teal-11">
      {{ t('RAMON.RASCUNHO_ACOES.ENVIADO') }}
    </span>
    <span v-else-if="desfecho === 'respondido'" class="text-n-slate-11">
      {{ t('RAMON.RASCUNHO_ACOES.RESPONDIDO') }}
    </span>
    <template v-else>
      <button
        type="button"
        data-testid="rascunho-enviar"
        class="rounded-full bg-n-brand px-2.5 py-0.5 text-white disabled:opacity-50"
        :disabled="enviando"
        @click="enviar(false)"
      >
        {{ t('RAMON.RASCUNHO_ACOES.ENVIAR') }}
      </button>
      <button
        v-if="!escritorio"
        type="button"
        data-testid="rascunho-enviar-ia-segue"
        class="rounded-full bg-n-teal-9/15 px-2.5 py-0.5 text-n-teal-11 disabled:opacity-50"
        :disabled="enviando"
        @click="enviar(true)"
      >
        {{ t('RAMON.RASCUNHO_ACOES.ENVIAR_IA_SEGUE') }}
      </button>
    </template>
  </div>
</template>
