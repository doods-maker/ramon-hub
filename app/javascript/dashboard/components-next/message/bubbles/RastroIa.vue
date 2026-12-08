<script setup>
import { computed, unref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMessageContext } from '../provider.js';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { useAbaDoCliente } from 'dashboard/routes/dashboard/ramon/composables/useAbaDoCliente';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import CartaoProcesso from 'dashboard/routes/dashboard/ramon/components/conversation/CartaoProcesso.vue';
import {
  FOCO_ANEL,
  RASTRO_CARTAO,
  RASTRO_CHECK,
  RASTRO_LINHA,
  RASTRO_SPINNER,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const SPINNER_PRESO_S = 120;

const { content, contentAttributes, createdAt, conversationId } =
  useMessageContext();
const { t } = useI18n();
const { updateUISettings } = useUISettings();
const { pedirAba } = useAbaDoCliente();

const attrs = computed(() => contentAttributes.value || {});
const tipo = computed(() => attrs.value.ramonEvent);
const estado = computed(() => attrs.value.estado || 'ok');
// ponytail: sem relógio reativo; quem abre a conversa depois já vê parado
const girando = computed(
  () =>
    estado.value === 'andamento' &&
    Date.now() / 1000 - unref(createdAt) <= SPINNER_PRESO_S
);
const ehAdvbox = computed(() => tipo.value === 'tool_advbox');
// Fora do ok (falhou ou spinner preso) o ícone é o do ADVBOX; no ok, o da IA (A1).
const iconeAdvbox = computed(() => ehAdvbox.value && estado.value !== 'ok');
const mostraCartao = computed(
  () => ehAdvbox.value && estado.value === 'ok' && !!attrs.value.processo
);
const mostraVerAndamentos = computed(
  () => ehAdvbox.value && estado.value === 'ok' && !!attrs.value.verAndamentos
);
// Abre o painel (se fechado) e pede a aba Processos; o ClientePanel consome o pedido.
const verAndamentos = () => {
  pedirAba(unref(conversationId), 'processos');
  updateUISettings({
    is_contact_sidebar_open: true,
    is_copilot_panel_open: false,
  });
};
</script>

<template>
  <div data-bubble-name="ramon-event" class="flex w-full flex-col">
    <p
      data-testid="rastro-ia"
      :class="RASTRO_LINHA"
      :role="girando ? 'status' : undefined"
    >
      <span
        v-if="girando"
        data-testid="rastro-spinner"
        :class="RASTRO_SPINNER"
        aria-hidden="true"
      />
      <AvatarIniciais
        v-else-if="iconeAdvbox"
        tipo="integracao-evento"
        :tamanho="16"
        :nome="t('RAMON.RASTRO.ADVBOX')"
        aria-hidden="true"
      />
      <AvatarDaMensagem v-else tipo="ia" :tamanho="16" aria-hidden="true" />
      <span>{{ content }}</span>
      <template v-if="mostraVerAndamentos">
        <span aria-hidden="true">·</span>
        <button
          type="button"
          data-testid="rastro-ver-andamentos"
          class="rounded-sm underline-offset-2 hover:underline"
          :class="FOCO_ANEL"
          @click="verAndamentos"
        >
          {{ t('RAMON.RASTRO.VER_ANDAMENTOS') }}
        </button>
      </template>
      <span
        v-if="attrs.valor"
        data-testid="rastro-valor"
        class="font-mono tabular-nums"
        >{{ attrs.valor }}</span
      >
      <span
        v-if="estado === 'ok'"
        data-testid="evento-ok"
        :class="RASTRO_CHECK"
        aria-hidden="true"
      />
    </p>
    <CartaoProcesso
      v-if="mostraCartao"
      :processo="attrs.processo"
      variante="fio"
      :class="RASTRO_CARTAO"
    />
  </div>
</template>
